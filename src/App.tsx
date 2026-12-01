import { useEffect, useRef, useState, type ComponentType } from 'react';
import {
  Activity, BarChart3, BookOpen, Box, BrainCircuit, Check, ChevronRight, CirclePlay, Database,
  Github, Globe2, Grid2X2, Layers3, Menu, Radio, ScatterChart, Search, Sparkles, X, type LucideIcon,
} from 'lucide-react';
import { labs, phases, type Lab, type LabId, type Phase, type PhaseId } from './curriculum';
import { copy, strings, type Locale } from './locale';
import { glossary } from './glossary';
import { HeroIllustration } from './ui/Hero';
import { ABTestLab, DashboardLab, ForecastLab } from './labs/Analytics';
import { IndexLab, JoinsLab, MedallionLab, PartitionLab, StreamLab } from './labs/Engineering';
import { SqlLab } from './labs/Sql';
import { KMeansLab, KNNLab, LinearLab, LogisticLab, PCALab, TreeLab } from './labs/ML';
import { NeuralLab } from './labs/Neural';
import { AgentsLab, RagLab } from './labs/GenAI';
import { DagLab, DriftLab } from './labs/Ops';

const repository = 'https://github.com/massibrevo/data-ai-playground';
const phaseUI: Record<PhaseId, { icon: LucideIcon; tone: string }> = {
  ingestione: { icon: Radio, tone: '#8faaff' },
  trasformazione: { icon: Layers3, tone: '#b5a2f5' },
  sql: { icon: Database, tone: '#7bdcd0' },
  analisi: { icon: BarChart3, tone: '#f8c083' },
  ml: { icon: ScatterChart, tone: '#c4f782' },
  'deep-learning': { icon: BrainCircuit, tone: '#f39dc3' },
  generativa: { icon: Sparkles, tone: '#a5b5ff' },
  produzione: { icon: Activity, tone: '#7dd5bb' },
};
const labViews: Record<LabId, ComponentType<{ locale: Locale }>> = {
  stream: StreamLab, partition: PartitionLab, medallion: MedallionLab, joins: JoinsLab,
  sql: SqlLab, index: IndexLab, dashboard: DashboardLab, ab: ABTestLab, forecast: ForecastLab,
  linear: LinearLab, logistic: LogisticLab, knn: KNNLab, tree: TreeLab, kmeans: KMeansLab,
  pca: PCALab, xor: NeuralLab, rag: RagLab, agents: AgentsLab, orchestration: DagLab, drift: DriftLab,
};
const phaseHref = (id: PhaseId) => '#fase/' + id;
const labHref = (id: LabId) => '#lab/' + id;

type Route =
  | { kind: 'overview' | 'catalog' | 'glossary' }
  | { kind: 'phase'; phase: Phase }
  | { kind: 'lab'; lab: Lab };

function currentRoute(): Route {
  const [page, id] = window.location.hash.slice(1).split('/');
  if (page === 'lab') {
    const lab = labs.find(item => item.id === id);
    if (lab) return { kind: 'lab', lab };
  }
  if (page === 'fase') {
    const phase = phases.find(item => item.id === id);
    if (phase) return { kind: 'phase', phase };
  }
  if (page === 'laboratori') return { kind: 'catalog' };
  if (page === 'glossario') return { kind: 'glossary' };
  return { kind: 'overview' };
}

function read<Value>(key: string, fallback: Value): Value {
  try {
    const item = localStorage.getItem('data-ai-' + key);
    return item ? JSON.parse(item) as Value : fallback;
  } catch {
    return fallback;
  }
}

function persist<Value>(key: string, value: Value) {
  try {
    localStorage.setItem('data-ai-' + key, JSON.stringify(value));
  } catch {
    // The playground remains usable when persistence is unavailable.
  }
}

function symbolTone(tone: string) {
  return { '--phase-color': tone } as React.CSSProperties;
}

