import { ALL_MTC_ROUTES, MtcCatalogRoute, PINNED_CORRIDORS } from './mtcRoutes';

export interface StopCoord {
  name: string;
  lat: number;
  lng: number;
  aliases?: string[];
}

export interface NearbyStopInfo extends StopCoord {
  distanceKm: number;
  routes: string[];
}

export interface PlottedStop {
  name: string;
  lat: number;
  lng: number;
  isExact: boolean;
}

/** Curated GPS coordinates for major Chennai & suburban MTC stops and terminals */
export const CHENNAI_STOPS_GEO: StopCoord[] = [
  // Core City & Terminals
  { name: 'Broadway', lat: 13.0897, lng: 80.2838, aliases: ['broadway terminal', 'parrys', 'parrys corner', 'high court'] },
  { name: 'M.G.R Central', lat: 13.0827, lng: 80.2707, aliases: ['chennai central', 'central', 'mgr central', 'central station'] },
  { name: 'Egmore', lat: 13.0732, lng: 80.2609, aliases: ['egmore station', 'egmore r.s', 'egmore north'] },
  { name: 'Anna Square', lat: 13.0631, lng: 80.2845, aliases: ['marina', 'marina beach'] },
  { name: 'Secretariat', lat: 13.0796, lng: 80.2873, aliases: ['fort st george', 'fort st. george'] },
  { name: 'Island Grounds', lat: 13.0715, lng: 80.2772, aliases: ['island ground'] },
  { name: 'Triplicane', lat: 13.0588, lng: 80.2756, aliases: ['thiruvallikeni'] },
  { name: 'Royapettah', lat: 13.0545, lng: 80.2636, aliases: ['royapettah hospital'] },
  { name: 'L.I.C', lat: 13.0639, lng: 80.2655, aliases: ['lic', 'mount road'] },
  { name: 'Government Estate Metro', lat: 13.0695, lng: 80.2727, aliases: ['govt estate', 'simpson'] },
  { name: 'Mylapore', lat: 13.0339, lng: 80.2676, aliases: ['mylapore tank'] },
  { name: 'Santhome', lat: 13.0315, lng: 80.2776, aliases: ['santhome church'] },
  { name: 'Foreshore Estate', lat: 13.0247, lng: 80.2771, aliases: ['fore shore estate', 'pattinapakkam'] },
  { name: 'Mandaveli', lat: 13.0258, lng: 80.2638, aliases: ['mandaveli depot'] },
  { name: 'Adyar', lat: 13.0012, lng: 80.2565, aliases: ['adyar depot', 'adyar signal', 'adyar b.s', 'adyar o.t'] },
  { name: 'Besant Nagar', lat: 13.0002, lng: 80.2668, aliases: ['elliots beach', 'besant nagar depot'] },
  { name: 'Thiruvanmiyur', lat: 12.9830, lng: 80.2594, aliases: ['thiruvanmiyur depot', 'thiruvanmiyur r.s'] },
  { name: 'Madhya Kailash', lat: 13.0068, lng: 80.2465, aliases: ['c.l.r.i', 'clri'] },
  { name: 'Anna University', lat: 13.0109, lng: 80.2354, aliases: ['gandhi mandapam', 'guindy engineering'] },
  { name: 'Little Mount', lat: 13.0149, lng: 80.2244, aliases: ['little mount metro', 'chinnamalai'] },
  { name: 'Saidapet', lat: 13.0213, lng: 80.2231, aliases: ['saidapet west', 'west saidapet', 'saidapet b.s'] },
  { name: 'Thiyagaraya Nagar', lat: 13.0418, lng: 80.2341, aliases: ['t.nagar', 't nagar', 't. nagar', 'pondy bazaar', 'thiyagaraya nagar bus depot'] },
  { name: 'Vani Mahal', lat: 13.0488, lng: 80.2451 },
  { name: 'Nungambakkam', lat: 13.0569, lng: 80.2425, aliases: ['sterling road'] },
  { name: 'Loyola College', lat: 13.0628, lng: 80.2336 },
  { name: 'Mambalam', lat: 13.0382, lng: 80.2279, aliases: ['west mambalam', 'mambalam station'] },
  { name: 'Kodambakkam', lat: 13.0518, lng: 80.2255, aliases: ['kodambakkam power house'] },
  { name: 'Ashok Pillar', lat: 13.0373, lng: 80.2121, aliases: ['ashok nagar'] },
  { name: 'Kalaignar Nagar', lat: 13.0379, lng: 80.1934, aliases: ['k.k.nagar', 'k.k nagar', 'kk nagar'] },
  { name: 'Vadapalani', lat: 13.0500, lng: 80.2121, aliases: ['vadapalani depot', 'vadapalani metro'] },
  { name: 'Saligramam', lat: 13.0513, lng: 80.2006, aliases: ['salingramam'] },
  { name: 'Virugambakkam', lat: 13.0537, lng: 80.1904 },
  { name: 'Nesapakkam', lat: 13.0370, lng: 80.1932 },
  { name: 'Ramapuram', lat: 13.0319, lng: 80.1840 },
  { name: 'Ekkatuthangal', lat: 13.0218, lng: 80.2054, aliases: ['ekkatuthangal metro', 'ekattuthangal'] },
  { name: 'Guindy', lat: 13.0067, lng: 80.2105, aliases: ['guindy i.e', 'guindy estate', 'guindy metro', 'guindy race course', 'guindy g.h'] },
  { name: 'Checkpost', lat: 13.0049, lng: 80.2202, aliases: ['guindy checkpost'] },
  { name: 'Kathipara', lat: 13.0074, lng: 80.2030, aliases: ['kathipara junction', 'butt road'] },
  { name: 'Alandur', lat: 13.0041, lng: 80.2015, aliases: ['alandur metro', 'alandur court'] },
  { name: 'St. Thomas Mount', lat: 12.9951, lng: 80.1984, aliases: ['st thomas mount', 'st. thomas mount m.r.t.s'] },
  { name: 'Adambakkam', lat: 12.9880, lng: 80.2047 },
  { name: 'Nanganallur', lat: 12.9806, lng: 80.1886, aliases: ['nanganallur road'] },
  { name: 'Puzhuthivakkam', lat: 12.9679, lng: 80.1945 },
  { name: 'Madipakkam', lat: 12.9647, lng: 80.1986, aliases: ['madipakkam koot road'] },
  { name: 'Velachery', lat: 12.9815, lng: 80.2180, aliases: ['velachery vijayanagar', 'velachery bus stand', 'vijayanagar', 'kaiveli'] },
  { name: 'Guru Nanak College', lat: 12.9905, lng: 80.2244 },
  { name: 'Tharamani', lat: 12.9863, lng: 80.2432, aliases: ['taramani', 's.r.p tools', 'srp tools'] },
  { name: 'Tidel Park', lat: 12.9896, lng: 80.2486, aliases: ['tidel park mrts'] },
  { name: 'Kandanchavadi', lat: 12.9668, lng: 80.2468, aliases: ['kandhanchavadi'] },
  { name: 'Perungudi', lat: 12.9565, lng: 80.2438 },
  { name: 'Palavakkam', lat: 12.9613, lng: 80.2564 },
  { name: 'Neelankarai', lat: 12.9488, lng: 80.2547 },
  { name: 'Injambakkam', lat: 12.9195, lng: 80.2496 },
  { name: 'Okkiyam Thoraipakkam', lat: 12.9367, lng: 80.2377, aliases: ['thoraipakkam', 'okkiyampet'] },
  { name: 'Seevaram', lat: 12.9445, lng: 80.2400 },
  { name: 'Karapakkam', lat: 12.9212, lng: 80.2298 },
  { name: 'Sholinganallur', lat: 12.9010, lng: 80.2279, aliases: ['sholinganallur p.u. office', 'shollinganallur'] },
  { name: 'Kannagi Nagar', lat: 12.9242, lng: 80.2273, aliases: ['kannagi nagar s.c.b'] },
  { name: 'Chemmanchery', lat: 12.8669, lng: 80.2266, aliases: ['chemmanchery s.c.b', 'semmenchery'] },
  { name: 'Navalur', lat: 12.8459, lng: 80.2265 },
  { name: 'Siruseri IT Park', lat: 12.8260, lng: 80.2194, aliases: ['siruchery i.t park', 'siruseri i.t. park', 'siruseri'] },
  { name: 'Kelambakkam', lat: 12.7872, lng: 80.2216 },
  { name: 'Thiruporur', lat: 12.7244, lng: 80.1897 },
  { name: 'Kovalam', lat: 12.7905, lng: 80.2504 },
  { name: 'Pattipulam', lat: 12.6950, lng: 80.2330 },
  { name: 'Mamallapuram', lat: 12.6208, lng: 80.1945, aliases: ['mahabalipuram'] },

  // South Chennai Corridors (Verified real-world coordinates)
  { name: 'Pallikaranai', lat: 12.9349, lng: 80.2071, aliases: ['kamatchi hospital', 'kamakoti nagar'] },
  { name: 'Kovilambakkam', lat: 12.9457, lng: 80.2015, aliases: ['kovilambakkam jn'] },
  { name: 'Kilkattalai', lat: 12.9570, lng: 80.1869, aliases: ['keelkattalai', 'eachangadu'] },
  { name: 'Medavakkam', lat: 12.9202, lng: 80.1872, aliases: ['medavakkam rd.jn', 'medavakkam rd junction', 'medavakkam koot road', 'medavakkam junction'] },
  { name: 'Perumbakkam', lat: 12.9055, lng: 80.1993, aliases: ['perumbakkam housing board', 'global hospital'] },
  { name: 'Vengaivasal', lat: 12.9031, lng: 80.1890, aliases: ['vengaivasal junction'] },
  { name: 'Sithalapakkam', lat: 12.8859, lng: 80.1866, aliases: ['chithalapakkam', 'sithalapakkam b.s', 'sithalapakkam main road'] },
  { name: 'Noothancheri', lat: 12.9160, lng: 80.1600, aliases: ['noothanceri', 'noothenchery'] },
  { name: 'Gowrivakkam', lat: 12.9213, lng: 80.1568 },
  { name: 'Santhoshapuram', lat: 12.9199, lng: 80.1456 },
  { name: 'Madambakkam', lat: 12.9112, lng: 80.1493 },
  { name: 'Sembakkam', lat: 12.9264, lng: 80.1650 },
  { name: 'Selaiyur', lat: 12.9225, lng: 80.1401, aliases: ['camp road', 'balaji nagar', 'selaiyur main'] },
  { name: 'East Tambaram', lat: 12.9249, lng: 80.1275, aliases: ['tambaram east', 'tambaram mcc', 'mcc'] },
  { name: 'West Tambaram', lat: 12.9249, lng: 80.1155, aliases: ['tambaram', 'tambaram west', 'tambaram bus stand'] },
  { name: 'Tambaram Sanatorium', lat: 12.9383, lng: 80.1304, aliases: ['mepz', 'sanatorium', 'tambaram sanatorium mepz'] },
  { name: 'Chromepet', lat: 12.9516, lng: 80.1462, aliases: ['chrompet', 'hasthinapuram'] },
  { name: 'Pallavaram', lat: 12.9675, lng: 80.1491, aliases: ['pallavaram b.s'] },
  { name: 'Airport', lat: 12.9941, lng: 80.1709, aliases: ['airport metro', 'chennai airport', 'meenambakkam'] },
  { name: 'Pammal', lat: 12.9746, lng: 80.1322 },
  { name: 'Anakaputhur', lat: 12.9810, lng: 80.1213 },
  { name: 'Pozhichallur', lat: 12.9877, lng: 80.1380 },
  { name: 'Thiruneermalai', lat: 12.9641, lng: 80.1149 },
  { name: 'Kovur', lat: 13.0056, lng: 80.1174 },
  { name: 'Vels University', lat: 12.9557, lng: 80.1599 },
  { name: 'Arasankazhani', lat: 12.8764, lng: 80.2081, aliases: ['arasankalani'] },
  { name: 'Ottiyambakkam', lat: 12.8611, lng: 80.1913, aliases: ['ottiambakkam'] },
  { name: 'Karanai', lat: 12.8589, lng: 80.2001, aliases: ['karanai main rd'] },
  { name: 'Mannivakkam', lat: 12.8856, lng: 80.0725 },
  { name: 'Mudichur', lat: 12.9125, lng: 80.0706 },
  { name: 'Perungalathur', lat: 12.9052, lng: 80.0956 },
  { name: 'Vandaloor Zoo', lat: 12.8794, lng: 80.0819, aliases: ['vandalur', 'vandaloor'] },
  { name: 'Kilambakkam (K.C.B.T)', lat: 12.8705, lng: 80.0785, aliases: ['kilambakkam', 'kcbt', 'kilmbakkam (k.c.b.t)'] },
  { name: 'Urapakkam', lat: 12.8634, lng: 80.0680 },
  { name: 'Guduvanchery', lat: 12.8458, lng: 80.0604, aliases: ['guduvancheri'] },
  { name: 'Maraimalai Nagar', lat: 12.7966, lng: 80.0247 },
  { name: 'Chengalpattu', lat: 12.6939, lng: 79.9757, aliases: ['chengalpattu new bus terminal', 'chengalpet', 'chenglepet n.t.'] },
  { name: 'Padappai', lat: 12.8732, lng: 80.0218 },
  { name: 'Somangalam', lat: 12.9438, lng: 80.0369 },
  { name: 'Kundrathur', lat: 12.9977, lng: 80.0972 },

  // West Chennai
  { name: 'M.G.R Koyambedu', lat: 13.0694, lng: 80.2059, aliases: ['cmbt', 'koyambedu', 'm.g.r koyambedu (c.m.b.t)', 'm.g.r.koyambedu (c.m.b.t.)', 'mmbt', 'rohini theatre'] },
  { name: 'Arumbakkam', lat: 13.0630, lng: 80.2121, aliases: ['arumbakkam metro'] },
  { name: 'Aminjikarai', lat: 13.0736, lng: 80.2244 },
  { name: 'Shenoy Nagar Metro', lat: 13.0793, lng: 80.2286, aliases: ['shenoy nagar'] },
  { name: 'Anna Nagar', lat: 13.0850, lng: 80.2101, aliases: ['anna nagar west', 'anna nagar east', 'anna nagar roundtana', 'thirumangalam'] },
  { name: 'Padi', lat: 13.0956, lng: 80.1869 },
  { name: 'Ambattur', lat: 13.1143, lng: 80.1548, aliases: ['ambathur', 'ambathur i.e', 'ambattur o.t', 'ambattur i.e'] },
  { name: 'Avadi', lat: 13.1147, lng: 80.0974 },
  { name: 'Pattabiram', lat: 13.1235, lng: 80.0628 },
  { name: 'Porur', lat: 13.0382, lng: 80.1565, aliases: ['porur junction'] },
  { name: 'Mugalivakkam', lat: 13.0209, lng: 80.1610 },
  { name: 'Moulivakkam', lat: 13.0226, lng: 80.1419 },
  { name: 'Gerugambakkam', lat: 13.0146, lng: 80.1322 },
  { name: 'Iyyappanthangal', lat: 13.0376, lng: 80.1350, aliases: ['iyyappanthanagl'] },
  { name: 'Poonamallee', lat: 13.0473, lng: 80.0945 },
  { name: 'Maduravoyal', lat: 13.0656, lng: 80.1639 },
  { name: 'Mogappair', lat: 13.0837, lng: 80.1750, aliases: ['moggappair', 'j.j nagar', 'j.j nagar west'] },
  { name: 'Collector Nagar', lat: 13.0848, lng: 80.1897 },
  { name: 'Nandambakkam', lat: 13.0170, lng: 80.1932, aliases: ['miott', 'miot'] },

  // North Chennai
  { name: 'Purasaivakkam', lat: 13.0906, lng: 80.2528, aliases: ['purasawalkam', 'doveton'] },
  { name: 'Vepery', lat: 13.0849, lng: 80.2588 },
  { name: 'Ayanavaram', lat: 13.0988, lng: 80.2339 },
  { name: 'Villivakkam', lat: 13.1086, lng: 80.2089 },
  { name: 'Perambur', lat: 13.1112, lng: 80.2338, aliases: ['perambur r.s'] },
  { name: 'Basin Bridge', lat: 13.1045, lng: 80.2683 },
  { name: 'Vallalar Nagar', lat: 13.1046, lng: 80.2782, aliases: ['mint'] },
  { name: 'Beach Station', lat: 13.0928, lng: 80.2923, aliases: ['chennai beach'] },
  { name: 'Royapuram', lat: 13.1137, lng: 80.2954 },
  { name: 'Kasimedu', lat: 13.1243, lng: 80.2959 },
  { name: 'Tondiarpet', lat: 13.1265, lng: 80.2896, aliases: ['tondiarpet depot'] },
  { name: 'Tollgate', lat: 13.1408, lng: 80.2981 },
  { name: 'Theradi', lat: 13.1538, lng: 80.3005 },
  { name: 'Thiruvottriyur', lat: 13.1601, lng: 80.3025, aliases: ['thiruvottiyur'] },
  { name: 'Wimco Nagar', lat: 13.1786, lng: 80.3082 },
  { name: 'Ennore', lat: 13.2156, lng: 80.3204 },
  { name: 'Moolakadai', lat: 13.1277, lng: 80.2423 },
  { name: 'Madhavaram', lat: 13.1488, lng: 80.2306, aliases: ['madhavaram mmbt'] },
  { name: 'Thiru. Vi. Ka Nagar', lat: 13.1211, lng: 80.2314, aliases: ['t.v.k nagar'] },
  { name: 'Kolathur', lat: 13.1240, lng: 80.2121 },
  { name: 'Redhills', lat: 13.1897, lng: 80.1872, aliases: ['red hills'] },
  { name: 'Minjur', lat: 13.2775, lng: 80.2584 },
];

