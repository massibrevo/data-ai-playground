import { copy, type Locale } from '../locale';
import { normal, random } from './math';

export const corpus = [
  { id: 'doc-1', title: copy('Consegne', 'Deliveries', 'Entregas'), body: copy('Le consegne standard partono entro 2 giorni lavorativi. Il numero di tracciamento appare nella pagina degli ordini.', 'Standard deliveries leave within 2 business days. The tracking number appears on the orders page.', 'Los envíos estándar salen en 2 días laborables. El número de seguimiento aparece en la página de pedidos.') },
  { id: 'doc-2', title: copy('Conservazione dei log', 'Log retention', 'Conservación de registros'), body: copy('I log degli ordini vengono conservati per 30 giorni. Le metriche aggregate possono essere mantenute per 12 mesi.', 'Order logs are retained for 30 days. Aggregated metrics may be kept for 12 months.', 'Los registros de pedidos se conservan durante 30 días. Las métricas agregadas pueden mantenerse 12 meses.') },
  { id: 'doc-3', title: copy('Resi', 'Returns', 'Devoluciones'), body: copy('I resi sono accettati entro 14 giorni dalla consegna. Per un rimborso occorre indicare il numero di reso.', 'Returns are accepted within 14 days of delivery. Refunds require a return number.', 'Se aceptan devoluciones en los 14 días posteriores a la entrega. Para un reembolso hace falta el número de devolución.') },
  { id: 'doc-4', title: copy('Fatture', 'Invoices', 'Facturas'), body: copy('Puoi scaricare le fatture completate dalla pagina di fatturazione. Gli importi sono mostrati in euro.', 'You can download finalized invoices from the billing page. Amounts are shown in euros.', 'Puedes descargar las facturas finalizadas desde la página de facturación. Los importes se muestran en euros.') },
  { id: 'doc-5', title: copy('Aggiornamento BI', 'BI refresh', 'Actualización BI'), body: copy('La dashboard di vendita si aggiorna ogni ora. L’avviso scatta se il dato più recente ha più di 90 minuti.', 'The sales dashboard refreshes hourly. An alert fires if the latest data is more than 90 minutes old.', 'El cuadro de ventas se actualiza cada hora. Se activa una alerta si los datos más recientes tienen más de 90 minutos.') },
];

export const questions = [
  copy('Quanti giorni conservate i log degli ordini?', 'How many days are order logs retained?', '¿Cuántos días se conservan los registros de pedidos?'),
  copy('Quando si aggiorna la dashboard di vendita?', 'When does the sales dashboard refresh?', '¿Cuándo se actualiza el cuadro de ventas?'),
  copy('Come funziona la telemetria di un satellite?', 'How does satellite telemetry work?', '¿Cómo funciona la telemetría de un satélite?'),
];

const stopwords = new Set(('a ad al alla alle are as by ce che come como con cuando cuantos dalla de dei del della degli di do does e el en for from gli ha has how i il in is it la las le les lo los many mas more nel nella of on or para per por puo quante quanti que quien se si su than the to un una unas unos within when y').split(' '));

export function tokens(value: string) {
  const clean = value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  return (clean.match(/[\p{L}\p{N}]+/gu) ?? []).filter(term => term.length > 1 && !stopwords.has(term));
}

