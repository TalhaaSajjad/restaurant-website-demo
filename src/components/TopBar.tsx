import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { CafeelaEmblem } from './CafeelaLogo';
import { CinematicButton } from './CinematicButton';

interface TopBarProps {
  onOpenCart: () => void;
  cartCount: number;
  inspectMode: boolean;
  onExitInspect: () => void;
  progressBarRef: React.RefObject<HTMLDivElement | null>;
}

export function TopBar({
  onOpenCart,
  cartCount,
  inspectMode,
  onExitInspect,
  progressBarRef,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = () => {
    setMobileMenuOpen(false);
    if (inspectMode) {
      onExitInspect();
    }
  };

  return (
    <header className="fixed top-0 inset-x-0 z-40 border-b border-[#E6B34B]/18 bg-[#0E090B]/92 shadow-[0_12px_36px_-10px_rgba(0,0,0,0.85)]">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 md:gap-8 px-4 sm:px-6 py-3">
        {/* Zone 1: Single brand wordmark with Cafeela emblem */}
        <a
          href="#experience"
          onClick={handleNavClick}
          className="inline-flex items-center gap-2.5 font-display text-2xl font-bold tracking-wide text-[#FAF6F0] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#E6B34B]"
        >
          <CafeelaEmblem className="h-7 w-7 shrink-0" />
          <span className="bg-gradient-to-r from-[#FAF6F0] via-[#F6D58E] to-[#E6B34B] bg-clip-text text-transparent">
            Cafeela
          </span>
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-[#D1C7BE]"
        >
          <a
            href="#experience"
            onClick={handleNavClick}
            className="group relative py-1 hover:text-[#FAF6F0] transition-colors whitespace-nowrap shrink-0"
          >
            Home
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[1.5px] origin-left scale-x-0 bg-[#D62828] transition-transform duration-200 group-hover:scale-x-100"
            />
          </a>
          <a
            href="#menu"
            onClick={handleNavClick}
            className="group relative py-1 hover:text-[#FAF6F0] transition-colors whitespace-nowrap shrink-0"
          >
            Order Menu
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[1.5px] origin-left scale-x-0 bg-[#D62828] transition-transform duration-200 group-hover:scale-x-100"
            />
          </a>
          <a
            href="#breakfast"
            onClick={handleNavClick}
            className="group relative py-1 hover:text-[#FAF6F0] transition-colors whitespace-nowrap shrink-0"
          >
            Breakfast
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[1.5px] origin-left scale-x-0 bg-[#D62828] transition-transform duration-200 group-hover:scale-x-100"
            />
          </a>
          <a
            href="#reservations"
            onClick={handleNavClick}
            className="group relative py-1 hover:text-[#FAF6F0] transition-colors whitespace-nowrap shrink-0"
          >
            Reservations
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[1.5px] origin-left scale-x-0 bg-[#D62828] transition-transform duration-200 group-hover:scale-x-100"
            />
          </a>
        </nav>

        {/* Zone 3: 1 primary action (Order Cart) */}
        <div className="flex items-center gap-2 shrink-0">
          <CinematicButton size="sm" variant="primary" onClick={onOpenCart}>
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="font-mono tabular-nums">
              {cartCount > 0 ? `Cart (${cartCount})` : 'Order Cart'}
            </span>
          </CinematicButton>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center rounded-lg border border-[#E6B34B]/25 bg-white/[0.04] p-2 text-[#FAF6F0] hover:border-[#D62828]/60 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile"
          className="md:hidden border-t border-white/10 bg-[#140D0F]/96 px-4 py-3 flex flex-col gap-1"
        >
          {[
            { href: '#experience', label: 'Home' },
            { href: '#menu', label: 'Order Menu' },
            { href: '#breakfast', label: 'Sunday Breakfast' },
            { href: '#reservations', label: 'Reservations' },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={handleNavClick}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#D6CDC5] hover:bg-white/[0.05] hover:text-[#FAF6F0] transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>
      )}

      <div
        ref={progressBarRef}
        aria-hidden="true"
        className="h-[2px] w-full origin-left bg-gradient-to-r from-[#D62828] via-[#F25C3B] to-[#E6B34B] will-change-transform"
        style={{ transform: 'scaleX(0)' }}
      />
    </header>
  );
}
