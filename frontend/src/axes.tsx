import type { CSSProperties } from 'react';
import type { Axis } from './gamepad';
import { stickPosition } from './controllers';

function AxisReading({ label, axis }: { label: string; axis: Axis }) {
  return <span className="axis-reading">
    {label} {axis.value.toFixed(2)} [{axis.min.toFixed(2)}, {axis.max.toFixed(2)}]
  </span>;
}

function Stick({ name, x, y }: { name: string; x: Axis; y: Axis }) {
  const positionOnPad = stickPosition(x.value, y.value);
  const position = {
    '--x': (50 + 44 * positionOnPad.x) + '%',
    '--y': (50 + 44 * positionOnPad.y) + '%',
  } as CSSProperties;

  return <div className="stick">
    <strong>{name}</strong>
    <div className="stick-plot" style={position} aria-hidden="true"><span /></div>
    <AxisReading label="X" axis={x} />
    <AxisReading label="Y" axis={y} />
  </div>;
}

export function Axes({ axes, standard, triggers, triggerLabels, reset }: {
  axes: readonly Axis[];
  standard: boolean;
  triggers: readonly number[];
  triggerLabels: readonly string[];
  reset: () => void;
}) {
  const sticks = standard ? ['Stick izquierdo', 'Stick derecho'].slice(0, Math.floor(axes.length / 2)) : [];

  return <section className="panel axes">
    <div className="heading">
      <h2>Ejes</h2>
      <button id="reset" type="button" onClick={reset}>Reiniciar extremos</button>
    </div>
    <div id="axes">
      {sticks.map((name, index) => <Stick key={name} name={name} x={axes[2 * index]} y={axes[2 * index + 1]} />)}
      {axes.slice(sticks.length * 2).map((axis, index) => {
        const id = sticks.length * 2 + index;
        return <AxisReading key={id} label={'E' + id} axis={axis} />;
      })}
    </div>
    {triggers.length === 2 && <div id="triggers">
      {triggers.map((value, index) => {
        const name = triggerLabels[index];
        return <div key={name}>
          <label htmlFor={name}>{name}</label>{' '}{Math.round(value * 100)}%
          <progress id={name} max={1} value={value} />
        </div>;
      })}
    </div>}
  </section>;
}
