// The scraped shop list, and the check of a surveyed shop against it.
//
// The list holds real phone numbers, so it is not part of the source code: public/leads is ignored by git.
// Until there is a server, every browser loads the whole file and compares here.
import { SAMPLE_SHOPS } from './sampleShops';
import { foundId } from './model';
import type { ShopCheck, ShopDetails, Survey } from './types';

export const KINDS = ['Shop', 'Worker or service', 'Company', 'Other business'] as const;

export interface ListedShop {
  id: string; name: string; type: string; kind: number; address: string; pin: string; phone: string; website: string;
  lat: number; lng: number; area: string; reviews: number; rating: number; hours: boolean;
  /** Listings that look like the same shop share a number; 0 means none do. */
  repeat: number;
  /** The survey that added this shop to the list. Scraped shops have none. */
  surveyId?: string;
}
export type ListRow = [string, string, string, number, string, string, string, string, number, number, number, number, number, number, number];
interface ListFile { scraped: string; areas: string[]; rows: ListRow[] }
export interface Indexed extends ListedShop { bigrams: Map<string, number>; size: number; words: Set<string>; url: string }
export interface ShopList { shops: ListedShop[]; areas: string[]; byId: Map<string, ListedShop>; full: boolean; scraped: string; find: (shop: SurveyedShop, found?: Indexed[]) => Match[] }

export type Signal = 'contact' | 'website' | 'name' | 'address' | 'location';
export interface Match { shop: ListedShop; signals: Signal[]; metres: number; strong: boolean }
export type SurveyedShop = Pick<ShopDetails, 'name' | 'address' | 'contact' | 'pin' | 'website'> & { lat: number; lng: number };

/** A shop at most this far away counts as "same location". Phone GPS is usually this good outdoors. */
const SAME_SPOT = 30;
/** Name and address are only compared nearby: hundreds of shops share names such as "Mahavir Electric". */
const NEARBY = 1000;
/** A number or website on this many listings is a company helpline or a placeholder. */
const SHARED = 4;
export const MAX_SHOWN = 5;
export const NOT_CHECKED: ShopCheck = { status: 'open', reason: '', confirmed: [], fixes: {}, by: '', at: '' };
/** Shops found by surveyors were already approved, so they start as existing. */
export const checkOf = (checks: Record<string, ShopCheck>, s: ListedShop): ShopCheck => checks[s.id] ?? (s.surveyId ? { ...NOT_CHECKED, status: 'exists' } : NOT_CHECKED);

