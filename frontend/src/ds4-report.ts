export function ds4Battery(reportId: number, data: DataView) {
  // WebHID omits the report ID. Bluetooth adds two bytes before the common payload.
  if (reportId !== 0x11 || data.byteLength < 32) return null;
  const status = data.getUint8(31);
  const level = status & 0x0f;
  const powered = (status & 0x10) !== 0;
  if (level > (powered ? 11 : 10)) return null;
  return {
    percent: Math.min(100, level * 10 + 5),
    charging: powered && level < 11,
  };
}
