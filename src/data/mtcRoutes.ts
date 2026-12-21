import { MTC_MASTER_TUPLES, MasterRouteCategory } from './mtcMasterData';

export type ServiceTier = 'Normal' | 'Express' | 'Deluxe' | 'AC' | 'Premium AC';

export type RouteCategory = 'pinned' | MasterRouteCategory;

export interface PinnedCorridorOption {
  id:
    | 'sithalapakkam-medavakkam'
    | 'medavakkam-west-tambaram'
    | 'medavakkam-east-tambaram'
    | 'west-tambaram-mannivakkam';
  from: string;
  to: string;
  defaultReversed: boolean;
  busNumbers: string[];
  normalFare: number;
  deluxeFare?: number;
  etas: string[];
  timetable: string[];
}

export interface MtcCatalogRoute {
  id: string;
  routeNo: string;
  origin: string;
  destination: string;
  via: string[];
  viaText: string;
  notes?: string;
  category: MasterRouteCategory;
  defaultStages: number;
  maxStages: number;
  availableTiers: ServiceTier[];
}

export interface FareRangeMeta {
  tier: ServiceTier;
  label: string;
  minFare: number;
  maxFare: number;
  note: string;
}

/** Your 4 exact custom South Chennai corridors with locked flat fares */
export const PINNED_CORRIDORS: PinnedCorridorOption[] = [
  {
    id: 'sithalapakkam-medavakkam',
    from: 'Sithalapakkam',
    to: 'Medavakkam',
    defaultReversed: true,
    busNumbers: ['51B'],
    normalFare: 7,
    etas: ['6min', '18min', '34min', '52min'],
    timetable: ['06:10 AM', '06:35 AM', '07:00 AM', '07:30 AM', '08:05 AM', '08:40 AM'],
  },
  {
    id: 'medavakkam-west-tambaram',
    from: 'Medavakkam',
    to: 'West Tambaram',
    defaultReversed: false,
    busNumbers: ['99A', '99', '99x', '51x', 'A51x'],
    normalFare: 10,
    deluxeFare: 21,
    etas: ['8min', '22min', '37min', '1hr 04min'],
    timetable: ['06:00 AM', '06:25 AM', '06:50 AM', '07:20 AM', '07:55 AM', '08:30 AM'],
  },
  {
    id: 'medavakkam-east-tambaram',
    from: 'Medavakkam',
    to: 'East Tambaram',
    defaultReversed: false,
    busNumbers: ['95', '95x', '51A'],
    normalFare: 9,
    deluxeFare: 19,
    etas: ['10min', '26min', '41min', '1hr 10min'],
    timetable: ['06:15 AM', '06:40 AM', '07:05 AM', '07:35 AM', '08:10 AM', '08:45 AM'],
  },
  {
    id: 'west-tambaram-mannivakkam',
    from: 'West Tambaram',
    to: 'Mannivakkam',
    defaultReversed: false,
    busNumbers: ['55x', '55v', '583', '579A', '579C'],
    normalFare: 8,
    deluxeFare: 17,
    etas: ['9min', '24min', '39min', '1hr 08min'],
    timetable: ['06:05 AM', '06:30 AM', '06:55 AM', '07:25 AM', '08:00 AM', '08:35 AM'],
  },
];

/** Official MTC Fare Ranges at a Glance (2025–2026) */
export const MTC_FARE_RANGES: FareRangeMeta[] = [
  {
    tier: 'Normal',
    label: 'Ordinary (Normal)',
    minFare: 5,
    maxFare: 24,
    note: 'Women & transgender passengers travel free under Vettri Payanam.',
  },
  {
    tier: 'Express',
    label: 'Express',
    minFare: 7,
    maxFare: 35,
    note: 'Faster limited-stop city and suburban services.',
  },
  {
    tier: 'Deluxe',
    label: 'Deluxe',
    minFare: 11,
    maxFare: 49,
    note: 'Better seating & electric fleet (~2× Ordinary + ₹1).',
  },
  {
    tier: 'AC',
    label: 'AC (Standard)',
    minFare: 15,
    maxFare: 80,
    note: 'Volvo & standard AC buses (excluded from free pass scheme).',
  },
  {
    tier: 'Premium AC',
    label: 'Premium AC e-Bus',
    minFare: 50,
    maxFare: 150,
    note: 'Low-floor electric AC buses on select key corridors.',
  },
];

