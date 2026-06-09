// Cohesive 24×24 line-icon set. stroke="currentColor" so they invert for free
// between selected (white) and idle (green) states. Covers expense/income
// categories plus the UI actions used across the app.
import * as React from 'react';

type P = React.SVGProps<SVGSVGElement>;
const base = (p: P): P => ({
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  ...p,
});

export const People = (p: P) => (
  <svg {...base(p)}>
    <circle cx="9" cy="8" r="3" />
    <path d="M3 20c0-3 3-5 6-5s6 2 6 5" />
    <path d="M16 6a3 3 0 0 1 0 6M21 20c0-2.5-1.5-4-3.5-4.7" />
  </svg>
);
export const Building = (p: P) => (
  <svg {...base(p)}>
    <path d="M5 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16" />
    <path d="M15 9h3a1 1 0 0 1 1 1v11M3 21h18" />
    <path d="M8 8h0M11 8h0M8 12h0M11 12h0M8 16h0M11 16h0" />
  </svg>
);
export const Truck = (p: P) => (
  <svg {...base(p)}>
    <path d="M2 6h11v9H2zM13 9h4l3 3v3h-7" />
    <circle cx="6" cy="18" r="1.6" />
    <circle cx="17" cy="18" r="1.6" />
  </svg>
);
export const Cart = (p: P) => (
  <svg {...base(p)}>
    <path d="M3 4h2l2.2 11.2a1 1 0 0 0 1 .8h8.4a1 1 0 0 0 1-.8L20 7H6" />
    <circle cx="9" cy="20" r="1.4" />
    <circle cx="17" cy="20" r="1.4" />
  </svg>
);
export const Dumbbell = (p: P) => (
  <svg {...base(p)}>
    <path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12" />
  </svg>
);
export const Megaphone = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 10v4l11 4V6L4 10zM4 10H3a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h1" />
    <path d="M18 8a4 4 0 0 1 0 8M8 15v3a1 1 0 0 0 1 1h1" />
  </svg>
);
export const Laptop = (p: P) => (
  <svg {...base(p)}>
    <rect x="4" y="5" width="16" height="11" rx="1.5" />
    <path d="M2 20h20" />
  </svg>
);
export const Shield = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);
export const Bolt = (p: P) => (
  <svg {...base(p)}>
    <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
  </svg>
);
export const Car = (p: P) => (
  <svg {...base(p)}>
    <path d="M3 13l2-5a2 2 0 0 1 2-1.4h10A2 2 0 0 1 19 8l2 5v5h-3v-2H6v2H3v-5z" />
    <circle cx="7" cy="17" r="1.3" />
    <circle cx="17" cy="17" r="1.3" />
  </svg>
);
export const Bank = (p: P) => (
  <svg {...base(p)}>
    <path d="M3 9l9-5 9 5M4 9v9M20 9v9M8 9v9M12 9v9M16 9v9M3 21h18" />
  </svg>
);
export const Gov = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3l8 4H4l8-4zM5 10v7M10 10v7M14 10v7M19 10v7M3 21h18" />
  </svg>
);
export const Dots = (p: P) => (
  <svg {...base(p)}>
    <circle cx="5" cy="12" r="1.4" />
    <circle cx="12" cy="12" r="1.4" />
    <circle cx="19" cy="12" r="1.4" />
  </svg>
);
export const Wallet = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 7a2 2 0 0 1 2-2h11a1 1 0 0 1 1 1v2" />
    <rect x="3" y="7" width="18" height="12" rx="2" />
    <path d="M16 12h2" />
  </svg>
);
export const Piggy = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 12a6 5 0 0 1 6-5h3a6 5 0 0 1 6 5 5 5 0 0 1-2 4v3h-3v-2h-3v2H8v-2a5 5 0 0 1-3-3H4z" />
    <path d="M16 11h0M13 7V5" />
  </svg>
);
export const Loan = (p: P) => (
  <svg {...base(p)}>
    <rect x="2" y="6" width="20" height="12" rx="2" />
    <circle cx="12" cy="12" r="2.5" />
    <path d="M6 12h0M18 12h0" />
  </svg>
);
export const Percent = (p: P) => (
  <svg {...base(p)}>
    <path d="M19 5L5 19" />
    <circle cx="7.5" cy="7.5" r="2.2" />
    <circle cx="16.5" cy="16.5" r="2.2" />
  </svg>
);
export const Handshake = (p: P) => (
  <svg {...base(p)}>
    <path d="M3 12l3-3 4 2 2-1 4 2 3-2" />
    <path d="M12 10l3 3a1.5 1.5 0 0 1-2 2l-1-1-1 1a1.5 1.5 0 0 1-2-2l2-2" />
  </svg>
);
export const Star = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9 6.8 19l1-5.8L3.5 9.2l5.9-.9L12 3z" />
  </svg>
);

// ── UI action icons ──
export const Plus = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const Close = (p: P) => (
  <svg {...base(p)}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);
export const Share = (p: P) => (
  <svg {...base(p)}>
    <circle cx="6" cy="12" r="2.4" />
    <circle cx="17" cy="6" r="2.4" />
    <circle cx="17" cy="18" r="2.4" />
    <path d="M8.1 11l6.8-3.8M8.1 13l6.8 3.8" />
  </svg>
);
export const Download = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3v12M7 11l5 5 5-5M5 21h14" />
  </svg>
);
export const Trash = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13" />
  </svg>
);
export const Edit = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 20h4L19 9l-4-4L4 16v4z" />
    <path d="M14 6l4 4" />
  </svg>
);
export const Chevron = (p: P) => (
  <svg {...base(p)}>
    <path d="M9 6l6 6-6 6" />
  </svg>
);
export const Alert = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 4l9 16H3l9-16z" />
    <path d="M12 10v4M12 17h0" />
  </svg>
);
export const Check = (p: P) => (
  <svg {...base(p)}>
    <path d="M5 12l4 4L19 6" />
  </svg>
);
export const HomeIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 11l8-7 8 7M6 10v9h12v-9" />
    <path d="M10 19v-5h4v5" />
  </svg>
);
export const Briefcase = (p: P) => (
  <svg {...base(p)}>
    <rect x="3" y="7" width="18" height="13" rx="2" />
    <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12h18" />
  </svg>
);
export const Diamond = (p: P) => (
  <svg {...base(p)}>
    <path d="M6 4h12l3 5-9 11L3 9l3-5z" />
    <path d="M3 9h18M9 4l-1 5 4 11 4-11-1-5" />
  </svg>
);
export const Refresh = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 10a8 8 0 0 1 14-3l2 2M20 14a8 8 0 0 1-14 3l-2-2" />
    <path d="M20 5v4h-4M4 19v-4h4" />
  </svg>
);
export const Calendar = (p: P) => (
  <svg {...base(p)}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 9h18M8 3v4M16 3v4" />
  </svg>
);

const MAP: Record<string, (p: P) => JSX.Element> = {
  people: People,
  building: Building,
  truck: Truck,
  cart: Cart,
  dumbbell: Dumbbell,
  megaphone: Megaphone,
  laptop: Laptop,
  shield: Shield,
  bolt: Bolt,
  car: Car,
  bank: Bank,
  gov: Gov,
  dots: Dots,
  wallet: Wallet,
  piggy: Piggy,
  loan: Loan,
  percent: Percent,
  handshake: Handshake,
  star: Star,
};

export function CatIcon({ name, ...p }: { name: string } & P) {
  const C = MAP[name] || Dots;
  return <C {...p} />;
}
