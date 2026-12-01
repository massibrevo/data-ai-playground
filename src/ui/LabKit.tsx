import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { CircleHelp, Pause, Play, RotateCcw, SkipForward, SlidersHorizontal } from 'lucide-react';
import { number, strings, type Locale } from '../locale';

export function useRunner<State>(
  initial: () => State,
  advance: (state: State) => State,
  done: (state: State) => boolean = () => false,
  delay = 650,
) {
  const [state, setState] = useState(initial);
  const [active, setActive] = useState(false);
  const [speed, setSpeed] = useState(1);
  const finished = done(state);
  const timerStep = useEffectEvent(() => setState(current => done(current) ? current : advance(current)));

  useEffect(() => {
    if (!active || finished) return;
    const id = window.setInterval(() => timerStep(), delay / speed);
    return () => window.clearInterval(id);
  }, [active, finished, delay, speed]);

  return {
    state, speed, setSpeed, finished,
    playing: active && !finished,
    toggle: () => setActive(value => !value),
    step: () => {
      setActive(false);
      if (!finished) setState(advance);
    },
    reset: (next = initial) => {
      setActive(false);
      setState(next);
    },
  };
}

type Transport = {
  playing: boolean;
  finished: boolean;
  speed: number;
  setSpeed: (speed: number) => void;
  toggle: () => void;
  step: () => void;
  reset: () => void;
};

export function Transport({ runner, tick, locale, unit, started = tick > 0 }: { runner: Transport; tick: number; locale: Locale; unit?: string; started?: boolean }) {
  const { playing, finished } = runner;
  const status = finished ? strings.finished : playing ? strings.running : started ? strings.paused : strings.ready;
  return <div className="transport">
    <div className="transport-status">
      <span className={playing ? 'status-dot active' : 'status-dot'} aria-hidden="true" />
      <span role="status">{status[locale]}</span>
      <span className="transport-tick">{unit ?? strings.stepUnit[locale]} {tick}</span>
    </div>
    <div className="transport-buttons">
      <button className="button primary run-button" onClick={runner.toggle} disabled={finished}>
        {playing ? <Pause size={15} /> : <Play size={15} />}{(playing ? strings.pause : strings.run)[locale]}
      </button>
      <button className="icon-button" onClick={runner.step} disabled={finished} aria-label={strings.step[locale]} title={strings.step[locale]}><SkipForward size={17} /></button>
      <button className="icon-button" onClick={() => runner.reset()} aria-label={strings.reset[locale]} title={strings.reset[locale]}><RotateCcw size={16} /></button>
    </div>
    <label className="control-select speed-control">
      <span>{strings.speed[locale]}</span>
      <select value={runner.speed} onChange={event => runner.setSpeed(Number(event.currentTarget.value))}>
        {[0.25, 0.5, 1, 2, 4].map(speed => <option key={speed} value={speed}>{number(locale, speed, 2)}×</option>)}
      </select>
    </label>
  </div>;
}

export function Range({ label, value, min, max, step = 1, onChange, locale, format }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void; locale: Locale; format?: (value: number) => string;
}) {
  const display = format?.(value) ?? number(locale, value, 3);
  return <label className="control-range">
    <span>{label}<output>{display}</output></span>
    <input type="range" min={min} max={max} step={step} value={value} aria-label={label} aria-valuetext={display} onChange={event => onChange(event.currentTarget.valueAsNumber)} />
    <small aria-hidden="true"><span>{format?.(min) ?? number(locale, min, 3)}</span><span>{format?.(max) ?? number(locale, max, 3)}</span></small>
  </label>;
}

export function Select<Value extends string>({ label, value, options, onChange }: {
  label: string; value: Value; options: ReadonlyArray<readonly [Value, string]>; onChange: (value: Value) => void;
}) {
  return <label className="control-select">
    <span>{label}</span>
    <select value={value} onChange={event => onChange(event.currentTarget.value as Value)}>
      {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
    </select>
  </label>;
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="control-toggle"><input type="checkbox" checked={checked} onChange={event => onChange(event.currentTarget.checked)} /><span>{label}</span></label>;
}

export type Metric = { label: string; value: string | number; detail?: string; tone?: 'lime' | 'blue' | 'amber' | 'rose' };

export function Metrics({ entries }: { entries: Metric[] }) {
  return <dl className="metrics" style={{ '--metric-count': entries.length } as React.CSSProperties}>
    {entries.map(({ label, value, detail, tone }) => <div className={tone ? 'metric tone-' + tone : 'metric'} key={label}>
      <dt>{label}</dt><dd>{value}{detail && <span className="metric-detail">{detail}</span>}</dd>
    </div>)}
  </dl>;
}

export function Workspace({ locale, title, caption, metrics, visual, controls, extra }: {
  locale: Locale; title: string; caption?: string; metrics?: Metric[]; visual: ReactNode; controls: ReactNode; extra?: ReactNode;
}) {
  return <div className="workspace">
    {metrics && <Metrics entries={metrics} />}
    <div className="workspace-row">
      <section className="panel visual-panel">
        <header className="panel-header"><div><h2>{title}</h2>{caption && <p>{caption}</p>}</div></header>
        <div className="visual-body">{visual}</div>
      </section>
      <aside className="panel control-panel">
        <header className="panel-header"><SlidersHorizontal size={17} aria-hidden="true" /><h2>{strings.controls[locale]}</h2></header>
        <div className="control-body">{controls}</div>
      </aside>
    </div>
    {extra}
  </div>;
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="lab-note"><CircleHelp size={17} aria-hidden="true" /> <span>{children}</span></p>;
}

export function DataTable({ headers, rows, caption }: { headers: readonly string[]; rows: ReadonlyArray<readonly ReactNode[]>; caption: string }) {
  return <div className="table-scroll" tabIndex={0} role="region" aria-label={caption}>
    <table className="data-table">
      <caption className="sr-only">{caption}</caption>
      <thead><tr>{headers.map((header, index) => <th scope="col" key={index}>{header}</th>)}</tr></thead>
      <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}

export const colors = {
  lime: '#c4f782', blue: '#8faaff', amber: '#fac57d', rose: '#fc98b4', lavender: '#c3a6fc',
  teal: '#76dcc8', muted: '#9299ad', grid: '#2c3343',
};
