import { copy, type Locale } from '../locale';
import { random } from '../labs/math';
import { grid, Scene3D, type Primitive } from './Scene3D';

const tones = ['#7a92e7', '#9d8bd9', '#77cbb9', '#c5f781'];
const view: [number, number, number] = [.66, .52, .97];
const artwork: Primitive[] = [...grid(2.42, -1.65, 12)];
const rng = random(423);
for (let level = 0; level < 4; level++) {
  const size = 1.73 - level * .26;
  const y = -1.29 + level * .76;
  const tone = tones[level];
  artwork.push({
    kind: 'face',
    points: [[-size, y, -size], [size, y, -size], [size, y, size], [-size, y, size]],
    color: tone, opacity: level === 3 ? .23 : .12, stroke: tone,
  });
  for (let i = 0; i <= 8; i++) {
    const side = -size + i * size / 4;
    artwork.push({ kind: 'segment', a: [side, y, -size], b: [side, y, size], color: tone, opacity: .31 });
    artwork.push({ kind: 'segment', a: [-size, y, side], b: [size, y, side], color: tone, opacity: .31 });
  }
  for (let i = 0; i < (level === 3 ? 5 : 23 - level * 4); i++) {
    const x = (Math.floor(rng() * 7) - 3) * size / 4;
    const z = (Math.floor(rng() * 7) - 3) * size / 4;
    artwork.push({ kind: 'dot', at: [x, y + .028, z], color: i % 4 === 0 ? '#eaffce' : tone, size: level === 3 ? 4.1 : 2.5, opacity: .82 });
  }
  if (level > 0) {
    for (const x of [-.61, .61]) {
      artwork.push({ kind: 'segment', a: [x, y - .76, .28], b: [x, y, .28], color: tone, opacity: .58, dashed: true });
    }
  }
}

export function HeroIllustration({ locale: l }: { locale: Locale }) {
  const title = copy('Quattro livelli di un flusso di dati in 3D', 'Four levels of a data flow in 3D', 'Cuatro niveles de un flujo de datos en 3D')[l];
  const legend = [copy('Dati grezzi', 'Raw data', 'Datos brutos')[l], copy('Tabelle', 'Tables', 'Tablas')[l], copy('Modelli', 'Models', 'Modelos')[l], copy('Decisioni', 'Decisions', 'Decisiones')[l]];
  return <div className="hero-illustration">
    <Scene3D hero locale={l} label={title} scene={artwork} initial={view} />
    <ul className="hero-key">{legend.map((name, i) => <li key={name}><i style={{ background: tones[i] }} />{name}</li>)}</ul>
  </div>;
}
