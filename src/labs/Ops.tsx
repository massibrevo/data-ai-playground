import { useId, useState } from 'react';
import { copy, number, percent, strings, type Locale } from '../locale';
import { LineChart } from '../ui/Charts';
import { colors, DataTable, Note, Range, Toggle, Transport, useRunner, Workspace } from '../ui/LabKit';
import { dagDone, dagStep, driftWindow, jobs, startDag, type JobStatus } from './systems';

const status: Record<JobStatus, ReturnType<typeof copy>> = {
  pending: copy('In attesa', 'Pending', 'Pendiente'), retry: copy('Da riprovare', 'Retry queued', 'Reintento pendiente'),
  success: copy('Riuscito', 'Succeeded', 'Correcto'), failed: copy('Fallito', 'Failed', 'Fallido'), blocked: copy('Bloccato', 'Blocked', 'Bloqueado'),
};
const statusColors: Record<JobStatus, string> = { pending: colors.muted, retry: colors.amber, success: colors.lime, failed: colors.rose, blocked: colors.rose };

export function DagLab({ locale: l }: { locale: Locale }) {
  const marker = useId();
  const [failFirst, setFailFirst] = useState(true);
  const [retries, setRetries] = useState(1);
  const r = useRunner(startDag, state => dagStep(state, failFirst, retries), dagDone, 900);
  const { tick, state } = r.state;
  const counts = Object.values(state);
  const title = copy('Grafo delle dipendenze', 'Dependency graph', 'Grafo de dependencias')[l];
  return <Workspace locale={l} title={title} caption={copy('I due rami centrali possono partire insieme. Pubblica attende entrambi.', 'The middle branches can start together. Publish waits for both.', 'Las dos ramas centrales pueden empezar juntas. Publicar espera a ambas.')[l]}
    metrics={(['success', 'retry', 'failed', 'blocked'] as const).map(key => ({ label: status[key][l], value: counts.filter(job => job.status === key).length, tone: key === 'success' ? 'lime' : key === 'retry' ? 'amber' : 'rose' }))}
    visual={<div className="tree-scroll" tabIndex={0} role="region" aria-label={title}><svg className="dag-diagram" role="img" aria-label={title} viewBox="0 0 650 240">
      <title>{title}</title>
      <defs><marker id={marker} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#7787a7" /></marker></defs>
      {jobs.flatMap(job => job.parents.map(parent => {
        const previous = jobs.find(row => row.id === parent)!;
        const x1 = previous.x + 59;
        const x2 = job.x - 64;
        return <path key={parent + job.id} d={`M${x1} ${previous.y} C${x1 + 25} ${previous.y}, ${x2 - 25} ${job.y}, ${x2} ${job.y}`} fill="none" stroke="#7383a1" markerEnd={'url(#' + marker + ')'} />;
      }))}
      {jobs.map(job => <g key={job.id}>
        <rect x={job.x - 60} width="120" y={job.y - 28} height="56" rx="8" fill="#212735" stroke={statusColors[state[job.id].status]} />
        <text x={job.x} y={job.y - 4} textAnchor="middle" fill="#f3f5ff" className="diagram-text">{job.label[l]}</text>
        <text x={job.x} y={job.y + 13} textAnchor="middle" fill={statusColors[state[job.id].status]} className="diagram-text">{status[state[job.id].status][l]}</text>
      </g>)}
    </svg></div>}
    controls={<><Transport runner={r} tick={tick} locale={l} />
      <Toggle label={copy('Errore al primo tentativo di validazione', 'Fail the first validation attempt', 'Fallar en el primer intento de validación')[l]} checked={failFirst} onChange={value => { setFailFirst(value); r.reset(); }} />
      <Range label={copy('Retry consentiti', 'Allowed retries', 'Reintentos permitidos')[l]} value={retries} min={0} max={1} locale={l} onChange={value => { setRetries(value); r.reset(); }} />
      <Note>{copy('Ogni tick verifica quali job sono pronti, oppure bloccati a causa di un errore a monte.', 'Each tick finds jobs that are ready or blocked by an upstream failure.', 'Cada paso identifica las tareas listas o bloqueadas por un fallo anterior.')[l]}</Note>
    </>}
    extra={<section className="panel extra-panel"><h2>{copy('Stato dei job', 'Job status', 'Estado de las tareas')[l]}</h2>
      <DataTable caption={title} headers={[copy('Job', 'Job', 'Tarea')[l], copy('Stato', 'Status', 'Estado')[l], copy('Tentativi', 'Attempts', 'Intentos')[l]]}
        rows={jobs.map(job => [job.label[l], status[state[job.id].status][l], state[job.id].attempts])} />
    </section>} />;
}

