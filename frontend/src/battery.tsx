import { useEffect, useRef, useState } from 'react';
import { hid, watchHid, type Reading } from './hid-battery';
import { bluetooth, watchBattery, type BleReading } from './ble-battery';
import type { Identity } from './controllers';

const levels = ['Crítica', 'Baja', 'Media', 'Alta', 'Completa'];

export function Battery({ demo, identity }: { demo: boolean; identity?: Identity }) {
  const ble = identity?.family === '8bitdo' && (identity.productId === '301b' ||
    (!identity.productId && /ultimate 2c/i.test(identity.name)));
  const ds4 = identity?.name === 'DualShock 4';
  const supported = ble || ds4 || identity?.layout === 'switch-pro';
  const [reading, setReading] = useState<Reading | BleReading | null>(null);
  const [message, setMessage] = useState(ble
    ? 'Selecciona el Ultimate 2C conectado por Bluetooth.'
    : `Selecciona el ${ds4 ? 'DualShock 4' : 'Switch Pro'} Bluetooth en el selector WebHID.`);
  const [waiting, setWaiting] = useState(false);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  function connect() {
    function onEnd(reason: string) {
      setWaiting(false);
      setReading(null);
      setMessage(reason);
    }
    setWaiting(true);
    setMessage(ble ? 'Esperando permiso y datos del mando.' : 'Esperando selección y apertura del mando.');
    if (ble && bluetooth) stop.current = watchBattery(bluetooth, setReading, onEnd);
    else if (!ble && hid) stop.current = watchHid(hid, ds4, setReading, onEnd, setMessage);
  }

  return <section className="panel battery">
    <div className="heading"><h2>Batería</h2>
      <span>{demo ? 'Demo' : reading ? (ble ? 'Bluetooth LE' : 'WebHID') : waiting ? 'Esperando' : 'Sin lectura'}</span>
    </div>
    {demo ? <>
      <strong id="level">75%</strong>
      <meter max={100} value={75} aria-label="Nivel de batería simulado" />
      <p>Lectura simulada</p>
    </> : !supported ? <p>Gamepad API no informa la batería de este mando.</p>
      : !(ble ? bluetooth : hid) ? <p>Para leer la batería usa Chrome o Edge.</p>
      : reading ? <>
        <strong id="level">{'percent' in reading ? reading.percent + '%' : levels[reading.level]}</strong>
        <meter max={'percent' in reading ? 100 : 4} value={'percent' in reading ? reading.percent : reading.level} aria-label="Nivel de batería" />
        <p>{'charging' in reading && reading.charging ? 'Cargando. ' : ''}Fuente: {reading.name}</p>
        <p>Última lectura: {new Date(reading.time).toLocaleTimeString()}</p>
      </> : <>
        <button type="button" disabled={waiting} onClick={connect}>Leer batería</button>
        <p role="status">{message}</p>
        {ds4 && !waiting && <p>Leer la batería activa el modo Bluetooth avanzado. Si el navegador u otra aplicación deja de detectar el mando, apágalo y vuelve a encenderlo.</p>}
      </>}
  </section>;
}
