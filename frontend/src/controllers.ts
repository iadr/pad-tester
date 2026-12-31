// Identity describes what the driver exposes, not necessarily the physical hardware.
// The browser's input mapping is deliberately kept independent from the identity.
export type Layout = 'xbox' | 'playstation' | 'switch-pro' | 'switch2-pro';
export type Family = 'xbox' | 'playstation' | 'nintendo' | '8bitdo' | 'unknown';
export type Identity = {
  name: string;
  family: Family;
  layout: Layout;
  vendorId: string | null;
  productId: string | null;
  evidence: 'vid-pid' | 'name' | 'vendor' | 'unknown';
  xinput: boolean;
};

export const layouts: Record<Layout, string> = {
  xbox: 'Xbox',
  playstation: 'PlayStation',
  'switch-pro': 'Switch Pro',
  'switch2-pro': 'Switch 2 Pro',
};

type Model = { name: string; family: Family; layout: Layout };
const xbox = (name: string): Model => ({ name, family: 'xbox', layout: 'xbox' });
const sony = (name: string): Model => ({ name, family: 'playstation', layout: 'playstation' });
const nintendo = (name: string, layout: Layout = 'switch-pro'): Model => ({ name, family: 'nintendo', layout });
const bitdo = (name: string): Model => ({ name, family: '8bitdo', layout: 'xbox' });

// Known reported IDs from SDL's controller list, plus the Ultimate 2C IDs
// already used by PadChecker. Do not infer the actual USB/BT transport from a PID.
const models: Record<string, Model> = {
  '045e:028e': xbox('Xbox 360 Controller'),
  '045e:028f': xbox('Xbox 360 Controller'),
  '045e:0291': xbox('Xbox 360 Wireless Controller'),
  '045e:02a1': xbox('Xbox 360 Wireless Controller'),
  '045e:0719': xbox('Xbox 360 Wireless Controller'),
  '045e:02d1': xbox('Xbox One Controller'),
  '045e:02dd': xbox('Xbox One Controller'),
  '045e:02e0': xbox('Xbox One S Controller'),
  '045e:02ea': xbox('Xbox One S Controller'),
  '045e:02fd': xbox('Xbox One S Controller'),
  '045e:02ff': xbox('Xbox One Controller'),
  '045e:02e3': xbox('Xbox Elite Controller'),
  '045e:0b00': xbox('Xbox Elite Series 2'),
  '045e:0b05': xbox('Xbox Elite Series 2'),
  '045e:0b22': xbox('Xbox Elite Series 2'),
  '045e:0b12': xbox('Xbox Series Controller'),
  '045e:0b13': xbox('Xbox Series Controller'),
  '045e:0b20': xbox('Xbox One S Controller'),
  '054c:0268': sony('DualShock 3'),
  '054c:05c4': sony('DualShock 4'),
  '054c:09cc': sony('DualShock 4'),
  '054c:0ba0': sony('DualShock 4 (receptor)'),
  '054c:0ce6': sony('DualSense'),
  '054c:0df2': sony('DualSense Edge'),
  '057e:2009': nintendo('Nintendo Switch Pro Controller'),
  '057e:2069': nintendo('Nintendo Switch 2 Pro Controller', 'switch2-pro'),
  // A single Joy-Con isn't a full-sized standard pad. Identify it, but
  // fall back to the default viewer rather than pretending it's a Pro Controller.
  '057e:2006': nintendo('Nintendo Joy-Con (L)', 'xbox'),
  '057e:2007': nintendo('Nintendo Joy-Con (R)', 'xbox'),
  '057e:2008': nintendo('Nintendo Joy-Con (pareja)', 'xbox'),
  '057e:200e': nintendo('Nintendo Joy-Con Charging Grip', 'xbox'),
  '057e:2067': nintendo('Nintendo Switch 2 Joy-Con (L)', 'xbox'),
  '057e:2066': nintendo('Nintendo Switch 2 Joy-Con (R)', 'xbox'),
  '057e:2068': nintendo('Nintendo Switch 2 Joy-Con (pareja)', 'xbox'),
  '2dc8:301b': bitdo('8BitDo Ultimate 2C Wireless'),
  '2dc8:310a': bitdo('8BitDo Ultimate 2C Wireless'),
  '2dc8:2002': bitdo('8BitDo Ultimate Wired for Xbox'),
  '2dc8:200a': bitdo('8BitDo M30 Wired for Xbox'),
  '2dc8:201e': bitdo('8BitDo Pro 2 Wired for Xbox'),
  '2dc8:3106': bitdo('8BitDo Ultimate Wired'),
  '2dc8:6000': bitdo('8BitDo SF30 Pro'),
  '2dc8:6100': bitdo('8BitDo SF30 Pro'),
  '2dc8:6001': bitdo('8BitDo SN30 Pro'),
  '2dc8:6101': bitdo('8BitDo SN30 Pro'),
  '2dc8:6003': bitdo('8BitDo Pro 2'),
  '2dc8:6006': bitdo('8BitDo Pro 2'),
  '2dc8:6009': bitdo('8BitDo Pro 3'),
  '2dc8:6012': bitdo('8BitDo Ultimate 2 Wireless'),
};

