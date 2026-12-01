import { useState } from 'react';
import { number, strings, type Locale } from '../locale';
import { colors, DataTable } from './LabKit';

export type ChartPoint = { x: number; y: number };
export type Series = { label: string; color: string; points: ChartPoint[]; dashed?: boolean };

const frame = { width: 660, height: 282, left: 61, right: 24, top: 20, bottom: 40 };
const plotWidth = frame.width - frame.left - frame.right;
const plotHeight = frame.height - frame.top - frame.bottom;

export function LineChart({ locale, label, series, xLabel, yLabel, xDomain, yDomain, marker }: {
  locale: Locale; label: string; series: Series[]; xLabel: string; yLabel: string;
  xDomain?: [number, number]; yDomain?: [number, number]; marker?: { x: number; y: number; label: string };
}) {
  const [hover, setHover] = useState<number>();
  const points = series.flatMap(item => item.points);
  const minX = xDomain?.[0] ?? Math.min(...points.map(point => point.x), 0);
  const maxX = xDomain?.[1] ?? Math.max(...points.map(point => point.x), minX + 1);
  const minY = yDomain?.[0] ?? Math.min(...points.map(point => point.y), 0);
  const maxData = Math.max(...points.map(point => point.y), minY + 1);
  const maxY = yDomain?.[1] ?? maxData + (maxData - minY) * .08;
  const x = (value: number) => frame.left + ((value - minX) / (maxX - minX || 1)) * plotWidth;
  const y = (value: number) => frame.top + (1 - (value - minY) / (maxY - minY || 1)) * plotHeight;
  const xValues = [...new Set(points.map(point => point.x))].sort((a, b) => a - b);
  const selected = hover === undefined ? undefined : xValues.reduce<number | undefined>((best, value) =>
    best === undefined || Math.abs(value - hover) < Math.abs(best - hover) ? value : best, undefined);
  const details = series.map(item => ({ ...item, values: item.points.filter(point => point.x === selected).map(point => point.y) }));

  return <div className="chart">
    <div className="chart-legend">
      {series.map(item => <span key={item.label}><i style={{ background: item.color }} />{item.label}</span>)}
      {marker && <span><i className="legend-ring" />{marker.label}</span>}
    </div>
    <svg role="img" aria-label={label} viewBox={`0 0 ${frame.width} ${frame.height}`}
      onPointerMove={event => {
        const bounds = event.currentTarget.getBoundingClientRect();
        const local = (event.clientX - bounds.left) * frame.width / bounds.width;
        setHover(minX + (local - frame.left) / plotWidth * (maxX - minX));
      }} onPointerLeave={() => setHover(undefined)}>
      <title>{label}</title>
      {Array.from({ length: 5 }, (_, i) => minY + (maxY - minY) * i / 4).map(tick => <g key={tick}>
        <line x1={frame.left} x2={frame.width - frame.right} y1={y(tick)} y2={y(tick)} className="chart-grid-line" />
        <text x={frame.left - 10} y={y(tick) + 4} textAnchor="end" className="axis-text">{number(locale, tick, 2)}</text>
      </g>)}
      {Array.from({ length: 6 }, (_, i) => minX + (maxX - minX) * i / 5).map(tick =>
        <text key={tick} x={x(tick)} y={frame.height - 19} textAnchor="middle" className="axis-text">{number(locale, tick, 2)}</text>)}
      <text x={frame.width - frame.right} y={frame.height - 3} textAnchor="end" className="axis-title">{xLabel}</text>
      <text x={frame.left} y={11} className="axis-title">{yLabel}</text>
      {series.map(item => <g key={item.label} stroke={item.color}>
        <polyline fill="none" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={item.dashed ? '6 5' : undefined}
          points={item.points.map(point => `${x(point.x)},${y(point.y)}`).join(' ')} />
        {item.points.length === 1 && <circle cx={x(item.points[0].x)} cy={y(item.points[0].y)} r="3" fill={item.color} />}
      </g>)}
      {marker && <circle cx={x(marker.x)} cy={y(marker.y)} r="5" stroke={colors.lime} strokeWidth="2" fill="#171b25" />}
      {selected !== undefined && <g aria-hidden="true">
        <line x1={x(selected)} x2={x(selected)} y1={frame.top} y2={frame.height - frame.bottom} stroke={colors.muted} strokeDasharray="3 4" />
        {details.flatMap(({ label: name, color, values }) => values.map((value, index) => <circle key={name + index} cx={x(selected)} cy={y(value)} r="4" fill={color} />))}
      </g>}
    </svg>
    {selected !== undefined && <div className="chart-tooltip" aria-hidden="true"><strong>{xLabel} {number(locale, selected, 2)}</strong>
      {details.map(({ label: name, values }) => values.length > 0 && <span key={name}>{name} · {values.map(value => number(locale, value, 3)).join(' / ')}</span>)}
    </div>}
    {xValues.length > 0 && <details className="chart-details">
      <summary>{strings.dataTable[locale]}</summary>
      <DataTable caption={label} headers={[xLabel, ...series.map(item => item.label)]} rows={xValues.map(value => [number(locale, value, 3), ...series.map(item => {
        const matching = item.points.filter(point => point.x === value);
        return matching.length ? matching.map(point => number(locale, point.y, 3)).join(' / ') : '—';
      })])} />
    </details>}
  </div>;
}

export type Bar = { label: string; value: number; color?: string; detail?: string };

export function Bars({ entries, locale, label, max, format }: {
  entries: Bar[]; locale: Locale; label: string; max?: number; format?: (value: number) => string;
}) {
  const extent = max ?? Math.max(1, ...entries.map(item => item.value));
  return <div className="bars" aria-label={label}>
    {entries.map(item => <div className="bar-row" key={item.label}>
      <span>{item.label}</span>
      <div className="bar-track" aria-hidden="true"><i style={{ width: Math.min(100, item.value / extent * 100) + '%', background: item.color ?? colors.lime }} /></div>
      <strong>{format?.(item.value) ?? number(locale, item.value, 2)}</strong>
      {item.detail && <small>{item.detail}</small>}
    </div>)}
  </div>;
}
