import { ControllerView } from './controller-view';
import { ActiveButtons, ButtonLabel } from './button-label';
import { buttonName, canUseStandardMapping, getButtonValue, stickPosition } from './controllers';
import { deviceKey, type LiveDevice } from './gamepad';
import './mosaic.css';

function PadCard({ device, onSelect }: { device: LiveDevice; onSelect: () => void }) {
  const { identity, sample, index } = device;
  const standard = canUseStandardMapping(sample.mapping);
  const names = sample.buttons.map((_, i) => buttonName(identity.layout, standard, i));
  const active = names.filter((_, i) => sample.buttons[i].pressed);

  return <article className="panel pad-card">
    <h2>
      <button type="button" onClick={onSelect} title={device.id}>
        <b>P{index + 1}</b> {identity.name}
      </button>
    </h2>
    <div className="pad-preview">
      <ControllerView layout={identity.layout} sample={sample} standard={standard} />
      {[0, 2].map(i => {
        if (sample.axes.length < i + 2) return null;
        const { x, y } = stickPosition(sample.axes[i], sample.axes[i + 1]);
        return <div className="stick-plot" key={i} aria-hidden="true">
          <span style={{ left: (50 + 44 * x) + '%', top: (50 + 44 * y) + '%' }} />
        </div>;
      })}
    </div>
    <p><ActiveButtons names={active} /></p>
    <div className="inputs">
      {sample.buttons.map((button, i) => {
        const value = getButtonValue(button);
        const analog = (standard && (i === 6 || i === 7)) || (value > 0 && value < 1);
        const fill = analog ? value : Number(button.pressed);
        return <span className="input" key={i} title={value.toFixed(2)}>
          <ButtonLabel name={names[i]} />
          <span aria-hidden="true" style={{ clipPath: 'inset(0 ' + (1 - fill) * 100 + '% 0 0)' }}><ButtonLabel name={names[i]} /></span>
        </span>;
      })}
    </div>
  </article>;
}

export function Mosaic({ devices, onSelect }: {
  devices: LiveDevice[];
  onSelect: (key: string) => void;
}) {
  return <div className="mosaic">
    {devices.map(device => <PadCard key={deviceKey(device)} device={device}
      onSelect={() => onSelect(deviceKey(device))} />)}
  </div>;
}
