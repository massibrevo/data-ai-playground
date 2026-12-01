import { useState } from 'react';
import { ArrowDownToLine, Boxes, Database, Filter, Layers3, Network, Radio, Server, ShoppingBag } from 'lucide-react';
import { copy, euro, number, percent, strings, type Locale } from '../locale';
import { Bars, LineChart } from '../ui/Charts';
import { Flow, Segmented } from '../ui/Diagram';
import { colors, DataTable, Note, Range, Toggle, Transport, useRunner, Workspace } from '../ui/LabKit';
import { grid, Scene3D, type Primitive } from '../ui/Scene3D';
import { cleanBatch, customers, facts, joinOrders, nextSearch, nextStream, partition, startSearch, startStream } from './data-engine';

type Props = { locale: Locale };

export function StreamLab({ locale: l }: Props) {
  const [arrival, setArrival] = useState(105);
  const [capacity, setCapacity] = useState(85);
  const r = useRunner(startStream, state => nextStream(state, arrival, capacity), state => state.tick === 120);
  const { tick, incoming, processed, backlog, dropped, history } = r.state;
  const names = [copy('Arrivi', 'Arrivals', 'Llegadas')[l], copy('Elaborati', 'Processed', 'Procesados')[l], copy('In coda', 'Queued', 'En cola')[l]];
  const title = copy('Flusso degli eventi', 'Event flow', 'Flujo de eventos')[l];
  return <Workspace locale={l} title={title} caption={copy('Ogni passo corrisponde a un tick della pipeline.', 'Each step is one pipeline tick.', 'Cada paso es un ciclo de la canalización.')[l]}
    metrics={[{ label: names[0], value: incoming, tone: 'blue' }, { label: names[1], value: processed, tone: 'lime' }, { label: names[2], value: backlog, tone: 'amber' }, { label: copy('Scartati', 'Dropped', 'Descartados')[l], value: dropped, tone: 'rose' }]}
    visual={<>
      <Flow label={title} nodes={[
        { title: copy('Sorgente', 'Source', 'Origen')[l], value: incoming, icon: <Radio />, tone: 'blue' },
        { title: copy('Coda', 'Queue', 'Cola')[l], value: backlog + ' / 480', icon: <Database />, tone: 'amber' },
        { title: copy('Processore', 'Worker', 'Procesador')[l], value: processed, icon: <Server />, tone: 'lime' },
      ]} />
      <LineChart locale={l} label={title} xLabel="Tick" yLabel={copy('Eventi', 'Events', 'Eventos')[l]} xDomain={tick > 60 ? [tick - 59, tick] : [0, Math.max(10, tick)]}
        series={[
          { label: names[0], color: colors.blue, points: history.map(p => ({ x: p.tick, y: p.incoming })) },
          { label: names[1], color: colors.lime, points: history.map(p => ({ x: p.tick, y: p.processed })) },
          { label: names[2], color: colors.amber, points: history.map(p => ({ x: p.tick, y: p.backlog })) },
        ]} />
    </>}
    controls={<><Transport runner={r} tick={tick} locale={l} />
      <Range label={copy('Arrivi per tick', 'Arrivals per tick', 'Llegadas por paso')[l]} value={arrival} min={25} max={190} step={5} onChange={setArrival} locale={l} />
      <Range label={copy('Capacità per tick', 'Capacity per tick', 'Capacidad por paso')[l]} value={capacity} min={25} max={200} step={5} onChange={setCapacity} locale={l} />
    </>} />;
}

