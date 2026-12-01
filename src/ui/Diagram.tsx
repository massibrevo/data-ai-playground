import { type ReactNode } from 'react';

export type FlowNode = { title: string; value?: string | number; status?: string; icon: ReactNode; tone?: 'lime' | 'blue' | 'amber' | 'rose' | 'muted' };

export function Flow({ nodes, label }: { nodes: FlowNode[]; label: string }) {
  return <ol className="flow" aria-label={label}>
    {nodes.map(({ title, value, status, icon, tone }) => <li key={title} className={tone ? 'flow-node tone-' + tone : 'flow-node'}>
      <div className="flow-icon">{icon}</div>
      <strong>{title}</strong>
      {value !== undefined && <b>{value}</b>}
      {status && <small>{status}</small>}
    </li>)}
  </ol>;
}

export function Segmented<Option extends string>({ label, options, current, onChange }: {
  label: string; options: ReadonlyArray<readonly [Option, string]>; current: Option; onChange: (value: Option) => void;
}) {
  return <div className="segmented" role="group" aria-label={label}>
    {options.map(([value, name]) => <button key={value} type="button" aria-pressed={current === value} onClick={() => onChange(value)}>{name}</button>)}
  </div>;
}
