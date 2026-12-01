import { useState } from 'react';
import { copy, number, percent, type Locale } from '../locale';
import { LineChart } from '../ui/Charts';
import { colors, DataTable, Note, Range, Select, Transport, useRunner, Workspace } from '../ui/LabKit';
import { mean } from './math';
import { forward, networkLoss, newNetwork, trainNetwork, xorRows, type NeuralState } from './models';

function start(width: number) {
  const network = newNetwork(width);
  return { network, history: [{ x: 0, y: networkLoss(network) }] };
}

function advance(model: ReturnType<typeof start>, rate: number) {
  let network = model.network;
  for (let i = 0; i < 50; i++) network = trainNetwork(network, rate);
  return { network, history: [...model.history, { x: network.epoch, y: networkLoss(network) }] };
}

function NetworkDiagram({ network, row, locale, title }: { network: NeuralState; row: typeof xorRows[number]; locale: Locale; title: string }) {
  const active = forward(network, row.x, row.y);
  const middle = network.hidden.map((_, index) => 68 + (index + .5) * 192 / network.hidden.length);
  const layers = [copy('Input', 'Input', 'Entrada')[locale], copy('Nascosto', 'Hidden', 'Oculta')[locale], copy('Output', 'Output', 'Salida')[locale]];
  const nodes = [
    { x: 97, y: 105, value: row.x, name: 'X₁' }, { x: 97, y: 225, value: row.y, name: 'X₂' },
    ...middle.map((y, i) => ({ x: 324, y, value: active.hidden[i], name: 'H' + (i + 1) })),
    { x: 551, y: 165, value: active.probability, name: 'P(1)' },
  ];
  const format = (weight: number) => ({
    stroke: weight >= 0 ? colors.blue : colors.rose, strokeWidth: 1 + Math.min(Math.abs(weight) * 1.1, 5), opacity: .33 + Math.min(.61, Math.abs(weight) * .19),
  });
  return <svg className="network-diagram" role="img" aria-label={title} viewBox="0 0 640 290">
    <title>{title}</title>
    {layers.map((layer, i) => <text key={layer} x={[97, 324, 551][i]} y="34" textAnchor="middle" className="axis-title">{layer}</text>)}
    {network.hidden.map((node, i) => <g key={i}>
      <line x1="97" y1="105" x2="324" y2={middle[i]} {...format(node.x)} />
      <line x1="97" y1="225" x2="324" y2={middle[i]} {...format(node.y)} />
      <line x1="324" y1={middle[i]} x2="551" y2="165" {...format(node.output)} />
    </g>)}
    {nodes.map(({ x, y, name, value }) => <g key={name}>
      <circle cx={x} cy={y} r={name[0] === 'H' ? 16 : 22} fill="#222a35" stroke={Math.abs(value) > .5 ? colors.lime : '#657693'} strokeWidth="1.4" />
      <text x={x} y={y + 3} fill="#edf2fc" textAnchor="middle" className="diagram-text">{number(locale, value, 2)}</text>
    </g>)}
    <text x="97" y="146" textAnchor="middle" className="axis-text">X₁</text>
    <text x="97" y="265" textAnchor="middle" className="axis-text">X₂</text>
    <text x="551" y="207" textAnchor="middle" className="axis-text">P(1)</text>
  </svg>;
}

export function NeuralLab({ locale: l }: { locale: Locale }) {
  const [width, setWidth] = useState(4);
  const [rate, setRate] = useState(.75);
  const [row, setRow] = useState('0');
  const r = useRunner(() => start(width), state => advance(state, rate), state => state.network.epoch >= 2000, 330);
  const { network, history } = r.state;
  const results = xorRows.map(example => ({ ...example, predicted: forward(network, example.x, example.y).probability }));
  const accuracy = mean(results.map(item => Number((item.predicted >= .5 ? 1 : 0) === item.label)));
  const title = copy('Attivazioni e pesi', 'Activations and weights', 'Activaciones y pesos')[l];
  return <Workspace locale={l} title={title} caption={copy('Lo spessore indica il peso assoluto. Blu: positivo. Rosa: negativo.', 'Thickness shows absolute weight. Blue: positive. Pink: negative.', 'El grosor indica peso absoluto. Azul: positivo. Rosa: negativo.')[l]}
    metrics={[{ label: copy('Epoca', 'Epoch', 'Época')[l], value: number(l, network.epoch) }, { label: 'Loss (BCE)', value: number(l, networkLoss(network), 4), tone: 'blue' }, { label: copy('Accuratezza training', 'Training accuracy', 'Acierto entrenamiento')[l], value: percent(l, accuracy), tone: 'lime' }]}
    visual={<NetworkDiagram locale={l} title={title} network={network} row={xorRows[Number(row)]} />}
    controls={<><Transport runner={r} tick={network.epoch / 50} locale={l} />
      <Range value={width} min={1} max={6} label={copy('Neuroni nascosti', 'Hidden neurons', 'Neuronas ocultas')[l]} locale={l}
        onChange={value => { setWidth(value); r.reset(() => start(value)); }} />
      <Range value={rate} min={.05} max={1.5} step={.05} label={copy('Tasso di apprendimento', 'Learning rate', 'Tasa de aprendizaje')[l]} locale={l} onChange={setRate} />
      <Select label={copy('Input da osservare', 'Input to inspect', 'Entrada para observar')[l]} value={row} onChange={setRow} options={xorRows.map(({ x, y }, i) => [String(i), '(' + x + ', ' + y + ')'])} />
      <Note>{copy('Un passo aggiorna i pesi per 50 epoche su tutti e quattro gli input XOR.', 'Each step trains for 50 epochs using all four XOR inputs.', 'Cada paso entrena 50 épocas con las cuatro entradas XOR.')[l]}</Note>
    </>}
    extra={<div className="lab-extras">
      <section className="panel extra-panel"><h2>{copy('Curva della loss', 'Loss curve', 'Curva de pérdida')[l]}</h2>
        <LineChart locale={l} label="BCE" series={[{ label: 'BCE', color: colors.lime, points: history }]} xLabel={copy('Epoca', 'Epoch', 'Época')[l]} yLabel="BCE" />
      </section>
      <section className="panel extra-panel"><h2>{copy('Tabella XOR', 'XOR truth table', 'Tabla XOR')[l]}</h2>
        <DataTable caption={title} headers={['X₁', 'X₂', 'XOR', 'P(1)']} rows={results.map(item => [item.x, item.y, item.label, percent(l, item.predicted)])} />
      </section>
    </div>} />;
}
