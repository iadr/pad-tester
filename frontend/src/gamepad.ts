import { useEffect, useRef, useState } from 'react';

export const buttonNames = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', 'Arriba', 'Abajo', 'Izquierda', 'Derecha', 'Guia'];

type Button = Pick<GamepadButton, 'value' | 'pressed'>;
type Sample = { mapping: string; axes: readonly number[]; buttons: readonly Button[] };
type Device = { id: string; index: number };
export type Axis = { value: number; min: number; max: number };

function demoSample(time: number): Sample {
  const phase = time / 900;
  const pressed = Math.floor(time / 550) % buttonNames.length;
  return {
    mapping: 'standard',
    axes: [Math.sin(phase), Math.cos(phase), Math.sin(phase * .6), Math.cos(phase * .6) * .75],
    buttons: buttonNames.map((_, index) => {
      const value = index === 6 || index === 7
        ? (1 + Math.sin(phase + (index - 6) * Math.PI)) / 2
        : Number(index === pressed);
      return { value, pressed: value > .5 };
    }),
  };
}

export function useGamepad(demo: boolean, selected: number | null) {
  const [devices, setDevices] = useState<Device[]>([]);
  const [reading, setReading] = useState<{ sample: Sample; axes: Axis[] } | null>(null);
  const ranges = useRef<Axis[]>([]);

  useEffect(() => {
    let request: number;
    let source = '';
    let signature = '';
    ranges.current = [];

    function frame(time: number) {
      let pads: Gamepad[] = [];
      try {
        pads = Array.from(navigator.getGamepads?.() ?? []).filter((pad): pad is Gamepad => pad !== null && pad.connected);
      } catch {
        // The demo is available if gamepad access is blocked.
      }

      const nextDevices = pads.map(({ id, index }) => ({ id, index }));
      const nextSignature = JSON.stringify(nextDevices);
      if (nextSignature !== signature) {
        signature = nextSignature;
        setDevices(nextDevices);
      }

      const device = pads.find((pad) => pad.index === selected) ?? pads[0];
      const nextSource = demo ? 'demo' : device ? JSON.stringify([device.index, device.id]) : '';
      if (nextSource !== source) {
        source = nextSource;
        ranges.current = [];
      }

      const sample = demo ? demoSample(time) : device;
      if (sample) {
        ranges.current = sample.axes.map((value, index) => ({
          value,
          min: Math.min(value, ranges.current[index]?.min ?? value),
          max: Math.max(value, ranges.current[index]?.max ?? value),
        }));
        setReading({
          sample: {
            mapping: sample.mapping,
            axes: [...sample.axes],
            buttons: sample.buttons.map(({ value, pressed }) => ({ value, pressed })),
          },
          axes: ranges.current,
        });
      } else {
        setReading(null);
      }

      request = requestAnimationFrame(frame);
    }

    request = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(request);
  }, [demo, selected]);

  return { devices, reading, resetAxes: () => { ranges.current = []; } };
}
