import { useState } from 'react';
import { copy, euro, number, percent, type Locale } from '../locale';
import { Bars, LineChart } from '../ui/Charts';
import { colors, DataTable, Note, Range, Select, Toggle, Transport, useRunner, Workspace } from '../ui/LabKit';
import { dashboardDay, dashboardTotals, forecast, nextTrial, regions, trialStats, type Region } from './data-engine';

type Props = { locale: Locale };

export function DashboardLab({ locale: l }: Props) {
  const [promotion, setPromotion] = useState(false);
  const [region, setRegion] = useState<Region | 'all'>('all');
  const r = useRunner(() => 1, day => Math.min(42, day + 1), day => day >= 42);
  const day = r.state;
  const total = dashboardTotals(day, promotion, region);
  const data = Array.from({ length: day }, (_, index) => dashboardTotals(index + 1, promotion, region));
  const labels = {
    day: copy('Giorno', 'Day', 'Día')[l], visits: copy('Visite', 'Visits', 'Visitas')[l],
    carts: copy('Carrelli', 'Carts', 'Carritos')[l], orders: copy('Ordini', 'Orders', 'Pedidos')[l],
    revenue: copy('Fatturato', 'Revenue', 'Ingresos')[l], target: copy('Obiettivo', 'Target', 'Objetivo')[l],
    conversion: copy('Conversione', 'Conversion', 'Conversión')[l], region: copy('Area', 'Region', 'Región')[l],
  };
  return <Workspace locale={l} title={copy('Fatturato e obiettivo', 'Revenue and target', 'Ingresos y objetivo')[l]}
    caption={copy('Ogni giorno riunisce l’attività di quattro aree.', 'Each day combines the activity of four regions.', 'Cada día combina la actividad de cuatro regiones.')[l]}
    metrics={[{ label: labels.revenue, value: euro(l, total.revenue), tone: 'lime' }, { label: labels.target, value: euro(l, total.target) }, { label: labels.conversion, value: percent(l, total.orders / total.sessions), tone: 'blue' }, { label: labels.orders, value: number(l, total.orders) }]}
    visual={<LineChart locale={l} label={labels.revenue} xLabel={labels.day} yLabel="EUR" xDomain={[0, Math.max(day, 7)]}
      series={[{ label: labels.revenue, color: colors.lime, points: data.map((item, index) => ({ x: index + 1, y: item.revenue })) }, { label: labels.target, color: colors.blue, dashed: true, points: data.map((item, index) => ({ x: index + 1, y: item.target })) }]} />}
    controls={<><Transport runner={r} tick={day} locale={l} unit={labels.day} started={day > 1} />
      <Select label={labels.region} value={region} onChange={setRegion} options={ [['all', copy('Tutte le aree', 'All regions', 'Todas las regiones')[l]], ...regions.map(value => [value, value] as const)] } />
      <Toggle label={copy('Promozione attiva', 'Promotion enabled', 'Promoción activa')[l]} checked={promotion} onChange={setPromotion} />
      <Note>{copy('La promozione ridisegna l’intero scenario con gli stessi visitatori.', 'Promotion redraws the scenario with the same visitors.', 'La promoción recalcula el escenario con los mismos visitantes.')[l]}</Note>
    </>}
    extra={<div className="lab-extras">
      <section className="panel extra-panel"><h2>Funnel</h2>
        <Bars locale={l} label="Funnel" entries={[
          { label: labels.visits, value: total.sessions, color: colors.blue }, { label: labels.carts, value: total.carts, color: colors.lavender, detail: percent(l, total.carts / total.sessions) }, { label: labels.orders, value: total.orders, detail: percent(l, total.orders / total.sessions) },
        ]} />
      </section>
      <section className="panel extra-panel"><h2>{labels.region}</h2>
        <DataTable caption={labels.region} headers={[labels.region, labels.orders, labels.revenue]}
          rows={dashboardDay(day, promotion).filter(row => region === 'all' || row.region === region).map(row => [row.region, row.orders, euro(l, row.revenue)])} />
      </section>
    </div>} />;
}

