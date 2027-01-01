import { useEffect, useRef, useState } from 'react';
import { hid, watchHid, type Reading } from './hid-battery';
import { bluetooth, watchBattery, type BleReading } from './ble-battery';
import type { Identity } from './controllers';

const levels = ['Crítica', 'Baja', 'Media', 'Alta', 'Completa'];
const browsers: [RegExp, string][] = [
  [/Edg(?:A|iOS)?\//, 'Microsoft Edge'],
  [/OPR\//, 'Opera'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chromium\//, 'Chromium'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Version\/.*Safari\//, 'Safari'],
];
const browser = browsers.find(([pattern]) => pattern.test(navigator.userAgent))?.[1] ?? 'Este navegador';
const hasBluetooth = typeof bluetooth?.requestDevice === 'function';
const hasHid = typeof hid?.requestDevice === 'function';

export function Battery({ demo, identity }: { demo: boolean; identity?: Identity }) {
  const ble = identity?.family === '8bitdo' && (identity.productId === '301b' ||
    (!identity.productId && /ultimate 2c/i.test(identity.name)));
  const ds4 = identity?.name === 'DualShock 4';
  const supported = ble || ds4 || identity?.layout === 'switch-pro';
  const compatible = supported ? (ble ? hasBluetooth : hasHid) : hasBluetooth || hasHid;
  const method = supported ? (ble ? 'Web Bluetooth' : 'WebHID')
    : [hasBluetooth && 'Web Bluetooth', hasHid && 'WebHID'].filter(Boolean).join(' y ');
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
    <p><strong>{browser}</strong> · {compatible
      ? `Compatible con la lectura de batería mediante ${method}.`
      : `Lectura de batería no disponible en esta sesión${method ? ' (' + method + ')' : ''}.`}</p>
    {demo ? <>
      <strong id="level">75%</strong>
      <meter max={100} value={75} aria-label="Nivel de batería simulado" />
      <p>Lectura simulada</p>
    </> : !supported ? <p>La app aún no admite la lectura de batería de este mando.</p>
      : !compatible ? <p>Prueba con Chrome o Edge de escritorio en HTTPS o localhost.</p>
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
    <p>Incluso en navegadores compatibles, algunos mandos no informan su nivel de batería.
      Para mayor seguridad, verifica el nivel que muestra tu sistema operativo.</p>
  </section>;
}