function normalizeName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

const STOP_LOOKUP = new Map<string, StopCoord>();
for (const stop of CHENNAI_STOPS_GEO) {
  STOP_LOOKUP.set(normalizeName(stop.name), stop);
  if (stop.aliases) {
    for (const a of stop.aliases) {
      STOP_LOOKUP.set(normalizeName(a), stop);
    }
  }
}

function tokenizeName(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function getStopCoordinates(stopName: string): StopCoord | null {
  const norm = normalizeName(stopName);
  if (!norm) return null;
  const exact = STOP_LOOKUP.get(norm);
  if (exact) return exact;

  // Tight whole-word match only (avoids false matches like "East" or "Nagar")
  const tokens = ` ${tokenizeName(stopName)} `;
  let best: { stop: StopCoord; len: number } | null = null;
  for (const stop of CHENNAI_STOPS_GEO) {
    const candidates = [stop.name, ...(stop.aliases || [])];
    for (const cand of candidates) {
      const cTok = tokenizeName(cand);
      if (cTok.length >= 6 && tokens.includes(` ${cTok} `)) {
        if (!best || cTok.length > best.len) {
          best = { stop, len: cTok.length };
        }
      }
    }
  }
  return best ? best.stop : null;
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.max(20, Math.round(km * 1000))} m`;
  }
  return `${km.toFixed(1)} km`;
}

/** Find all routes (pinned + master 699 catalog) that pass through a given stop */
export function getRoutesPassingStop(stopName: string, limit = 16): string[] {
  const target = getStopCoordinates(stopName);
  const needles = new Set<string>([normalizeName(stopName)]);
  if (target) {
    needles.add(normalizeName(target.name));
    (target.aliases || []).forEach((a) => needles.add(normalizeName(a)));
  }

  const matched = new Set<string>();

  for (const corridor of PINNED_CORRIDORS) {
    const cFrom = tokenizeName(corridor.from);
    const cTo = tokenizeName(corridor.to);
    const hit = [...needles].some((n) => n.length >= 5 && (cFrom === n || cTo === n));
    if (hit) {
      corridor.busNumbers.forEach((b) => matched.add(b));
    }
  }

  for (const route of ALL_MTC_ROUTES) {
    if (matched.size >= limit) break;
    const allStops = [route.origin, ...route.via, route.destination];
    const hit = allStops.some((st) => {
      const sNorm = normalizeName(st);
      const sTok = ` ${tokenizeName(st)} `;
      return [...needles].some((n) => {
        if (n.length < 4) return false;
        if (sNorm === n) return true;
        return n.length >= 6 && sTok.includes(` ${n} `);
      });
    });
    if (hit) {
      matched.add(route.routeNo);
    }
  }

  return [...matched].slice(0, limit);
}

/** Return closest Chennai MTC stops ranked by real GPS distance */
export function findNearestStops(lat: number, lng: number, limit = 8): NearbyStopInfo[] {
  const sorted = CHENNAI_STOPS_GEO.map((stop) => ({
    ...stop,
    distanceKm: haversineKm(lat, lng, stop.lat, stop.lng),
  })).sort((a, b) => a.distanceKm - b.distanceKm);

  return sorted.slice(0, limit).map((stop) => ({
    ...stop,
    routes: getRoutesPassingStop(stop.name, 10),
  }));
}

/** Resolve ordered [lat, lng] stops for ANY of the 699 MTC catalog routes, interpolating unknowns cleanly */
export function getPlottedStopsForCatalogRoute(route: MtcCatalogRoute): PlottedStop[] {
  const rawNames = [route.origin, ...route.via, route.destination].filter(
    (s, idx, arr) => idx === 0 || s.toLowerCase() !== arr[idx - 1].toLowerCase()
  );

  const resolved: (PlottedStop | null)[] = rawNames.map((name) => {
    const coord = getStopCoordinates(name);
    return coord ? { name, lat: coord.lat, lng: coord.lng, isExact: true } : null;
  });

  const knownIndices = resolved
    .map((v, i) => (v ? i : -1))
    .filter((i) => i !== -1);

  if (knownIndices.length === 0) {
    return [];
  }

  if (knownIndices.length === 1) {
    const only = resolved[knownIndices[0]]!;
    return [only];
  }

  // Linearly interpolate intermediate unknown stops between their nearest known neighbors
  const filled: PlottedStop[] = [];
  for (let i = 0; i < rawNames.length; i++) {
    if (resolved[i]) {
      filled.push(resolved[i]!);
      continue;
    }
    const prevIdx = [...knownIndices].reverse().find((k) => k < i);
    const nextIdx = knownIndices.find((k) => k > i);
    if (prevIdx !== undefined && nextIdx !== undefined) {
      const a = resolved[prevIdx]!;
      const b = resolved[nextIdx]!;
      const t = (i - prevIdx) / (nextIdx - prevIdx);
      filled.push({
        name: rawNames[i],
        lat: a.lat + (b.lat - a.lat) * t,
        lng: a.lng + (b.lng - a.lng) * t,
        isExact: false,
      });
    }
  }

  return filled;
}