function Brand() {
  return <a className="brand" href="#panoramica" aria-label="Data & AI Playground">
    <span className="brand-mark"><Layers3 size={22} strokeWidth={2} aria-hidden="true" /></span>
    <strong>Data <span>&amp;</span> AI <span className="brand-secondary">Playground</span></strong>
  </a>;
}

function Navigation({ locale: l, route, completed, onNavigate }: { locale: Locale; route: Route; completed: LabId[]; onNavigate?: () => void }) {
  const currentPhase = route.kind === 'phase' ? route.phase.id : route.kind === 'lab' ? route.lab.phase : undefined;
  return <>
    <nav className="navigation" aria-label={strings.navigation[l]}>
      <a href="#panoramica" className={route.kind === 'overview' ? 'nav-item selected' : 'nav-item'} aria-current={route.kind === 'overview' ? 'page' : undefined} onClick={onNavigate}><Grid2X2 size={17} />{strings.overview[l]}</a>
      <a href="#laboratori" className={route.kind === 'catalog' ? 'nav-item selected' : 'nav-item'} aria-current={route.kind === 'catalog' ? 'page' : undefined} onClick={onNavigate}><CirclePlay size={17} />{strings.catalog[l]}</a>
      <div className="nav-division">
        <p>{strings.route[l]}</p>
        {phases.map(phase => {
          const { icon: Icon, tone } = phaseUI[phase.id];
          return <a href={phaseHref(phase.id)} className={currentPhase === phase.id ? 'nav-item selected' : 'nav-item'}
            aria-current={currentPhase === phase.id ? route.kind === 'phase' ? 'page' : 'location' : undefined}
            key={phase.id} onClick={onNavigate} style={symbolTone(tone)}>
            <Icon size={17} /><span>{phase.title[l]}</span>
          </a>;
        })}
      </div>
      <div className="nav-last"><a href="#glossario" className={route.kind === 'glossary' ? 'nav-item selected' : 'nav-item'} aria-current={route.kind === 'glossary' ? 'page' : undefined} onClick={onNavigate}><BookOpen size={17} />{strings.glossary[l]}</a></div>
    </nav>
    <div className="side-progress">
      <div><span>{strings.completed[l]}</span><strong>{completed.length}/{labs.length}</strong></div>
      <progress value={completed.length} max={labs.length} aria-label={strings.completed[l]} />
    </div>
  </>;
}

function Card({ lab, locale: l, completed }: { lab: Lab; locale: Locale; completed: LabId[] }) {
  const phase = phases.find(item => item.id === lab.phase)!;
  const { icon: Icon, tone } = phaseUI[lab.phase];
  return <a href={labHref(lab.id)} className="lab-card" style={symbolTone(tone)}>
    <div className="lab-card-top"><span className="card-icon"><Icon size={21} /></span>
      {completed.includes(lab.id) ? <span className="lab-card-tag complete"><Check size={14} />{strings.completedLab[l]}</span>
        : lab.spatial ? <span className="lab-card-tag"><Box size={14} />3D</span> : <span className="lab-card-phase">{phase.title[l]}</span>}
    </div>
    <div><h3>{lab.title[l]}</h3><p>{lab.summary[l]}</p></div>
    <span className="card-bottom"><span>{lab.tags[0]}</span></span>
  </a>;
}

