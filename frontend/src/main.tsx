import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import controller from '../../pads/xbox-one.svg';
import { Axes } from './axes';
import { buttonNames, useGamepad } from './gamepad';
import './style.css';

const restingButtons = buttonNames.map(() => ({ pressed: false, value: 0 }));

function App() {
  const [demo, setDemo] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const { devices, reading, resetAxes } = useGamepad(demo, selected);
  const device = devices.find((pad) => pad.index === selected) ?? devices[0];
  const sample = reading?.sample;
  const standard = sample?.mapping === 'standard';
  const buttons = (sample?.buttons ?? restingButtons).map((button, index) => ({
    ...button,
    name: ((standard || !sample) && buttonNames[index]) || 'B' + index,
  }));
  const active = buttons.filter((button) => button.pressed);
  const triggers = standard ? buttons.slice(6, 8).map((button) => button.value) : [];

  return <>
    <header><div className="top"><a className="brand" href="./">Pad<span>Checker</span></a></div></header>
    <main>
      <section className="intro">
        <div>
          <h1>Prueba de mando</h1>
          <p role="status">{demo ? 'Demostracion activa' : device ? 'Mando detectado' : 'Conecta un mando y pulsa un boton para detectarlo.'}</p>
        </div>
        <div className="actions">
          <select id="devices" aria-label="Mando activo" value={device?.index ?? ''} disabled={demo || !devices.length}
            onChange={(event) => setSelected(Number(event.target.value))}>
            {!devices.length && <option value="">Sin mando detectado</option>}
            {devices.map(({ id, index }) => <option key={index} value={index} title={id}>{/^2dc8-(?:301b|310a)(?:-|$)/i.test(id) || /\bVendor:\s*2dc8\s+Product:\s*(?:301b|310a)\b/i.test(id) ? '8BitDo Ultimate 2C Wireless' : id}</option>)}
          </select>
          <button id="demo" type="button" aria-pressed={demo} onClick={() => setDemo(!demo)}>
            {demo ? 'Salir de demo' : 'Activar demo'}
          </button>
        </div>
      </section>
      <div className="panels">
        <section className="panel viewer">
          <div className="heading"><h2>Visor</h2><span>{sample ? (standard ? 'Mapeo estandar' : 'Mapeo generico') : 'Sin mapeo'}</span></div>
          <img src={controller} alt="Ilustracion de un mando Xbox One" />
          <p id="activity">{active.map(({ name }) => name).join(' / ') || 'Sin entradas activas'}</p>
        </section>
        <section className="panel buttons">
          <div className="heading"><h2>Botones</h2><span>{active.length} activos</span></div>
          <div className="inputs">
            {buttons.map(({ name, pressed, value }) => <div className={pressed ? 'input active' : 'input'} key={name}>
              <strong>{name}</strong><span>{value.toFixed(2)}</span>
            </div>)}
          </div>
        </section>
        <Axes axes={reading?.axes ?? []} standard={standard} triggers={triggers} reset={resetAxes} />
        <section className="panel battery">
          <div className="heading"><h2>Bater&iacute;a</h2><span>{demo ? 'Demo' : 'Sin lectura'}</span></div>
          <strong id="level">{demo ? '75%' : '--'}</strong>
          {demo && <meter max={100} value={75} aria-label="Nivel de bateria simulado" />}
          <p>{demo ? 'Lectura simulada' : 'El navegador no entrega carga mediante Gamepad API.'}</p>
        </section>
      </div>
    </main>
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
