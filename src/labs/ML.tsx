import { useMemo, useState } from 'react';
import { copy, number, percent, strings, type Locale } from '../locale';
import { Bars, LineChart } from '../ui/Charts';
import { Segmented } from '../ui/Diagram';
import { colors, DataTable, Note, Range, Toggle, Transport, useRunner, Workspace } from '../ui/LabKit';
import { axes, grid, Scene3D, type Primitive } from '../ui/Scene3D';
import { Scatter } from '../ui/Scatter';
import { add, distanceSquared, mean, scale, type Vec } from './math';
import {
  accuracy, classify, clusterPoints, clusterStep, confusion, fitTree, initialClassifier, initialLine,
  lineSamples, lineStep, logisticStep, mse, nearest, neighborSamples, pca, pcaPoints, predictTree,
  reconstructions, roc, startClusters, treeTesting, treeTraining, type LineFit, type Tree,
} from './models';

type Props = { locale: Locale };

function lossPoint(m: number, b: number): Vec {
  return [m, -1.14 + mse({ m, b }) * .48, b * 1.43];
}

const lossSurface: Primitive[] = (() => {
  const size = 14;
  const graph: Primitive[] = [];
  for (let i = 0; i <= size; i++) {
    for (let j = 0; j <= size; j++) {
      const m = -1.52 + i * 3.04 / size;
      const b = -1.16 + j * 2.32 / size;
      if (i < size) graph.push({ kind: 'segment', a: lossPoint(m, b), b: lossPoint(m + 3.04 / size, b), color: '#81a0ee', opacity: .46 });
      if (j < size) graph.push({ kind: 'segment', a: lossPoint(m, b), b: lossPoint(m, b + 2.32 / size), color: '#81a0ee', opacity: .46 });
    }
  }
  return graph;
})();

export function LinearLab({ locale: l }: Props) {
  const [rate, setRate] = useState(.16);
  const [view, setView] = useState<'2d' | '3d'>('3d');
  const r = useRunner<LineFit[]>(() => [initialLine], path => [...path, lineStep(path[path.length - 1], rate)], path => path.length >= 41, 410);
  const path = r.state;
  const values = path[path.length - 1];
  const title = copy('La discesa del gradiente', 'Gradient descent', 'Descenso del gradiente')[l];
  const attempts = path.map(item => lossPoint(item.m, item.b));
  const dots: Primitive[] = attempts.map((point, index) => ({ kind: 'dot', at: point, color: colors.lime, opacity: index < attempts.length - 1 ? .55 : 1, size: index === attempts.length - 1 ? 6.8 : 2.7, outline: index === attempts.length - 1 ? '#f0ffd7' : undefined }));
  const track: Primitive[] = attempts.slice(1).map((point, index) => ({ kind: 'segment', a: attempts[index], b: point, color: colors.lime, width: 2.2 }));
  const model = (x: number) => ({ x, y: values.m * x + values.b });
  return <Workspace locale={l} title={title} caption={copy('Ogni punto sulla superficie è una coppia di parametri (m, b). L’altezza rappresenta l’MSE.', 'Each point on the surface is a pair of parameters (m, b). Height represents MSE.', 'Cada punto de la superficie es un par de parámetros (m, b). La altura representa el MSE.')[l]}
    metrics={[{ label: 'MSE', value: number(l, mse(values), 4), tone: 'lime' }, { label: copy('Pendenza (m)', 'Slope (m)', 'Pendiente (m)')[l], value: number(l, values.m, 3) }, { label: copy('Intercetta (b)', 'Intercept (b)', 'Intercepto (b)')[l], value: number(l, values.b, 3), tone: 'blue' }]}
    visual={<>
      <Segmented label={title} current={view} onChange={setView} options={ [['3d', strings.perspective[l]], ['2d', copy('Retta in 2D', '2D fitted line', 'Recta en 2D')[l]]] } />
      {view === '3d' ? <Scene3D scene={[...grid(1.8, -1.34), ...axes(['m', 'MSE', 'b'], 1.53), ...lossSurface, ...track, ...dots]} initial={[.64, .48, .9]} locale={l} label={title} />
        : <Scatter locale={l} label={title} domain={[-1, 1, -2.25, 1.65]} dots={lineSamples.map(p => ({ ...p, color: colors.blue }))}
          links={[{ from: model(-1), to: model(1), color: colors.lime }]} />}
    </>}
    controls={<><Transport runner={r} tick={path.length - 1} locale={l} />
      <Range label={copy('Tasso di apprendimento', 'Learning rate', 'Tasa de aprendizaje')[l]} value={rate} min={.02} max={.72} step={.02} onChange={setRate} locale={l} />
      <Note>{copy('La scia verde mostra la posizione dei parametri dopo ogni aggiornamento.', 'The green trail shows the parameters after each update.', 'El rastro verde muestra los parámetros tras cada actualización.')[l]}</Note></>}
    extra={<section className="panel extra-panel"><h2>{copy('Errore durante l’addestramento', 'Training error', 'Error durante el entrenamiento')[l]}</h2>
      <LineChart locale={l} label="MSE" xLabel={strings.step[l]} yLabel="MSE"
        series={[{ label: 'MSE', color: colors.lime, points: path.map((point, x) => ({ x, y: mse(point) })) }]} />
    </section>} />;
}

