import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { copy, number, strings, type Locale } from '../locale';
import { DataTable, Note, Select, Workspace } from '../ui/LabKit';
import { queries, type QueryResult } from './sql-data';

const messages = {
  'read-only': copy('Usa una singola query SELECT o WITH di sola lettura (massimo 32 colonne).', 'Use a single read-only SELECT or WITH query (up to 32 columns).', 'Usa una sola consulta SELECT o WITH de solo lectura (máximo 32 columnas).'),
  'engine': copy('SQLite non si è avviato. Riprova.', 'SQLite could not start. Try again.', 'SQLite no se inició. Inténtalo de nuevo.'),
  'timeout': copy('La query ha superato il limite di tempo. Riduci il lavoro richiesto e riprova.', 'The query timed out. Reduce its workload and try again.', 'La consulta superó el tiempo permitido. Reduce el trabajo e inténtalo otra vez.'),
  'query': copy('Errore nella query.', 'Query error.', 'Error en la consulta.'),
};
type Reply = { result: QueryResult } | { code: keyof typeof messages; detail?: string };

export function SqlLab({ locale: l }: { locale: Locale }) {
  const [preset, setPreset] = useState<keyof typeof queries>('group');
  const [query, setQuery] = useState(queries.group.text);
  const [result, setResult] = useState<Reply>();
  const [busy, setBusy] = useState(false);
  const request = useRef<{ worker: Worker; timeout: number } | null>(null);
  const release = () => {
    if (!request.current) return;
    request.current.worker.terminate();
    window.clearTimeout(request.current.timeout);
    request.current = null;
  };
  useEffect(() => release, []);

  function finish(response: Reply) {
    release();
    setResult(response);
    setBusy(false);
  }

  function run() {
    release();
    setBusy(true);
    setResult(undefined);
    try {
      const worker = new Worker(new URL('./sql.worker.ts', import.meta.url), { type: 'module' });
      const timeout = window.setTimeout(() => finish({ code: 'timeout' }), 5000);
      request.current = { worker, timeout };
      worker.onmessage = (event: MessageEvent<Reply>) => {
        if (request.current?.worker === worker) finish(event.data);
      };
      worker.onerror = () => {
        if (request.current?.worker === worker) finish({ code: 'engine' });
      };
      worker.postMessage(query);
    } catch {
      finish({ code: 'engine' });
    }
  }

  function load(value: keyof typeof queries) {
    release();
    setPreset(value);
    setQuery(queries[value].text);
    setBusy(false);
    setResult(undefined);
  }

  const title = copy('Editor SQL', 'SQL editor', 'Editor SQL')[l];
  return <Workspace locale={l} title={title} caption={copy('SQLite esegue le query sul database sintetico del negozio.', 'SQLite runs queries against a synthetic shop database.', 'SQLite ejecuta consultas en una base sintética de una tienda.')[l]}
    visual={<div className="sql-workbench">
      <label htmlFor="sql-editor">{copy('Testo della query', 'Query text', 'Texto de la consulta')[l]}</label>
      <textarea id="sql-editor" value={query} onChange={event => setQuery(event.currentTarget.value)} spellCheck={false} autoCorrect="off" autoCapitalize="off" maxLength={6000}
        onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !busy) run(); }} />
      <div className="sql-actions">
        <button className="button primary" disabled={busy || !query.trim()} onClick={run}><Play size={16} />{strings.run[l]}</button>
        <button className="button subtle" onClick={() => load(preset)}><RotateCcw size={16} />{strings.reset[l]}</button>
      </div>
      {busy && <p role="status">{strings.running[l]}</p>}
      {result && 'code' in result && <p className="query-error" role="alert">{messages[result.code][l]} {result.detail}</p>}
      {result && 'result' in result && <>
        <p role="status">{number(l, result.result.rows.length)} {copy('righe', 'rows', 'filas')[l]}{result.result.truncated && ' · ' + copy('risultato limitato a 100', 'result capped at 100', 'resultado limitado a 100')[l]}</p>
        <DataTable caption={title} headers={result.result.columns} rows={result.result.rows.map(row => row.map(value => value === null ? <em>NULL</em> : value))} />
      </>}
    </div>}
    controls={<><Select label={copy('Esempi', 'Examples', 'Ejemplos')[l]} value={preset} onChange={load}
      options={Object.entries(queries).map(([id, entry]) => [id as keyof typeof queries, entry.label[l]])} />
      <div className="schema">
        <strong>{copy('Tabelle', 'Tables', 'Tablas')[l]}</strong>
        <dl><dt>orders</dt><dd>id, customer_id, amount, day</dd><dt>customers</dt><dd>id, name, region</dd><dt>activity</dt><dd>day, region, visits, carts, orders</dd></dl>
      </div>
      <Note>{messages['read-only'][l]}</Note>
    </>} />;
}