const PLAIN = new Set('and the of in at shop shops store stores hardware hardwares electric electrical electricals electricles electronics electronic paint paints plywood plumbing plumber sanitary mart centre center traders trader trading co company pvt ltd private limited enterprises enterprise india mumbai new shree shri sri sree services service tools tool works repair repairs mobile lights lighting light dealer supplier suppliers'.split(' '));
const ADDRESS_PLAIN = new Set('shop no number road rd marg street st lane near nr opp opposite behind beside next to the and of in at floor ground gr first bldg building chs chsl ltd society soc east west e w sector sec plot room gala mumbai navi thane maharashtra india station stn above below'.split(' '));
const words = (s: string) => s.normalize('NFKC').toLowerCase().replace(/&/g, ' and ').replace(/['’`.]/g, '').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
const nameCore = (s: string) => { const all = words(s); const own = all.filter((w) => !PLAIN.has(w)); return (own.length ? own : all).join(''); };
const pairsOf = (s: string) => { const m = new Map<string, number>(); for (let i = 0; i < s.length - 1; i++) { const p = s.slice(i, i + 2); m.set(p, (m.get(p) ?? 0) + 1); } return m; };
const addressWords = (s: string) => new Set(words(s.replace(/\b\d{6}\b/g, ' ')).filter((w) => !ADDRESS_PLAIN.has(w)));
export const phoneDigits = (s: string) => { const d = s.replace(/\D/g, '').replace(/^0+/, ''); return d.length === 12 && d.startsWith('91') ? d.slice(2) : d; };
const urlKey = (s: string) => s.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
export const metresBetween = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => Math.hypot((a.lat - b.lat) * 110574, (a.lng - b.lng) * 111320 * Math.cos((a.lat * Math.PI) / 180));

function alike(a: Map<string, number>, aSize: number, b: Map<string, number>, bSize: number) {
  if (!aSize || !bSize) return 0;
  let same = 0;
  for (const [k, n] of a) same += Math.min(n, b.get(k) ?? 0);
  return (2 * same) / (aSize + bSize);
}

/** Neighbours share street and area words, so when both addresses carry a shop or building number, those have to agree. */
function sameAddress(a: Set<string>, b: Set<string>) {
  let shared = 0;
  let numbers = 0;
  for (const w of a) if (b.has(w)) { shared++; if (/\d/.test(w)) numbers++; }
  if (shared < 3 || shared / Math.min(a.size, b.size) < 0.75 || shared / Math.max(a.size, b.size) < 0.5) return false;
  const numbered = (s: Set<string>) => [...s].some((w) => /\d/.test(w));
  return numbered(a) && numbered(b) ? numbers > 0 && [...a].filter((w) => /\d/.test(w)).every((w) => b.has(w)) : shared >= 4;
}

const indexed = (s: ListedShop): Indexed => {
  const core = nameCore(s.name);
  return { ...s, bigrams: pairsOf(core), size: Math.max(core.length - 1, 0), words: addressWords(s.address), url: urlKey(s.website) };
};

export function makeList(file: ListFile, full: boolean): ShopList {
  const index: Indexed[] = file.rows.map(([id, name, type, kind, address, pin, phone, website, lat, lng, area, reviews, rating, hours, repeat]) =>
    indexed({ id, name, type, kind, address, pin, phone, website, lat, lng, area: file.areas[area], reviews, rating, hours: hours === 1, repeat }));
  const uses = (pick: (s: Indexed) => string) => { const m = new Map<string, number>(); for (const s of index) { const v = pick(s); if (v) m.set(v, (m.get(v) ?? 0) + 1); } return m; };
  const phones = uses((s) => s.phone);
  const urls = uses((s) => s.url);

  /** Everything on the list that shares a contact, website, name, address or spot with the surveyed shop, likeliest first. */
  const find = (survey: SurveyedShop, added: Indexed[] = []): Match[] => {
    const contact = phoneDigits(survey.contact);
    const url = urlKey(survey.website ?? '');
    const core = nameCore(survey.name);
    const bigrams = pairsOf(core);
    const place = addressWords(survey.address);
    const found: (Match & { score: number })[] = [];
    for (const s of added.length ? [...index, ...added] : index) {
      const metres = metresBetween(survey, s);
      const signals: Signal[] = [];
      if (contact.length >= 8 && s.phone === contact && (phones.get(contact) ?? 0) < SHARED) signals.push('contact');
      if (url && s.url === url && (urls.get(url) ?? 0) < SHARED) signals.push('website');
      let name = 0;
      if (metres <= NEARBY) {
        name = alike(bigrams, Math.max(core.length - 1, 0), s.bigrams, s.size);
        if (name >= 0.75) signals.push('name');
        if (sameAddress(place, s.words)) signals.push('address');
        if (metres <= SAME_SPOT) signals.push('location');
      }
      if (!signals.length) continue;
      const has = (x: Signal) => signals.includes(x);
      const strong = has('contact') || has('website') || (has('name') && (has('location') || has('address')));
      const score = (has('contact') ? 6 : 0) + (has('website') ? 5 : 0) + (has('name') ? 4 : name) + (has('address') ? 2 : 0) + (has('location') ? 1 : 0) - metres / 10000;
      found.push({ shop: s, signals, metres, strong, score });
    }
    return found.sort((a, b) => Number(b.strong) - Number(a.strong) || b.score - a.score);
  };
  return { shops: index, areas: file.areas, byId: new Map(index.map((s) => [s.id, s])), full, scraped: file.scraped, find };
}

/** Shops that surveyors found and a validator approved. They join the list at once, so nobody is paid in full for them twice. */
export function foundShops(list: ShopList, surveys: Survey[]): Indexed[] {
  return surveys.filter((s) => s.shop && !s.removed && s.validator === 'Approved' && s.admin !== 'Rejected' && s.listing && !s.listing.shopId).map((s) => {
    const shop = s.shop!;
    let area = '';
    let best = Infinity;
    for (const l of list.shops) { const m = metresBetween(s, l); if (m < best) { best = m; area = l.area; } }
    return indexed({ id: foundId(s.id), surveyId: s.id, name: shop.name, type: s.shopTypes.join(', ') || s.tags.join(', '), kind: 0, address: `${shop.address}, ${shop.city}, ${shop.state} ${shop.pin}`, pin: shop.pin, phone: phoneDigits(shop.contact), website: shop.website ?? '', lat: s.lat, lng: s.lng, area, reviews: 0, rating: 0, hours: false, repeat: 0 });
  });
}

let loading: Promise<ShopList> | undefined;
/** Loads the list once. Without the data file only the invented sample shops are there. */
export const loadShops = () => (loading ??= (async () => {
  const sample: ListFile = { scraped: '', areas: ['Sample area'], rows: SAMPLE_SHOPS };
  try {
    const res = await fetch('leads/shops.json');
    if (!res.ok) return makeList(sample, false);
    const file = (await res.json()) as ListFile;
    const area = file.areas.length;
    return makeList({ ...file, areas: [...file.areas, 'Sample area'], rows: [...file.rows, ...SAMPLE_SHOPS.map((r) => r.with(10, area) as ListRow)] }, true);
  } catch {
    return makeList(sample, false);
  }
})());

export type FieldState = 'ok' | 'doubtful' | 'missing';
export interface FieldCheck { key: 'name' | 'type' | 'address' | 'pin' | 'phone' | 'location'; label: string; value: string; state: FieldState; why: string }
const PREMISES = /\b(shop|gala|unit|plot|office|room|house|flat|stall|bldg|building|chawl|chsl?|tower|complex|apartment|plaza|market|estate|compound|society)\b|no\.?\s*\d|^\s*[a-z]?-?\d+/i;
const PLUS_CODE = /^[23456789CFGHJMPQRVWX]{4}\+/;

/** The listing with the validator's corrections on top. */
export const corrected = (s: ListedShop, check?: ShopCheck): ListedShop => ({ ...s, ...check?.fixes });

/** The six details a listing must have before a validator can confirm it. */
export function fieldChecks(s: ListedShop, confirmed: string[] = []): FieldCheck[] {
  const f = (key: FieldCheck['key'], label: string, value: string, missing: boolean, doubt = ''): FieldCheck => ({
    key, label, value, state: missing ? 'missing' : doubt && !confirmed.includes(key) ? 'doubtful' : 'ok', why: missing ? 'Not in the scraped data' : confirmed.includes(key) ? '' : doubt,
  });
  return [
    f('name', 'Shop name', s.name, !s.name.trim(), words(s.name).every((w) => PLAIN.has(w)) ? 'A general description, not a shop’s own name' : ''),
    f('type', 'Shop type', s.type, !s.type),
    f('address', 'Address', s.address, !s.address, PLUS_CODE.test(s.address) ? 'Starts with a map code instead of a shop number' : !PREMISES.test(s.address) ? 'No shop, plot or building in it' : ''),
    f('pin', 'PIN code', s.pin, !/^\d{6}$/.test(s.pin)),
    f('phone', 'Contact number', s.phone, !s.phone, /^18(00|60)/.test(s.phone) ? 'Company helpline, not the shop' : ''),
    f('location', 'Map location', `${s.lat.toFixed(5)}, ${s.lng.toFixed(5)}`, !s.lat || !s.lng),
  ];
}

/** How sure the listing itself makes us that the shop is really there. */
export function existence(s: ListedShop): { level: 'Likely' | 'Unsure' | 'Weak'; clues: string[] } {
  const clues = [
    s.reviews ? `${s.reviews} customer review${s.reviews === 1 ? '' : 's'}, rated ${s.rating.toFixed(1)}` : 'No customer reviews',
    s.hours ? 'Opening hours listed' : 'No opening hours',
    s.phone ? 'Has a contact number' : 'No contact number',
    ...(s.website ? ['Has a website or online page'] : []),
  ];
  const points = (s.reviews >= 10 ? 2 : s.reviews > 0 ? 1 : 0) + (s.hours ? 1 : 0) + (s.phone ? 1 : 0);
  return { level: points >= 4 ? 'Likely' : points <= 1 ? 'Weak' : 'Unsure', clues };
}

/** Areas nobody was given yet are shared out in order, so neighbouring areas stay with one validator. */
export function areaOwners(list: ShopList, validators: string[], chosen: Record<string, string>): Record<string, string> {
  if (!validators.length) return { ...chosen };
  const count = new Map<string, number>();
  for (const s of list.shops) count.set(s.area, (count.get(s.area) ?? 0) + 1);
  const areas = list.areas.filter((a) => a !== 'Sample area');
  const total = areas.reduce((t, a) => t + (count.get(a) ?? 0), 0) || 1;
  let before = 0;
  const owners: Record<string, string> = {};
  for (const a of areas) {
    const n = count.get(a) ?? 0;
    owners[a] = validators[Math.min(validators.length - 1, Math.floor(((before + n / 2) / total) * validators.length))];
    before += n;
  }
  owners['Sample area'] = validators.includes('VD-00003') ? 'VD-00003' : validators[0];
  return { ...owners, ...chosen };
}
