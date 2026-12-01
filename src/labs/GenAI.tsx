import { useState } from 'react';
import { BookOpen, CheckCircle, CircleHelp, ClipboardCheck, Database, FileText, ListTree, Search, SquarePen } from 'lucide-react';
import { copy, strings, type Locale } from '../locale';
import { Bars } from '../ui/Charts';
import { Flow } from '../ui/Diagram';
import { colors, DataTable, Note, Range, Select, Transport, useRunner, Workspace } from '../ui/LabKit';
import { agentStep, corpus, excerpt, questions, searchDocs, startAgent, tokens, type AgentEvent } from './systems';

type Props = { locale: Locale };
const ranks = [colors.lime, colors.blue, colors.lavender, colors.amber, colors.rose];

export function RagLab({ locale: l }: Props) {
  const [custom, setCustom] = useState<string>();
  const [k, setK] = useState(3);
  const r = useRunner(() => 0, step => Math.min(step + 1, 4), step => step >= 4, 850);
  const query = custom ?? questions[0][l];
  const results = searchDocs(query, l).slice(0, k);
  const step = r.state;
  const names = [copy('Acquisisci', 'Ingest', 'Ingesta')[l], copy('Indicizza', 'Index', 'Indexa')[l], copy('Cerca', 'Retrieve', 'Recupera')[l], copy('Contesto', 'Context', 'Contexto')[l], copy('Risposta', 'Answer', 'Respuesta')[l]];
  const title = copy('Dal documento alla citazione', 'From document to citation', 'Del documento a la cita')[l];
  const [best] = results;
  const stageIcons = [<FileText />, <Database />, <Search />, <ListTree />, <SquarePen />];
  return <Workspace locale={l} title={title} caption={copy('BM25 è una ricerca lessicale. La risposta in questo esempio è una frase estratta dal corpus.', 'BM25 is lexical search. In this example the answer is a sentence extracted from the corpus.', 'BM25 es una búsqueda léxica. En este ejemplo la respuesta es una frase extraída del corpus.')[l]}
    metrics={[{ label: copy('Documenti', 'Documents', 'Documentos')[l], value: corpus.length }, { label: copy('Termini della domanda', 'Query terms', 'Términos de consulta')[l], value: new Set(tokens(query)).size, tone: 'blue' }, { label: copy('Fonti nel contesto', 'Context sources', 'Fuentes en contexto')[l], value: step >= 3 ? results.length : '—', tone: 'lime' }]}
    visual={<>
      <Flow label={title} nodes={names.map((name, index) => ({ title: name, icon: stageIcons[index], tone: index === step ? 'lime' : index < step ? 'blue' : 'muted' }))} />
      {step >= 2 && results.length > 0 && <Bars locale={l} label="BM25" entries={results.map((hit, i) => ({ label: '[' + hit.id + '] ' + hit.title, value: hit.score, color: ranks[i], detail: hit.matches.join(' · ') }))} />}
      {step >= 3 && results.length > 0 && <ol className="source-list">
        {results.map(hit => <li key={hit.id}><span>[{hit.id}]</span><strong>{hit.title}</strong><p>{hit.text}</p></li>)}
      </ol>}
      {step >= 4 && <div className="answer-box" role="status"><BookOpen size={20} />
        <p>{best ? <>{excerpt(best)} <strong>[{best.id}]</strong></> : copy('Nessuna fonte corrispondente. Prova con un termine presente nel corpus.', 'No matching source. Try a term that appears in the corpus.', 'Ninguna fuente coincide. Prueba con un término del corpus.')[l]}</p>
      </div>}
    </>}
    controls={<><Transport runner={r} tick={step} locale={l} />
      <label className="query-label"><span>{copy('Domanda', 'Question', 'Pregunta')[l]}</span>
        <textarea value={query} rows={3} maxLength={240} onChange={event => { setCustom(event.currentTarget.value); r.reset(); }} />
      </label>
      <div className="example-buttons">{questions.map((question, i) => <button key={i} className="button subtle" onClick={() => { setCustom(question[l]); r.reset(); }}>{question[l]}</button>)}</div>
      <Range label={copy('Fonti massime (top-k)', 'Maximum sources (top-k)', 'Fuentes máximas (top-k)')[l]} value={k} min={1} max={5} locale={l} onChange={setK} />
    </>}
    extra={<section className="panel extra-panel"><h2>{copy('Corpus sintetico', 'Synthetic corpus', 'Corpus sintético')[l]}</h2>
      <ul className="source-list">{corpus.map(doc => <li key={doc.id}><span>[{doc.id}]</span><strong>{doc.title[l]}</strong><p>{doc.body[l]}</p></li>)}</ul>
    </section>} />;
}

