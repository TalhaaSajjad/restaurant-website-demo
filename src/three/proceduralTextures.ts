import * as THREE from 'three';

function createCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

/**
 * Procedural honed dark travertine texture with subtle mineral veins.
 * Color texture uses SRGBColorSpace and max anisotropy for crisp grazing angles.
 */
export function createTravertineTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [colorCanvas, cCtx] = createCanvas(size);
  const [roughCanvas, rCtx] = createCanvas(size);

  // Base dark mineral slate
  cCtx.fillStyle = '#18161a';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#888888';
  rCtx.fillRect(0, 0, size, size);

  // Subtle horizontal travertine mineral strata
  for (let i = 0; i < 65; i++) {
    const y = (i / 65) * size;
    const h = 2 + (i % 5) * 2.5;
    const shade = 20 + ((i * 19) % 16);
    cCtx.fillStyle = `rgba(${shade + 4}, ${shade + 1}, ${shade}, 0.32)`;
    cCtx.fillRect(0, y, size, h);

    const rShade = 115 + ((i * 23) % 55);
    rCtx.fillStyle = `rgba(${rShade}, ${rShade}, ${rShade}, 0.35)`;
    rCtx.fillRect(0, y, size, h);
  }

  // Fine mineral flecks and warm quartz veins
  for (let i = 0; i < 380; i++) {
    const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * size;
    const y = (Math.cos(i * 78.233) * 0.5 + 0.5) * size;
    const w = 4 + (i % 24);
    const isWarm = i % 11 === 0;
    cCtx.fillStyle = isWarm
      ? 'rgba(176, 138, 82, 0.08)'
      : 'rgba(255, 248, 236, 0.03)';
    cCtx.fillRect(x, y, w, 1.5);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap };
}

/**
 * Procedural fluted walnut wood texture for architectural restaurant columns.
 */
export function createWalnutTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = createCanvas(size);

  ctx.fillStyle = '#241812';
  ctx.fillRect(0, 0, size, size);

  const flutes = 24;
  const fluteW = size / flutes;
  for (let i = 0; i < flutes; i++) {
    const x = i * fluteW;
    const grad = ctx.createLinearGradient(x, 0, x + fluteW, 0);
    grad.addColorStop(0, '#140d09');
    grad.addColorStop(0.3, '#2d1e16');
    grad.addColorStop(0.55, '#3b281d');
    grad.addColorStop(1, '#140d09');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, fluteW, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

/**
 * Procedural radial contact shadow texture so tabletop objects ground cleanly.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = createCanvas(size);
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Procedural soft glowing ember particle texture.
 */
export function createEmberSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const [canvas, ctx] = createCanvas(size);
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    1,
    size / 2,
    size / 2,
    size / 2,
  );
  grad.addColorStop(0, 'rgba(255, 240, 200, 1)');
  grad.addColorStop(0.35, 'rgba(232, 175, 86, 0.72)');
  grad.addColorStop(1, 'rgba(212, 130, 48, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
