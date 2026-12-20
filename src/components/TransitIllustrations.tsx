import React from 'react';

interface IconProps {
  className?: string;
}

/**
 * Shaded isometric 3D white city bus matching the Home & Past Tickets cards.
 */
export const Bus3DIcon: React.FC<IconProps> = ({ className = 'w-16 h-12' }) => (
  <svg viewBox="0 0 120 90" className={className} fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="busTop" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#e5e7eb" />
      </linearGradient>
      <linearGradient id="busSide" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#f3f4f6" />
        <stop offset="100%" stopColor="#d1d5db" />
      </linearGradient>
      <linearGradient id="busFront" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#f9fafb" />
        <stop offset="100%" stopColor="#dfe3e8" />
      </linearGradient>
      <radialGradient id="busShadow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#0f172a" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
      </radialGradient>
    </defs>
    {/* Soft ground shadow */}
    <ellipse cx="60" cy="76" rx="48" ry="11" fill="url(#busShadow)" />
    {/* Roof */}
    <path d="M16 32 L68 12 L106 26 L56 48 Z" fill="url(#busTop)" stroke="#e2e8f0" strokeWidth="0.6" />
    {/* AC unit on roof */}
    <path d="M40 28 L60 20 L74 25 L54 34 Z" fill="#e5e7eb" />
    {/* Left side body */}
    <path d="M16 32 L56 48 L56 71 L16 54 Z" fill="url(#busSide)" />
    {/* Front face */}
    <path d="M56 48 L106 26 L106 50 L56 71 Z" fill="url(#busFront)" />
    {/* Subtle bottom trim */}
    <path d="M16 50 L56 67 L106 46 L106 50 L56 71 L16 54 Z" fill="#cbd5e1" opacity="0.65" />
    {/* Side windows */}
    <path d="M21 37 L29 40.5 L29 51 L21 47.5 Z" fill="#1e293b" />
    <path d="M32 41.8 L41 45.5 L41 56 L32 52.3 Z" fill="#1e293b" />
    <path d="M44 46.8 L52 50 L52 60.5 L44 57.3 Z" fill="#1e293b" />
    {/* Window glass sheen */}
    <path d="M22.5 38.5 L25.5 39.8 L24 47.5 L22 46.5 Z" fill="#475569" opacity="0.6" />
    <path d="M33.5 43.2 L36.5 44.4 L35 52 L33 51 Z" fill="#475569" opacity="0.6" />
    {/* Front windshield */}
    <path d="M62 49 L99 33 L99 45 L62 61 Z" fill="#0f172a" />
    <path d="M66 49 L81 42.5 L77 53 L64 58.5 Z" fill="#334155" opacity="0.55" />
    {/* Front grille & headlights */}
    <path d="M62 64 L70 60.5 L70 63 L62 66.5 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.5" />
    <path d="M92 51 L99 48 L99 50.5 L92 53.5 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.5" />
    <path d="M75 60 L87 55 L87 57.5 L75 62.5 Z" fill="#334155" />
    {/* Side mirror */}
    <path d="M56 50 L52 51 L52 56 L55 55 Z" fill="#334155" />
    {/* Wheels */}
    <ellipse cx="29" cy="60" rx="5.5" ry="6.5" fill="#111827" transform="rotate(-12 29 60)" />
    <ellipse cx="29.5" cy="60" rx="2.4" ry="2.9" fill="#94a3b8" transform="rotate(-12 29.5 60)" />
    <ellipse cx="47" cy="67.5" rx="5.5" ry="6.5" fill="#111827" transform="rotate(-12 47 67.5)" />
    <ellipse cx="47.5" cy="67.5" rx="2.4" ry="2.9" fill="#94a3b8" transform="rotate(-12 47.5 67.5)" />
    <ellipse cx="89" cy="57.5" rx="5" ry="6" fill="#111827" transform="rotate(-12 89 57.5)" />
    <ellipse cx="89.5" cy="57.5" rx="2" ry="2.4" fill="#94a3b8" transform="rotate(-12 89.5 57.5)" />
  </svg>
);

/**
 * Sleek isometric 3D white Metro train front car.
 */
