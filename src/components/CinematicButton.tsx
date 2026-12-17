import React, { useEffect, useRef } from 'react';
import { restaurantAudio } from '../audio/ambientAudio';

interface CinematicButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export function CinematicButton({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  onClick,
  onMouseEnter,
  onMouseMove,
  onMouseLeave,
  ...rest
}: CinematicButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const glintRef = useRef<HTMLSpanElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    onMouseMove?.(e);
    const el = btnRef.current;
    const glint = glintRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const cx = nx - 0.5;
    const cy = ny - 0.5;

    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      el.style.transform = `perspective(900px) translate3d(${(cx * 5).toFixed(2)}px, ${(cy * 3.5).toFixed(2)}px, 0) rotateX(${(-cy * 10).toFixed(2)}deg) rotateY(${(cx * 12).toFixed(2)}deg) scale3d(1.018, 1.018, 1)`;
      if (glint) {
        glint.style.opacity = '1';
        glint.style.background = `radial-gradient(circle 95px at ${(nx * 100).toFixed(1)}% ${(ny * 100).toFixed(1)}%, rgba(255,255,255,0.26), transparent 72%)`;
      }
    });
  };

  const handleMouseEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
    restaurantAudio.playHoverChime();
    onMouseEnter?.(e);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = btnRef.current;
    const glint = glintRef.current;
    cancelAnimationFrame(rafRef.current);
    if (el) {
      el.style.transform =
        'perspective(900px) translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    }
    if (glint) {
      glint.style.opacity = '0';
    }
    onMouseLeave?.(e);
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    restaurantAudio.playClickResonance();
    onClick?.(e);
  };

  const sizeClasses =
    size === 'sm'
      ? 'px-4 py-2 text-xs'
      : size === 'lg'
        ? 'px-7 py-3.5 text-sm'
        : 'px-5 py-2.5 text-sm';

  const variantClasses =
    variant === 'primary'
      ? 'bg-gradient-to-b from-[#DF332B] to-[#AC1B1E] text-[#FAF6F0] font-semibold border border-[#F59E7A]/45 shadow-[0_12px_28px_-8px_rgba(214,40,40,0.48),inset_0_1px_0_rgba(255,236,208,0.38)] hover:from-[#EB423A] hover:to-[#BF2024]'
      : variant === 'secondary'
        ? 'glass-panel text-[#FAF6F0] font-medium hover:border-[#E6B34B]/60'
        : 'bg-white/[0.04] text-[#FAF6F0] font-medium border border-[#E6B34B]/30 hover:border-[#D62828] hover:text-[#F6D58E]';

  return (
    <button
      ref={btnRef}
      type={rest.type ?? 'button'}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      className={`group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-lg whitespace-nowrap shrink-0 cursor-pointer will-change-transform transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6B34B] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed ${sizeClasses} ${variantClasses} ${className}`}
      {...rest}
    >
      <span
        ref={glintRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200"
      />

      <span
        aria-hidden="true"
        className="cinematic-btn-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent"
      />

      <span className="relative z-10 inline-flex items-center gap-2 whitespace-nowrap">
        {children}
      </span>
    </button>
  );
}
