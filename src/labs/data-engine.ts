import { mean, random } from './math';

export const regions = ['EU', 'NA', 'LATAM', 'APAC'] as const;
export type Region = typeof regions[number];
export const seed = 1995;

export function nextStream(state: StreamState, arrivalRate: number, capacity: number): StreamState {
  const tick = state.tick + 1;
  const incoming = Math.max(0, Math.round(arrivalRate * (.85 + random(seed + tick)() * .30)));
  const processed = Math.min(state.backlog + incoming, capacity);
  const remaining = state.backlog + incoming - processed;
  const backlog = Math.min(remaining, 480);
  const dropped = remaining - backlog;
  return { tick, incoming, processed, backlog, dropped: state.dropped + dropped, history: [...state.history, { tick, incoming, processed, backlog }].slice(-60) };
}

export type StreamState = {
  tick: number; incoming: number; processed: number; backlog: number; dropped: number;
  history: { tick: number; incoming: number; processed: number; backlog: number }[];
};

export const startStream = (): StreamState => ({ tick: 0, incoming: 0, processed: 0, backlog: 0, dropped: 0, history: [] });

const utf8 = new TextEncoder();

export function keyHash(key: string) {
  let hash = 0x811c9dc5;
  for (const byte of utf8.encode(key)) hash = Math.imul(hash ^ byte, 0x01000193);
  return hash >>> 0;
}

export function partition(count: number, skew: number) {
  const rng = random(seed);
  const perBucket = Array.from({ length: count }, () => ({ normal: 0, hot: 0 }));
  const hotBucket = keyHash('client-vip') % count;
  for (let index = 0; index < 360; index++) {
    const roll = rng();
    const key = 'client-' + Math.floor(rng() * 83);
    if (roll < skew) perBucket[hotBucket].hot++;
    else perBucket[keyHash(key) % count].normal++;
  }
  return { perBucket, hotBucket, imbalance: Math.max(...perBucket.map(row => row.normal + row.hot)) / (360 / count) };
}

export type RawOrder = { id: string; amount: number; region: Region };

export function cleanBatch(error: number) {
  const rng = random(seed);
  const raw: RawOrder[] = Array.from({ length: 28 }, (_, i) => {
    const invalid = rng() < error;
    const kind = rng();
    const amount = Math.round(15 + rng() * 180);
    return {
      id: 'ORD-' + (invalid && kind < .54 && i > 0 ? i - 1 : i).toString().padStart(3, '0'),
      amount: invalid && kind >= .54 ? -amount : amount,
      region: regions[Math.floor(rng() * regions.length)],
    };
  });

  const seen = new Set<string>();
  const audit = raw.map(row => {
    const status = row.amount <= 0 ? 'amount' : seen.has(row.id) ? 'duplicate' : 'valid';
    if (status === 'valid') seen.add(row.id);
    return { ...row, status } as const;
  });
  const clean = audit.filter(row => row.status === 'valid');
  const gold = regions.map(region => {
    const rows = clean.filter(row => row.region === region);
    return { region, count: rows.length, revenue: rows.reduce((sum, row) => sum + row.amount, 0) };
  });
  return { raw, audit, clean, gold };
}

export const customers = [
  { id: 'C-10', name: 'Alba Studio', region: 'EU' },
  { id: 'C-11', name: 'Pacific Works', region: 'APAC' },
  { id: 'C-12', name: 'North Works', region: 'NA' },
  { id: 'C-13', name: 'Sur Lab', region: 'LATAM' },
] as const;

export const facts = [
  { id: 'ORD-101', customer: 'C-10', amount: 125, day: 1 },
  { id: 'ORD-102', customer: 'C-11', amount: 74, day: 1 },
  { id: 'ORD-103', customer: 'C-14', amount: 138, day: 2 },
  { id: 'ORD-104', customer: 'C-12', amount: 59, day: 2 },
  { id: 'ORD-105', customer: 'C-10', amount: 96, day: 2 },
  { id: 'ORD-106', customer: 'C-13', amount: 151, day: 3 },
  { id: 'ORD-107', customer: 'C-12', amount: 88, day: 3 },
] as const;

