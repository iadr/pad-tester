import { useLayoutEffect, useRef, useState } from 'react';
import xboxArtwork from '../../pads/xbox-one.svg?raw';
import playstationArtwork from '../../pads/ps.svg?raw';
import { getButtonValue, layouts, standardControls, stickPosition, type Layout, type StandardControl } from './controllers';
import type { Sample } from './gamepad';

type StickDefinition = { parts: readonly string[]; travel: number };
type Artwork = {
  markup: string | (() => Promise<{ default: string }>);
  hotspots?: Partial<Record<StandardControl, string>>;
  sticks: readonly [StickDefinition, StickDefinition];
};
const proHotspots: Artwork['hotspots'] = {
  south: '#circle53', east: '#circle52', west: '#circle50', north: '#circle51',
  leftButton: '#path55', rightButton: '#path56', leftTrigger: '#path53', rightTrigger: '#path54',
  select: '#circle56', start: '#circle57',
  dPadUp: '#path57', dPadDown: '#path58', dPadLeft: '#path59', dPadRight: '#path60',
  home: '#Path_466',
};
const proSticks: Artwork['sticks'] = [
  { parts: ['#Path_326', '#Path_357'], travel: 13 },
  { parts: ['#Path_326-2', '#Path_357-2'], travel: 13 },
];
const artwork: Record<Layout, Artwork> = {
  xbox: {
    markup: xboxArtwork,
    sticks: [
      { parts: ['#Path_329', '#Path_356'], travel: 14 },
      { parts: ['#Path_326', '#Path_357'], travel: 14 },
    ],
  },
  playstation: {
    markup: playstationArtwork,
    sticks: [
      { parts: ['#Path_434', '#Path_435'], travel: 14 },
      { parts: ['#Path_430', '#Path_431'], travel: 14 },
    ],
  },
  // The two Pro assets have their logos exchanged. Choose by visible logo,
  // and lazy-load the large Nintendo files only when needed.
  'switch-pro': { markup: () => import('../../pads/switch2-pro.svg?raw'), hotspots: proHotspots, sticks: proSticks },
  'switch2-pro': { markup: () => import('../../pads/switch-pro.svg?raw'), hotspots: proHotspots, sticks: proSticks },
};

type MovingPart = { element: SVGElement; baseTransform: string };
type MountedArtwork = {
  hotspots: Partial<Record<StandardControl, SVGElement>>;
  sticks: { parts: MovingPart[]; travel: number }[];
};

/** Mount the trusted, local SVG once when its layout changes. */
function mountArtwork(container: HTMLDivElement, layout: Layout, markup: string): MountedArtwork {
  const definition = artwork[layout];
  container.innerHTML = markup;
  const svg = container.querySelector('svg')!;
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');

  // The Xbox hotspots share a transparent parent, which would otherwise
  // hide individual highlights even if their own opacity is changed.
  svg.querySelectorAll('g.invizCircle').forEach((group) => group.classList.remove('invizCircle'));

  // The old Switch Pro illustration incorrectly includes a Switch 2 C button.
  if (layout === 'switch-pro') {
    svg.querySelectorAll('#Rectangle_377, #path17').forEach((element) => element.remove());
  }

  const hotspots: MountedArtwork['hotspots'] = {};
  for (const control of standardControls) {
    if (control === 'leftStick' || control === 'rightStick') continue;
    const selector = definition.hotspots?.[control] ?? `[data-button-id="${control}"]`;
    const element = svg.querySelector<SVGElement>(selector);
    if (!element) continue;

    // Nintendo's home button is visible artwork, unlike the other hotspots.
    // Clone the shape above the legend rather than hiding the original.
    const hotspot = element.classList.contains('invizCircle')
      ? element : element.cloneNode(true) as SVGElement;
    if (hotspot !== element) {
      hotspot.removeAttribute('id');
      element.parentElement?.append(hotspot);
    }
    hotspot.classList.remove('invizCircle');
    hotspot.classList.add('pad-hotspot');
    hotspot.setAttribute('data-control', control);
    hotspot.style.setProperty('opacity', '0', 'important');
    hotspots[control] = hotspot;
  }

  const sticks = definition.sticks.map(({ parts, travel }, index) => ({
    travel,
    parts: parts.flatMap((selector, partIndex) => {
      const element = svg.querySelector<SVGElement>(selector);
      if (!element) return [];
      element.setAttribute('data-stick', index === 0 ? 'left' : 'right');
      if (partIndex === parts.length - 1) element.classList.add('pad-stick-cap');
      return [{ element, baseTransform: element.getAttribute('transform') ?? '' }];
    }),
  }));
  return { hotspots, sticks };
}

export function ControllerView({ layout, sample, standard }: {
  layout: Layout;
  sample?: Sample;
  standard: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mounted = useRef<MountedArtwork | null>(null);
  const [loaded, setLoaded] = useState<{ layout: Layout; markup: string | null }>();
  const definition = artwork[layout];
  const markup = typeof definition.markup === 'string' ? definition.markup :
    loaded?.layout === layout ? loaded.markup : undefined;

  useLayoutEffect(() => {
    if (typeof definition.markup === 'string') return;
    let cancelled = false;
    definition.markup().then(
      ({ default: svg }) => { if (!cancelled) setLoaded({ layout, markup: svg }); },
      () => { if (!cancelled) setLoaded({ layout, markup: null }); },
    );
    return () => { cancelled = true; };
  }, [layout, definition]);

  useLayoutEffect(() => {
    if (!container.current) return;
    if (markup) mounted.current = mountArtwork(container.current, layout, markup);
    else container.current.textContent = markup === null ? 'No se pudo cargar el SVG.' : 'Cargando visor…';
    return () => { mounted.current = null; };
  }, [layout, markup]);

  useLayoutEffect(() => {
    const current = mounted.current;
    if (!current) return;
    const buttons = standard ? sample?.buttons : undefined;
    const axes = standard ? sample?.axes : undefined;
    standardControls.forEach((control, index) => {
      const hotspot = current.hotspots[control];
      if (!hotspot) return;
      const button = buttons?.[index];
      const value = getButtonValue(button);
      const trigger = control === 'leftTrigger' || control === 'rightTrigger';
      const active = button?.pressed === true || (trigger && value > 0);
      // Analog trigger intensity follows its value. The digital buttons
      // illuminate only when the very same pressed flag lights the side panel.
      const intensity = trigger && value > 0 ? .15 + .85 * value : Number(active);
      hotspot.style.setProperty('opacity', String(intensity), 'important');
      hotspot.setAttribute('data-active', String(active));
      hotspot.setAttribute('data-value', String(value));
    });

    current.sticks.forEach(({ parts, travel }, index) => {
      const { x, y } = axes && axes.length >= 2 * (index + 1)
        ? stickPosition(axes[index * 2], axes[index * 2 + 1]) : stickPosition();
      const pressed = buttons?.[10 + index]?.pressed === true;
      parts.forEach(({ element, baseTransform }) => {
        // SVG units rather than CSS pixels: independent of responsive scale.
        element.setAttribute('transform', `translate(${x * travel} ${y * travel}) ${baseTransform}`.trim());
        element.setAttribute('data-pressed', String(pressed));
      });
    });
  }, [layout, markup, sample, standard]);

  return <div className="controller-visual" role="img" aria-label={`Visor de mando ${layouts[layout]}`} ref={container} />;
}
