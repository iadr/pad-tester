import { useEffect, useRef, useState } from 'react';
import { identifyController, standardControls, type Button, type Identity } from './controllers';

export type Sample = { mapping: string; axes: readonly number[]; buttons: readonly Button[] };
export type Device = { id: string; index: number; mapping: string; identity: Identity };
export type Axis = { value: number; min: number; max: number };
type Reading = { source: string; sample: Sample; axes: Axis[] };

export function deviceKey(device: Pick<Device, 'id' | 'index'>) {
  return JSON.stringify([device.index, device.id]);
}

function demoSample(time: number): Sample {
  const phase = time / 900;
  const pressed = Math.floor(time / 550) % standardControls.length;
  return {
    mapping: 'standard',
    axes: [Math.sin(phase), Math.cos(phase), Math.sin(phase * .6), Math.cos(phase * .6) * .75],
    buttons: standardControls.map((_, index) => {
      const value = index === 6 || index === 7
        ? (1 + Math.sin(phase + (index - 6) * Math.PI)) / 2
        : Number(index === pressed);
      return { value, pressed: value > .5 };
    }),
  };
}

export function useGamepad(demo: boolean, selected: number | null) {
  const [devices, setDevices] = useState<Device[]>([]);
  const [reading, setReading] = useState<Reading | null>(null);
  const ranges = useRef<Axis[]>([]);

  useEffect(() => {
    let request: number;
    let source = '';
    let signature = '';
    ranges.current = [];
    setReading(null);

    function frame(time: number) {
      let pads: Gamepad[] = [];
      try {
        pads = Array.from(navigator.getGamepads?.() ?? []).filter((pad): pad is Gamepad => pad !== null && pad.connected);
      } catch {
        // The demo is available if gamepad access is blocked.
      }

      // Avoid rediscovering identity / rebuilding the selector on every frame.
      const nextSignature = JSON.stringify(pads.map(({ id, index, mapping }) => [id, index, mapping]));
      if (nextSignature !== signature) {
        signature = nextSignature;
        setDevices(pads.map(({ id, index, mapping }) => ({
          id, index, mapping, identity: identifyController(id),
        })));
      }

      const device = pads.find((pad) => pad.index === selected) ?? pads[0];
      const nextSource = demo ? 'demo' : device ? deviceKey(device) : '';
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
          source,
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