export function PartitionLab({ locale: l }: Props) {
  const [count, setCount] = useState(4);
  const [skew, setSkew] = useState(.24);
  const { perBucket, hotBucket, imbalance } = partition(count, skew);
  const title = copy('Carico per partizione', 'Load per partition', 'Carga por partición')[l];
  return <Workspace locale={l} title={title} caption={copy('La fascia ambra identifica gli eventi di client-vip.', 'The amber segment identifies events from client-vip.', 'El segmento ámbar identifica eventos de client-vip.')[l]}
    metrics={[{ label: copy('Partizioni', 'Partitions', 'Particiones')[l], value: count }, { label: copy('Partizione VIP', 'VIP partition', 'Partición VIP')[l], value: 'P' + hotBucket, tone: 'amber' }, { label: copy('Picco / media', 'Peak / mean', 'Pico / media')[l], value: number(l, imbalance, 2) + '×', tone: 'blue' }]}
    visual={<div className="histogram partition-histogram" aria-label={title}>
      {perBucket.map(({ normal, hot }, i) => <div key={i} className="hist-col">
        <strong>{normal + hot}</strong>
        <div className="hist-track"><i style={{ height: Math.max(1, normal / 360 * 100) + '%', background: colors.blue }} /><i style={{ height: hot / 360 * 100 + '%', background: colors.amber }} /></div>
        <span>P{i}</span><small>{hot > 0 ? 'VIP · ' + hot : ' '}</small>
      </div>)}
    </div>}
    controls={<><Range label={copy('Numero di partizioni', 'Partition count', 'Número de particiones')[l]} value={count} min={2} max={8} onChange={setCount} locale={l} />
      <Range label={copy('Quota cliente VIP', 'VIP traffic share', 'Cuota del cliente VIP')[l]} value={skew} min={0} max={.8} step={.02} onChange={setSkew} locale={l} format={value => percent(l, value)} />
      <Note>FNV-1a(key) mod N</Note></>} />;
}

const levelColors = ['#d3a278', '#a4b8db', '#d2f19b'];
const layerNames = ['Bronze', 'Silver', 'Gold'];