export function LogisticLab({ locale: l }: Props) {
  const [threshold, setThreshold] = useState(.5);
  const r = useRunner(() => ({ tick: 0, model: initialClassifier }), state => ({ tick: state.tick + 1, model: logisticStep(state.model, .55) }), state => state.tick >= 45, 205);
  const scored = classify(r.state.model);
  const { points, auc } = roc(scored);
  const { tp, fp, tn, fn } = confusion(scored, threshold);
  const recall = tp / (tp + fn);
  const title = copy('Curva ROC sul set di test', 'ROC curve on the test set', 'Curva ROC en el conjunto de prueba')[l];
  const x = fp / (fp + tn);
  const real = copy('Reale', 'Actual', 'Real')[l];
  const predicted = copy('Previsto', 'Predicted', 'Previsto')[l];
  return <Workspace locale={l} title={title} caption={copy('La curva usa 100 esempi mai visti durante l’addestramento.', 'The curve uses 100 examples held out from training.', 'La curva usa 100 ejemplos reservados del entrenamiento.')[l]}
    metrics={[{ label: 'AUC', value: number(l, auc, 3), tone: 'lime' }, { label: 'Precision', value: tp + fp ? percent(l, tp / (tp + fp)) : '—' }, { label: 'Recall', value: percent(l, recall), tone: 'blue' }, { label: copy('Accuratezza', 'Accuracy', 'Exactitud')[l], value: percent(l, (tp + tn) / scored.length) }]}
    visual={<LineChart locale={l} label={title} xLabel="FPR" yLabel="TPR" xDomain={[0, 1]} yDomain={[0, 1]} marker={{ x, y: recall, label: copy('Soglia corrente', 'Current threshold', 'Umbral actual')[l] }}
      series={[
        { label: 'ROC', color: colors.lime, points },
        { label: copy('Casuale', 'Random', 'Aleatorio')[l], color: colors.muted, dashed: true, points: [{ x: 0, y: 0 }, { x: 1, y: 1 }] },
      ]} />}
    controls={<><Transport runner={r} tick={r.state.tick} locale={l} />
      <Range label={copy('Soglia di classificazione', 'Classification threshold', 'Umbral de clasificación')[l]} value={threshold} min={.05} max={.95} step={.05} onChange={setThreshold} locale={l} />
      <Note>{copy('FPR misura i falsi positivi tra i negativi reali. TPR è il recall dei positivi.', 'FPR is the false-positive rate among actual negatives. TPR is positive-class recall.', 'FPR mide falsos positivos entre los negativos reales. TPR es el recall de positivos.')[l]}</Note>
    </>}
    extra={<section className="panel extra-panel"><h2>{copy('Matrice di confusione', 'Confusion matrix', 'Matriz de confusión')[l]}</h2>
      <DataTable caption={title} headers={[real, predicted + ' 0', predicted + ' 1']} rows={[
        ['0', <strong className="cell-valid">{tn} TN</strong>, <strong className="cell-alert">{fp} FP</strong>],
        ['1', <strong className="cell-alert">{fn} FN</strong>, <strong className="cell-valid">{tp} TP</strong>],
      ]} />
    </section>} />;
}