function Overview({ locale: l, completed, last }: { locale: Locale; completed: LabId[]; last?: LabId }) {
  const featured = ['sql', 'kmeans', 'rag'];
  return <>
    <section className="hero">
      <div className="hero-copy">
        <div className="hero-kicker"><span />Data Full Stack</div>
        <h1>{copy('Dal dato grezzo', 'From raw data', 'Del dato bruto')[l]}<br /><em>{copy('alle decisioni.', 'to decisions.', 'a las decisiones.')[l]}</em></h1>
        <p>{strings.intro[l]}</p>
        <div className="hero-actions">
          <a className="button primary" href={labHref(last ?? 'stream')}><CirclePlay size={18} /><span>{(last ? strings.resume : strings.start)[l]}</span></a>
          <a className="button outline" href="#laboratori">{strings.explore[l]}</a>
        </div>
      </div>
      <HeroIllustration locale={l} />
    </section>
    <section className="overview-section" aria-labelledby="path-title">
      <div className="section-heading">
        <div><h2 id="path-title">{strings.route[l]}</h2><p>{strings.through[l]}</p></div>
        <div className="overview-count"><strong>{phases.length}</strong> {copy('fasi', 'stages', 'fases')[l]} <span>·</span> <strong>{labs.length}</strong> {strings.labs[l]}</div>
      </div>
      <div className="phase-grid">
        {phases.map((phase, index) => {
          const { icon: Icon, tone } = phaseUI[phase.id];
          const count = labs.filter(lab => lab.phase === phase.id).length;
          return <a className="phase-card" key={phase.id} href={phaseHref(phase.id)} style={symbolTone(tone)}>
            <div className="phase-top"><span className="card-icon"><Icon size={20} /></span><span className="phase-index">{String(index + 1).padStart(2, '0')}</span></div>
            <h3>{phase.title[l]}</h3>
            <p>{phase.description[l]}</p>
            <span className="card-bottom"><span>{count} {count === 1 ? strings.lab[l].toLocaleLowerCase(l) : strings.labs[l]}</span></span>
          </a>;
        })}
      </div>
    </section>
    <section className="overview-section" aria-labelledby="featured-title">
      <div className="section-heading"><h2 id="featured-title">{strings.spotlight[l]}</h2><a href="#laboratori" className="text-link">{strings.allLabs[l]}</a></div>
      <div className="lab-grid">{featured.map(id => <Card key={id} lab={labs.find(lab => lab.id === id)!} locale={l} completed={completed} />)}</div>
    </section>
  </>;
}

function cleanSearch(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim();
}

function Catalog({ locale: l, completed }: { locale: Locale; completed: LabId[] }) {
  const [phase, setPhase] = useState<PhaseId | 'all'>('all');
  const [only3d, setOnly3d] = useState(false);
  const [query, setQuery] = useState('');
  const term = cleanSearch(query);
  const visible = labs.filter((lab: Lab) => (phase === 'all' || phase === lab.phase) && (!only3d || lab.spatial)
    && cleanSearch([lab.title[l], lab.summary[l], ...lab.tags].join(' ')).includes(term));
  return <>
    <header className="page-heading"><h1>{strings.catalog[l]}</h1><p>{strings.catalogIntro[l]}</p></header>
    <div className="catalog-controls">
      <label className="search-field"><Search size={19} /><span className="sr-only">{strings.search[l]}</span>
        <input type="search" value={query} onChange={event => setQuery(event.currentTarget.value)} placeholder={strings.search[l]} />
      </label>
      <button className="button outline filter-button" aria-pressed={only3d} onClick={() => setOnly3d(!only3d)}><Box size={17} />{strings.perspective[l]}</button>
    </div>
    <div className="catalog-filters" role="group" aria-label={strings.route[l]}>
      <button type="button" aria-pressed={phase === 'all'} onClick={() => setPhase('all')}>{strings.all[l]}</button>
      {phases.map(item => <button key={item.id} type="button" aria-pressed={phase === item.id} onClick={() => setPhase(item.id)}>{item.title[l]}</button>)}
    </div>
    <p className="result-count" role="status">{visible.length} {visible.length === 1 ? strings.lab[l].toLocaleLowerCase(l) : strings.labs[l]}</p>
    {visible.length ? <div className="lab-grid">{visible.map(lab => <Card key={lab.id} lab={lab} locale={l} completed={completed} />)}</div>
      : <p className="empty-message">{strings.noResults[l]}</p>}
  </>;
}