export function joinOrders(keepUnknown: boolean, duplicate: boolean) {
  const dimension = duplicate ? [...customers, { ...customers[0], name: 'Alba Studio Alt' }] : customers;
  return facts.flatMap<{ id: string; customer: string; amount: number; day: number; name: string | null; region: Region | null }>(order => {
    const matches = dimension.filter(customer => customer.id === order.customer);
    if (!matches.length) return keepUnknown ? [{ ...order, name: null, region: null }] : [];
    return matches.map(customer => ({ ...order, name: customer.name, region: customer.region }));
  });
}

export type SearchState = { tick: number; low: number; high: number; current: number | null; found: boolean; done: boolean };

export function startSearch(size: number): SearchState {
  return { tick: 0, low: 0, high: size - 1, current: null, found: false, done: false };
}

export function nextSearch(state: SearchState, binary: boolean, target: number): SearchState {
  if (state.done) return state;
  const { low, high } = state;
  const pivot = binary ? Math.floor((low + high) / 2) : low;
  if (pivot === target) return { ...state, tick: state.tick + 1, current: pivot, found: true, done: true };
  const lower = binary && pivot > target ? low : pivot + 1;
  const upper = binary && pivot > target ? pivot - 1 : high;
  return { tick: state.tick + 1, low: lower, high: upper, current: pivot, found: false, done: lower > upper };
}

export function dashboardDay(day: number, promotion: boolean) {
  const rng = random(seed + day * 39);
  return regions.map((region, i) => {
    const wave = 1 + .21 * Math.sin(day * Math.PI * 2 / 7 - 1.1) + day * .009;
    const sessions = Math.round((460 - i * 58 + rng() * 70) * wave);
    const carts = Math.round(sessions * (.12 + rng() * .035 + (promotion ? .037 : 0)));
    const orders = Math.round(carts * (.52 + rng() * .13));
    const revenue = orders * (55 + i * 7 + Math.round(rng() * 9));
    const target = 2000 - i * 235 + day * 27;
    return { region, sessions, carts, orders, revenue, target };
  });
}

export function dashboardTotals(day: number, promotion: boolean, region: Region | 'all') {
  return dashboardDay(day, promotion).filter(row => region === 'all' || row.region === region).reduce((total, row) => ({
    sessions: total.sessions + row.sessions, carts: total.carts + row.carts, orders: total.orders + row.orders,
    revenue: total.revenue + row.revenue, target: total.target + row.target,
  }), { sessions: 0, carts: 0, orders: 0, revenue: 0, target: 0 });
}

export type Trial = { tick: number; n: number; a: number; b: number };

export function nextTrial(state: Trial, effect: number, batch: number): Trial {
  const rng = random(seed + state.tick * 239);
  let a = state.a;
  let b = state.b;
  for (let i = 0; i < batch; i++) {
    if (rng() < .18) a++;
    if (rng() < .18 + effect) b++;
  }
  return { tick: state.tick + 1, n: state.n + batch, a, b };
}

export function trialStats({ n, a, b }: Trial) {
  const rateA = n ? a / n : 0;
  const rateB = n ? b / n : 0;
  const lift = rateB - rateA;
  const error = n ? 1.96 * Math.sqrt((rateA * (1 - rateA) + rateB * (1 - rateB)) / n) : 0;
  return { rateA, rateB, lift, lower: lift - error, upper: lift + error, enough: [a, b, n - a, n - b].every(count => count >= 10) };
}

export function forecast(window: number) {
  const rng = random(seed);
  const values = Array.from({ length: 42 }, (_, day) =>
    Math.round(85 + day * .8 + Math.sin(day * 2 * Math.PI / 7) * 13 + (day >= 28 ? 30 : 0) + (rng() - .5) * 12));
  const split = 24;
  const predicted = values.slice(split).map((actual, i) => {
    const day = split + i;
    const moving = mean(values.slice(day - window, day));
    return { day: day + 1, actual, moving, naive: values[day - 1] };
  });
  return { values, split, predicted, movingMAE: mean(predicted.map(point => Math.abs(point.actual - point.moving))), naiveMAE: mean(predicted.map(point => Math.abs(point.actual - point.naive))) };
}