export const Metro3DIcon: React.FC<IconProps> = ({ className = 'w-16 h-12' }) => (
  <svg viewBox="0 0 120 90" className={className} fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="metroRoof" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#e2e8f0" />
      </linearGradient>
      <linearGradient id="metroBody" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#f8fafc" />
        <stop offset="100%" stopColor="#cbd5e1" />
      </linearGradient>
      <radialGradient id="metroShadow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#0f172a" stopOpacity="0.2" />
        <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
      </radialGradient>
    </defs>
    {/* Track lines */}
    <path d="M52 74 L108 54" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M62 80 L114 60" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
    {/* Shadow */}
    <ellipse cx="56" cy="70" rx="46" ry="9" fill="url(#metroShadow)" />
    {/* Pantograph on roof */}
    <path d="M35 28 L46 18 L57 22 M40 24 L52 14" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="36" y1="15" x2="58" y2="11" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
    {/* Body shell */}
    <path d="M12 38 L52 24 C66 20 82 28 96 42 L100 50 L60 66 L12 52 Z" fill="url(#metroRoof)" />
    {/* Side wall */}
    <path d="M12 38 L60 52 L60 68 L12 54 Z" fill="url(#metroBody)" />
    {/* Windows on side */}
    <path d="M18 41 L30 44.5 L30 51 L18 47.5 Z" fill="#1e293b" />
    <path d="M34 45.8 L45 49 L45 55.5 L34 52.3 Z" fill="#1e293b" />
    <path d="M49 50 L56 52 L56 58.5 L49 56.5 Z" fill="#1e293b" />
    {/* Sleek aerodynamic nose & panoramic cockpit glass */}
    <path d="M60 52 C74 44 86 38 97 44 L100 52 L60 68 Z" fill="#e5e7eb" />
    <path d="M62 49 C74 40 84 34 94 37 L96 44 C85 43 74 48 63 55 Z" fill="#0f172a" />
    <path d="M66 48 C74 42 82 38 89 39 L84 44 C78 44 72 47 67 51 Z" fill="#475569" opacity="0.6" />
    {/* Headlights */}
    <path d="M68 60 L77 56" stroke="#f8fafc" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M88 52 L95 49" stroke="#f8fafc" strokeWidth="2.4" strokeLinecap="round" />
    {/* Accent stripe */}
    <path d="M12 51 L60 65 L98 50" stroke="#94a3b8" strokeWidth="1.2" opacity="0.8" />
  </svg>
);

/**
 * White isometric suburban Train car.
 */
export const Train3DIcon: React.FC<IconProps> = ({ className = 'w-16 h-12' }) => (
  <svg viewBox="0 0 120 90" className={className} fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="trainTop" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#e2e8f0" />
      </linearGradient>
      <linearGradient id="trainSide" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#f3f4f6" />
        <stop offset="100%" stopColor="#cbd5e1" />
      </linearGradient>
      <radialGradient id="trainShadow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#0f172a" stopOpacity="0.2" />
        <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
      </radialGradient>
    </defs>
    {/* Overhead wire bar */}
    <path d="M36 22 L48 11 L58 17" stroke="#94a3b8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="36" y1="12" x2="60" y2="8" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
    {/* Rail track */}
    <path d="M10 60 L78 82" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
    {/* Shadow */}
    <ellipse cx="60" cy="74" rx="48" ry="10" fill="url(#trainShadow)" />
    {/* Roof */}
    <path d="M12 31 L56 16 L104 33 L62 50 Z" fill="url(#trainTop)" stroke="#e2e8f0" strokeWidth="0.6" />
    {/* Side */}
    <path d="M12 31 L62 50 L62 72 L12 52 Z" fill="url(#trainSide)" />
    {/* Front */}
    <path d="M62 50 L104 33 L104 56 L62 72 Z" fill="#f1f5f9" />
    {/* Windows on side */}
    <path d="M18 37 L27 40.5 L27 51 L18 47.5 Z" fill="#1e293b" />
    <path d="M31 42 L41 46 L41 56 L31 52 Z" fill="#1e293b" />
    <path d="M45 47.5 L55 51 L55 61 L45 57.5 Z" fill="#1e293b" />
    {/* Front windshield */}
    <path d="M69 51 L83 45.5 L83 56 L69 61.5 Z" fill="#0f172a" />
    <path d="M86 44.3 L98 39.5 L98 50 L86 54.8 Z" fill="#0f172a" />
    {/* Lower dark trim */}
    <path d="M12 50 L62 70 L104 54 L104 57 L62 73 L12 53 Z" fill="#475569" opacity="0.65" />
    {/* Headlights */}
    <circle cx="74" cy="64.5" r="2.1" fill="#ffffff" />
    <circle cx="94" cy="56.5" r="2.1" fill="#ffffff" />
  </svg>
);

/**
 * Classic Chennai green & yellow isometric 3D auto rickshaw.
 */