function Glossary({ locale: l }: { locale: Locale }) {
  const [query, setQuery] = useState('');
  const filter = cleanSearch(query);
  const entries = glossary.filter(([term, definition]) => cleanSearch(term + ' ' + definition[l]).includes(filter));
  return <>
    <header className="page-heading"><h1>{strings.glossary[l]}</h1><p>{strings.glossaryIntro[l]}</p></header>
    <label className="search-field glossary-search"><Search size={19} /><span className="sr-only">{strings.search[l]}</span><input type="search" value={query} onChange={event => setQuery(event.currentTarget.value)} placeholder={strings.search[l]} /></label>
    {entries.length ? <dl className="glossary-grid">{entries.map(([term, definition]) => <div key={term}><dt>{term}</dt><dd>{definition[l]}</dd></div>)}</dl>
      : <p className="empty-message">{strings.noResults[l]}</p>}
  </>;
}

function Breadcrumbs({ locale: l, phase, lab }: { locale: Locale; phase: Phase; lab?: Lab }) {
  return <nav className="breadcrumbs" aria-label={copy('Posizione nel percorso', 'Location in the path', 'Ubicación en la ruta')[l]}>
    <a href="#panoramica">{strings.overview[l]}</a><ChevronRight size={14} aria-hidden="true" />
    {lab ? <><a href={phaseHref(phase.id)}>{phase.title[l]}</a><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">{lab.title[l]}</span></>
      : <span aria-current="page">{phase.title[l]}</span>}
  </nav>;
}

function PhasePage({ locale: l, phase, completed }: { locale: Locale; phase: Phase; completed: LabId[] }) {
  const phaseIndex = phases.indexOf(phase);
  const { icon: Icon, tone } = phaseUI[phase.id];
  const following = phases[phaseIndex + 1];
  return <>
    <Breadcrumbs locale={l} phase={phase} />
    <header className="page-heading phase-heading" style={symbolTone(tone)}><span className="card-icon"><Icon size={27} /></span>
      <div><h1>{phase.title[l]}</h1><p>{phase.example[l]}. {phase.description[l]}</p></div>
    </header>
    <div className="lab-grid">{labs.filter(lab => lab.phase === phase.id).map(lab => <Card lab={lab} key={lab.id} locale={l} completed={completed} />)}</div>
    {following && <div className="lesson-footer"><a className="button outline" href={phaseHref(following.id)}>{following.title[l]}</a></div>}
  </>;
}

function LabPage({ locale: l, lab, completed, onComplete }: { locale: Locale; lab: Lab; completed: boolean; onComplete: () => void }) {
  const phase = phases.find(item => item.id === lab.phase)!;
  const at = labs.findIndex(item => item.id === lab.id);
  const next = labs[at + 1];
  const Demo = labViews[lab.id];
  return <>
    <Breadcrumbs locale={l} phase={phase} lab={lab} />
    <header className="page-heading lab-heading"><h1>{lab.title[l]}</h1><p>{lab.summary[l]}</p></header>
    <section className="mission"><CirclePlay size={19} aria-hidden="true" /><div><h2>{strings.tryIt[l]}</h2><p>{lab.mission[l]}</p></div></section>
    <Demo locale={l} key={lab.id + l} />
    <section className="concept-panel"><BookOpen size={22} aria-hidden="true" /><div><h2>{strings.concept[l]}</h2><p>{lab.insight[l]}</p></div></section>
    <div className="lesson-footer">
      <button className={completed ? 'button outline is-completed' : 'button outline'} onClick={onComplete} aria-pressed={completed}><Check size={18} />{(completed ? strings.completedLab : strings.mark)[l]}</button>
      {next && <a className="button primary" href={labHref(next.id)} title={next.title[l]}>{strings.next[l]}</a>}
    </div>
  </>;
}

