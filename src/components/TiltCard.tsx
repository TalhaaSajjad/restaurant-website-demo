import React, { useEffect, useRef } from 'react';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  active?: boolean;
}

export function TiltCard({ children, className = '', onClick, active = false }: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    const sheen = sheenRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;

    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      el.style.transform = `perspective(1200px) rotateX(${(-(ny - 0.5) * 4.5).toFixed(2)}deg) rotateY(${((nx - 0.5) * 5).toFixed(2)}deg) translate3d(0, -3px, 0)`;
      if (sheen) {
        sheen.style.opacity = '1';
        sheen.style.background = `radial-gradient(circle 260px at ${(nx * 100).toFixed(1)}% ${(ny * 100).toFixed(1)}%, rgba(214,40,40,0.16), transparent 72%)`;
      }
    });
  };

  const handleLeave = () => {
    const el = cardRef.current;
    const sheen = sheenRef.current;
    cancelAnimationFrame(rafRef.current);
    if (el) {
      el.style.transform =
        'perspective(1200px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)';
    }
    if (sheen) {
      sheen.style.opacity = '0';
    }
  };

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`glass-panel relative overflow-hidden rounded-xl will-change-transform transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        active
          ? 'border-[#D62828]/80 shadow-[0_24px_60px_-14px_rgba(214,40,40,0.28),inset_0_1px_0_rgba(246,213,142,0.3)]'
          : 'hover:border-[#E6B34B]/40'
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      <div
        ref={sheenRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300"
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
