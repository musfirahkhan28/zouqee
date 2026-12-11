import { useState } from 'react';

interface ProductMediaProps {
  imageUrl: string;
  name: string;
  className?: string;
}

export function ProductMedia({ imageUrl, name, className = '' }: ProductMediaProps) {
  const [failed, setFailed] = useState(false);

  if (imageUrl === 'atelier:midnight-kurta' || imageUrl === 'atelier:mist-shalwar') {
    const isMidnight = imageUrl === 'atelier:midnight-kurta';
    return (
      <div
        className={`relative flex flex-col items-center justify-between overflow-hidden select-none p-6 ${
          isMidnight ? 'bg-[#141416] text-zinc-100' : 'bg-[#EEF2F6] text-zinc-900'
        } ${className}`}
        aria-label={name}
      >
        <div className="w-full flex items-center justify-between text-[11px] uppercase tracking-[0.14em] opacity-70">
          <span>Zouqee Atelier</span>
          <span>{isMidnight ? 'Egyptian Cotton' : 'Fine Cambric'}</span>
        </div>

        <svg
          viewBox="0 0 180 230"
          className="w-40 h-52 my-auto"
          fill="none"
          aria-hidden="true"
        >
          {isMidnight ? (
            <>
              {/* Tailored band-collar kurta silhouette */}
              <path
                d="M62 28 L76 20 Q90 25 104 20 L118 28 L152 46 L142 128 L124 124 L122 204 L58 204 L56 124 L38 128 L28 46 Z"
                fill="#1F1F24"
                stroke="#3F3F46"
                strokeWidth="1.5"
              />
              <path
                d="M76 20 Q90 32 104 20"
                stroke="#71717A"
                strokeWidth="1.5"
              />
              <line x1="90" y1="26" x2="90" y2="96" stroke="#52525B" strokeWidth="1.5" />
              <circle cx="90" cy="44" r="1.5" fill="#A1A1AA" />
              <circle cx="90" cy="60" r="1.5" fill="#A1A1AA" />
              <circle cx="90" cy="76" r="1.5" fill="#A1A1AA" />
              <line x1="57" y1="168" x2="123" y2="168" stroke="#27272A" strokeWidth="1" strokeDasharray="3 3" />
            </>
          ) : (
            <>
              {/* Mist-blue casual shalwar kameez silhouette */}
              <path
                d="M62 26 L75 18 L90 24 L105 18 L118 26 L150 44 L140 120 L124 116 L122 182 L58 182 L56 116 L40 120 L30 44 Z"
                fill="#DCE6F0"
                stroke="#94A3B8"
                strokeWidth="1.5"
              />
              <path
                d="M75 18 L90 30 L105 18"
                stroke="#64748B"
                strokeWidth="1.5"
              />
              <line x1="90" y1="28" x2="90" y2="86" stroke="#64748B" strokeWidth="1.5" />
              <path
                d="M64 182 L60 214 L84 214 L90 190 L96 214 L120 214 L116 182"
                fill="#CBD8E6"
                stroke="#94A3B8"
                strokeWidth="1.5"
              />
            </>
          )}
        </svg>

        <div className="w-full flex items-center justify-between border-t border-current/15 pt-3 text-xs">
          <span className="font-medium truncate pr-2">{name}</span>
          <span className="font-mono text-[11px] opacity-70 shrink-0">S · M · L · XL</span>
        </div>
      </div>
    );
  }

  if (failed || !imageUrl) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-zinc-100 text-zinc-700 p-6 text-center ${className}`}
      >
        <div className="text-xs uppercase tracking-[0.14em] text-zinc-500 mb-2">Zouqee</div>
        <div className="font-display text-base font-medium text-zinc-900">{name}</div>
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover object-top ${className}`}
    />
  );
}