const classes = [colors.blue, colors.lime];

function decisionGrid(classify: (x: number, y: number) => number, resolution = 23) {
  const size = 2 / resolution;
  return Array.from({ length: resolution ** 2 }, (_, index) => {
    const x = -1 + index % resolution * size;
    const y = -1 + Math.floor(index / resolution) * size;
    return { x, y, width: size, height: size, color: classes[classify(x + size / 2, y + size / 2)] };
  });
}

export function KNNLab({ locale: l }: Props) {
  const [k, setK] = useState(5);
  const [point, setPoint] = useState({ x: .12, y: .18 });
  const result = nearest(neighborSamples, point.x, point.y, k);
  const background = useMemo(() => decisionGrid((x, y) => nearest(neighborSamples, x, y, k).label), [k]);
  const title = copy('Frontiera di decisione', 'Decision boundary', 'Límite de decisión')[l];
  const category = copy('Classe', 'Class', 'Clase')[l];
  return <Workspace locale={l} title={title} caption={copy('Tocca il grafico o usa i cursori per spostare il punto ambra.', 'Tap the plot or use the sliders to move the amber point.', 'Toca el gráfico o usa los deslizadores para mover el punto ámbar.')[l]}
    metrics={[{ label: category + ' 0', value: k - result.ones, tone: 'blue' }, { label: category + ' 1', value: result.ones, tone: 'lime' }, { label: copy('Classe prevista', 'Predicted class', 'Clase prevista')[l], value: result.label, tone: 'amber' }]}
    visual={<Scatter locale={l} label={title} backdrop={background} onPick={p => setPoint({ x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100 })}
      dots={[...neighborSamples.map(sample => ({ ...sample, color: classes[sample.label] })), { ...point, color: colors.amber, size: 8, ring: true }]}
      links={result.neighbors.map(({ sample }) => ({ from: sample, to: point, color: colors.amber, dashed: true }))} />}
    controls={<><Range label={copy('Vicini (k)', 'Neighbors (k)', 'Vecinos (k)')[l]} value={k} min={1} max={15} step={2} locale={l} onChange={setK} />
      <Range label="X" value={point.x} min={-1} max={1} step={.01} locale={l} onChange={x => setPoint(current => ({ ...current, x }))} />
      <Range label="Y" value={point.y} min={-1} max={1} step={.01} locale={l} onChange={y => setPoint(current => ({ ...current, y }))} />
    </>}
    extra={<section className="panel extra-panel"><h2>{copy('Vicini in ordine di distanza', 'Neighbors in distance order', 'Vecinos por orden de distancia')[l]}</h2>
      <DataTable caption={title} headers={[copy('Esempio', 'Example', 'Ejemplo')[l], 'X', 'Y', category, copy('Distanza', 'Distance', 'Distancia')[l]]}
        rows={result.neighbors.map(({ index, sample, distance }) => [index + 1, number(l, sample.x, 3), number(l, sample.y, 3), sample.label, number(l, Math.sqrt(distance), 3)])} />
    </section>} />;
}