export function parseGamepadId(id: string) {
  // Chromium: Name (STANDARD GAMEPAD Vendor: 045e Product: 028e)
  // Firefox: 45e-28e-Name. Hex IDs may omit leading zeroes.
  const chromium = id.match(/\bVendor:\s*(?:0x)?([a-f\d]{1,4})\s+Product:\s*(?:0x)?([a-f\d]{1,4})\b/i);
  const firefox = id.match(/^\s*([a-f\d]{1,4})-([a-f\d]{1,4})-(.*)$/i);
  const pair = chromium ?? firefox;
  const hex = (value?: string) => value?.toLowerCase().padStart(4, '0') ?? null;
  const name = (firefox ? firefox[3] : id.replace(/\s*\([^)]*\bVendor:[^)]*\)\s*$/i, '')
    .replace(/\s*\([^)]*\b(?:XInput|STANDARD GAMEPAD)\b[^)]*\)\s*$/i, '')).trim();
  return { vendorId: hex(pair?.[1]), productId: hex(pair?.[2]), reportedName: name };
}

export function identifyController(id: string): Identity {
  const { vendorId, productId, reportedName } = parseGamepadId(id);
  const xinput = /\bxinput\b/i.test(id);
  const known = models[vendorId + ':' + productId];
  let model: Model;
  let evidence: Identity['evidence'];

  // Keep an explicitly advertised 8BitDo name even if it presents another
  // vendor's emulated ID. Conversely, generic "Xbox" doesn't override an 8BitDo PID.
  if (/8\s*bit\s*do/i.test(reportedName) && known?.family !== '8bitdo') {
    model = bitdo(reportedName);
    evidence = 'name';
  } else if (known) {
    model = known;
    evidence = 'vid-pid';
  } else if (/8\s*bit\s*do/i.test(reportedName) || vendorId === '2dc8' || vendorId === '2dc9') {
    const named = /8\s*bit\s*do/i.test(reportedName);
    model = bitdo(named ? reportedName : '8BitDo (modelo no identificado)');
    evidence = named ? 'name' : 'vendor';
  } else if (/dual\s*sense\s*edge/i.test(reportedName)) {
    model = sony('DualSense Edge'); evidence = 'name';
  } else if (/dual\s*sense|\bps5\b/i.test(reportedName)) {
    model = sony('DualSense'); evidence = 'name';
  } else if (/dual\s*shock\s*4|\bps4\b/i.test(reportedName)) {
    model = sony('DualShock 4'); evidence = 'name';
  } else if (/dual\s*shock\s*3|\bps3\b/i.test(reportedName)) {
    model = sony('DualShock 3'); evidence = 'name';
  } else if (/\bplaystation\b/i.test(reportedName) || vendorId === '054c') {
    model = sony(reportedName || 'PlayStation (modelo no identificado)');
    evidence = /\bplaystation\b/i.test(reportedName) ? 'name' : 'vendor';
  } else if (/switch\s*2\s*pro/i.test(reportedName)) {
    model = nintendo('Nintendo Switch 2 Pro Controller', 'switch2-pro'); evidence = 'name';
  } else if (/\bswitch\s*pro\b|^pro controller$/i.test(reportedName)) {
    model = nintendo(reportedName); evidence = 'name';
  } else if (/joy[\s-]?con/i.test(reportedName)) {
    model = nintendo(reportedName, 'xbox'); evidence = 'name';
  } else if (/\bnintendo\b/i.test(reportedName) || vendorId === '057e') {
    model = nintendo(reportedName || 'Nintendo (modelo no identificado)', 'xbox');
    evidence = /\bnintendo\b/i.test(reportedName) ? 'name' : 'vendor';
  } else if (/\bxbox\b/i.test(reportedName) || xinput) {
    model = xbox(reportedName || 'Mando compatible con XInput'); evidence = 'name';
  } else if (vendorId === '045e') {
    model = xbox('Microsoft (modelo no identificado)'); evidence = 'vendor';
  } else {
    model = { name: reportedName || 'Mando no identificado', family: 'unknown', layout: 'xbox' };
    evidence = 'unknown';
  }

  let layout = model.layout;
  if (xinput) layout = 'xbox';
  else if (model.family === '8bitdo' && /\bswitch\b/i.test(reportedName)) layout = 'switch-pro';
  return { ...model, layout, vendorId, productId, evidence, xinput };
}