const roles = {
  plan: copy('Coordinatore', 'Coordinator', 'Coordinador'),
  search: copy('Ricercatore', 'Researcher', 'Investigador'),
  review: copy('Revisore', 'Reviewer', 'Revisor'),
  done: copy('Esito', 'Outcome', 'Resultado'),
};

const outcomes = {
  query: copy('Query preparata', 'Prepared query', 'Consulta preparada'),
  source: copy('Fonte selezionata', 'Source selected', 'Fuente seleccionada'),
  missing: copy('Nessuna fonte', 'No source', 'Sin fuente'),
  accepted: copy('Fonte approvata', 'Source approved', 'Fuente aprobada'),
  rejected: copy('Fonte respinta', 'Source rejected', 'Fuente rechazada'),
};

export function AgentsLab({ locale: l }: Props) {
  const [policy, setPolicy] = useState<'supported' | 'unsupported'>('supported');
  const [limit, setLimit] = useState(3);
  const r = useRunner(startAgent, state => agentStep(state, policy, limit, l), state => state.stage === 'done' || state.stage === 'failed', 920);
  const { stage, round, tick, hit, events } = r.state;
  const succeeded = stage === 'done';
  const failed = stage === 'failed';
  const name = copy('Flusso di verifica', 'Review workflow', 'Flujo de revisión')[l];
  const roundName = copy('Ciclo', 'Round', 'Ronda')[l];
  const labels = {
    plan: <SquarePen />, search: <Search />, review: <ClipboardCheck />, done: succeeded ? <CheckCircle /> : <CircleHelp />,
  };
  const displayEvent = (event: AgentEvent) => outcomes[event.outcome][l] + (event.query ? ' · ' + event.query : event.document ? ' · [' + event.document + ']' : '');
  return <Workspace locale={l} title={name} caption={copy('Il revisore approva quando la fonte sostiene il caso documentato.', 'The reviewer approves when a source supports the documented case.', 'El revisor aprueba cuando la fuente respalda el caso documentado.')[l]}
    metrics={[{ label: roundName, value: round + ' / ' + limit }, { label: copy('Fonti verificate', 'Sources reviewed', 'Fuentes revisadas')[l], value: events.filter(event => event.stage === 'review' && event.document).length, tone: 'blue' }, { label: roles.done[l], value: succeeded ? copy('Approvato', 'Approved', 'Aprobado')[l] : failed ? copy('Senza risposta', 'No answer', 'Sin respuesta')[l] : '—', tone: succeeded ? 'lime' : failed ? 'rose' : undefined }]}
    visual={<>
      <Flow label={name} nodes={(['plan', 'search', 'review', 'done'] as const).map(role => ({
        title: roles[role][l], icon: labels[role],
        tone: role === 'done' && failed ? 'rose' : stage === role ? 'lime' : 'muted',
      }))} />
      {(succeeded || failed) && <div className="answer-box" role="status"><ClipboardCheck size={19} /><p>
        {succeeded && hit ? <>{excerpt(hit)} <strong>[{hit.id}]</strong></> : copy('Il flusso ha esaurito i tentativi senza una fonte approvata.', 'All rounds ended without an approved source.', 'Se agotaron los intentos sin una fuente aprobada.')[l]}
      </p></div>}
    </>}
    controls={<><Transport runner={r} tick={tick} locale={l} />
      <Select label={copy('Caso', 'Scenario', 'Caso')[l]} value={policy} onChange={value => { setPolicy(value); r.reset(); }}
        options={ [['supported', copy('Conservazione dei log', 'Log retention', 'Conservación de registros')[l]], ['unsupported', copy('Richiesta fuori corpus', 'Out-of-corpus request', 'Petición fuera del corpus')[l]]] } />
      <Range label={copy('Numero massimo di cicli', 'Maximum rounds', 'Máximo de rondas')[l]} value={limit} min={1} max={3} locale={l} onChange={value => { setLimit(value); r.reset(); }} />
      <Note>{copy('Al primo tentativo il caso documentato parte da una query imprecisa.', 'The documented case starts with an imprecise first query.', 'El caso documentado empieza con una consulta imprecisa.')[l]}</Note>
    </>}
    extra={<section className="panel extra-panel"><h2>{copy('Registro delle azioni', 'Action log', 'Registro de acciones')[l]}</h2>
      {events.length ? <DataTable caption={name} headers={[roundName, copy('Ruolo', 'Role', 'Rol')[l], roles.done[l]]} rows={events.map(event => [event.round, roles[event.stage][l], displayEvent(event)])} /> : <p>{strings.ready[l]}</p>}
    </section>} />;
}
