import { useEffect, useRef, useState } from 'react';
import { identifyController, standardControls, type Button, type Identity } from './controllers';

export type Sample = { mapping: string; axes: readonly number[]; buttons: readonly Button[] };
export type Device = { id: string; index: number; mapping: string; identity: Identity };
export type LiveDevice = Device & { sample: Sample };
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

export function useGamepad(demo: boolean, selected: string | null) {
  const [devices, setDevices] = useState<LiveDevice[]>([]);
  const [reading, setReading] = useState<Reading | null>(null);
  const ranges = useRef<Axis[]>([]);

  useEffect(() => {
    let request: number;
    let source = '';
    let signature = '';
    let metadata: Device[] = [];
    ranges.current = [];
    setReading(null);

    function frame(time: number) {
      let pads: Gamepad[] = [];
      try {
        pads = Array.from(navigator.getGamepads?.() ?? []).filter((pad): pad is Gamepad => pad !== null && pad.connected);
      } catch {
        // The demo is available if gamepad access is blocked.
      }

      // Resolve identities only when the connected devices change.
      const nextSignature = JSON.stringify(pads.map(({ id, index, mapping }) => [id, index, mapping]));
      const changed = nextSignature !== signature;
      if (changed) {
        signature = nextSignature;
        metadata = pads.map(({ id, index, mapping }) => ({
          id, index, mapping, identity: identifyController(id),
        }));
      }

      const live = pads.map(({ mapping, axes, buttons }, i) => ({
        ...metadata[i],
        sample: {
          mapping,
          axes: [...axes],
          buttons: buttons.map(({ value, pressed }) => ({ value, pressed })),
        },
      }));
      if (live.length || changed) setDevices(live);
      const device = live.find(pad => deviceKey(pad) === selected) ?? live[0];
      const nextSource = demo ? 'demo' : device ? deviceKey(device) : '';
      if (nextSource !== source) {
        source = nextSource;
        ranges.current = [];
      }

      const sample = demo ? demoSample(time) : device?.sample;
      if (sample) {
        ranges.current = sample.axes.map((value, index) => ({
          value,
          min: Math.min(value, ranges.current[index]?.min ?? value),
          max: Math.max(value, ranges.current[index]?.max ?? value),
        }));
        setReading({ source, sample, axes: ranges.current });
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
