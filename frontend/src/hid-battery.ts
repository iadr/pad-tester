import { switchBattery } from './switch-report';
import { ds4Battery } from './ds4-report';

type Collection = {
  outputReports: { reportId: number }[];
  children: Collection[];
};
type Device = EventTarget & {
  productName: string;
  collections: Collection[];
  open(): Promise<void>;
  receiveFeatureReport(id: number): Promise<DataView>;
  close(): Promise<void>;
  sendReport(id: number, data: Uint8Array): Promise<void>;
};
type Hid = EventTarget & {
  requestDevice(options: { filters: { vendorId: number; productId: number }[] }): Promise<Device[]>;
};
export const hid = (navigator as Navigator & { hid?: Hid }).hid;
export type Reading = NonNullable<ReturnType<typeof switchBattery | typeof ds4Battery>> & { time: number; name: string };

function supportsQuery(collection: Collection): boolean {
  return collection.outputReports.some(report => report.reportId === 1) ||
    collection.children.some(supportsQuery);
}

export function watchHid(api: Hid, ds4: boolean, onRead: (reading: Reading) => void,
  onEnd: (message: string) => void, onStatus: (message: string) => void) {
  const controller = new AbortController();
  const { signal } = controller;
  let device: Device | undefined;
  let timer: number | undefined;
  let packet = 0;
  let last = 0;
  let lastReport = 'Sin reportes de entrada.';
  let calibration = '';

  function stop() {
    controller.abort();
    window.clearInterval(timer);
    if (device) void device.close().catch(() => {});
  }

  function end(message: string) {
    if (signal.aborted) return;
    stop();
    onEnd(message);
  }

  async function connect() {
    const filters = ds4
      ? [0x05c4, 0x09cc].map(productId => ({ vendorId: 0x054c, productId }))
      : [{ vendorId: 0x057e, productId: 0x2009 }];
    const [pad] = await api.requestDevice({ filters });
    if (signal.aborted) return;
    if (!pad) return end('No se seleccionó ningún mando.');
    await pad.open();
    if (signal.aborted) return pad.close();
    device = pad;
    onStatus(ds4 ? 'Mando abierto. Esperando el reporte Bluetooth 0x11.' : 'Mando abierto. Esperando datos.');
    api.addEventListener('disconnect', event => {
      if ((event as Event & { device: Device }).device === pad) end('Mando desconectado.');
    }, { signal });
    pad.addEventListener('inputreport', event => {
      const { reportId, data } = event as Event & { reportId: number; data: DataView };
      const reading = ds4 ? ds4Battery(reportId, data) : switchBattery(reportId, data);
      if (!reading) {
        if (ds4) lastReport = `Reporte 0x${reportId.toString(16).padStart(2, '0')} de ${data.byteLength} bytes sin nivel válido.`;
        return;
      }
      const time = Date.now();
      if (time - last < 1000) return;
      last = time;
      onRead({ ...reading, time, name: pad.productName || (ds4 ? 'DualShock 4' : 'Switch Pro') });
    }, { signal });

    // Reading calibration enables extended Bluetooth reports on the DS4.
    if (ds4) {
      calibration = ' Calibración Bluetooth pendiente.';
      void pad.receiveFeatureReport(0x05).then(() => {
        calibration = '';
      }).catch(error => {
        calibration = ` Falló la calibración 0x05 (${error.name}).`;
      });
    }
    const canQuery = !ds4 && pad.collections.some(supportsQuery);
    const start = Date.now();
    timer = window.setInterval(() => {
      if (Date.now() - (last || start) >= 15000) {
        end(ds4 && !last ? lastReport + calibration : 'Sin datos recientes. Comprueba la conexión Bluetooth.');
      } else if (canQuery && Date.now() - last > 4000) {
        // Nintendo device info (0x02), with neutral rumble bytes.
        const payload = new Uint8Array(48);
        payload.set([packet++ & 15, 0, 1, 0x40, 0x40, 0, 1, 0x40, 0x40, 2]);
        void pad.sendReport(1, payload).catch(() => end('No se pudo consultar la batería.'));
      }
    }, 2000);
  }
  void connect().catch(() => end('No se pudo acceder al mando. Revisa los permisos WebHID.'));
  return stop;
}
