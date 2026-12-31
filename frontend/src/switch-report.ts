export function switchBattery(reportId: number, data: DataView) {
  if (![0x21, 0x30, 0x31].includes(reportId) || data.byteLength < 48) return null;
  const status = data.getUint8(1);
  const level = status >> 5;
  if (level > 4) return null;
  return { level, charging: Boolean(status & 0x10) };
}