/** Stage-wise Ordinary reference table */
export const ORDINARY_STAGE_TABLE: { stages: string; fare: number }[] = [
  { stages: '1', fare: 5 },
  { stages: '2', fare: 7 },
  { stages: '3', fare: 9 },
  { stages: '4', fare: 11 },
  { stages: '5', fare: 13 },
  { stages: '6', fare: 15 },
  { stages: '7', fare: 17 },
  { stages: '8+', fare: 19 },
];

/** Stage-wise Deluxe reference table */
export const DELUXE_STAGE_TABLE: { stage: string; fare: number }[] = [
  { stage: '1', fare: 12 },
  { stage: '2', fare: 14 },
  { stage: '9', fare: 28 },
  { stage: '10', fare: 30 },
];

/** Stage-wise AC reference table */
export const AC_STAGE_TABLE: { stage: string; fare: number }[] = [
  { stage: '1', fare: 15 },
  { stage: '2', fare: 15 },
  { stage: '3', fare: 20 },
  { stage: '4', fare: 30 },
  { stage: '5', fare: 35 },
  { stage: '8', fare: 40 },
  { stage: '10', fare: 45 },
  { stage: '15', fare: 50 },
  { stage: '20', fare: 55 },
  { stage: '25', fare: 70 },
  { stage: '28', fare: 75 },
];

/** Calculate exact MTC stage fare matching the provided 2025–2026 charts */
export function calculateStageFare(tier: ServiceTier, stage: number): number {
  const s = Math.max(1, Math.min(28, Math.round(stage)));

  switch (tier) {
    case 'Normal': {
      return Math.min(24, Math.max(5, 5 + (s - 1) * 2));
    }
    case 'Express': {
      return Math.min(35, Math.max(7, 7 + (s - 1) * 3));
    }
    case 'Deluxe': {
      return Math.min(49, Math.max(11, 10 + s * 2));
    }
    case 'AC': {
      if (s <= 2) return 15;
      if (s === 3) return 20;
      if (s === 4) return 30;
      if (s <= 7) return 35;
      if (s <= 9) return 40;
      if (s <= 14) return 45;
      if (s <= 19) return 50;
      if (s <= 24) return 55;
      if (s <= 27) return 70;
      return 75;
    }
    case 'Premium AC': {
      return Math.min(150, Math.max(50, 50 + (s - 1) * 10));
    }
  }
}

const PREMIUM_AC_TRUNKS = new Set([
  '1',
  '1C',
  '3',
  '5B',
  '5E',
  '11',
  '11G',
  '18A',
  '19B',
  '21G',
  '70',
  '91',
  '99',
  '99A',
  '102',
  '119',
  '500',
  '515',
  '570',
  '570S',
  '588',
  'MAA1',
  'MAA2',
  'M70',
]);

function parseVia(viaText: string): string[] {
  const cleaned = viaText.trim();
  if (!cleaned) return [];
  const rawStops = cleaned
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return rawStops.filter(
    (s, idx) => idx === 0 || s.toLowerCase() !== rawStops[idx - 1].toLowerCase()
  );
}

