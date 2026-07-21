// Single icon family (Lucide-style outline, stroke = currentColor).
// Server-safe: plain SVG components, no client JS. Decorative by default
// (aria-hidden); pass a title via the parent element's accessible name.

import type { SVGProps } from 'react';

function icon(children: React.ReactNode) {
  return function Icon({ className = 'h-5 w-5', ...rest }: SVGProps<SVGSVGElement>) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
        {...rest}
      >
        {children}
      </svg>
    );
  };
}

export const IconHome = icon(
  <>
    <path d="m3 10 9-7 9 7" />
    <path d="M5 8.8V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8.8" />
    <path d="M10 21v-6h4v6" />
  </>
);

export const IconBuilding = icon(
  <>
    <rect x="5" y="2.5" width="14" height="19" rx="1.5" />
    <path d="M9.5 6.5h.01M14.5 6.5h.01M9.5 10.5h.01M14.5 10.5h.01M9.5 14.5h.01M14.5 14.5h.01" />
    <path d="M10 21.5v-3.5h4v3.5" />
  </>
);

export const IconUsers = icon(
  <>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </>
);

export const IconUserPlus = icon(
  <>
    <path d="M15 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="8" cy="7" r="4" />
    <path d="M19 8v6M22 11h-6" />
  </>
);

export const IconWallet = icon(
  <>
    <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
    <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
    <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
  </>
);

export const IconBanknote = icon(
  <>
    <rect x="2" y="6" width="20" height="12" rx="2" />
    <circle cx="12" cy="12" r="2.2" />
    <path d="M6 12h.01M18 12h.01" />
  </>
);

export const IconChart = icon(
  <>
    <path d="M3 3v18h18" />
    <path d="M8 17v-5M13 17V7M18 17v-8" />
  </>
);

export const IconSettings = icon(
  <>
    <path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3" />
    <path d="M14 2v4M8 10v4M16 18v4" />
  </>
);

export const IconBell = icon(
  <>
    <path d="M6 8.5a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 14.5 6 8.5" />
    <path d="M10.3 20.5a1.94 1.94 0 0 0 3.4 0" />
  </>
);

export const IconLogout = icon(
  <>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="m16 17 5-5-5-5" />
    <path d="M21 12H9" />
  </>
);

export const IconPlus = icon(<path d="M12 5v14M5 12h14" />);

export const IconGrid = icon(
  <>
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" />
  </>
);

export const IconReceipt = icon(
  <>
    <path d="M5 2.5v19l2-1 2 1 2-1 2 1 2-1 2 1 2-1v-18l-2 1-2-1-2 1-2-1-2 1-2-1Z" />
    <path d="M9 8h6M9 12h6M9 16h4" />
  </>
);

export const IconFileText = icon(
  <>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
    <path d="M14 2v6h6" />
    <path d="M9 13h6M9 17h6" />
  </>
);

export const IconPackage = icon(
  <>
    <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
    <path d="M3.3 7 12 12l8.7-5" />
    <path d="M12 22V12" />
  </>
);

export const IconPrinter = icon(
  <>
    <path d="M6 9V3h12v6" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" rx="1" />
  </>
);

export const IconAlertTriangle = icon(
  <>
    <path d="m21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
    <path d="M12 9v4M12 17h.01" />
  </>
);

export const IconAlertCircle = icon(
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 8v4M12 16h.01" />
  </>
);

export const IconPause = icon(
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="M10 15V9M14 15V9" />
  </>
);

export const IconGlobe = icon(
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
    <path d="M2 12h20" />
  </>
);

export const IconCalendar = icon(
  <>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </>
);

export const IconKey = icon(
  <>
    <circle cx="7.5" cy="15.5" r="4.5" />
    <path d="m10.85 12.15 8.65-8.65" />
    <path d="M18 5l3 3" />
    <path d="M15 8l2 2" />
  </>
);

export const IconCheckCircle = icon(
  <>
    <path d="M22 11.1V12a10 10 0 1 1-5.93-9.14" />
    <path d="m9 11 3 3L22 4" />
  </>
);

export const IconShield = icon(
  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1 1 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
);

export const IconSearch = icon(
  <>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </>
);

export const IconClock = icon(
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 6v6l4 2" />
  </>
);

export const IconWrench = icon(
  <path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.7 2.7-2.6-.6-.6-2.6z" />
);

export const IconLink = icon(
  <>
    <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
    <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
  </>
);

export const IconWhatsApp = icon(
  <>
    <path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3Z" />
    <path d="M8.5 8.5c-.3.6-.4 1.4 0 2.2a7 7 0 0 0 4.8 3.8c.9.2 1.7 0 2.2-.5" />
  </>
);

export const IconPhone = icon(
  <path d="M6.6 3H4.5A1.5 1.5 0 0 0 3 4.6 16.5 16.5 0 0 0 19.4 21a1.5 1.5 0 0 0 1.6-1.5v-2.1a1.5 1.5 0 0 0-1.3-1.5l-2.6-.4a1.5 1.5 0 0 0-1.4.6l-.7 1a12 12 0 0 1-4.8-4.8l1-.7a1.5 1.5 0 0 0 .6-1.4l-.4-2.6A1.5 1.5 0 0 0 8.7 3z" />
);

export const IconExternal = icon(
  <>
    <path d="M15 3h6v6" />
    <path d="M10 14 21 3" />
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
  </>
);

export const IconCoins = icon(
  <>
    <ellipse cx="8" cy="6" rx="5" ry="2.5" />
    <path d="M3 6v5c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5V6" />
    <path d="M13 12.5c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-5" />
    <ellipse cx="18" cy="7.5" rx="5" ry="2.5" />
    <path d="M13 15.5c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5" />
  </>
);