export function searchDocs(query: string, locale: Locale) {
  const terms = [...new Set(tokens(query))];
  const docs = corpus.map(doc => ({
    ...doc,
    words: tokens(doc.title[locale] + ' ' + doc.body[locale]),
  }));
  const average = docs.reduce((sum, doc) => sum + doc.words.length, 0) / docs.length;
  const k1 = 1.35;
  const b = .75;
  return docs.map(doc => {
    const matches: string[] = [];
    let score = 0;
    for (const word of terms) {
      const frequency = doc.words.filter(term => term === word).length;
      if (!frequency) continue;
      matches.push(word);
      const documentFrequency = docs.filter(row => row.words.includes(word)).length;
      const inverse = Math.log(1 + (docs.length - documentFrequency + .5) / (documentFrequency + .5));
      score += inverse * frequency * (k1 + 1) / (frequency + k1 * (1 - b + b * doc.words.length / average));
    }
    return { id: doc.id, title: doc.title[locale], text: doc.body[locale], matches, score };
  }).filter(doc => doc.score > 0).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

export function excerpt(doc: ReturnType<typeof searchDocs>[number]) {
  const sentences = doc.text.match(/[^.!?]+[.!?]?/g) ?? [doc.text];
  const score = (sentence: string) => {
    const words = tokens(sentence);
    return doc.matches.filter(term => words.includes(term)).length;
  };
  return sentences.reduce((best, sentence) => score(sentence) > score(best) ? sentence : best).trim();
}

type Policy = 'supported' | 'unsupported';
type AgentStage = 'plan' | 'search' | 'review' | 'done' | 'failed';
export type AgentEvent = { round: number; stage: 'plan' | 'search' | 'review'; outcome: 'query' | 'source' | 'missing' | 'accepted' | 'rejected'; query?: string; document?: string };
export type AgentState = {
  tick: number; round: number; stage: AgentStage; query: string; hit?: ReturnType<typeof searchDocs>[number]; events: AgentEvent[];
};

const agentQueries = {
  supported: [copy('fatture', 'invoices', 'facturas'), questions[0], copy('log 30 giorni', 'logs 30 days', 'registros 30 días')],
  unsupported: [copy('orbite satellitari', 'satellite orbit', 'órbita satelital'), copy('telemetria spaziale', 'space telemetry', 'telemetría espacial'), copy('sonde e altitudine', 'probe altitude', 'sondas y altitud')],
};

export const startAgent = (): AgentState => ({ tick: 0, round: 1, stage: 'plan', query: '', events: [] });

export function agentStep(state: AgentState, policy: Policy, limit: number, locale: Locale): AgentState {
  const { tick, round, stage, events, hit } = state;
  if (stage === 'done' || stage === 'failed') return state;
  if (stage === 'plan') {
    const query = agentQueries[policy][round - 1][locale];
    return { ...state, tick: tick + 1, stage: 'search', query, hit: undefined, events: [...events, { round, stage, outcome: 'query', query }] };
  }
  if (stage === 'search') {
    const [found] = searchDocs(state.query, locale);
    return { ...state, tick: tick + 1, stage: 'review', hit: found, events: [...events, { round, stage, outcome: found ? 'source' : 'missing', document: found?.id }] };
  }
  const accepted = policy === 'supported' && hit?.id === 'doc-2' && tokens(hit.text).includes('30');
  return {
    ...state, tick: tick + 1, round: !accepted && round < limit ? round + 1 : round,
    stage: accepted ? 'done' : round >= limit ? 'failed' : 'plan',
    events: [...events, { round, stage, outcome: accepted ? 'accepted' : 'rejected', document: hit?.id }],
  };
}

export const jobs = [
  { id: 'source', label: copy('Importa', 'Import', 'Importa'), parents: [], x: 74, y: 120 },
  { id: 'validate', label: copy('Valida', 'Validate', 'Valida'), parents: ['source'], x: 236, y: 63 },
  { id: 'profile', label: copy('Calcola profilo', 'Profile', 'Perfila'), parents: ['source'], x: 236, y: 177 },
  { id: 'publish', label: copy('Pubblica', 'Publish', 'Publica'), parents: ['validate', 'profile'], x: 405, y: 120 },
  { id: 'monitor', label: copy('Monitora', 'Monitor', 'Monitorea'), parents: ['publish'], x: 574, y: 120 },
] as const;

export type JobStatus = 'pending' | 'retry' | 'success' | 'failed' | 'blocked';
type JobId = typeof jobs[number]['id'];
export type Orchestration = { tick: number; state: Record<JobId, { status: JobStatus; attempts: number }> };

export function startDag(): Orchestration {
  const pending = { status: 'pending', attempts: 0 } as const;
  return { tick: 0, state: { source: pending, validate: pending, profile: pending, publish: pending, monitor: pending } };
}

export function dagStep(run: Orchestration, failFirst: boolean, retries: number): Orchestration {
  const state = { ...run.state };
  for (const job of jobs) {
    const current = run.state[job.id];
    if (current.status !== 'pending' && current.status !== 'retry') continue;
    const parents = job.parents.map(id => run.state[id].status);
    if (parents.some(parent => parent === 'failed' || parent === 'blocked')) {
      state[job.id] = { ...current, status: 'blocked' };
    } else if (parents.every(parent => parent === 'success')) {
      const attempts = current.attempts + 1;
      const failed = failFirst && job.id === 'validate' && attempts === 1;
      state[job.id] = { attempts, status: failed ? retries >= attempts ? 'retry' : 'failed' : 'success' };
    }
  }
  return { tick: run.tick + 1, state };
}

export function dagDone(run: Orchestration) {
  return Object.values(run.state).every(job => job.status !== 'pending' && job.status !== 'retry');
}

const bins = [-1.5, -.75, 0, .75, 1.5];

function histogram(seed: number, count: number, offset: number) {
  const rng = random(seed);
  const hits = Array.from({ length: bins.length + 1 }, () => 0);
  for (let i = 0; i < count; i++) {
    const value = normal(rng) + offset;
    const next = bins.findIndex(threshold => value < threshold);
    hits[next < 0 ? bins.length : next]++;
  }
  return hits.map(countInBin => (countInBin + .5) / (count + hits.length * .5));
}

const reference = histogram(1781, 1800, 0);

export function driftWindow(tick: number, shift: number) {
  const current = histogram(8101 + 239 * tick, 480, Math.min(tick / 12, 1) * shift);
  const psi = current.reduce((sum, pct, i) => sum + (pct - reference[i]) * Math.log(pct / reference[i]), 0);
  return { reference, current, psi };
}
