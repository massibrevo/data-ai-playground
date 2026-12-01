import { number, type Locale } from '../locale';

type Point = { x: number; y: number };
type Dot = Point & { color: string; size?: number; ring?: boolean };
type Link = { from: Point; to: Point; color: string; dashed?: boolean };
type Backdrop = Point & { width: number; height: number; color: string };

export function Scatter({ locale, label, dots, links = [], backdrop = [], domain = [-1, 1, -1, 1], axes = ['X', 'Y'], onPick }: {
  locale: Locale; label: string; dots: Dot[]; links?: Link[]; backdrop?: Backdrop[];
  domain?: [number, number, number, number]; axes?: [string, string]; onPick?: (point: Point) => void;
}) {
  const [minX, maxX, minY, maxY] = domain;
  const c = { left: 61, top: 20, width: 549, height: 254 };
  const px = (value: number) => c.left + (value - minX) / (maxX - minX) * c.width;
  const py = (value: number) => c.top + (1 - (value - minY) / (maxY - minY)) * c.height;

  return <svg viewBox="0 0 640 316" role="img" aria-label={label} className={onPick ? 'scatter pickable' : 'scatter'} onPointerUp={onPick ? event => {
    const area = event.currentTarget;
    const transform = area.getScreenCTM();
    if (!transform) return;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
    const pos = { x: minX + (p.x - c.left) / c.width * (maxX - minX), y: minY + (1 - (p.y - c.top) / c.height) * (maxY - minY) };
    if (pos.x >= minX && pos.x <= maxX && pos.y >= minY && pos.y <= maxY) onPick(pos);
  } : undefined}>
    <title>{label}</title>
    {backdrop.map((cell, index) => <rect key={index} x={px(cell.x)} y={py(cell.y + cell.height)} width={cell.width / (maxX - minX) * c.width + .4} height={cell.height / (maxY - minY) * c.height + .4} fill={cell.color} opacity=".16" />)}
    {Array.from({ length: 5 }, (_, i) => {
      const a = minX + (maxX - minX) * i / 4;
      const b = minY + (maxY - minY) * i / 4;
      return <g key={i}>
        <line x1={px(a)} y1={py(minY)} x2={px(a)} y2={py(maxY)} className="chart-grid-line" />
        <line x1={px(minX)} y1={py(b)} x2={px(maxX)} y2={py(b)} className="chart-grid-line" />
        <text x={px(a)} y={py(minY) + 17} textAnchor="middle" className="axis-text">{number(locale, a, 2)}</text>
        <text x={px(minX) - 9} y={py(b) + 4} textAnchor="end" className="axis-text">{number(locale, b, 2)}</text>
      </g>;
    })}
    {links.map((link, index) => <line key={index} x1={px(link.from.x)} y1={py(link.from.y)} x2={px(link.to.x)} y2={py(link.to.y)} stroke={link.color} strokeWidth="2" strokeDasharray={link.dashed ? '4 4' : undefined} />)}
    {dots.map((dot, index) => <circle key={index} r={dot.size ?? 4.3} cx={px(dot.x)} cy={py(dot.y)} fill={dot.ring ? '#1b202c' : dot.color} stroke={dot.color} strokeWidth={dot.ring ? 2.3 : .5} />)}
    <text x={px(maxX)} y={py(minY) + 34} textAnchor="end" className="axis-title">{axes[0]}</text>
    <text x={px(minX)} y={12} className="axis-title">{axes[1]}</text>
  </svg>;
}