export function MedallionLab({ locale: l }: Props) {
  const [error, setError] = useState(.3);
  const [view, setView] = useState<'diagram' | '3d'>('diagram');
  const r = useRunner(() => 0, step => Math.min(step + 1, 2), step => step === 2, 1200);
  const data = cleanBatch(error);
  const { raw, clean, gold, audit } = data;
  const step = r.state;
  const quality = clean.length / raw.length;
  const status = { valid: copy('Valido', 'Valid', 'Válido')[l], duplicate: copy('Duplicato', 'Duplicate', 'Duplicado')[l], amount: copy('Importo non valido', 'Invalid amount', 'Importe inválido')[l] };
  const title = copy('Dal dato grezzo alla BI', 'From raw data to BI', 'De datos brutos a BI')[l];
  const layers: Primitive[] = [raw.length, clean.length, gold.length].flatMap((count, i): Primitive[] => {
    const y = -1.02 + i * .98;
    const w = 1.76 - i * .21;
    const tone = levelColors[i];
    const visible = i <= step;
    return [
      { kind: 'face', points: [[-w, y, -w], [w, y, -w], [w, y, w], [-w, y, w]], color: tone, opacity: visible ? .14 : .04, stroke: tone },
      { kind: 'label', at: [w + .14, y, -.2], label: layerNames[i], color: visible ? tone : '#777f93' },
      ...Array.from({ length: count }, (_, n): Primitive => ({ kind: 'dot', at: [-w + .25 + (n % 7) * (2 * w - .5) / 6, y + .045, -w + .28 + Math.floor(n / 7) * .67], color: tone, size: 3.2, opacity: visible ? .92 : .12 })),
    ];
  });
  return <Workspace locale={l} title={title} caption={copy('Traccia le righe e le aggregazioni tra i tre livelli.', 'Trace rows and aggregates through three layers.', 'Rastrea filas y agregaciones a través de tres niveles.')[l]}
    metrics={[{ label: 'Bronze', value: raw.length, tone: 'amber' }, { label: 'Silver', value: step >= 1 ? clean.length : '—', tone: 'blue' }, { label: 'Gold', value: step >= 2 ? gold.length : '—', tone: 'lime' }, { label: copy('Qualità', 'Quality', 'Calidad')[l], value: step >= 1 ? percent(l, quality) : '—' }]}
    visual={<>
      <Segmented label={title} current={view} onChange={setView} options={ [['diagram', copy('Diagramma', 'Diagram', 'Diagrama')[l]], ['3d', strings.perspective[l]]] } />
      {view === '3d' ? <Scene3D scene={[...grid(2.1, -1.37), ...layers]} locale={l} label={title} /> :
        <Flow label={title} nodes={[
          { title: 'Bronze', status: copy('Batch grezzo', 'Raw batch', 'Lote bruto')[l], value: raw.length, icon: <ArrowDownToLine />, tone: 'amber' },
          { title: 'Silver', status: copy('Valida e deduplica', 'Validate and deduplicate', 'Validar y deduplicar')[l], value: step >= 1 ? clean.length : '—', icon: <Filter />, tone: step >= 1 ? 'blue' : 'muted' },
          { title: 'Gold', status: copy('Aggrega per area', 'Aggregate by region', 'Agrupar por región')[l], value: step >= 2 ? gold.length : '—', icon: <Layers3 />, tone: step >= 2 ? 'lime' : 'muted' },
        ]} />}
      {step >= 2 && <Bars locale={l} label="Gold" entries={gold.map(row => ({ label: row.region, value: row.revenue }))} format={value => euro(l, value)} />}
    </>}
    controls={<><Transport runner={r} tick={step} locale={l} />
      <Range label={copy('Probabilità di errore', 'Error probability', 'Probabilidad de error')[l]} value={error} min={0} max={.85} step={.05} onChange={value => { setError(value); r.reset(); }} locale={l} format={value => percent(l, value)} />
      {step >= 1 && <Note>{copy('In quarantena', 'In quarantine', 'En cuarentena')[l]} · {raw.length - clean.length}</Note>}
    </>}
    extra={<section className="panel extra-panel"><h2>{copy('Traccia dei record', 'Record audit', 'Rastro de registros')[l]}</h2>
      <DataTable caption={title} headers={['ID', copy('Area', 'Region', 'Región')[l], copy('Importo', 'Amount', 'Importe')[l], 'Silver']}
        rows={audit.map(row => [row.id, row.region, euro(l, row.amount), step >= 1 ? <span className={row.status === 'valid' ? 'cell-valid' : 'cell-alert'}>{status[row.status]}</span> : '—'])} />
    </section>} />;
}

export function JoinsLab({ locale: l }: Props) {
  const [mode, setMode] = useState<'inner' | 'left'>('inner');
  const [duplicate, setDuplicate] = useState(false);
  const result = joinOrders(mode === 'left', duplicate);
  const amount = result.reduce((sum, row) => sum + row.amount, 0);
  const title = copy('Mappa delle chiavi', 'Key map', 'Mapa de claves')[l];
  return <Workspace locale={l} title={title} caption="orders.customer_id = customers.id"
    metrics={[{ label: copy('Ordini di partenza', 'Input orders', 'Pedidos de origen')[l], value: facts.length }, { label: copy('Righe del join', 'Joined rows', 'Filas del join')[l], value: result.length, tone: 'blue' }, { label: copy('Somma degli importi', 'Sum of amounts', 'Suma de importes')[l], value: euro(l, amount), tone: 'lime' }]}
    visual={<><div className="star-diagram" aria-label={title}>
      <div><Boxes /><strong>products</strong><small>product_id</small></div>
      <div className="star-center"><ShoppingBag /><strong>orders</strong><small>customer_id · amount</small></div>
      <div className="star-active"><Network /><strong>customers</strong><small>id · region</small></div>
      <div><Database /><strong>dates</strong><small>date_id</small></div>
    </div>
    <Note>{copy('Il join evidenziato usa la dimensione clienti. Prodotti e date illustrano le altre dimensioni possibili.', 'The highlighted join uses the customer dimension. Products and dates illustrate other possible dimensions.', 'El join destacado usa la dimensión de clientes. Productos y fechas ilustran otras dimensiones posibles.')[l]}</Note></>}
    controls={<><Segmented label={title} current={mode} onChange={setMode} options={[['inner', 'INNER JOIN'], ['left', 'LEFT JOIN']]} />
      <Toggle label={copy('Duplica la chiave C-10', 'Duplicate key C-10', 'Duplicar la clave C-10')[l]} checked={duplicate} onChange={setDuplicate} />
      <Note>{customers.length + Number(duplicate)} {copy('righe nella tabella clienti', 'rows in the customer table', 'filas en la tabla de clientes')[l]}</Note></>}
    extra={<section className="panel extra-panel"><h2>{copy('Risultato del join', 'Join result', 'Resultado del join')[l]}</h2>
      <DataTable caption={title} headers={['order_id', 'customer_id', 'name', 'region', 'amount']}
        rows={result.map(row => [row.id, row.customer, row.name ?? <em>NULL</em>, row.region ?? <em>NULL</em>, euro(l, row.amount)])} />
    </section>} />;
}