export default function App() {
  const [locale, setLocale] = useState<Locale>(() => {
    const stored = read<Locale>('locale', 'it');
    return ['it', 'en', 'es'].includes(stored) ? stored : 'it';
  });
  const [completed, setCompleted] = useState<LabId[]>(() => {
    const stored = read<unknown>('complete', []);
    return Array.isArray(stored) ? labs.filter(lab => stored.includes(lab.id)).map(lab => lab.id) : [];
  });
  const [last, setLast] = useState<LabId | undefined>(() => {
    const stored = read<unknown>('last', undefined);
    return labs.find(lab => lab.id === stored)?.id;
  });
  const [route, setRoute] = useState(currentRoute);
  const mobile = useRef<HTMLDialogElement>(null);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    function onRoute() {
      setRoute(currentRoute());
      window.scrollTo(0, 0);
      window.requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
    }
    window.addEventListener('hashchange', onRoute);
    return () => window.removeEventListener('hashchange', onRoute);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    persist('locale', locale);
  }, [locale]);

  useEffect(() => {
    if (route.kind === 'lab') {
      setLast(route.lab.id);
      persist('last', route.lab.id);
    }
    const label = route.kind === 'lab' ? route.lab.title[locale] : route.kind === 'phase' ? route.phase.title[locale] : strings[route.kind][locale];
    document.title = route.kind === 'overview' ? 'Data & AI Playground' : label + ' · Data & AI Playground';
  }, [route, locale]);

  useEffect(() => persist('complete', completed), [completed]);

  const l = locale;
  const closeMenu = () => mobile.current?.close();
  return <>
    <a className="skip-link" href="#main-content" onClick={event => {
      event.preventDefault();
      main.current?.focus();
      main.current?.scrollIntoView();
    }}>{strings.skip[l]}</a>
    <header className="topbar">
      <div className="topbar-brand"><button className="icon-button mobile-menu" aria-label={strings.openNav[l]} onClick={() => mobile.current?.showModal()}><Menu size={21} /></button><Brand /></div>
      <div className="topbar-actions">
        <a className="top-github" href={repository} target="_blank" rel="noreferrer" aria-label="GitHub"><Github size={18} /> <span>GitHub</span></a>
        <label className="locale-control"><Globe2 size={16} aria-hidden="true" /><span className="sr-only">{strings.language[l]}</span>
          <select value={locale} onChange={event => setLocale(event.currentTarget.value as Locale)}>
            <option value="it">IT</option><option value="en">EN</option><option value="es">ES</option>
          </select>
        </label>
      </div>
    </header>
    <dialog className="mobile-dialog" ref={mobile} aria-label={strings.navigation[l]}>
      <div className="mobile-dialog-head"><Brand /><button className="icon-button" onClick={closeMenu} aria-label={strings.closeNav[l]}><X size={20} /></button></div>
      <Navigation locale={l} route={route} completed={completed} onNavigate={closeMenu} />
    </dialog>
    <div className="shell">
      <aside className="sidebar"><Navigation locale={l} route={route} completed={completed} /></aside>
      <main id="main-content" className={'page page-' + route.kind} tabIndex={-1} ref={main}>
        {route.kind === 'overview' && <Overview locale={l} completed={completed} last={last} />}
        {route.kind === 'catalog' && <Catalog locale={l} completed={completed} />}
        {route.kind === 'glossary' && <Glossary locale={l} />}
        {route.kind === 'phase' && <PhasePage locale={l} phase={route.phase} completed={completed} />}
        {route.kind === 'lab' && <LabPage locale={l} lab={route.lab} completed={completed.includes(route.lab.id)}
          onComplete={() => setCompleted(current => current.includes(route.lab.id) ? current.filter(id => id !== route.lab.id) : [...current, route.lab.id])} />}
        <footer className="site-footer"><span>{strings.local[l]}</span><a href={repository} target="_blank" rel="noreferrer">MIT <Github size={14} aria-label="GitHub" /></a></footer>
      </main>
    </div>
  </>;
}
