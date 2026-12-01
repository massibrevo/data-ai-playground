import { useRef, useState, type KeyboardEvent } from 'react';
import { Minus, Plus, RotateCcw, RotateCw, MoveUp } from 'lucide-react';
import { clamp, type Vec } from '../labs/math';
import { strings, type Locale } from '../locale';

type Dot = { kind: 'dot'; at: Vec; color: string; size?: number; opacity?: number; outline?: string; shape?: 'circle' | 'diamond' };
type Segment = { kind: 'segment'; a: Vec; b: Vec; color: string; opacity?: number; width?: number; dashed?: boolean };
type Face = { kind: 'face'; points: Vec[]; color: string; stroke?: string; opacity?: number };
type Label = { kind: 'label'; at: Vec; label: string; color: string };
export type Primitive = Dot | Segment | Face | Label;

export function grid(size = 2, level = -1.65, divisions = 8): Primitive[] {
  return Array.from({ length: divisions + 1 }, (_, step) => {
    const pos = -size + 2 * size * step / divisions;
    return [
      { kind: 'segment', a: [pos, level, -size], b: [pos, level, size], color: '#354053', opacity: .7 },
      { kind: 'segment', a: [-size, level, pos], b: [size, level, pos], color: '#354053', opacity: .7 },
    ] satisfies Segment[];
  }).flat();
}

export function axes(names: readonly [string, string, string], extent = 1.85): Primitive[] {
  const colors = ['#9babec', '#b0e584', '#c8a9eb'];
  const dimensions: Vec[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  return dimensions.flatMap((direction, index) => [
    { kind: 'segment', a: [0, 0, 0], b: [direction[0] * extent, direction[1] * extent, direction[2] * extent], color: colors[index], opacity: .63, dashed: true },
    { kind: 'label', at: [direction[0] * (extent + .15), direction[1] * (extent + .15), direction[2] * (extent + .15)], label: names[index], color: colors[index] },
  ]);
}

const dimensions = { width: 640, height: 360 };

export function Scene3D({ scene, locale, label, hero = false, initial = [.58, .38, 1] }: {
  scene: Primitive[]; locale: Locale; label: string; hero?: boolean; initial?: [number, number, number];
}) {
  const [[yaw, pitch, zoom], setView] = useState(initial);
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const rotate = (h: number, v: number) => setView(([a, b, scale]) => [a + h, clamp(b + v, -1.35, 1.35), scale]);
  const magnify = (delta: number) => setView(([a, b, scale]) => [a, b, clamp(scale + delta, .55, 1.65)]);

  function keyboard(event: KeyboardEvent<SVGSVGElement>) {
    const action: Record<string, () => void> = {
      ArrowLeft: () => rotate(-.14, 0), ArrowRight: () => rotate(.14, 0),
      ArrowUp: () => rotate(0, .14), ArrowDown: () => rotate(0, -.14),
      '+': () => magnify(.1), '=': () => magnify(.1), '-': () => magnify(-.1), Home: () => setView(initial),
    };
    if (action[event.key]) {
      event.preventDefault();
      action[event.key]();
    }
  }

  function project([x, y, z]: Vec) {
    const horizontal = x * Math.cos(yaw) + z * Math.sin(yaw);
    const depth = z * Math.cos(yaw) - x * Math.sin(yaw);
    const vertical = y * Math.cos(pitch) - depth * Math.sin(pitch);
    const zCamera = depth * Math.cos(pitch) + y * Math.sin(pitch);
    const perspective = 8 / (8 + zCamera);
    const projectionScale = (hero ? 81 : 75) * zoom * perspective;
    return { x: dimensions.width / 2 + horizontal * projectionScale, y: dimensions.height / 2 - vertical * projectionScale, depth: zCamera, perspective };
  }

  const sorted = scene.map((primitive, index) => {
    const source = primitive.kind === 'face' ? primitive.points : primitive.kind === 'segment' ? [primitive.a, primitive.b] : [primitive.at];
    const projected = source.map(project);
    let depth = projected.reduce((sum, p) => sum + p.depth, 0) / projected.length;
    if (primitive.kind === 'label') depth -= 10;
    return { primitive, projected, depth, index };
  }).sort((a, b) => b.depth - a.depth);

  return <div className={hero ? 'scene scene-hero' : 'scene'}>
    <svg role="img" aria-label={label} viewBox={`0 0 ${dimensions.width} ${dimensions.height}`} tabIndex={0}
      className={dragging ? 'scene-canvas dragging' : 'scene-canvas'} onKeyDown={keyboard}
      onPointerDown={event => {
        if (event.button !== 0 || pointer.current) return;
        pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
      }}
      onPointerMove={event => {
        const position = pointer.current;
        if (!position || position.id !== event.pointerId) return;
        rotate((event.clientX - position.x) * .009, (event.clientY - position.y) * .008);
        pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      }}
      onLostPointerCapture={event => {
        if (pointer.current?.id !== event.pointerId) return;
        pointer.current = null;
        setDragging(false);
      }}>
      <title>{label}</title>
      {sorted.map(({ primitive: item, projected, index }) => {
        const [from, to] = projected;
        if (item.kind === 'face') return <polygon key={index} points={projected.map(p => p.x + ',' + p.y).join(' ')} fill={item.color} stroke={item.stroke} opacity={item.opacity} strokeLinejoin="round" />;
        if (item.kind === 'segment') return <line key={index} x1={from.x} x2={to.x} y1={from.y} y2={to.y} stroke={item.color} opacity={item.opacity} strokeWidth={item.width ?? 1} strokeDasharray={item.dashed ? '4 5' : undefined} strokeLinecap="round" />;
        if (item.kind === 'label') return <text key={index} x={from.x} y={from.y} fill={item.color} className="scene-label">{item.label}</text>;
        const r = (item.size ?? 3.2) * from.perspective * Math.sqrt(zoom);
        return item.shape === 'diamond'
          ? <rect key={index} width={r * 1.55} height={r * 1.55} x={from.x - r * .775} y={from.y - r * .775} transform={`rotate(45 ${from.x} ${from.y})`} rx={1.6} fill={item.color} stroke={item.outline} strokeWidth={1.5} opacity={item.opacity} />
          : <circle key={index} cx={from.x} cy={from.y} r={r} fill={item.color} stroke={item.outline} strokeWidth={1.65} opacity={item.opacity} />;
      })}
    </svg>
    <div className="scene-toolbar">
      <span>{strings.drag[locale]}</span>
      <div>
        <button className="icon-button compact" aria-label={strings.rotateLeft[locale]} title={strings.rotateLeft[locale]} onClick={() => rotate(-.2, 0)}><RotateCcw size={14} /></button>
        <button className="icon-button compact" aria-label={strings.rotateRight[locale]} title={strings.rotateRight[locale]} onClick={() => rotate(.2, 0)}><RotateCw size={14} /></button>
        <button className="icon-button compact" aria-label={strings.rotateUp[locale]} title={strings.rotateUp[locale]} onClick={() => rotate(0, .2)}><MoveUp size={14} /></button>
        <button className="icon-button compact" aria-label={strings.zoomOut[locale]} title={strings.zoomOut[locale]} onClick={() => magnify(-.13)}><Minus size={14} /></button>
        <button className="icon-button compact" aria-label={strings.zoomIn[locale]} title={strings.zoomIn[locale]} onClick={() => magnify(.13)}><Plus size={14} /></button>
        <button className="icon-button compact scene-reset" aria-label={strings.resetView[locale]} title={strings.resetView[locale]} onClick={() => setView(initial)}><span aria-hidden="true">⌖</span></button>
      </div>
    </div>
  </div>;
}