export const Auto3DIcon: React.FC<IconProps> = ({ className = 'w-16 h-12' }) => (
  <svg viewBox="0 0 120 90" className={className} fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="autoYellow" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fde047" />
        <stop offset="100%" stopColor="#eab308" />
      </linearGradient>
      <linearGradient id="autoGreen" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#16a34a" />
        <stop offset="100%" stopColor="#14532d" />
      </linearGradient>
      <radialGradient id="autoShadow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#0f172a" stopOpacity="0.24" />
        <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
      </radialGradient>
    </defs>
    {/* Shadow */}
    <ellipse cx="60" cy="76" rx="34" ry="9" fill="url(#autoShadow)" />
    {/* Back wheel */}
    <ellipse cx="44" cy="67" rx="6.5" ry="7.5" fill="#111827" />
    <ellipse cx="44" cy="67" rx="2.8" ry="3.2" fill="#94a3b8" />
    {/* Green lower body */}
    <path d="M36 46 L68 42 L84 52 L82 65 L58 72 L34 62 Z" fill="url(#autoGreen)" />
    {/* Yellow cabin top / canopy */}
    <path d="M34 46 C34 26 42 18 60 18 C75 18 82 26 82 40 L60 46 Z" fill="url(#autoYellow)" />
    {/* Cabin dark opening on left */}
    <path d="M40 30 L58 29 L58 49 L40 48 Z" fill="#1e293b" />
    {/* Yellow front apron */}
    <path d="M62 46 L86 44 L86 64 L62 69 Z" fill="#15803d" />
    {/* Windshield glass */}
    <path d="M64 31 L82 28 L85 41 L64 44 Z" fill="#bfdbfe" stroke="#1e293b" strokeWidth="1.5" />
    <path d="M67 33 L73 32 L70 41 L66 42 Z" fill="#ffffff" opacity="0.65" />
    {/* Headlight */}
    <circle cx="77" cy="54" r="3.5" fill="#fef08a" stroke="#1e293b" strokeWidth="1" />
    {/* Front wheel */}
    <ellipse cx="72" cy="71" rx="6.5" ry="7.5" fill="#111827" />
    <ellipse cx="72" cy="71" rx="2.8" ry="3.2" fill="#94a3b8" />
    {/* Right back wheel edge */}
    <ellipse cx="83" cy="63" rx="4" ry="5" fill="#111827" />
    {/* Front yellow bumper trim */}
    <path d="M62 64 L85 59" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

/**
 * Brown/bronze isometric AC Premium Bus peeking on the right edge of the Home row.
 */
export const PremiumBus3DIcon: React.FC<IconProps> = ({ className = 'w-16 h-12' }) => (
  <svg viewBox="0 0 120 90" className={className} fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="premTop" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#8d6e63" />
        <stop offset="100%" stopColor="#5d4037" />
      </linearGradient>
      <linearGradient id="premSide" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#6d4c41" />
        <stop offset="100%" stopColor="#3e2723" />
      </linearGradient>
    </defs>
    <ellipse cx="60" cy="76" rx="46" ry="10" fill="#0f172a" opacity="0.16" />
    <path d="M16 32 L68 12 L106 26 L56 48 Z" fill="url(#premTop)" />
    <path d="M16 32 L56 48 L56 71 L16 54 Z" fill="url(#premSide)" />
    <path d="M56 48 L106 26 L106 50 L56 71 Z" fill="#4e342e" />
    <path d="M21 37 L29 40.5 L29 51 L21 47.5 Z" fill="#18181b" />
    <path d="M32 41.8 L41 45.5 L41 56 L32 52.3 Z" fill="#18181b" />
    <path d="M44 46.8 L52 50 L52 60.5 L44 57.3 Z" fill="#18181b" />
    <path d="M62 49 L99 33 L99 45 L62 61 Z" fill="#0f172a" />
    <path d="M16 49 L56 66 L106 45" stroke="#d4af37" strokeWidth="1.5" opacity="0.8" />
    <ellipse cx="29" cy="60" rx="5.5" ry="6.5" fill="#111827" />
    <ellipse cx="47" cy="67.5" rx="5.5" ry="6.5" fill="#111827" />
    <ellipse cx="89" cy="57.5" rx="5" ry="6" fill="#111827" />
  </svg>
);

/**
 * Vibrant green isometric AC bus matching the Ticket Confirmation screen.
 */
export const GreenBus3DIcon: React.FC<IconProps> = ({ className = 'w-24 h-20' }) => (
  <svg viewBox="0 0 120 90" className={className} fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="greenBusTop" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#6ee787" />
        <stop offset="100%" stopColor="#22c55e" />
      </linearGradient>
      <linearGradient id="greenBusSide" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#34d399" />
        <stop offset="100%" stopColor="#16a34a" />
      </linearGradient>
      <linearGradient id="greenBusFront" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#4ade80" />
        <stop offset="100%" stopColor="#15803d" />
      </linearGradient>
      <radialGradient id="greenBusShadow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#0f172a" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
      </radialGradient>
    </defs>
    {/* Ground shadow */}
    <ellipse cx="62" cy="76" rx="48" ry="10" fill="url(#greenBusShadow)" />
    {/* Roof */}
    <path d="M16 32 L68 12 L106 26 L56 48 Z" fill="url(#greenBusTop)" />
    {/* Roof AC hatch */}
    <path d="M44 26 L62 19 L74 23 L56 31 Z" fill="#166534" opacity="0.4" />
    {/* Front face angled left-front */}
    <path d="M16 32 L56 48 L56 71 L16 54 Z" fill="url(#greenBusFront)" />
    {/* Side wall angled right */}
    <path d="M56 48 L106 26 L106 50 L56 71 Z" fill="url(#greenBusSide)" />
    {/* Light green body stripe */}
    <path d="M16 49 L56 66 L106 45 L106 48.5 L56 69.5 L16 52.5 Z" fill="#bbf7d0" opacity="0.85" />
    {/* Front panoramic windshield */}
    <path d="M21 37 L51 49 L51 60 L21 48 Z" fill="#0b1220" />
    <path d="M24 38.5 L35 43 L31 51 L22 47.5 Z" fill="#334155" opacity="0.6" />
    {/* Side windows */}
    <path d="M62 49 L76 43 L76 54 L62 60 Z" fill="#0f172a" />
    <path d="M80 41 L99 33 L99 44 L80 52 Z" fill="#0f172a" />
    {/* Side mirror */}
    <path d="M16 41 L12 42 L12 48 L15 47 Z" fill="#166534" />
    {/* Headlights */}
    <path d="M20 51 L26 53.5 L26 55.8 L20 53.3 Z" fill="#fef9c3" />
    <path d="M46 62 L52 64.5 L52 66.8 L46 64.3 Z" fill="#fef9c3" />
    {/* Wheels */}
    <ellipse cx="70" cy="66.5" rx="6" ry="7" fill="#111827" transform="rotate(-10 70 66.5)" />
    <ellipse cx="70.5" cy="66.5" rx="2.6" ry="3.2" fill="#cbd5e1" transform="rotate(-10 70.5 66.5)" />
    <ellipse cx="96" cy="55.5" rx="5.5" ry="6.5" fill="#111827" transform="rotate(-10 96 55.5)" />
    <ellipse cx="96.5" cy="55.5" rx="2.2" ry="2.8" fill="#cbd5e1" transform="rotate(-10 96.5 55.5)" />
  </svg>
);

/**
 * Illustrated green/teal/yellow Chennai skyline & rounded trees horizon behind the search bar.
 */
export const ChennaiSkylineIllustration: React.FC<{ className?: string }> = ({ className = 'w-full h-24' }) => (
  <svg viewBox="0 0 420 110" preserveAspectRatio="xMidYMax slice" className={className} fill="none" aria-hidden="true">
    {/* Soft sky-teal building silhouettes */}
    <g opacity="0.85">
      <rect x="8" y="34" width="38" height="76" rx="4" fill="#8ee3f5" />
      <rect x="14" y="42" width="12" height="4" rx="1" fill="#ffffff" opacity="0.55" />
      <rect x="14" y="50" width="18" height="4" rx="1" fill="#ffffff" opacity="0.55" />
      <rect x="14" y="58" width="14" height="4" rx="1" fill="#ffffff" opacity="0.55" />
      <rect x="52" y="48" width="26" height="62" rx="3" fill="#a2ebec" />
      <rect x="330" y="38" width="34" height="72" rx="4" fill="#8ee3f5" />
      <rect x="370" y="28" width="42" height="82" rx="4" fill="#7be0ef" />
      <rect x="378" y="38" width="18" height="4" rx="1" fill="#ffffff" opacity="0.5" />
      <rect x="378" y="46" width="24" height="4" rx="1" fill="#ffffff" opacity="0.5" />
    </g>

    {/* Lush green/yellow/teal rounded tree canopies left side */}
    <circle cx="14" cy="78" r="24" fill="#18a35f" />
    <circle cx="42" cy="86" r="22" fill="#2cc26e" />
    <circle cx="62" cy="64" r="20" fill="#a3e635" />
    <circle cx="88" cy="82" r="26" fill="#10b981" />
    <circle cx="112" cy="92" r="18" fill="#4ade80" />
    <circle cx="136" cy="98" r="15" fill="#fde047" />
    <circle cx="4" cy="96" r="16" fill="#fde047" />
    <circle cx="28" cy="96" r="14" fill="#0d9488" />

    {/* Lush rounded tree canopies right side */}
    <circle cx="290" cy="96" r="17" fill="#d9f99d" />
    <circle cx="315" cy="90" r="20" fill="#4ade80" />
    <circle cx="342" cy="80" r="25" fill="#10b981" />
    <circle cx="372" cy="84" r="24" fill="#0d9488" />
    <circle cx="398" cy="72" r="26" fill="#22c55e" />
    <circle cx="416" cy="92" r="20" fill="#fde047" />
    <circle cx="358" cy="98" r="14" fill="#a3e635" />
  </svg>
);
