import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { DishCourseId, LightingMood } from '../data/restaurantData';
import {
  createContactShadowTexture,
  createEmberSpriteTexture,
  createTravertineTextures,
  createWalnutTexture,
} from './proceduralTextures';

export type InspectablePartId = 'dish' | 'drink' | 'candle' | null;

export interface RestaurantSceneCallbacks {
  onHoverPart?: (part: InspectablePartId) => void;
  onClickPart?: (part: InspectablePartId) => void;
  onContextStatus?: (lost: boolean) => void;
}

export interface RestaurantSceneController {
  setScrollProgress: (progress: number) => void;
  setActiveCourse: (courseId: DishCourseId) => void;
  setLightingMood: (mood: LightingMood) => void;
  setInspectMode: (enabled: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
  focusPart: (part: InspectablePartId) => void;
  dispose: () => void;
}

// Pre-allocated math helpers (Zero GC inside render loop)
const _camGoalPos = new THREE.Vector3();
const _camGoalLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(-0.22, 0.22, 0);
const _rayMouse = new THREE.Vector2();
const _colorScratch = new THREE.Color();

// Continuous Catmull-Rom cinema dolly path across the 4 editorial acts
const CAMERA_POS_SPLINE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(2.15, 1.24, 3.15), // Act I: Hero wide table frame (subject offset right)
  new THREE.Vector3(1.1, 1.38, 2.55), // Act II entry: Smooth crane glide in
  new THREE.Vector3(-0.35, 1.46, 2.15), // Act II/III: Balanced platter & chiller frame
  new THREE.Vector3(-1.75, 1.18, 2.35), // Act III: Lateral sweep across candle & carafe
  new THREE.Vector3(0.75, 2.35, 2.55), // Act IV: Elevated architectural dining overview
]);

const CAMERA_LOOK_SPLINE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.36, 0.24, 0.0),
  new THREE.Vector3(-0.1, 0.2, 0.0),
  new THREE.Vector3(0.04, 0.16, 0.02),
  new THREE.Vector3(-0.12, 0.22, -0.1),
  new THREE.Vector3(0.0, 0.12, -0.14),
]);

const MOOD_PRESETS: Record<
  LightingMood,
  {
    keyColor: number;
    keyIntensity: number;
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    rimColor: number;
    rimIntensity: number;
    candleIntensity: number;
    fogColor: number;
    exposure: number;
  }
> = {
  candlelight: {
    keyColor: 0xffe4c4,
    keyIntensity: 1.65,
    hemiSky: 0x4b4252,
    hemiGround: 0x221012,
    hemiIntensity: 0.62,
    rimColor: 0xd96b38,
    rimIntensity: 1.18,
    candleIntensity: 1.45,
    fogColor: 0x0b0809,
    exposure: 1.04,
  },
  pass: {
    keyColor: 0xfff1de,
    keyIntensity: 2.1,
    hemiSky: 0x625a6a,
    hemiGround: 0x291516,
    hemiIntensity: 0.76,
    rimColor: 0xe6b34b,
    rimIntensity: 1.4,
    candleIntensity: 1.1,
    fogColor: 0x110b0d,
    exposure: 1.1,
  },
  midnight: {
    keyColor: 0xd8c8db,
    keyIntensity: 1.25,
    hemiSky: 0x35283a,
    hemiGround: 0x18090b,
    hemiIntensity: 0.5,
    rimColor: 0xd6362c,
    rimIntensity: 1.35,
    candleIntensity: 1.85,
    fogColor: 0x080607,
    exposure: 0.98,
  },
};