export function DriftLab({ locale: l }: { locale: Locale }) {
  const [shift, setShift] = useState(1.05);
  const [threshold, setThreshold] = useState(.20);
  const r = useRunner(() => 0, tick => Math.min(20, tick + 1), tick => tick >= 20, 650);
  const tick = r.state;
  const { reference, current, psi } = driftWindow(tick, shift);
  const extent = Math.max(...reference, ...current) * 1.08;
  const alert = psi >= threshold;
  const label = copy('Distribuzione della feature', 'Feature distribution', 'Distribución de la variable')[l];
  const ref = copy('Riferimento', 'Baseline', 'Base')[l];
  const recent = copy('Recente', 'Recent', 'Reciente')[l];
  const edge = (n: number) => number(l, n, 2);
  const edges = [-1.5, -.75, 0, .75, 1.5].map(edge);
  const bins = ['< ' + edges[0], ...edges.slice(1).map((value, i) => edges[i] + ' … ' + value), '≥ ' + edges[4]];
  return <Workspace locale={l} title={label} caption={copy('Ogni coppia di barre mostra la quota di dati in una fascia.', 'Each pair of bars shows the share of observations in one bin.', 'Cada par de barras muestra la proporción de observaciones en un rango.')[l]}
    metrics={[{ label: 'PSI', value: number(l, psi, 3), tone: alert ? 'rose' : 'lime' }, { label: copy('Soglia di allerta', 'Alert threshold', 'Umbral de alerta')[l], value: number(l, threshold, 2) }, { label: copy('Stato', 'Status', 'Estado')[l], value: alert ? copy('Allerta', 'Alert', 'Alerta')[l] : copy('Regolare', 'Normal', 'Normal')[l], tone: alert ? 'rose' : 'blue' }]}
    visual={<>
      <div className="chart-legend"><span><i style={{ background: colors.blue }} />{ref}</span><span><i style={{ background: colors.lime }} />{recent}</span></div>
      <div className="histogram dual-histogram" aria-label={label}>{reference.map((share, i) => <div key={i} className="hist-col">
        <div className="hist-track"><i style={{ height: share / extent * 100 + '%', background: colors.blue }} /><i style={{ height: current[i] / extent * 100 + '%', background: colors.lime }} /></div>
        <span>{bins[i]}</span>
      </div>)}</div>
      <details className="chart-details"><summary>{strings.dataTable[l]}</summary>
        <DataTable caption={label} headers={[copy('Fascia', 'Bin', 'Rango')[l], ref, recent]} rows={bins.map((name, i) => [name, percent(l, reference[i]), percent(l, current[i])])} />
      </details>
    </>}
    controls={<><Transport runner={r} tick={tick} locale={l} />
      <Range label={copy('Spostamento massimo', 'Maximum shift', 'Desplazamiento máximo')[l]} value={shift} min={0} max={1.8} step={.05} locale={l} onChange={setShift} />
      <Range label={copy('Soglia PSI', 'PSI threshold', 'Umbral PSI')[l]} value={threshold} min={.05} max={.9} step={.05} locale={l} onChange={setThreshold} />
    </>}
    extra={<section className="panel extra-panel"><h2>{copy('Segnale nel tempo', 'Signal over time', 'Señal en el tiempo')[l]}</h2>
      <LineChart locale={l} label="PSI" xLabel={strings.step[l]} yLabel="PSI" xDomain={[0, 20]} series={[
        { label: 'PSI', color: colors.lime, points: Array.from({ length: tick + 1 }, (_, x) => ({ x, y: driftWindow(x, shift).psi })) },
        { label: copy('Soglia', 'Threshold', 'Umbral')[l], color: colors.rose, dashed: true, points: [{ x: 0, y: threshold }, { x: 20, y: threshold }] },
      ]} />
    </section>} />;
}
