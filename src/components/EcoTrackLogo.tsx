interface EcoTrackLogoProps {
  className?: string;
  size?: number;
  showWordmark?: boolean;
}

export function EcoTrackLogo({ className = '', size = 28, showWordmark = true }: EcoTrackLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Circular sustainability orbit */}
        <path
          d="M18 3C26.284 3 33 9.716 33 18C33 26.284 26.284 33 18 33C11.79 33 6.463 29.225 4.187 23.84"
          stroke="#15803D"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M4.187 12.16C5.53 8.99 7.89 6.36 10.89 4.74"
          stroke="#10B981"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Leaf silhouette */}
        <path
          d="M11 23.5C11 15.8 16.8 10.5 24.5 10.5C24.5 18.2 19.2 24 11.5 24L11 23.5Z"
          fill="#15803D"
        />
        {/* Central vein */}
        <path
          d="M12.2 22.8C15.5 19.2 19.2 15.6 22.9 12.1"
          stroke="#A3E635"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <span className="font-display font-bold tracking-tight text-slate-900 dark:text-white text-lg">
          EcoTrack
        </span>
      )}
    </span>
  );
}