function inferRouteDefaults(
  routeNo: string,
  via: string[],
  category: MasterRouteCategory,
  notes: string
): Pick<MtcCatalogRoute, 'defaultStages' | 'maxStages' | 'availableTiers'> {
  const totalStops = via.length + 2;

  if (category === 'small') {
    return {
      defaultStages: Math.max(2, Math.min(5, via.length + 1)),
      maxStages: Math.max(8, totalStops - 1),
      availableTiers: ['Normal', 'Deluxe'],
    };
  }

  if (category === 'cut') {
    return {
      defaultStages: Math.max(2, Math.min(6, Math.max(2, Math.round((totalStops - 1) * 0.6)))),
      maxStages: Math.max(10, totalStops - 1),
      availableTiers: ['Normal', 'Express', 'Deluxe'],
    };
  }

  const normalizedRoute = routeNo.trim().toUpperCase();
  const isEvOrPremium =
    PREMIUM_AC_TRUNKS.has(routeNo) ||
    PREMIUM_AC_TRUNKS.has(normalizedRoute) ||
    /ev|ac|volvo|low floor/i.test(notes);

  const isLongSuburban =
    category === 'regular' &&
    (normalizedRoute.startsWith('500') ||
      normalizedRoute.startsWith('515') ||
      normalizedRoute.startsWith('555') ||
      normalizedRoute.startsWith('570') ||
      normalizedRoute.startsWith('588') ||
      normalizedRoute.startsWith('599') ||
      via.length >= 10);

  return {
    defaultStages: Math.max(3, Math.min(8, Math.max(3, via.length > 0 ? Math.min(via.length + 1, 8) : 4))),
    maxStages: isLongSuburban || isEvOrPremium ? 28 : Math.max(16, totalStops - 1),
    availableTiers: isEvOrPremium
      ? ['Normal', 'Express', 'Deluxe', 'AC', 'Premium AC']
      : ['Normal', 'Express', 'Deluxe', 'AC'],
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
}

export const ALL_MTC_ROUTES: MtcCatalogRoute[] = MTC_MASTER_TUPLES.map(
  ([routeNo, origin, destination, viaCsv, notes, category], idx) => {
    const via = parseVia(viaCsv);
    const defaults = inferRouteDefaults(routeNo, via, category, notes);
    const viaDisplay = via.length > 0 ? via.join(', ') : 'Direct feeder service';
    return {
      id: `${category}-${idx}-${slugify(routeNo) || 'rt'}`,
      routeNo,
      origin,
      destination,
      via,
      viaText: viaDisplay,
      notes: notes || undefined,
      category,
      ...defaults,
    };
  }
);

export const ROUTE_CATEGORY_COUNTS: Record<MasterRouteCategory, number> = ALL_MTC_ROUTES.reduce(
  (acc, route) => {
    acc[route.category] = (acc[route.category] || 0) + 1;
    return acc;
  },
  {
    regular: 0,
    letter: 0,
    cut: 0,
    extn: 0,
    small: 0,
    secretariat: 0,
  } as Record<MasterRouteCategory, number>
);

export const ROUTE_CATEGORY_LABELS: Record<MasterRouteCategory, string> = {
  regular: 'Regular',
  letter: 'Letter',
  cut: 'Cut',
  extn: 'EXTN / X',
  small: 'Small (S)',
  secretariat: 'Secretariat',
};

const ROUTE_BY_ID = new Map<string, MtcCatalogRoute>(ALL_MTC_ROUTES.map((r) => [r.id, r]));

export function getCatalogRouteById(id: string): MtcCatalogRoute | undefined {
  return ROUTE_BY_ID.get(id);
}

export function getStopsListForRoute(route: MtcCatalogRoute, reversed: boolean): string[] {
  const raw = [route.origin, ...route.via, route.destination];
  const deduped = raw.filter(
    (s, idx) => idx === 0 || s.toLowerCase() !== raw[idx - 1].toLowerCase()
  );
  return reversed ? [...deduped].reverse() : deduped;
}

export function getEtasForRoute(routeNo: string): string[] {
  const hash = routeNo.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const first = 4 + (hash % 9);
  const second = first + 12 + (hash % 6);
  const third = second + 15 + (hash % 7);
  const fourth = third + 22;
  const hrs = Math.floor(fourth / 60);
  const mins = fourth % 60;
  return [
    `${first}min`,
    `${second}min`,
    `${third}min`,
    hrs > 0 ? `${hrs}hr ${mins.toString().padStart(2, '0')}min` : `${mins}min`,
  ];
}

export function getTimetableForRoute(routeNo: string): string[] {
  const hash = routeNo.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const startMin = hash % 20;
  const fmt = (h: number, m: number) =>
    `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')} AM`;
  return [
    fmt(6, startMin),
    fmt(6, startMin + 25),
    fmt(7, (startMin + 5) % 60),
    fmt(7, (startMin + 30) % 60),
    fmt(8, (startMin + 10) % 60),
    fmt(8, (startMin + 35) % 60),
  ];
}
