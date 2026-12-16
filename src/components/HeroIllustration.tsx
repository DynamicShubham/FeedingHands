import React from "react";

/**
 * Original editorial vector illustration for Feeding Hand's surplus-food rescue
 * & in-person QR pickup counter (no delivery/scooter/price elements).
 */
export function HeroIllustration() {
  return (
    <svg
      viewBox="0 0 460 360"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Illustration of surplus meals packed at a community canteen counter with QR pickup pass"
      className="h-auto w-full max-w-[440px] select-none"
    >
      {/* Faint geometric skyline lines echoing reference depth */}
      <g opacity="0.35" stroke="#FFFFFF" strokeWidth="1.5">
        <rect x="48" y="64" width="76" height="190" rx="6" />
        <rect x="138" y="34" width="96" height="220" rx="6" />
        <rect x="252" y="78" width="82" height="176" rx="6" />
        <rect x="348" y="48" width="70" height="206" rx="6" />
        <path d="M24 274 H436" strokeWidth="2" />
      </g>

      {/* Soft clouds */}
      <path
        d="M84 56c0-9 8-16 18-16 7 0 13 4 16 10 3-2 6-3 10-3 9 0 16 6 16 14H84v-5Z"
        fill="#FFFFFF"
        fillOpacity="0.65"
      />
      <path
        d="M352 94c0-7 7-13 15-13 6 0 11 3 13 8 2-1 5-2 8-2 7 0 13 5 13 11h-49v-4Z"
        fill="#FFFFFF"
        fillOpacity="0.65"
      />

      {/* Decorative organic foliage backdrop */}
      <ellipse cx="115" cy="256" rx="64" ry="34" fill="#1E1B4B" fillOpacity="0.22" />
      <path
        d="M52 268c0-38 26-72 60-72 22 0 40 16 46 38 14-8 34 2 34 34H52Z"
        fill="#312E81"
        fillOpacity="0.45"
      />

      {/* Claymorphic Community Canteen Table / Counter */}
      <rect x="76" y="236" width="308" height="38" rx="18" fill="#FFFFFF" />
      <rect x="76" y="256" width="308" height="18" rx="9" fill="#E0E7FF" />
      <rect x="108" y="274" width="20" height="44" rx="10" fill="#3B1AF5" />
      <rect x="332" y="274" width="20" height="44" rx="10" fill="#3B1AF5" />

      {/* Stacked Clay Meal Boxes (Surplus Thali Packs) */}
      <g>
        <rect x="116" y="182" width="112" height="54" rx="16" fill="#FFFFFF" />
        <rect x="116" y="216" width="112" height="20" rx="10" fill="#DBEAFE" />
        <rect x="128" y="138" width="94" height="46" rx="14" fill="#8CE62E" />
        <rect x="138" y="148" width="74" height="12" rx="6" fill="#BEF264" />
        {/* Warm ribbon/seal */}
        <rect x="164" y="138" width="16" height="98" rx="6" fill="#3B1AF5" />
      </g>

      {/* Fresh Bowl & Sustainability Leaf */}
      <g>
        <path
          d="M242 196h88c0 24-18 40-44 40s-44-16-44-40Z"
          fill="#FF3D7F"
        />
        <ellipse cx="286" cy="196" rx="44" ry="10" fill="#FF77A8" />
        <circle cx="272" cy="186" r="10" fill="#8CE62E" />
        <circle cx="294" cy="184" r="12" fill="#FACC15" />
        <path
          d="M286 172c0-18 14-32 30-32 0 18-12 32-30 32Z"
          fill="#16A34A"
        />
      </g>

      {/* Floating Clay QR Pickup Pass */}
      <g>
        <rect x="284" y="70" width="108" height="112" rx="22" fill="#FFFFFF" />
        <rect x="300" y="86" width="76" height="62" rx="12" fill="#EEF2FF" />
        {/* Stylized QR pattern */}
        <rect x="308" y="94" width="18" height="18" rx="4" fill="#3B1AF5" />
        <rect x="350" y="94" width="18" height="18" rx="4" fill="#3B1AF5" />
        <rect x="308" y="122" width="18" height="18" rx="4" fill="#3B1AF5" />
        <rect x="332" y="98" width="10" height="10" rx="2" fill="#141B29" />
        <rect x="332" y="114" width="12" height="12" rx="2" fill="#141B29" />
        <rect x="350" y="118" width="16" height="16" rx="3" fill="#16A34A" />
        <rect x="304" y="158" width="68" height="10" rx="5" fill="#16A34A" />
      </g>
    </svg>
  );
}
