import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseGamepadId, identifyController, buttonName, standardControls,
  canUseStandardMapping, stickPosition, triggerValues, getButtonValue,
} from '../src/controllers.ts';

test('normalizes Chromium and Firefox VID/PID strings', () => {
  for (const id of [
    'Controller (STANDARD GAMEPAD Vendor: 045E Product: 028E)',
    '45e-28e-Controller',
    'Controller (Vendor: 0x045E Product: 0x028E)',
  ]) {
    assert.deepEqual(parseGamepadId(id), { vendorId: '045e', productId: '028e', reportedName: 'Controller' });
    assert.equal(identifyController(id).name, 'Xbox 360 Controller');
  }
  assert.equal(parseGamepadId('Other Controller').vendorId, null);
});

test('keeps both Ultimate 2C IDs and identifies 8BitDo before generic Xbox names', () => {
  for (const id of ['2dc8-301b-Xbox 360 Controller', 'Controller (Vendor: 2DC8 Product: 310A)']) {
    const identity = identifyController(id);
    assert.equal(identity.name, '8BitDo Ultimate 2C Wireless');
    assert.equal(identity.family, '8bitdo');
    assert.equal(identity.layout, 'xbox');
    assert.equal(identity.evidence, 'vid-pid');
  }
  const impersonated = identifyController('8BitDo Pro 2 (XInput Vendor: 045e Product: 028e)');
  assert.equal(impersonated.family, '8bitdo');
  assert.equal(impersonated.layout, 'xbox');
  assert.equal(impersonated.xinput, true);
  assert.equal(identifyController('8BitDo Pro 2 Switch Mode').layout, 'switch-pro');
  assert.equal(identifyController('2dc9-ffff-Gamepad').evidence, 'vendor');
});

test('recognizes both Sony and Nintendo report families', () => {
  for (const [id, name, expected] of [
    ['54c-ce6-Wireless Controller', 'DualSense', 'playstation'],
    ['Wireless Controller (Vendor: 054C Product: 09CC)', 'DualShock 4', 'playstation'],
    ['057e-2009-Pro Controller', 'Nintendo Switch Pro Controller', 'switch-pro'],
    ['057e-2069-Pro Controller', 'Nintendo Switch 2 Pro Controller', 'switch2-pro'],
    ['DualSense Edge Wireless Controller', 'DualSense Edge', 'playstation'],
    ['057e-2006-Joy-Con (L)', 'Nintendo Joy-Con (L)', 'xbox'],
  ]) {
    const device = identifyController(id);
    assert.equal(device.name, name);
    assert.equal(device.layout, expected);
  }
});

test('uses Xbox as XInput and unknown fallback without inventing physical identity', () => {
  assert.equal(identifyController('Xbox 360 Controller (XInput STANDARD GAMEPAD)').xinput, true);
  const unknown = identifyController('Wireless Controller');
  assert.equal(unknown.family, 'unknown');
  assert.equal(unknown.layout, 'xbox');
  assert.equal(unknown.evidence, 'unknown');
  assert.equal(identifyController('057e-2009-Pro Controller (XInput)').layout, 'xbox');
  assert.equal(identifyController('Xbox Wireless Controller').xinput, false);
});

test('button identifiers follow the standard positional layout', () => {
  assert.equal(standardControls[0], 'south');
  assert.equal(standardControls[10], 'leftStick');
  assert.equal(standardControls[15], 'dPadRight');
  assert.equal(buttonName('xbox', true, 0), 'A');
  assert.equal(buttonName('playstation', true, 0), 'Cruz');
  assert.equal(buttonName('switch-pro', true, 0), 'B');
  assert.equal(buttonName('switch2-pro', true, 3), 'X');
  assert.equal(buttonName('xbox', false, 0), 'B0');
  assert.equal(buttonName('xbox', true, 17), 'B17');
});

test('does not infer mapping from the vendor, name or button count', () => {
  assert.equal(canUseStandardMapping('standard'), true);
  assert.equal(canUseStandardMapping(''), false);
  assert.equal(canUseStandardMapping('', true), true);
  assert.equal(canUseStandardMapping('xr-standard', true), false);
});

test('sticks retain sign, Y direction and the radial limit used by the plot', () => {
  assert.deepEqual(stickPosition(), { x: 0, y: 0 });
  assert.deepEqual(stickPosition(.25, -.5), { x: .25, y: -.5 });
  const diagonal = stickPosition(1, -1);
  assert(Math.abs(Math.hypot(diagonal.x, diagonal.y) - 1) < 1e-10);
  assert(diagonal.x > 0 && diagonal.y < 0);
  assert.deepEqual(stickPosition(NaN, Infinity), { x: 0, y: 0 });
});

test('analog triggers retain intermediate independent values', () => {
  const buttons = Array.from({ length: 8 }, () => ({ value: 0, pressed: false }));
  buttons[6].value = .25;
  buttons[7].value = .75;
  assert.deepEqual(triggerValues(buttons, true), [.25, .75]);
  assert.deepEqual(triggerValues(buttons, false), []);
  assert.deepEqual(triggerValues(buttons.slice(0, 7), true), []);
  assert.equal(getButtonValue({ value: 4, pressed: true }), 1);
  assert.equal(getButtonValue(undefined), 0);
});