// Gamepad API standard mapping indexes are positions, not manufacturer labels.
export const standardControls = [
  'south', 'east', 'west', 'north', 'leftButton', 'rightButton', 'leftTrigger',
  'rightTrigger', 'select', 'start', 'leftStick', 'rightStick', 'dPadUp',
  'dPadDown', 'dPadLeft', 'dPadRight', 'home',
] as const;
export type StandardControl = typeof standardControls[number];
export type Button = Pick<GamepadButton, 'value' | 'pressed'>;

const xboxNames = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', 'Arriba', 'Abajo', 'Izquierda', 'Derecha', 'Guía'];
const switchNames = ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', 'Minus', 'Plus', 'L Stick', 'R Stick', 'Arriba', 'Abajo', 'Izquierda', 'Derecha', 'Home'];
const names: Record<Layout, readonly string[]> = {
  xbox: xboxNames,
  playstation: ['Cruz', 'Círculo', 'Cuadrado', 'Triángulo', 'L1', 'R1', 'L2', 'R2', 'Create / Share', 'Options', 'L3', 'R3', 'Arriba', 'Abajo', 'Izquierda', 'Derecha', 'PS'],
  'switch-pro': switchNames,
  'switch2-pro': switchNames,
};

export function buttonName(layout: Layout, standard: boolean, index: number) {
  return (standard && names[layout][index]) || 'B' + index;
}

export function canUseStandardMapping(mapping: string, manual = false) {
  return mapping === 'standard' || (mapping === '' && manual);
}

export function getButtonValue(button?: Button) {
  const value = button?.value ?? 0;
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

// The plot and the controller cap share the same radial limit; no dead zone.
export function stickPosition(x = 0, y = 0) {
  x = Number.isFinite(x) ? x : 0;
  y = Number.isFinite(y) ? y : 0;
  const radius = Math.max(1, Math.hypot(x, y));
  return { x: x / radius, y: y / radius };
}

export function triggerValues(buttons: readonly Button[], standard: boolean) {
  return standard && buttons.length >= 8 ? [getButtonValue(buttons[6]), getButtonValue(buttons[7])] : [];
}
