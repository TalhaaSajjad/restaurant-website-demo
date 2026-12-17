export function CafeelaEmblem({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="cafeela-crest-grad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E6392F" />
          <stop offset="100%" stopColor="#9E161B" />
        </linearGradient>
        <linearGradient id="cafeela-gold-grad" x1="12" y1="8" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F6D58E" />
          <stop offset="100%" stopColor="#D69C3A" />
        </linearGradient>
      </defs>
      {/* Rounded diamond-shield inspired by Cafeela hospitality signage */}
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="10"
        fill="url(#cafeela-crest-grad)"
        stroke="url(#cafeela-gold-grad)"
        strokeWidth="1.4"
      />
      {/* Stylized culinary dome / flame & arch crest */}
      <path
        d="M20 9.5C15.8 13.6 13.6 17.3 13.6 21.1C13.6 24.8 16.4 27.6 20 27.6C23.6 27.6 26.4 24.8 26.4 21.1C26.4 17.3 24.2 13.6 20 9.5Z"
        stroke="url(#cafeela-gold-grad)"
        strokeWidth="1.8"
        fill="rgba(11, 8, 9, 0.25)"
      />
      <path
        d="M20 15.2C18.3 17.3 17.4 19.1 17.4 20.9C17.4 22.5 18.6 23.7 20 23.7C21.4 23.7 22.6 22.5 22.6 20.9C22.6 19.1 21.7 17.3 20 15.2Z"
        fill="url(#cafeela-gold-grad)"
      />
      <path
        d="M11 30.2H29"
        stroke="url(#cafeela-gold-grad)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