function layoutTree(tree: Tree) {
  type Node = { x: number; level: number; id: string; tree: Tree; parent?: string };
  const nodes: Node[] = [];
  let leaves = 0;
  function walk(node: Tree, id: string, level: number, parent?: string): number {
    const position = node.split ? (walk(node.split.left, id + 'L', level + 1, id) + walk(node.split.right, id + 'R', level + 1, id)) / 2 : leaves++;
    nodes.push({ x: position, level, id, tree: node, parent });
    return position;
  }
  walk(tree, 'root', 0);
  return { leaves, nodes };
}

export function TreeLab({ locale: l }: Props) {
  const [depth, setDepth] = useState(2);
  const [view, setView] = useState<'tree' | 'boundary'>('tree');
  const tree = useMemo(() => fitTree(treeTraining, depth), [depth]);
  const { leaves, nodes } = layoutTree(tree);
  const title = copy('Dalle soglie alle classi', 'From splits to classes', 'De cortes a clases')[l];
  const x = (column: number) => 70 + column * 125;
  const y = (row: number) => 35 + row * 70;
  const actualDepth = Math.max(...nodes.map(node => node.level));
  const rule = (node: Tree) => node.split
    ? node.split.feature.toUpperCase() + ' ≤ ' + number(l, node.split.threshold, 2)
    : copy('Classe', 'Class', 'Clase')[l] + ' ' + node.label;
  return <Workspace locale={l} title={title} caption={copy('Ogni nodo mostra regola, numero di esempi e impurità.', 'Each node shows its rule, sample count and impurity.', 'Cada nodo muestra regla, número de ejemplos e impureza.')[l]}
    metrics={[{ label: copy('Accuracy training', 'Training accuracy', 'Acierto entrenamiento')[l], value: percent(l, accuracy(tree, treeTraining)), tone: 'lime' }, { label: copy('Accuracy test', 'Test accuracy', 'Acierto prueba')[l], value: percent(l, accuracy(tree, treeTesting)), tone: 'blue' }, { label: copy('Foglie', 'Leaves', 'Hojas')[l], value: leaves }]}
    visual={<>
      <Segmented label={title} current={view} onChange={setView} options={ [['tree', copy('Albero', 'Tree', 'Árbol')[l]], ['boundary', copy('Frontiera', 'Boundary', 'Límite')[l]]] } />
      {view === 'tree' ? <div className="tree-scroll" tabIndex={0} role="region" aria-label={title}>
        <svg role="img" aria-label={title} viewBox={'0 0 ' + (140 + (leaves - 1) * 125) + ' ' + (y(actualDepth) + 32)} style={{ minWidth: Math.min(850, 90 + (leaves - 1) * 80) }}>
          {nodes.map(node => {
            const parent = nodes.find(p => p.id === node.parent);
            return parent && <line key={node.id} x1={x(parent.x)} y1={y(parent.level) + 19} x2={x(node.x)} y2={y(node.level) - 19} stroke="#75839b" strokeWidth="1.25" />;
          })}
          {nodes.map(node => <g key={node.id}>
            <rect x={x(node.x) - 51} y={y(node.level) - 20} width="102" height="42" rx="8" fill="#22293a" stroke={node.tree.split ? '#637496' : classes[node.tree.label]} />
            <text x={x(node.x)} y={y(node.level) - 3} textAnchor="middle" fill={node.tree.split ? '#e7ecfa' : classes[node.tree.label]} className="diagram-text">{rule(node.tree)}</text>
            <text x={x(node.x)} y={y(node.level) + 12} textAnchor="middle" className="axis-text">n={node.tree.count} · G={number(l, node.tree.impurity, 2)}</text>
          </g>)}
        </svg>
      </div> : <Scatter locale={l} label={title} backdrop={decisionGrid((x, y) => predictTree(tree, { x, y }))}
        dots={treeTraining.map(row => ({ ...row, color: classes[row.label], size: 3 }))} />}
    </>}
    controls={<><Range label={copy('Profondità massima', 'Maximum depth', 'Profundidad máxima')[l]} value={depth} min={0} max={4} locale={l} onChange={setDepth} />
      <Note>{copy('Ramo sinistro: valore ≤ soglia. Ramo destro: valore > soglia.', 'Left branch: value ≤ threshold. Right branch: value > threshold.', 'Rama izquierda: valor ≤ umbral. Rama derecha: valor > umbral.')[l]}</Note>
    </>}
    extra={<section className="panel extra-panel"><h2>{copy('Regole e impurità', 'Rules and impurity', 'Reglas e impureza')[l]}</h2>
      <DataTable caption={title} headers={[copy('Livello', 'Level', 'Nivel')[l], copy('Regola', 'Rule', 'Regla')[l], 'N', 'Gini']}
        rows={[...nodes].sort((a, b) => a.level - b.level || a.x - b.x).map(node => [node.level, rule(node.tree), node.tree.count, number(l, node.tree.impurity, 3)])} />
    </section>} />;
}