export function createRestaurantScene(
  container: HTMLElement,
  callbacks: RestaurantSceneCallbacks = {},
): RestaurantSceneController {
  // Software WebGL probe
  const isSoftwareGl = (() => {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  })();

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0809);
  scene.fog = new THREE.FogExp2(0x0b0809, 0.075);

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
  camera.position.set(2.15, 1.24, 3.15);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  // Studio environment reflection map
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
  scene.environment = envRenderTarget.texture;
  scene.environmentIntensity = 0.72;
  roomEnv.dispose();
  pmremGenerator.dispose();

  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  if (!isSoftwareGl) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    // Ultra-subtle controlled bloom only on brightest highlights
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.12,
      0.4,
      0.94,
    );
    composer.addPass(bloomPass);
  }

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.05;
  controls.enablePan = false;
  controls.minDistance = 1.4;
  controls.maxDistance = 5.2;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI / 2 - 0.08;
  controls.target.set(0, 0.2, 0);
  controls.enabled = false;

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Procedural Textures
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const travertine = createTravertineTextures(maxAniso);
  track(travertine.map);
  track(travertine.roughnessMap);

  const walnutMap = createWalnutTexture(maxAniso);
  track(walnutMap);

  const shadowMapTex = createContactShadowTexture();
  track(shadowMapTex);

  const emberTex = createEmberSpriteTexture();
  track(emberTex);

  // Calibrated Three-Point + Steady Candle Studio Lighting (Zero irregular flicker)
  const hemiLight = new THREE.HemisphereLight(0x4b4252, 0x221012, 0.62);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffe4c4, 1.65);
  keyLight.position.set(3.2, 4.9, 2.8);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 16;
  const d = 3.5;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xd96b38, 1.18);
  rimLight.position.set(-3.5, 2.8, -3.8);
  scene.add(rimLight);

  const candleLight = new THREE.PointLight(0xffaa52, 1.45, 6.5, 1.8);
  candleLight.position.set(-0.92, 0.44, -0.52);
  scene.add(candleLight);

  // Shared PBR Materials
  const matTravertine = track(
    new THREE.MeshStandardMaterial({
      map: travertine.map,
      roughnessMap: travertine.roughnessMap,
      roughness: 0.72,
      metalness: 0.06,
    }),
  );

  const matBrass = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe2ac48,
      metalness: 0.92,
      roughness: 0.22,
      anisotropy: 0.75,
      clearcoat: 0.3,
    }),
  );

  const matCopper = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xc97442,
      metalness: 0.92,
      roughness: 0.24,
      anisotropy: 0.8,
      clearcoat: 0.35,
    }),
  );

  const matCastIron = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a191d,
      roughness: 0.76,
      metalness: 0.32,
    }),
  );

  const matStoneware = track(
    new THREE.MeshStandardMaterial({
      color: 0x1d1c20,
      roughness: 0.68,
      metalness: 0.08,
    }),
  );

  const matWalnut = track(
    new THREE.MeshStandardMaterial({
      map: walnutMap,
      roughness: 0.65,
      metalness: 0.04,
    }),
  );

  const matCrystal = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      metalness: 0.0,
      roughness: 0.04,
      transmission: isSoftwareGl ? 0 : 0.9,
      transparent: true,
      opacity: isSoftwareGl ? 0.36 : 1.0,
      ior: 1.54,
      thickness: 0.45,
      clearcoat: 1.0,
      depthWrite: false,
    }),
  );

  const matMintDrink = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x2d7a47,
      roughness: 0.1,
      metalness: 0.0,
      clearcoat: 0.9,
      emissive: 0x0a2413,
      emissiveIntensity: 0.22,
    }),
  );

  const matContactShadow = track(
    new THREE.MeshBasicMaterial({
      map: shadowMapTex,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
    }),
  );

  const addContactShadow = (
    parent: THREE.Object3D,
    radius: number,
    x: number,
    y: number,
    z: number,
  ) => {
    const geo = track(new THREE.PlaneGeometry(radius * 2, radius * 2));
    const mesh = new THREE.Mesh(geo, matContactShadow);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    parent.add(mesh);
  };

  // Architectural Dining Pavilion & Honed Travertine Table
  const roomGroup = new THREE.Group();
  scene.add(roomGroup);

  const tableProfile = [
    new THREE.Vector2(0, -0.09),
    new THREE.Vector2(1.94, -0.09),
    new THREE.Vector2(2.0, -0.04),
    new THREE.Vector2(2.0, -0.005),
    new THREE.Vector2(1.96, 0),
    new THREE.Vector2(0, 0),
  ];
  const tableGeo = track(new THREE.LatheGeometry(tableProfile, 96));
  const tableMesh = new THREE.Mesh(tableGeo, matTravertine);
  tableMesh.receiveShadow = true;
  roomGroup.add(tableMesh);

  const pedGeo = track(new THREE.CylinderGeometry(0.46, 0.64, 1.4, 48));
  const pedMesh = new THREE.Mesh(pedGeo, matStoneware);
  pedMesh.position.y = -0.8;
  roomGroup.add(pedMesh);

  const inlayGeo = track(new THREE.RingGeometry(1.78, 1.815, 96));
  const matInlay = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2ac48,
      metalness: 0.9,
      roughness: 0.25,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const inlayMesh = new THREE.Mesh(inlayGeo, matInlay);
  inlayMesh.rotation.x = -Math.PI / 2;
  inlayMesh.position.y = 0.002;
  roomGroup.add(inlayMesh);

  const floorGeo = track(new THREE.CircleGeometry(18, 64));
  const matFloor = track(
    new THREE.MeshStandardMaterial({
      color: 0x0d090a,
      roughness: 0.88,
      metalness: 0.06,
    }),
  );
  const floorMesh = new THREE.Mesh(floorGeo, matFloor);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = -1.48;
  roomGroup.add(floorMesh);

  // Fluted Walnut Architectural Colonnade (InstancedMesh)
  const columnCount = 24;
  const colGeo = track(new THREE.CylinderGeometry(0.24, 0.26, 7.4, 24));
  const colInstances = new THREE.InstancedMesh(colGeo, matWalnut, columnCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < columnCount; i++) {
    const angle = (i / columnCount) * Math.PI * 2;
    const radius = 7.4 + (i % 2) * 0.45;
    dummy.position.set(Math.cos(angle) * radius, 2.0, Math.sin(angle) * radius);
    dummy.rotation.y = -angle;
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    colInstances.setMatrixAt(i, dummy.matrix);
  }
  colInstances.instanceMatrix.needsUpdate = true;
  colInstances.computeBoundingSphere();
  roomGroup.add(colInstances);

  // Subdued Cafeela crimson-stained architectural wall wash strips (zero glare)
  const sconceGeo = track(new THREE.BoxGeometry(0.05, 2.6, 0.05));
  const matSconce = track(
    new THREE.MeshStandardMaterial({
      color: 0x7a1c1c,
      emissive: 0x611313,
      emissiveIntensity: 0.52,
      roughness: 0.4,
    }),
  );
  const sconceCount = 12;
  const sconceInstances = new THREE.InstancedMesh(sconceGeo, matSconce, sconceCount);
  for (let i = 0; i < sconceCount; i++) {
    const angle = (i / sconceCount) * Math.PI * 2 + 0.15;
    const radius = 8.4;
    dummy.position.set(Math.cos(angle) * radius, 1.35, Math.sin(angle) * radius);
    dummy.rotation.y = -angle;
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    sconceInstances.setMatrixAt(i, dummy.matrix);
  }
  sconceInstances.instanceMatrix.needsUpdate = true;
  sconceInstances.computeBoundingSphere();
  roomGroup.add(sconceInstances);

  // Subtle slow-gliding architectural brass luminaire ring above
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 2.45, -0.4);
  scene.add(haloGroup);

  const ringOuter = new THREE.Mesh(
    track(new THREE.TorusGeometry(2.15, 0.012, 16, 120)),
    matBrass,
  );
  ringOuter.rotation.x = Math.PI / 2.25;
  haloGroup.add(ringOuter);

  // ---------------------------------------------------------------------------
  // Hero Interactive Cafeela Dish Centerpiece Root
  // ---------------------------------------------------------------------------
  const dishRoot = new THREE.Group();
  dishRoot.position.set(0.06, 0, 0.05);
  scene.add(dishRoot);
  addContactShadow(dishRoot, 0.74, 0, 0.004, 0);

  const chargerPts = [
    new THREE.Vector2(0, 0.004),
    new THREE.Vector2(0.44, 0.006),
    new THREE.Vector2(0.58, 0.032),
    new THREE.Vector2(0.61, 0.038),
    new THREE.Vector2(0.58, 0.022),
    new THREE.Vector2(0.42, 0.001),
    new THREE.Vector2(0, 0.001),
  ];
  const chargerMesh = new THREE.Mesh(
    track(new THREE.LatheGeometry(chargerPts, 84)),
    matBrass,
  );
  chargerMesh.castShadow = true;
  chargerMesh.receiveShadow = true;
  dishRoot.add(chargerMesh);

  const dishProxy = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.6, 0.6, 0.32, 16)),
    track(new THREE.MeshBasicMaterial({ visible: false })),
  );
  dishProxy.position.y = 0.16;
  dishProxy.layers.set(1);
  dishProxy.userData.partId = 'dish' satisfies InspectablePartId;
  dishRoot.add(dishProxy);

  // --- COURSE 1: Signature Hammered Copper White Karahi ---
  const karahiGroup = new THREE.Group();
  karahiGroup.position.y = 0.02;
  dishRoot.add(karahiGroup);

  const karahiProfile = [
    new THREE.Vector2(0, 0.004),
    new THREE.Vector2(0.18, 0.008),
    new THREE.Vector2(0.32, 0.062),
    new THREE.Vector2(0.39, 0.165),
    new THREE.Vector2(0.42, 0.195),
    new THREE.Vector2(0.405, 0.205),
    new THREE.Vector2(0.37, 0.165),
    new THREE.Vector2(0.3, 0.065),
    new THREE.Vector2(0.17, 0.016),
    new THREE.Vector2(0, 0.014),
  ];
  const karahiVessel = new THREE.Mesh(
    track(new THREE.LatheGeometry(karahiProfile, 84)),
    matCopper,
  );
  karahiVessel.castShadow = true;
  karahiVessel.receiveShadow = true;
  karahiGroup.add(karahiVessel);

  const handleCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.39, 0.18, -0.05),
    new THREE.Vector3(-0.46, 0.24, 0),
    new THREE.Vector3(-0.39, 0.18, 0.05),
  ]);
  const handleCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.39, 0.18, -0.05),
    new THREE.Vector3(0.46, 0.24, 0),
    new THREE.Vector3(0.39, 0.18, 0.05),
  ]);
  karahiGroup.add(
    new THREE.Mesh(track(new THREE.TubeGeometry(handleCurveL, 20, 0.012, 10, false)), matBrass),
  );
  karahiGroup.add(
    new THREE.Mesh(track(new THREE.TubeGeometry(handleCurveR, 20, 0.012, 10, false)), matBrass),
  );

  const matCreamGravy = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd9c29b,
      roughness: 0.2,
      metalness: 0.02,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
    }),
  );
  const gravyDisk = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.33, 0.27, 0.05, 48)),
    matCreamGravy,
  );
  gravyDisk.position.y = 0.115;
  karahiGroup.add(gravyDisk);

  const matMeatBoti = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x70432b,
      roughness: 0.36,
      clearcoat: 0.55,
    }),
  );
  const botiGeo = track(new THREE.DodecahedronGeometry(0.052, 1));
  const botiOffsets: Array<[number, number, number]> = [
    [0, 0.145, 0],
    [-0.11, 0.14, 0.08],
    [0.12, 0.142, 0.06],
    [-0.08, 0.138, -0.11],
    [0.09, 0.14, -0.09],
    [0.02, 0.155, 0.13],
  ];
  botiOffsets.forEach(([bx, by, bz], idx) => {
    const chunk = new THREE.Mesh(botiGeo, matMeatBoti);
    chunk.position.set(bx, by, bz);
    chunk.scale.set(1.15, 0.72, 0.95);
    chunk.rotation.set(idx * 0.4, idx * 0.8, 0);
    karahiGroup.add(chunk);
  });

  const matGinger = track(new THREE.MeshStandardMaterial({ color: 0xf0dc9c, roughness: 0.45 }));
  const matChili = track(new THREE.MeshStandardMaterial({ color: 0x2f7a2d, roughness: 0.38 }));
  const gingerGeo = track(new THREE.BoxGeometry(0.006, 0.006, 0.085));
  for (let i = 0; i < 10; i++) {
    const stick = new THREE.Mesh(gingerGeo, matGinger);
    stick.position.set((i - 4.5) * 0.015, 0.175 + (i % 3) * 0.005, ((i % 4) - 1.5) * 0.015);
    stick.rotation.set(0.25, i * 0.65, 0.15);
    karahiGroup.add(stick);
  }
  const chiliRingGeo = track(new THREE.TorusGeometry(0.016, 0.0045, 8, 18));
  [
    [-0.06, 0.165, 0.05],
    [0.07, 0.168, -0.03],
    [0.01, 0.166, -0.09],
  ].forEach(([cx, cy, cz], idx) => {
    const ring = new THREE.Mesh(chiliRingGeo, matChili);
    ring.position.set(cx, cy, cz);
    ring.rotation.set(Math.PI / 2 + idx * 0.1, idx * 0.4, 0);
    karahiGroup.add(ring);
  });

  // --- COURSE 2: Live Charcoal Sigri & Dumba BBQ Platter ---
  const bbqGroup = new THREE.Group();
  bbqGroup.position.y = 0.02;
  dishRoot.add(bbqGroup);

  const sigriShape = new THREE.Shape();
  sigriShape.moveTo(-0.34, -0.2);
  sigriShape.lineTo(0.34, -0.2);
  sigriShape.lineTo(0.34, 0.2);
  sigriShape.lineTo(-0.34, 0.2);
  sigriShape.closePath();

  const sigriBody = new THREE.Mesh(
    track(
      new THREE.ExtrudeGeometry(sigriShape, {
        depth: 0.09,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 3,
      }),
    ),
    matCastIron,
  );
  sigriBody.rotation.x = Math.PI / 2;
  sigriBody.position.y = 0.105;
  sigriBody.castShadow = true;
  bbqGroup.add(sigriBody);

  // Calibrated warm steady ember coal bed
  const matCoal = track(
    new THREE.MeshStandardMaterial({
      color: 0x26120c,
      emissive: 0xc93b12,
      emissiveIntensity: 0.85,
      roughness: 0.88,
    }),
  );
  const coalGeo = track(new THREE.DodecahedronGeometry(0.032, 0));
  const coalCount = 34;
  const coalInst = new THREE.InstancedMesh(coalGeo, matCoal, coalCount);
  for (let i = 0; i < coalCount; i++) {
    const cx = ((i % 9) - 4) * 0.068 + Math.sin(i * 2.1) * 0.015;
    const cz = (Math.floor(i / 9) - 1.5) * 0.085 + Math.cos(i * 1.7) * 0.015;
    dummy.position.set(cx, 0.115, cz);
    dummy.rotation.set(i * 0.5, i * 0.9, 0);
    dummy.scale.set(1.1, 0.68, 0.95);
    dummy.updateMatrix();
    coalInst.setMatrixAt(i, dummy.matrix);
  }
  coalInst.instanceMatrix.needsUpdate = true;
  coalInst.computeBoundingSphere();
  bbqGroup.add(coalInst);

  const matSeekh = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x7d361d,
      roughness: 0.36,
      clearcoat: 0.6,
    }),
  );
  const skewerGeo = track(new THREE.CylinderGeometry(0.004, 0.004, 0.76, 10));
  const kababGeo = track(new THREE.CylinderGeometry(0.028, 0.028, 0.36, 18));
  const botiCubeGeo = track(new THREE.DodecahedronGeometry(0.036, 1));

  [-0.1, 0.0, 0.1].forEach((sz, idx) => {
    const rod = new THREE.Mesh(skewerGeo, matBrass);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, 0.165, sz);
    bbqGroup.add(rod);

    if (idx === 1) {
      const kabab = new THREE.Mesh(kababGeo, matSeekh);
      kabab.rotation.z = Math.PI / 2;
      kabab.position.set(0, 0.165, sz);
      kabab.castShadow = true;
      bbqGroup.add(kabab);
    } else {
      for (let b = -2; b <= 2; b++) {
        const piece = new THREE.Mesh(botiCubeGeo, matMeatBoti);
        piece.position.set(b * 0.088, 0.165, sz);
        piece.rotation.set(b * 0.5, idx * 0.7, 0);
        piece.castShadow = true;
        bbqGroup.add(piece);
      }
    }
  });

  const chutneyBowlPts = [
    new THREE.Vector2(0, 0.003),
    new THREE.Vector2(0.06, 0.005),
    new THREE.Vector2(0.095, 0.065),
    new THREE.Vector2(0.088, 0.068),
    new THREE.Vector2(0.055, 0.012),
    new THREE.Vector2(0, 0.01),
  ];
  const chutneyBowl = new THREE.Mesh(
    track(new THREE.LatheGeometry(chutneyBowlPts, 36)),
    matStoneware,
  );
  chutneyBowl.position.set(0.32, 0.015, 0.25);
  bbqGroup.add(chutneyBowl);

  const chutneyFill = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.082, 0.06, 0.03, 32)),
    matMintDrink,
  );
  chutneyFill.position.set(0.32, 0.048, 0.25);
  bbqGroup.add(chutneyFill);

  // --- COURSE 3: Prime Beef Tarragon Steak Skillet ---
  const steakGroup = new THREE.Group();
  steakGroup.position.y = 0.02;
  dishRoot.add(steakGroup);

  const skilletPts = [
    new THREE.Vector2(0, 0.004),
    new THREE.Vector2(0.32, 0.008),
    new THREE.Vector2(0.38, 0.042),
    new THREE.Vector2(0.41, 0.056),
    new THREE.Vector2(0.39, 0.064),
    new THREE.Vector2(0.36, 0.042),
    new THREE.Vector2(0.31, 0.016),
    new THREE.Vector2(0, 0.015),
  ];
  const skillet = new THREE.Mesh(
    track(new THREE.LatheGeometry(skilletPts, 72)),
    matCastIron,
  );
  skillet.castShadow = true;
  skillet.receiveShadow = true;
  steakGroup.add(skillet);

  const steakShape = new THREE.Shape();
  steakShape.moveTo(-0.16, -0.09);
  steakShape.quadraticCurveTo(-0.19, 0.04, -0.06, 0.11);
  steakShape.quadraticCurveTo(0.14, 0.13, 0.18, 0.01);
  steakShape.quadraticCurveTo(0.15, -0.11, -0.02, -0.11);
  steakShape.closePath();

  const matSteak = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x3b1612,
      roughness: 0.32,
      clearcoat: 0.75,
      clearcoatRoughness: 0.14,
    }),
  );
  const steakMesh = new THREE.Mesh(
    track(
      new THREE.ExtrudeGeometry(steakShape, {
        depth: 0.062,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.012,
        bevelSegments: 4,
      }),
    ),
    matSteak,
  );
  steakMesh.rotation.x = Math.PI / 2;
  steakMesh.position.set(-0.02, 0.088, -0.02);
  steakMesh.castShadow = true;
  steakGroup.add(steakMesh);

  const tarragonSauce = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.105, 0.135, 0.018, 36)),
    matCreamGravy,
  );
  tarragonSauce.position.set(-0.01, 0.095, -0.01);
  steakGroup.add(tarragonSauce);

  const matPotato = track(
    new THREE.MeshStandardMaterial({ color: 0xc29855, roughness: 0.52 }),
  );
  const potatoGeo = track(new THREE.SphereGeometry(0.042, 18, 16));
  [
    [-0.19, 0.046, 0.11],
    [-0.12, 0.046, 0.18],
    [-0.22, 0.046, 0.02],
  ].forEach(([px, py, pz]) => {
    const pot = new THREE.Mesh(potatoGeo, matPotato);
    pot.scale.set(1.15, 0.72, 0.95);
    pot.position.set(px, py, pz);
    pot.castShadow = true;
    steakGroup.add(pot);
  });

  const aspGeo = track(new THREE.CylinderGeometry(0.008, 0.01, 0.24, 12));
  for (let i = 0; i < 4; i++) {
    const asp = new THREE.Mesh(aspGeo, matChili);
    asp.rotation.set(Math.PI / 2, 0, -0.45 + i * 0.06);
    asp.position.set(0.15 + i * 0.022, 0.035, 0.09);
    steakGroup.add(asp);
  }

  // Hammered Brass Cutlery beside plate
  const cutleryGroup = new THREE.Group();
  cutleryGroup.position.set(0.7, 0, 0.08);
  cutleryGroup.rotation.y = -0.14;
  dishRoot.add(cutleryGroup);

  const knifeRest = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.08, 0.018, 0.018)),
    matStoneware,
  );
  knifeRest.position.set(0, 0.009, -0.14);
  cutleryGroup.add(knifeRest);

  const knifeHandle = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.009, 0.011, 0.18, 16)),
    matBrass,
  );
  knifeHandle.rotation.x = Math.PI / 2;
  knifeHandle.position.set(0, 0.016, 0.06);
  cutleryGroup.add(knifeHandle);

  const blade = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.003, 0.024, 0.22)),
    matBrass,
  );
  blade.position.set(0, 0.022, -0.13);
  cutleryGroup.add(blade);

  // ---------------------------------------------------------------------------
  // Mint-Lime Chiller Tumbler & Hammered Brass Carafe
  // ---------------------------------------------------------------------------
  const drinkGroup = new THREE.Group();
  drinkGroup.position.set(-0.75, 0, -0.25);
  scene.add(drinkGroup);
  addContactShadow(drinkGroup, 0.26, 0, 0.004, 0);

  const tumblerPts = [
    new THREE.Vector2(0, 0.003),
    new THREE.Vector2(0.085, 0.006),
    new THREE.Vector2(0.11, 0.34),
    new THREE.Vector2(0.105, 0.34),
    new THREE.Vector2(0.08, 0.032),
    new THREE.Vector2(0, 0.03),
  ];
  const tumbler = new THREE.Mesh(
    track(new THREE.LatheGeometry(tumblerPts, 48)),
    matCrystal,
  );
  tumbler.renderOrder = 4;
  drinkGroup.add(tumbler);

  const liquidPts = [
    new THREE.Vector2(0, 0.032),
    new THREE.Vector2(0.078, 0.034),
    new THREE.Vector2(0.098, 0.25),
    new THREE.Vector2(0, 0.25),
  ];
  const mintLiquid = new THREE.Mesh(
    track(new THREE.LatheGeometry(liquidPts, 40)),
    matMintDrink,
  );
  mintLiquid.renderOrder = 2;
  drinkGroup.add(mintLiquid);

  const limeWheel = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.048, 0.048, 0.012, 24)),
    matChili,
  );
  limeWheel.position.set(0.1, 0.33, 0.02);
  limeWheel.rotation.set(0.35, 0, -0.55);
  drinkGroup.add(limeWheel);

  const carafePts = [
    new THREE.Vector2(0, 0.004),
    new THREE.Vector2(0.14, 0.008),
    new THREE.Vector2(0.19, 0.16),
    new THREE.Vector2(0.08, 0.34),
    new THREE.Vector2(0.062, 0.48),
    new THREE.Vector2(0.088, 0.54),
  ];
  const carafe = new THREE.Mesh(
    track(new THREE.LatheGeometry(carafePts, 48)),
    matBrass,
  );
  carafe.position.set(-0.42, 0, -0.32);
  carafe.castShadow = true;
  drinkGroup.add(carafe);

  const drinkProxy = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.28, 0.28, 0.6, 12)),
    track(new THREE.MeshBasicMaterial({ visible: false })),
  );
  drinkProxy.position.set(-0.15, 0.28, -0.15);
  drinkProxy.layers.set(1);
  drinkProxy.userData.partId = 'drink' satisfies InspectablePartId;
  drinkGroup.add(drinkProxy);

  // ---------------------------------------------------------------------------
  // Artisanal Brass Candle Lantern (Steady warm flame, zero jitter)
  // ---------------------------------------------------------------------------
  const candleGroup = new THREE.Group();
  candleGroup.position.set(-0.92, 0, -0.52);
  scene.add(candleGroup);
  addContactShadow(candleGroup, 0.18, 0, 0.004, 0);

  const candleBasePts = [
    new THREE.Vector2(0, 0.003),
    new THREE.Vector2(0.12, 0.005),
    new THREE.Vector2(0.13, 0.025),
    new THREE.Vector2(0.09, 0.042),
    new THREE.Vector2(0.09, 0.06),
    new THREE.Vector2(0, 0.06),
  ];
  const candleBase = new THREE.Mesh(
    track(new THREE.LatheGeometry(candleBasePts, 40)),
    matBrass,
  );
  candleBase.castShadow = true;
  candleGroup.add(candleBase);

  const waxMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.056, 0.058, 0.22, 24)),
    track(
      new THREE.MeshPhysicalMaterial({
        color: 0xf0e4ce,
        roughness: 0.62,
        sheen: 0.4,
        emissive: 0xff9238,
        emissiveIntensity: 0.12,
      }),
    ),
  );
  waxMesh.position.y = 0.16;
  candleGroup.add(waxMesh);

  const shieldMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.105, 0.105, 0.36, 32, 1, true)),
    track(
      new THREE.MeshPhysicalMaterial({
        color: 0xffe4be,
        roughness: 0.08,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
  );
  shieldMesh.position.y = 0.23;
  shieldMesh.renderOrder = 3;
  candleGroup.add(shieldMesh);

  const flameMesh = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.016, 0.066, 16)),
    track(new THREE.MeshBasicMaterial({ color: 0xffcf7a })),
  );
  flameMesh.position.y = 0.31;
  candleGroup.add(flameMesh);

  const candleProxy = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.14, 0.14, 0.45, 12)),
    track(new THREE.MeshBasicMaterial({ visible: false })),
  );
  candleProxy.position.y = 0.22;
  candleProxy.layers.set(1);
  candleProxy.userData.partId = 'candle' satisfies InspectablePartId;
  candleGroup.add(candleProxy);

  // Subtle calm warm dust motes (delicate, non-distracting)
  const particleCount = 48;
  const particlePositions = new Float32Array(particleCount * 3);
  const particleSpeeds = new Float32Array(particleCount);
  const particlePhases = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i++) {
    const r = 0.4 + Math.random() * 4.0;
    const a = Math.random() * Math.PI * 2;
    particlePositions[i * 3] = Math.cos(a) * r;
    particlePositions[i * 3 + 1] = Math.random() * 3.0;
    particlePositions[i * 3 + 2] = Math.sin(a) * r;
    particleSpeeds[i] = 0.035 + Math.random() * 0.045;
    particlePhases[i] = Math.random() * Math.PI * 2;
  }

  const particleGeo = track(new THREE.BufferGeometry());
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  const embers = new THREE.Points(
    particleGeo,
    track(
      new THREE.PointsMaterial({
        map: emberTex,
        size: 0.028,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
      }),
    ),
  );
  scene.add(embers);

  // Smoothly damped state variables
  let targetScroll = 0;
  let dampedScroll = 0;
  let activeCourse: DishCourseId = 'karahi';
  let activeMood: LightingMood = 'candlelight';
  let inspectMode = false;
  let reducedMotion = false;
  let targetPointerX = 0;
  let targetPointerY = 0;
  let dampedPointerX = 0;
  let dampedPointerY = 0;
  let hoveredPart: InspectablePartId = null;
  let targetDishRotation = 0.15;

  const courseGroups: Record<DishCourseId, THREE.Group> = {
    karahi: karahiGroup,
    bbq: bbqGroup,
    steak: steakGroup,
  };

  const courseScale: Record<DishCourseId, number> = {
    karahi: 1,
    bbq: 0.001,
    steak: 0.001,
  };
  bbqGroup.visible = false;
  steakGroup.visible = false;

  const raycaster = new THREE.Raycaster();
  raycaster.layers.set(1);
  const interactiveProxies = [dishProxy, drinkProxy, candleProxy];
  let lastMoveCast = 0;

  const updateRayMouse = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    targetPointerX = _rayMouse.x;
    targetPointerY = _rayMouse.y;
  };

  const onPointerMove = (e: PointerEvent) => {
    updateRayMouse(e);
    const now = performance.now();
    if (now - lastMoveCast < 50) return;
    lastMoveCast = now;

    raycaster.setFromCamera(_rayMouse, camera);
    const hits = raycaster.intersectObjects(interactiveProxies, false);
    const hitPart = (hits[0]?.object.userData.partId as InspectablePartId) ?? null;
    if (hitPart !== hoveredPart) {
      hoveredPart = hitPart;
      renderer.domElement.style.cursor = hitPart ? 'pointer' : inspectMode ? 'grab' : 'default';
      callbacks.onHoverPart?.(hitPart);
    }
  };

  const onPointerClick = (e: PointerEvent) => {
    updateRayMouse(e);
    raycaster.setFromCamera(_rayMouse, camera);
    const hits = raycaster.intersectObjects(interactiveProxies, false);
    const hitPart = (hits[0]?.object.userData.partId as InspectablePartId) ?? null;
    if (hitPart) {
      targetDishRotation += Math.PI * 0.65;
      callbacks.onClickPart?.(hitPart);
    }
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  renderer.domElement.addEventListener('click', onPointerClick);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    callbacks.onContextStatus?.(true);
  };
  const onContextRestored = () => {
    callbacks.onContextStatus?.(false);
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

  const handleResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer?.setSize(w, h);
    bloomPass?.resolution.set(w, h);
  };
  window.addEventListener('resize', handleResize);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  const clock = new THREE.Clock();
  let frameId = 0;
  let disposed = false;

  function afterDraw(cb: () => void) {
    if (disposed) return;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick() {
    if (disposed) return;
    const rawDelta = clock.getDelta();
    const delta = Math.min(rawDelta, 0.05);
    const elapsed = clock.getElapsedTime();

    // Steady, gentle organic candle breath (no erratic flicker)
    if (!reducedMotion) {
      const gentleBreath = 1 + Math.sin(elapsed * 1.4) * 0.018;
      const targetCandle = MOOD_PRESETS[activeMood].candleIntensity * gentleBreath;
      candleLight.intensity = THREE.MathUtils.damp(candleLight.intensity, targetCandle, 6, delta);
      flameMesh.scale.set(
        1,
        0.97 + Math.sin(elapsed * 2.1) * 0.04,
        1,
      );
      flameMesh.rotation.z = Math.sin(elapsed * 1.6) * 0.025;

      haloGroup.rotation.y += delta * 0.035;

      const posAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        let py = posAttr.getY(i) + particleSpeeds[i] * delta;
        const px = posAttr.getX(i) + Math.sin(elapsed * 0.35 + particlePhases[i]) * 0.0008;
        if (py > 3.0) py = 0.05;
        posAttr.setXY(i, px, py);
      }
      posAttr.needsUpdate = true;
    }

    const preset = MOOD_PRESETS[activeMood];
    _colorScratch.setHex(preset.keyColor);
    keyLight.color.lerp(_colorScratch, 1 - Math.exp(-3.5 * delta));
    keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, preset.keyIntensity, 3.5, delta);

    _colorScratch.setHex(preset.hemiSky);
    hemiLight.color.lerp(_colorScratch, 1 - Math.exp(-3.5 * delta));
    _colorScratch.setHex(preset.hemiGround);
    hemiLight.groundColor.lerp(_colorScratch, 1 - Math.exp(-3.5 * delta));
    hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, preset.hemiIntensity, 3.5, delta);

    _colorScratch.setHex(preset.rimColor);
    rimLight.color.lerp(_colorScratch, 1 - Math.exp(-3.5 * delta));
    rimLight.intensity = THREE.MathUtils.damp(rimLight.intensity, preset.rimIntensity, 3.5, delta);

    _colorScratch.setHex(preset.fogColor);
    (scene.background as THREE.Color).lerp(_colorScratch, 1 - Math.exp(-3.5 * delta));
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.lerp(_colorScratch, 1 - Math.exp(-3.5 * delta));
    }
    renderer.toneMappingExposure = THREE.MathUtils.damp(
      renderer.toneMappingExposure,
      preset.exposure,
      3.5,
      delta,
    );

    // Smooth cross-fade elevation when switching dishes, with grounded resting pose
    (['karahi', 'bbq', 'steak'] as DishCourseId[]).forEach((id) => {
      const targetScale = id === activeCourse ? 1 : 0.001;
      const next = THREE.MathUtils.damp(courseScale[id], targetScale, 7.5, delta);
      courseScale[id] = next;
      const grp = courseGroups[id];
      grp.visible = next > 0.02;
      grp.scale.setScalar(next);
      grp.position.y = 0.02 + (1 - next) * 0.09;
    });

    // Smooth turntable glide to target angle on interaction (not endless toy spinning)
    dishRoot.rotation.y = THREE.MathUtils.damp(dishRoot.rotation.y, targetDishRotation, 4.5, delta);

    // Smoothly damp scroll & pointer before sampling continuous spline
    dampedScroll = THREE.MathUtils.damp(dampedScroll, targetScroll, 4.2, delta);
    dampedPointerX = THREE.MathUtils.damp(dampedPointerX, targetPointerX, 3.8, delta);
    dampedPointerY = THREE.MathUtils.damp(dampedPointerY, targetPointerY, 3.8, delta);

    if (inspectMode) {
      controls.update();
    } else {
      const t = THREE.MathUtils.clamp(dampedScroll, 0, 1);
      CAMERA_POS_SPLINE.getPointAt(t, _camGoalPos);
      CAMERA_LOOK_SPLINE.getPointAt(t, _camGoalLook);

      if (!reducedMotion) {
        _camGoalPos.x += dampedPointerX * 0.16;
        _camGoalPos.y += dampedPointerY * 0.08 + Math.sin(elapsed * 0.55) * 0.012;
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 6.0, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 6.0, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 6.0, delta);

      _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _camGoalLook.x, 6.0, delta);
      _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _camGoalLook.y, 6.0, delta);
      _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _camGoalLook.z, 6.0, delta);
      camera.lookAt(_currentLook);
    }

    if (composer && !isSoftwareGl) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  tick();

  return {
    setScrollProgress(progress: number) {
      targetScroll = THREE.MathUtils.clamp(progress, 0, 1);
    },
    setActiveCourse(courseId: DishCourseId) {
      if (activeCourse !== courseId) {
        activeCourse = courseId;
        targetDishRotation += Math.PI * 0.5;
      }
    },
    setLightingMood(mood: LightingMood) {
      activeMood = mood;
    },
    setInspectMode(enabled: boolean) {
      inspectMode = enabled;
      controls.enabled = enabled;
      if (enabled) {
        controls.target.set(0, 0.2, 0);
        renderer.domElement.style.cursor = 'grab';
      } else {
        renderer.domElement.style.cursor = 'default';
      }
    },
    setReducedMotion(reduced: boolean) {
      reducedMotion = reduced;
    },
    focusPart(part: InspectablePartId) {
      if (!part) return;
      targetDishRotation += Math.PI * 0.5;
      if (inspectMode) {
        if (part === 'dish') controls.target.set(0.06, 0.16, 0.05);
        if (part === 'drink') controls.target.set(-0.75, 0.28, -0.25);
        if (part === 'candle') controls.target.set(-0.92, 0.24, -0.52);
      }
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('click', onPointerClick);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();

      disposables.forEach((dItem) => dItem.dispose());
      envRenderTarget.dispose();
      composer?.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