export function ABTestLab({ locale: l }: Props) {
  const [effect, setEffect] = useState(.03);
  const [batch, setBatch] = useState(160);
  const r = useRunner(() => [{ tick: 0, n: 0, a: 0, b: 0 }], history => [...history, nextTrial(history[history.length - 1], effect, batch)], history => history.length >= 13);
  const state = r.state[r.state.length - 1];
  const stats = trialStats(state);
  const points = r.state.slice(1).map(row => ({ tick: row.tick, ...trialStats(row) }));
  const title = copy('Differenza e intervallo al 95%', 'Lift and 95% confidence interval', 'Diferencia e intervalo al 95%')[l];
  const pp = (value: number) => number(l, value * 100, 2) + ' pp';
  return <Workspace locale={l} title={title} caption={copy('La linea zero indica la stessa conversione nei due gruppi.', 'The zero line is equal conversion in both groups.', 'La línea de cero indica la misma conversión en ambos grupos.')[l]}
    metrics={[{ label: 'A', value: state.n ? percent(l, stats.rateA) : '—', tone: 'blue' }, { label: 'B', value: state.n ? percent(l, stats.rateB) : '—', tone: 'lime' }, { label: 'B − A', value: state.n ? pp(stats.lift) : '—' }, { label: copy('Utenti per gruppo', 'Users per group', 'Usuarios por grupo')[l], value: number(l, state.n) }]}
    visual={<><LineChart locale={l} label={title} xLabel={copy('Batch', 'Batch', 'Lote')[l]} yLabel="pp" xDomain={[1, 12]}
      yDomain={[Math.min(-8, ...points.filter(row => row.enough).map(row => row.lower * 100)), Math.max(12, ...points.filter(row => row.enough).map(row => row.upper * 100))]}
      series={[
        { label: '0', color: colors.muted, dashed: true, points: [{ x: 1, y: 0 }, { x: 12, y: 0 }] },
        { label: copy('Stima', 'Estimate', 'Estimación')[l], color: colors.lime, points: points.map(row => ({ x: row.tick, y: row.lift * 100 })) },
        { label: copy('Limite alto', 'Upper bound', 'Límite superior')[l], color: colors.blue, dashed: true, points: points.filter(row => row.enough).map(row => ({ x: row.tick, y: row.upper * 100 })) },
        { label: copy('Limite basso', 'Lower bound', 'Límite inferior')[l], color: colors.blue, dashed: true, points: points.filter(row => row.enough).map(row => ({ x: row.tick, y: row.lower * 100 })) },
      ]} />
      <Note>{!stats.enough ? copy('L’intervallo compare dopo almeno dieci conversioni e dieci mancate conversioni in ciascun gruppo.', 'The interval appears after ten conversions and ten non-conversions in each group.', 'El intervalo aparece tras diez conversiones y diez no conversiones por grupo.')[l]
        : !r.finished ? copy('L’intervallo è in aggiornamento. La lettura conclusiva arriva al dodicesimo batch.', 'The interval is updating. Read the final result at batch twelve.', 'El intervalo se está actualizando. Lee el resultado final en el lote doce.')[l]
        : stats.lower > 0 || stats.upper < 0 ? copy('Alla fine dell’esperimento, lo zero è fuori dall’intervallo.', 'At the planned end, zero is outside the interval.', 'Al final previsto, el cero queda fuera del intervalo.')[l]
        : copy('Alla fine dell’esperimento, lo zero è dentro l’intervallo.', 'At the planned end, zero is inside the interval.', 'Al final previsto, el cero queda dentro del intervalo.')[l]}</Note>
    </>}
    controls={<><Transport runner={r} tick={state.tick} locale={l} />
      <Range label={copy('Effetto simulato', 'Simulated effect', 'Efecto simulado')[l]} value={effect} min={-.05} max={.1} step={.01} format={pp} locale={l} onChange={value => { setEffect(value); r.reset(); }} />
      <Range label={copy('Utenti per batch e gruppo', 'Users per batch per group', 'Usuarios por lote y grupo')[l]} value={batch} min={40} max={360} step={40} locale={l} onChange={value => { setBatch(value); r.reset(); }} />
    </>} />;
}

export function ForecastLab({ locale: l }: Props) {
  const [width, setWidth] = useState(6);
  const { values, split, predicted, movingMAE, naiveMAE } = forecast(width);
  const title = copy('Domanda osservata e prevista', 'Observed and predicted demand', 'Demanda observada y pronosticada')[l];
  const moving = copy('Media mobile', 'Moving average', 'Media móvil')[l];
  const baseline = copy('Ultimo valore', 'Last known value', 'Último valor')[l];
  return <Workspace locale={l} title={title} caption={copy('Le previsioni iniziano dopo il giorno 24. La domanda cambia dal giorno 29.', 'Forecasts start after day 24. Demand shifts on day 29.', 'Los pronósticos empiezan después del día 24. La demanda cambia el día 29.')[l]}
    metrics={[{ label: 'MAE · ' + moving, value: number(l, movingMAE, 2), tone: 'lime' }, { label: 'MAE · ' + baseline, value: number(l, naiveMAE, 2), tone: 'amber' }, { label: copy('Giorni di verifica', 'Evaluation days', 'Días de evaluación')[l], value: predicted.length }]}
    visual={<LineChart locale={l} label={title} xLabel={copy('Giorno', 'Day', 'Día')[l]} yLabel={copy('Ordini', 'Orders', 'Pedidos')[l]} xDomain={[1, values.length]} yDomain={[60, 180]}
      series={[
        { label: copy('Osservato', 'Observed', 'Observado')[l], color: colors.blue, points: values.map((value, i) => ({ x: i + 1, y: value })) },
        { label: moving, color: colors.lime, points: predicted.map(value => ({ x: value.day, y: value.moving })) },
        { label: baseline, color: colors.amber, dashed: true, points: predicted.map(value => ({ x: value.day, y: value.naive })) },
      ]} />}
    controls={<><Range label={copy('Finestra (giorni)', 'Window (days)', 'Ventana (días)')[l]} value={width} min={2} max={15} locale={l} onChange={setWidth} />
      <Note>{copy('L’errore è calcolato confrontando le previsioni con i valori osservati dal giorno', 'Error is measured by comparing forecasts with observations from day', 'El error se mide comparando pronósticos con observaciones desde el día')[l]} {split + 1}.</Note>
    </>} />;
}
