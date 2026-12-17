import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  Compass,
  Flame,
  Heart,
  MapPin,
  Minus,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { restaurantAudio } from './audio/ambientAudio';
import { CafeelaEmblem } from './components/CafeelaLogo';
import { CinemaDock } from './components/CinemaDock';
import { CinematicButton } from './components/CinematicButton';
import {
  OrderCartDrawer,
  type CartItem,
  type WishlistItem,
} from './components/OrderCartDrawer';
import { ReservationModal } from './components/ReservationModal';
import { TiltCard } from './components/TiltCard';
import { TopBar } from './components/TopBar';
import {
  CAFEELA_INFO,
  CAFEELA_INTERIOR_IMAGE,
  CAFEELA_MENU,
  MENU_CATEGORIES,
  SEATING_ZONES,
  SUNDAY_BREAKFAST,
  type DishCourseId,
  type LightingMood,
  type MenuCategory,
  type SeatingZone,
} from './data/restaurantData';
import { useReveal } from './hooks/useReveal';
import {
  createRestaurantScene,
  type InspectablePartId,
  type RestaurantSceneController,
} from './three/restaurantScene';

function ResilientImage({
  src,
  alt,
  title,
  className = '',
}: {
  src: string;
  alt: string;
  title: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#231416] via-[#150E10] to-[#0B0809] p-6 text-center ${className}`}
      >
        <UtensilsCrossed className="h-7 w-7 text-[#E6B34B] mb-2" />
        <span className="font-display text-lg text-[#FAF6F0]">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

function RevealBlock({
  children,
  className = '',
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const { ref, visible } = useReveal();
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`reveal-base ${visible ? 'reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

const LIVE_STAGE_ITEMS: Array<{
  id: DishCourseId;
  title: string;
  note: string;
  price: string;
}> = [
  {
    id: 'karahi',
    title: 'White Mutton Karahi',
    note: 'Hammered copper vessel · Ginger & chili',
    price: 'PKR 2,850',
  },
  {
    id: 'bbq',
    title: 'Dumba Namkeen BBQ Sigri',
    note: 'Live charcoal · Ribs & seekh kabab',
    price: 'PKR 3,650',
  },
  {
    id: 'steak',
    title: 'Prime Beef Tarragon Steak',
    note: 'Cast-iron skillet · French tarragon sauce',
    price: 'PKR 2,250',
  },
];

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const sceneControllerRef = useRef<RestaurantSceneController | null>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const [activeCourse, setActiveCourse] = useState<DishCourseId>('karahi');
  const [selectedMenuFilter, setSelectedMenuFilter] = useState<MenuCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showWishlistOnly, setShowWishlistOnly] = useState<boolean>(false);

  const [lightingMood, setLightingMood] = useState<LightingMood>('candlelight');
  const [inspectMode, setInspectMode] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);
  const [hoveredPart, setHoveredPart] = useState<InspectablePartId>(null);
  const [contextLost, setContextLost] = useState<boolean>(false);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [cartOpen, setCartOpen] = useState<boolean>(false);

  const [reservationOpen, setReservationOpen] = useState<boolean>(false);
  const [reservationZone, setReservationZone] = useState<SeatingZone['id']>('shahbaz');

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const controller = createRestaurantScene(mountEl, {
      onHoverPart: (part) => setHoveredPart(part),
      onClickPart: (part) => {
        if (part === 'dish') {
          setActiveCourse((prev) => {
            const order: DishCourseId[] = ['karahi', 'bbq', 'steak'];
            const next = order[(order.indexOf(prev) + 1) % order.length];
            controller.setActiveCourse(next);
            return next;
          });
        }
        restaurantAudio.playClickResonance();
      },
      onContextStatus: (lost) => setContextLost(lost),
    });

    sceneControllerRef.current = controller;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    controller.setReducedMotion(mediaQuery.matches);
    const onMotionChange = (e: MediaQueryListEvent) => {
      controller.setReducedMotion(e.matches);
    };
    mediaQuery.addEventListener('change', onMotionChange);

    const onScroll = () => {
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1,
      );
      const ratio = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
      controller.setScrollProgress(ratio);
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'h' && !e.metaKey && !e.ctrlKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          setDockCollapsed((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKeyDown);
      mediaQuery.removeEventListener('change', onMotionChange);
      controller.dispose();
      sceneControllerRef.current = null;
      restaurantAudio.dispose();
    };
  }, []);

  const handleSelectCourse = (courseId: DishCourseId) => {
    setActiveCourse(courseId);
    sceneControllerRef.current?.setActiveCourse(courseId);
    restaurantAudio.playHoverChime();
  };

  const handleSelectMood = (mood: LightingMood) => {
    setLightingMood(mood);
    sceneControllerRef.current?.setLightingMood(mood);
    restaurantAudio.playHoverChime();
  };

  const handleToggleInspect = () => {
    setInspectMode((prev) => {
      const next = !prev;
      sceneControllerRef.current?.setInspectMode(next);
      return next;
    });
  };

  const handleToggleAudio = () => {
    setAudioEnabled((prev) => {
      const next = !prev;
      restaurantAudio.setEnabled(next);
      if (next) restaurantAudio.playClickResonance();
      return next;
    });
  };

  const openReservation = (zone: SeatingZone['id'] = 'shahbaz') => {
    setReservationZone(zone);
    setReservationOpen(true);
  };

  // Cart & Wishlist Actions
  const addToCart = (item: { id: string; title: string; pricePkr: number; note?: string }) => {
    restaurantAudio.playClickResonance();
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        return prev.map((c) =>
          c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c,
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const updateCartQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0),
    );
  };

  const removeCartItem = (id: string) => {
    setCart((prev) => prev.filter((c) => c.id !== id));
  };

  const toggleWishlist = (item: WishlistItem) => {
    restaurantAudio.playHoverChime();
    setWishlist((prev) => {
      if (prev.some((w) => w.id === item.id)) {
        return prev.filter((w) => w.id !== item.id);
      }
      return [...prev, item];
    });
  };

  const cartTotalCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const visibleMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CAFEELA_MENU.filter((dish) => {
      if (selectedMenuFilter !== 'all' && dish.category !== selectedMenuFilter) {
        return false;
      }
      if (showWishlistOnly && !wishlist.some((w) => w.id === dish.id)) {
        return false;
      }
      if (q) {
        const hay = `${dish.title} ${dish.subtitle} ${dish.description} ${dish.tagNote}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [selectedMenuFilter, searchQuery, showWishlistOnly, wishlist]);

  return (
    <div className="relative min-h-screen bg-[#0B0809] text-[#FAF6F0]">
      {/* Fixed Full-Viewport 3D WebGL Stage */}
      <div
        ref={canvasMountRef}
        aria-label="Interactive 3D Cafeela DHA table featuring Copper Karahi, Charcoal BBQ Sigri, and Tarragon Steak"
        className={`fixed inset-0 z-0 transition-opacity duration-500 ${
          inspectMode ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      />

      {contextLost && (
        <div className="fixed inset-0 z-0 bg-gradient-to-br from-[#1E1113] via-[#0B0809] to-[#1A100D]" />
      )}

      <div
        aria-hidden="true"
        className={`fixed inset-0 z-10 pointer-events-none transition-opacity duration-300 ${
          inspectMode ? 'opacity-0' : 'opacity-100'
        }`}
        style={{
          background:
            'linear-gradient(90deg, rgba(11,8,9,0.90) 0%, rgba(15,10,11,0.56) 48%, rgba(11,8,9,0.22) 100%)',
        }}
      />

      <TopBar
        onOpenCart={() => setCartOpen(true)}
        cartCount={cartTotalCount}
        inspectMode={inspectMode}
        onExitInspect={() => {
          setInspectMode(false);
          sceneControllerRef.current?.setInspectMode(false);
        }}
        progressBarRef={progressBarRef}
      />

      {inspectMode && (
        <div className="glass-panel fixed top-20 left-1/2 z-30 -translate-x-1/2 flex items-center gap-3 rounded-lg px-4 py-2 text-xs text-[#F6D58E]">
          <Compass className="h-4 w-4 shrink-0 text-[#D62828]" />
          <span className="whitespace-nowrap">
            Drag to orbit 360° · Scroll to zoom · Click the platter to switch Karahi, BBQ &amp; Steak
          </span>
        </div>
      )}

      <main
        className={`relative z-20 transition-opacity duration-300 ${
          inspectMode ? 'opacity-0 pointer-events-none select-none' : 'opacity-100'
        }`}
      >
        {/* ACT I: HERO & RESPONSIVE GLASS DASHBOARD */}
        <section
          id="experience"
          className="mx-auto flex min-h-screen max-w-[1320px] flex-col justify-center px-4 sm:px-6 pt-28 pb-20"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-center gap-3">
                <CafeelaEmblem className="h-9 w-9 shrink-0" />
                <div>
                  <p className="text-xs font-semibold tracking-wider text-[#E6B34B]">
                    Cafeela DHA Phase-6 · Official Brand Edition
                  </p>
                  <p className="text-xs text-[#C2B7AE]">{CAFEELA_INFO.address}</p>
                </div>
              </div>

              <h1
                className="headline-balance font-display font-semibold tracking-tight text-[#FAF6F0]"
                style={{ fontSize: 'clamp(2.5rem, 5vw, 4.4rem)', lineHeight: 1.04 }}
              >
                Signature Karahi, Charcoal BBQ &amp; Steaks in Motion
              </h1>

              <p className="text-editorial-body max-w-xl text-base text-[#D1C7BE]">
                Order online for fast DHA delivery or takeaway pickup, or reserve your family table
                at Cafeela DHA—featuring copper-pot White Karahi, Dumba Namkeen Boti, Fantastic 4
                Pizza Deals, Prime Beef Tarragon Steak, and Sunday Breakfast.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <CinematicButton
                  size="lg"
                  variant="primary"
                  onClick={() => {
                    document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <span>Order Online</span>
                  <ArrowUpRight className="h-4 w-4" />
                </CinematicButton>

                <CinematicButton
                  size="lg"
                  variant="secondary"
                  onClick={() => openReservation('shahbaz')}
                >
                  <span>Reserve a Table</span>
                </CinematicButton>

                <CinematicButton
                  size="lg"
                  variant="outline"
                  onClick={handleToggleInspect}
                >
                  <Compass className="h-4 w-4 text-[#E6B34B]" />
                  <span>360° 3D View</span>
                </CinematicButton>
              </div>
            </div>

            {/* Smoked-Espresso Glass Dining & Delivery Dashboard Card */}
            <div className="lg:col-span-5">
              <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <p className="text-xs font-medium text-[#E6B34B]">
                      Live 3D Stage &amp; Quick Order
                    </p>
                    <h2 className="mt-0.5 font-display text-2xl font-semibold text-[#FAF6F0]">
                      DHA Shahbaz Signatures
                    </h2>
                  </div>
                  <span className="font-mono tabular-nums text-xs text-[#B4A99F]">
                    Min Rs. {CAFEELA_INFO.minOrderPkr}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {LIVE_STAGE_ITEMS.map((dish) => {
                    const selected = activeCourse === dish.id;
                    return (
                      <button
                        key={dish.id}
                        type="button"
                        onClick={() => handleSelectCourse(dish.id)}
                        className={`w-full text-left rounded-xl border p-3.5 transition-all duration-200 cursor-pointer flex items-center justify-between gap-3 ${
                          selected
                            ? 'border-[#D62828]/80 bg-[#D62828]/14 shadow-[inset_0_1px_0_rgba(246,213,142,0.22)]'
                            : 'border-white/10 bg-white/[0.03] hover:border-[#E6B34B]/40 hover:bg-white/[0.05]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#FAF6F0] truncate">
                            {dish.title}
                          </p>
                          <p className="mt-0.5 text-xs text-[#A69B92] truncate">
                            {dish.note}
                          </p>
                        </div>
                        <span
                          className={`font-mono tabular-nums text-xs font-medium shrink-0 ${
                            selected ? 'text-[#F6D58E]' : 'text-[#D1C7BE]'
                          }`}
                        >
                          {dish.price}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-white/10 pt-4 text-xs">
                  <div className="space-y-1">
                    <span className="flex items-center gap-1.5 text-[#A69B92]">
                      <Clock className="h-3.5 w-3.5 text-[#D62828]" />
                      Timing
                    </span>
                    <p className="font-mono tabular-nums font-medium text-[#FAF6F0]">
                      11:30 – 23:45
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="flex items-center gap-1.5 text-[#A69B92]">
                      <Phone className="h-3.5 w-3.5 text-[#D62828]" />
                      Delivery UAN
                    </span>
                    <p className="font-mono tabular-nums font-medium text-[#FAF6F0]">
                      021-111-112-999
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="flex items-center gap-1.5 text-[#A69B92]">
                      <MapPin className="h-3.5 w-3.5 text-[#D62828]" />
                      Outlet
                    </span>
                    <p className="font-medium text-[#FAF6F0] truncate">
                      44-C Shahbaz, DHA
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ACT II: SEARCHABLE ONLINE ORDERING MENU, DEALS & CART */}
        <section
          id="menu"
          className="mx-auto max-w-[1320px] px-4 sm:px-6 py-24 border-t border-white/10"
        >
          <RevealBlock className="space-y-6 mb-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-xl space-y-3">
                <p className="text-xs font-medium text-[#E6B34B]">
                  Online Ordering &amp; 3D Preview · DHA Delivery &amp; Takeaway
                </p>
                <h2 className="headline-balance font-display text-4xl md:text-5xl font-semibold text-[#FAF6F0]">
                  Full Cafeela DHA Menu &amp; Deals
                </h2>
              </div>

              {/* Search Input & Wishlist Filter */}
              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <label className="relative flex-1 sm:w-72">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A69B92]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search karahi, pizza, steak, deals..."
                    aria-label="Search Cafeela menu items"
                    className="w-full rounded-lg border border-white/15 bg-[#150E10]/90 pl-10 pr-4 py-2.5 text-sm text-[#FAF6F0] placeholder:text-[#70645E] focus:border-[#D62828] focus:outline-none"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setShowWishlistOnly((w) => !w)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showWishlistOnly
                      ? 'border-[#D62828] bg-[#D62828]/20 text-[#F6D58E]'
                      : 'border-white/15 bg-[#150E10]/90 text-[#D1C7BE] hover:border-[#E6B34B]/50'
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${showWishlistOnly ? 'fill-[#D62828] text-[#D62828]' : ''}`} />
                  <span>Saved ({wishlist.length})</span>
                </button>
              </div>
            </div>

            {/* Category Tabs mirroring dha.cafeela.pk */}
            <div
              role="tablist"
              aria-label="Cafeela menu categories"
              className="glass-panel-subtle flex flex-wrap items-center gap-1 rounded-xl p-1.5"
            >
              {MENU_CATEGORIES.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedMenuFilter === tab.id}
                  onClick={() => {
                    setSelectedMenuFilter(tab.id);
                    if (tab.id === 'karahi' || tab.id === 'specials') {
                      handleSelectCourse('karahi');
                    } else if (tab.id === 'bbq' || tab.id === 'pizza' || tab.id === 'hightea') {
                      handleSelectCourse('bbq');
                    } else if (tab.id === 'steak' || tab.id === 'chinese') {
                      handleSelectCourse('steak');
                    }
                  }}
                  className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedMenuFilter === tab.id
                      ? 'bg-[#D62828] text-[#FAF6F0]'
                      : 'text-[#C2B7AE] hover:text-[#FAF6F0]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </RevealBlock>

          {visibleMenu.length === 0 ? (
            <div className="glass-panel rounded-xl p-12 text-center space-y-3">
              <p className="font-display text-2xl text-[#FAF6F0]">No matching dishes found</p>
              <p className="text-xs text-[#A69B92]">
                Try clearing your search or switching back to All Menu.
              </p>
              <div className="pt-2">
                <CinematicButton
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedMenuFilter('all');
                    setShowWishlistOnly(false);
                  }}
                >
                  Reset Filters
                </CinematicButton>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleMenu.map((item, idx) => {
                const isLive3D = activeCourse === item.sculptureId;
                const cartEntry = cart.find((c) => c.id === item.id);
                const isSaved = wishlist.some((w) => w.id === item.id);

                return (
                  <RevealBlock key={item.id} delayMs={Math.min(idx * 40, 200)}>
                    <TiltCard
                      active={isLive3D}
                      onClick={() => handleSelectCourse(item.sculptureId)}
                      className="flex h-full flex-col"
                    >
                      {item.image ? (
                        <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-white/10">
                          <ResilientImage
                            src={item.image}
                            alt={item.imageAlt ?? item.title}
                            title={item.title}
                            className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#140D0F] via-transparent to-transparent"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-6 py-4">
                          <span className="font-mono tabular-nums text-xs text-[#E6B34B]">
                            {item.itemNumber} · {item.isDeal ? 'Combo Deal' : 'Menu Item'}
                          </span>
                          <span className="text-xs text-[#A69B92]">{item.tagNote}</span>
                        </div>
                      )}

                      <div className="flex flex-1 flex-col justify-between p-6 space-y-5">
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-3 text-xs text-[#A69B92]">
                            <span className="font-mono tabular-nums">
                              {item.itemNumber} · {item.tagNote}
                            </span>
                            <span className="font-mono tabular-nums font-medium text-[#FAF6F0]">
                              PKR {item.pricePkr.toLocaleString()}
                            </span>
                          </div>

                          <h3 className="font-display text-2xl font-semibold text-[#FAF6F0]">
                            {item.title}
                          </h3>

                          <p className="text-xs font-medium text-[#E6B34B]">
                            {item.subtitle}
                          </p>

                          <p className="text-editorial-body text-sm text-[#C2B7AE]">
                            {item.description}
                          </p>
                        </div>

                        <div className="space-y-3 border-t border-white/10 pt-4">
                          <div className="flex items-center justify-between gap-2 text-xs text-[#A69B92]">
                            <span className="truncate">{item.servingNote}</span>
                            <span className="inline-flex items-center gap-1 font-medium text-[#E6B34B] whitespace-nowrap shrink-0">
                              <Sparkles className="h-3.5 w-3.5 text-[#D62828]" />
                              <span>{isLive3D ? 'Active 3D' : '3D'}</span>
                            </span>
                          </div>

                          {/* Functional Add to Cart + Wishlist Controls */}
                          <div
                            className="flex items-center justify-between gap-2.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {cartEntry ? (
                              <div className="flex flex-1 items-center justify-between rounded-lg border border-[#D62828]/70 bg-[#D62828]/18 px-3 py-1.5">
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(item.id, -1)}
                                  aria-label={`Remove one ${item.title}`}
                                  className="rounded p-1 text-[#FAF6F0] hover:text-[#F6D58E] cursor-pointer"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="font-mono tabular-nums text-xs font-semibold text-[#FAF6F0]">
                                  {cartEntry.quantity} in cart
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(item.id, 1)}
                                  aria-label={`Add one more ${item.title}`}
                                  className="rounded p-1 text-[#FAF6F0] hover:text-[#F6D58E] cursor-pointer"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : (
                              <CinematicButton
                                size="sm"
                                variant="primary"
                                className="flex-1"
                                onClick={() =>
                                  addToCart({
                                    id: item.id,
                                    title: item.title,
                                    pricePkr: item.pricePkr,
                                  })
                                }
                              >
                                <ShoppingBag className="h-3.5 w-3.5" />
                                <span>Add to Cart</span>
                              </CinematicButton>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                toggleWishlist({
                                  id: item.id,
                                  title: item.title,
                                  pricePkr: item.pricePkr,
                                })
                              }
                              aria-label={
                                isSaved
                                  ? `Remove ${item.title} from wishlist`
                                  : `Save ${item.title} to wishlist`
                              }
                              className={`rounded-lg border p-2 transition-colors cursor-pointer ${
                                isSaved
                                  ? 'border-[#D62828]/80 bg-[#D62828]/18 text-[#E03A32]'
                                  : 'border-white/15 bg-white/[0.04] text-[#C2B7AE] hover:border-[#E6B34B]/50 hover:text-[#FAF6F0]'
                              }`}
                            >
                              <Heart className={`h-4 w-4 ${isSaved ? 'fill-[#D62828]' : ''}`} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </TiltCard>
                  </RevealBlock>
                );
              })}
            </div>
          )}
        </section>

        {/* ACT III: SUNDAY BREAKFAST & CAFEELA DHA DINING HALL */}
        <section
          id="breakfast"
          className="mx-auto max-w-[1320px] px-4 sm:px-6 py-24 border-t border-white/10"
        >
          <RevealBlock className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="glass-panel lg:col-span-6 flex flex-col justify-between space-y-8 rounded-xl p-6 md:p-8">
              <div className="space-y-4">
                <p className="text-xs font-medium text-[#E6B34B]">
                  Every Sunday · 8:00 AM – 1:00 PM · DHA Phase-6
                </p>
                <h2 className="headline-balance font-display text-4xl font-semibold text-[#FAF6F0]">
                  Sunday Morning Breakfast &amp; Halwa Puri
                </h2>
                <p className="text-editorial-body text-sm md:text-base text-[#C2B7AE]">
                  Order Cafeela’s Sunday breakfast favorites straight to your DHA doorstep or dine in
                  with family—featuring Anda Ghotala, Pakistani Cheese Omelet, Anda Channa, and
                  Desi Ghee Gajar Ka Halwa.
                </p>
              </div>

              <div className="divide-y divide-white/10 border-y border-white/10">
                {SUNDAY_BREAKFAST.map((item) => {
                  const inCart = cart.find((c) => c.id === item.id);
                  return (
                    <div
                      key={item.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-[#FAF6F0]">{item.title}</p>
                        <p className="text-xs text-[#A69B92]">{item.description}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono tabular-nums text-sm font-medium text-[#E6B34B]">
                          PKR {item.pricePkr.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            addToCart({
                              id: item.id,
                              title: item.title,
                              pricePkr: item.pricePkr,
                            })
                          }
                          className="rounded-lg border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-[#FAF6F0] hover:border-[#D62828] hover:bg-[#D62828]/20 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {inCart ? `Added (${inCart.quantity})` : '+ Add'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <CinematicButton
                  variant="secondary"
                  onClick={() => {
                    setInspectMode(true);
                    sceneControllerRef.current?.setInspectMode(true);
                    sceneControllerRef.current?.focusPart('dish');
                  }}
                >
                  <Flame className="h-4 w-4 text-[#D62828]" />
                  <span>Inspect Live 3D Platter</span>
                </CinematicButton>
                <CinematicButton variant="primary" onClick={() => setCartOpen(true)}>
                  <ShoppingBag className="h-4 w-4" />
                  <span>View Order Cart ({cartTotalCount})</span>
                </CinematicButton>
              </div>
            </div>

            <div className="lg:col-span-6 relative overflow-hidden rounded-xl border border-[#E6B34B]/18 min-h-[380px]">
              <ResilientImage
                src={CAFEELA_INTERIOR_IMAGE}
                alt="Cafeela DHA Karachi dining interior with warm brass lanterns and copper open kitchen"
                title="Cafeela DHA Phase-6 Dining Room"
                className="h-full w-full lg:h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0809]/92 via-black/25 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-6 md:p-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#E6B34B]">
                    44-C, Street 10, Shahbaz Commercial · Phase-6, DHA
                  </p>
                  <p className="mt-1 font-display text-2xl font-semibold text-[#FAF6F0]">
                    Dine-In, Takeaway &amp; DHA Delivery
                  </p>
                </div>
                <CinematicButton
                  size="sm"
                  variant="primary"
                  onClick={() => openReservation('terrace')}
                >
                  <span>Book Grill Pass</span>
                  <ArrowDownRight className="h-4 w-4" />
                </CinematicButton>
              </div>
            </div>
          </RevealBlock>
        </section>

        {/* ACT IV: RESERVATIONS & FOOTER */}
        <section
          id="reservations"
          className="mx-auto max-w-[1320px] px-4 sm:px-6 py-24 border-t border-white/10 pb-36"
        >
          <RevealBlock className="max-w-2xl space-y-3 mb-12">
            <p className="text-xs font-medium text-[#E6B34B]">
              Dine-In Reservations · {CAFEELA_INFO.phones}
            </p>
            <h2 className="headline-balance font-display text-4xl md:text-5xl font-semibold text-[#FAF6F0]">
              Reserve Your Table at Cafeela DHA
            </h2>
            <p className="text-editorial-body text-base text-[#C2B7AE]">
              Choose your dining area for family dinners, corporate lunches, or weekend dawat
              gatherings at 44-C, Street 10, Shahbaz Commercial.
            </p>
          </RevealBlock>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SEATING_ZONES.map((zone, idx) => (
              <RevealBlock key={zone.id} delayMs={idx * 70}>
                <TiltCard className="p-6 md:p-7 flex h-full flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-[#A69B92]">
                      <span>{zone.capacity}</span>
                      <span className="text-[#E6B34B]">{zone.minSpendNote}</span>
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[#FAF6F0]">
                      {zone.name}
                    </h3>
                    <p className="text-editorial-body text-sm text-[#C2B7AE]">
                      {zone.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-5 border-t border-white/10">
                    <CinematicButton
                      variant={zone.id === 'shahbaz' ? 'primary' : 'secondary'}
                      className="w-full"
                      onClick={() => openReservation(zone.id)}
                    >
                      Book {zone.name.split(' ')[0]} Area
                    </CinematicButton>
                  </div>
                </TiltCard>
              </RevealBlock>
            ))}
          </div>

          <footer className="mt-24 border-t border-white/10 pt-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-xs text-[#A69B92]">
            <div className="flex items-start gap-3">
              <CafeelaEmblem className="h-8 w-8 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-display text-lg font-semibold text-[#FAF6F0]">
                  {CAFEELA_INFO.brand} — {CAFEELA_INFO.branch}
                </p>
                <p>
                  {CAFEELA_INFO.address} · UAN: {CAFEELA_INFO.phones}
                </p>
                <p>
                  {CAFEELA_INFO.hours} · Minimum Delivery Order: PKR {CAFEELA_INFO.minOrderPkr}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <a href="#experience" className="hover:text-[#FAF6F0] transition-colors">
                Home
              </a>
              <a href="#menu" className="hover:text-[#FAF6F0] transition-colors">
                Order Menu
              </a>
              <a href="#breakfast" className="hover:text-[#FAF6F0] transition-colors">
                Sunday Breakfast
              </a>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="hover:text-[#FAF6F0] transition-colors cursor-pointer"
              >
                Order Tracker
              </button>
              <button
                type="button"
                onClick={() => openReservation('shahbaz')}
                className="text-[#E6B34B] hover:text-[#F6D58E] transition-colors cursor-pointer"
              >
                Reservations
              </button>
            </div>
          </footer>
        </section>
      </main>

      <CinemaDock
        collapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((p) => !p)}
        inspectMode={inspectMode}
        onToggleInspectMode={handleToggleInspect}
        activeCourse={activeCourse}
        onSelectCourse={handleSelectCourse}
        lightingMood={lightingMood}
        onSelectMood={handleSelectMood}
        audioEnabled={audioEnabled}
        onToggleAudio={handleToggleAudio}
        hoveredPart={hoveredPart}
      />

      <OrderCartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onClearCart={() => setCart([])}
        wishlist={wishlist}
        onMoveWishlistToCart={(wItem) => {
          addToCart(wItem);
        }}
        onRemoveWishlist={(id) =>
          setWishlist((prev) => prev.filter((w) => w.id !== id))
        }
      />

      <ReservationModal
        open={reservationOpen}
        initialZone={reservationZone}
        onClose={() => setReservationOpen(false)}
      />
    </div>
  );
}