export function IndexLab({ locale: l }: Props) {
  const [size, setSize] = useState(48);
  const [target, setTarget] = useState(39);
  const [method, setMethod] = useState<'binary' | 'scan'>('binary');
  const [missing, setMissing] = useState(false);
  const key = missing ? size : target - 1;
  const r = useRunner(() => startSearch(size), state => nextSearch(state, method === 'binary', key), state => state.done, 155);
  const { current, found, low, high, tick } = r.state;
  const title = copy('Spazio di ricerca', 'Search space', 'Espacio de búsqueda')[l];
  return <Workspace locale={l} title={title} caption={copy('Blu: intervallo attivo. Ambra: chiave esaminata. Verde: chiave trovata.', 'Blue: active range. Amber: inspected key. Green: found key.', 'Azul: intervalo activo. Ámbar: clave examinada. Verde: clave encontrada.')[l]}
    metrics={[{ label: copy('Chiave da trovare', 'Target key', 'Clave buscada')[l], value: key + 1 }, { label: copy('Confronti', 'Comparisons', 'Comparaciones')[l], value: tick, tone: 'amber' }, { label: copy('Esito', 'Result', 'Resultado')[l], value: found ? copy('Trovata', 'Found', 'Encontrada')[l] : r.finished ? copy('Assente', 'Missing', 'Ausente')[l] : '—', tone: found ? 'lime' : 'blue' }]}
    visual={<div className="key-map" aria-label={title}>
      {Array.from({ length: size }, (_, i) => <span className={i === current ? found ? 'key-found' : 'key-pivot' : i >= low && i <= high ? 'key-live' : 'key-out'} key={i} aria-current={i === current ? 'step' : undefined}>{i + 1}</span>)}
    </div>}
    controls={<><Transport runner={r} tick={tick} locale={l} />
      <Segmented label={title} current={method} onChange={value => { setMethod(value); r.reset(); }} options={ [['binary', copy('Binaria', 'Binary', 'Binaria')[l]], ['scan', copy('Scansione', 'Scan', 'Recorrido')[l]]] } />
      <Range label={copy('Righe della tabella', 'Rows in the table', 'Filas en la tabla')[l]} value={size} min={16} max={80} step={8} locale={l} onChange={value => { setSize(value); setTarget(Math.min(target, value)); r.reset(() => startSearch(value)); }} />
      <Range label={copy('Chiave da trovare', 'Target key', 'Clave buscada')[l]} value={target} min={1} max={size} locale={l} onChange={value => { setTarget(value); setMissing(false); r.reset(); }} />
      <Toggle checked={missing} label={copy('Cerca una chiave assente', 'Look for a missing key', 'Buscar una clave ausente')[l]} onChange={value => { setMissing(value); r.reset(); }} />
    </>} />;
}