const clusterColors = [colors.lime, colors.blue, colors.rose, colors.amber, colors.lavender, colors.teal];

export function KMeansLab({ locale: l }: Props) {
  const [k, setK] = useState(3);
  const [view, setView] = useState<'3d' | '2d'>('3d');
  const r = useRunner(() => startClusters(k), clusterStep, state => state.converged || state.iteration >= 35, 560);
  const { iteration, centers, labels, inertia } = r.state;
  const title = copy('Spazio dei cluster', 'Cluster space', 'Espacio de grupos')[l];
  const groups = clusterPoints.map((at, i) => ({ at, color: clusterColors[labels[i]] }));
  const scene: Primitive[] = [
    ...grid(2, -1.54), ...axes(['X', 'Y', 'Z']),
    ...groups.map(({ at, color }): Primitive => ({ kind: 'dot', at, color, size: 3.4, opacity: .83 })),
    ...centers.map((at, i): Primitive => ({ kind: 'dot', at, color: clusterColors[i], size: 8, shape: 'diamond', outline: '#f1f5ff' })),
  ];
  return <Workspace locale={l} title={title} caption={copy('Il colore indica l’assegnazione. I rombi rappresentano i centroidi.', 'Color shows assignments. Diamonds mark centroids.', 'El color muestra la asignación. Los rombos marcan centroides.')[l]}
    metrics={[{ label: copy('Inerzia', 'Inertia', 'Inercia')[l], value: number(l, inertia, 2), tone: 'lime' }, { label: 'K', value: k }, { label: strings.points[l], value: clusterPoints.length, tone: 'blue' }]}
    visual={<>
      <Segmented label={title} current={view} onChange={setView} options={ [['3d', strings.perspective[l]], ['2d', strings.flat[l]]] } />
      {view === '3d' ? <Scene3D locale={l} label={title} scene={scene} /> : <Scatter locale={l} label={title} domain={[-2, 2, -2, 2]}
        dots={[...groups.map(({ at, color }) => ({ x: at[0], y: at[1], color })), ...centers.map((at, i) => ({ x: at[0], y: at[1], color: clusterColors[i], ring: true, size: 8 }))]} />}
    </>}
    controls={<><Transport runner={r} tick={iteration} locale={l} />
      <Range label={copy('Numero di cluster', 'Cluster count', 'Número de grupos')[l]} value={k} min={2} max={6} locale={l} onChange={value => { setK(value); r.reset(() => startClusters(value)); }} />
      <Note>{copy('La vista 2D omette Z nel grafico. La distanza rimane tridimensionale.', 'The 2D plot omits Z. Distance still uses all three coordinates.', 'El gráfico 2D omite Z. La distancia aún usa las tres coordenadas.')[l]}</Note>
    </>}
    extra={<section className="panel extra-panel"><h2>{copy('Dimensioni dei cluster', 'Cluster sizes', 'Tamaños de los grupos')[l]}</h2>
      <Bars locale={l} label={title} entries={centers.map((_, i) => ({ label: 'C' + (i + 1), color: clusterColors[i], value: labels.filter(label => label === i).length }))} />
    </section>} />;
}

