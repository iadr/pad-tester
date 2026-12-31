type Characteristic = {
  readValue(): Promise<DataView>;
};
type Server = {
  connect(): Promise<Server>;
  disconnect(): void;
  getPrimaryService(id: number): Promise<{ getCharacteristic(id: number): Promise<Characteristic> }>;
};
type Bluetooth = {
  requestDevice(options: {
    filters: { namePrefix: string }[];
    optionalServices: number[];
  }): Promise<EventTarget & { name?: string; gatt?: Server }>;
};

export const bluetooth = (navigator as Navigator & { bluetooth?: Bluetooth }).bluetooth;
export type BleReading = { percent: number; name: string; time: number };
const batteryService = 0x180f;
const batteryLevel = 0x2a19;

export function watchBattery(api: Bluetooth, onRead: (reading: BleReading) => void, onEnd: (message: string) => void) {
  const controller = new AbortController();
  const { signal } = controller;
  let server: Server | undefined;
  let timer: number | undefined;
  let stage = 'Selección del mando';

  function fail(error: unknown) {
    const detail = error instanceof Error ? error.name + ': ' + error.message : String(error);
    end(stage + ' - ' + detail);
  }

  async function attempt<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (!(error instanceof DOMException) || !['NetworkError', 'NotFoundError'].includes(error.name)) throw error;
      await new Promise(resolve => window.setTimeout(resolve, 1000));
      signal.throwIfAborted();
      return operation();
    }
  }

  function stop() {
    controller.abort();
    window.clearTimeout(timer);
    server?.disconnect();
  }

  function end(message: string) {
    if (signal.aborted) return;
    stop();
    onEnd(message);
  }

  async function connect() {
    const device = await api.requestDevice({
      filters: [{ namePrefix: '8BitDo Ultimate 2C' }],
      optionalServices: [batteryService],
    });
    if (signal.aborted) return;
    const gatt = device.gatt;
    if (!gatt) return end('El mando no ofrece acceso Bluetooth LE.');
    device.addEventListener('gattserverdisconnected', () => end('Mando desconectado.'), { signal });
    stage = 'Conexión Bluetooth GATT';
    server = await attempt(() => gatt.connect());
    if (signal.aborted) return server.disconnect();
    stage = 'Servicio de batería (0x180F)';
    const service = await attempt(() => gatt.getPrimaryService(batteryService));
    if (signal.aborted) return;
    stage = 'Característica de nivel (0x2A19)';
    const battery = await attempt(() => service.getCharacteristic(batteryLevel));
    stage = 'Lectura del porcentaje';
    async function read() {
      if (signal.aborted) return;
      try {
        const data = await attempt(() => battery.readValue());
        if (signal.aborted) return;
        if (data.byteLength !== 1 || data.getUint8(0) > 100) return end('Nivel de batería inválido.');
        onRead({ percent: data.getUint8(0), name: device.name || '8BitDo Ultimate 2C', time: Date.now() });
        timer = window.setTimeout(read, 30000);
      } catch (error) {
        fail(error);
      }
    }
    await read();
  }

  void connect().catch(fail);
  return stop;
}