const pcaExample = pca(pcaPoints);
const componentColors = [colors.lime, colors.blue, colors.rose];

export function PCALab({ locale: l }: Props) {
  const [count, setCount] = useState(2);
  const [showLines, setShowLines] = useState(true);
  const { centered, components } = pcaExample;
  const projected = reconstructions(pcaExample, count);
  const retained = components.slice(0, count).reduce((sum, item) => sum + item.variance, 0) / components.reduce((sum, item) => sum + item.variance, 0);
  const error = mean(centered.map((point, i) => distanceSquared(point, projected[i])));
  const a = scale(components[0].vector, 1.9);
  const b = scale(components[1].vector, 1.03);
  const plane = [add(a, b), add(a, scale(b, -1)), scale(add(a, b), -1), add(scale(a, -1), b)];
  const title = copy('Nuvola e proiezioni', 'Point cloud and projections', 'Nube y proyecciones')[l];
  const scene: Primitive[] = [
    ...grid(1.95, -1.53),
    ...(count === 2 ? [{ kind: 'face' as const, points: plane, color: colors.blue, stroke: colors.blue, opacity: .18 }] : []),
    ...components.flatMap((component, i): Primitive[] => i >= count ? [] : [
      { kind: 'segment', a: scale(component.vector, -1.7), b: scale(component.vector, 1.7), color: componentColors[i], width: 1.7, dashed: true },
      { kind: 'label', at: scale(component.vector, 1.9), label: 'PC' + (i + 1), color: componentColors[i] },
    ]),
    ...centered.flatMap((at, i): Primitive[] => [
      { kind: 'dot', at, color: colors.blue, opacity: count === 3 ? .25 : .55, size: 3 },
      { kind: 'dot', at: projected[i], color: colors.lime, opacity: .89, size: 3.2 },
      ...(showLines && count < 3 ? [{ kind: 'segment' as const, a: at, b: projected[i], color: colors.muted, opacity: .32 }] : []),
    ]),
  ];
  const total = components.reduce((sum, item) => sum + item.variance, 0);
  return <Workspace locale={l} title={title} caption={copy('Blu: osservazioni centrate. Verde: ricostruzioni con le componenti selezionate.', 'Blue: centered observations. Green: reconstructions from the selected components.', 'Azul: observaciones centradas. Verde: reconstrucciones con componentes elegidos.')[l]}
    metrics={[{ label: copy('Varianza conservata', 'Retained variance', 'Varianza retenida')[l], value: percent(l, retained), tone: 'lime' }, { label: copy('Componenti', 'Components', 'Componentes')[l], value: count + ' / 3' }, { label: copy('MSE per punto', 'MSE per point', 'MSE por punto')[l], value: number(l, error, 4), tone: 'blue' }]}
    visual={<Scene3D locale={l} label={title} scene={scene} initial={[.59, -.35, 1.11]} />}
    controls={<><Range label={copy('Componenti principali', 'Principal components', 'Componentes principales')[l]} value={count} min={1} max={3} locale={l} onChange={setCount} />
      <Toggle label={copy('Mostra residui', 'Show residuals', 'Mostrar residuos')[l]} checked={showLines} onChange={setShowLines} />
      <Note>{copy('PC1 è la direzione con la maggiore varianza. Le direzioni successive sono ortogonali.', 'PC1 is the direction with the most variance. Subsequent directions are orthogonal.', 'PC1 es la dirección de máxima varianza. Las siguientes direcciones son ortogonales.')[l]}</Note>
    </>}
    extra={<section className="panel extra-panel"><h2>{copy('Varianza per componente', 'Variance by component', 'Varianza por componente')[l]}</h2>
      <Bars locale={l} label={title} max={1} entries={components.map((item, i) => ({ label: 'PC' + (i + 1), value: item.variance / total, color: i < count ? componentColors[i] : colors.muted }))} format={value => percent(l, value)} />
    </section>} />;
}
