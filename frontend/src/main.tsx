import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Axes } from "./axes";
import { Battery } from "./battery";
import { ActiveButtons, ButtonLabel } from "./button-label";
import { ControllerView } from "./controller-view";
import {
  buttonName,
  canUseStandardMapping,
  layouts,
  standardControls,
  triggerValues,
  type Layout,
} from "./controllers";
import { deviceKey, useGamepad } from "./gamepad";
import { Mosaic } from "./mosaic";
import "./style.css";

const restingButtons = standardControls.map(() => ({
  pressed: false,
  value: 0,
}));
type Preferences = {
  source: string;
  layout: Layout | "auto";
  manualMapping: boolean;
};

function App() {
  const [demoEnabled, setDemo] = useState(false);
  const demo = import.meta.env.DEV && demoEnabled;
  const [selected, setSelected] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<Preferences>({
    source: "",
    layout: "auto",
    manualMapping: false,
  });
  const { devices, reading, resetAxes } = useGamepad(demo, selected);
  const focused = devices.find((pad) => deviceKey(pad) === selected);
  const device = focused ?? devices[0];
  const multi = !demo && devices.length > 1;
  const showMosaic = multi && !focused;
  const clearSelection = selected !== null && (!multi || !focused);
  useEffect(() => {
    if (clearSelection) setSelected(null);
  }, [clearSelection]);
  const source = demo ? "demo" : device ? deviceKey(device) : "";
  useEffect(() => {
    setPreferences({ source, layout: "auto", manualMapping: false });
  }, [source]);
  // Never display the previous pad's frame against a newly selected device.
  const current = reading?.source === source ? reading : null;
  const sample = current?.sample;
  const identity = demo ? undefined : device?.identity;
  const preference =
    preferences.source === source
      ? preferences
      : { source, layout: "auto" as const, manualMapping: false };
  const layout =
    preference.layout === "auto"
      ? (identity?.layout ?? "xbox")
      : preference.layout;
  const standard =
    !!sample && canUseStandardMapping(sample.mapping, preference.manualMapping);
  const buttons = (sample?.buttons ?? restingButtons).map((button, index) => ({
    ...button,
    index,
    name: buttonName(layout, standard || !sample, index),
  }));
  const active = buttons.filter((button) => button.pressed);
  const triggers = triggerValues(buttons, standard);

  return (
    <>
      <header>
        <div className="top">
          <a className="brand" href="./">
            Pad<span>Checker</span>
          </a>
          <div className="actions">
            {multi && !showMosaic && (
              <button type="button" onClick={() => setSelected(null)}>
                Atrás
              </button>
            )}
            {(!showMosaic || devices.length > 4) && (
              <select
                id="devices"
                aria-label="Mando activo"
                value={showMosaic || !device ? "" : deviceKey(device)}
                disabled={demo || !devices.length}
                onChange={(event) => {
                  setSelected(event.target.value);
                  setPreferences({
                    source: "",
                    layout: "auto",
                    manualMapping: false,
                  });
                }}
              >
                {!devices.length && <option value="">Sin mando detectado</option>}
                {showMosaic && (
                  <option value="" disabled>
                    Seleccionar mando
                  </option>
                )}
                {devices.map(({ id, index, identity }) => (
                  <option key={index} value={deviceKey({ id, index })} title={id}>
                    {identity.name} · #{index + 1}
                  </option>
                ))}
              </select>
            )}
            {import.meta.env.DEV && (
              <button
                id="demo"
                type="button"
                aria-pressed={demo}
                onClick={() => {
                  setDemo(!demo);
                  setPreferences({
                    source: "",
                    layout: "auto",
                    manualMapping: false,
                  });
                }}
              >
                {demo ? "Salir de demo" : "Activar demo"}
              </button>
            )}
          </div>
        </div>
      </header>
      <main>
        <section className="intro">
          <div>
            <p role="status">
              {showMosaic
                ? "Selecciona un mando para revisar sus entradas."
                : demo
                  ? "Demostración activa"
                  : device
                    ? "Mando detectado"
                    : "Conecta un mando y pulsa un botón para detectarlo."}
            </p>
          </div>
        </section>
        {showMosaic ? (
          <Mosaic devices={devices.slice(0, 4)} onSelect={setSelected} />
        ) : (
          <div className="panels">
            <section className="panel viewer">
              <div className="heading">
                <h2>Visor</h2>
                <span>
                  {sample
                    ? sample.mapping === "standard"
                      ? "Mapeo estándar"
                      : standard
                        ? "Mapeo manual (supuesto)"
                        : "Mapeo genérico"
                    : "Sin mapeo"}
                </span>
              </div>
              {(identity || demo) && (
                <div className="device-info">
                  <strong>
                    {demo ? "Mando de demostración" : identity?.name}
                  </strong>
                  {identity && (
                    <div className="device-meta">
                      {identity.vendorId && identity.productId && (
                        <span>
                          VID:PID {identity.vendorId.toUpperCase()}:
                          {identity.productId.toUpperCase()}
                        </span>
                      )}
                      {identity.xinput && <span>XInput reportado</span>}
                      <span>
                        {identity.evidence === "vid-pid"
                          ? "Identificado por ID reportado"
                          : identity.evidence === "name"
                            ? "Identificado por nombre"
                            : identity.evidence === "vendor"
                              ? "Solo fabricante"
                              : "Modelo no identificado"}
                      </span>
                      <details>
                        <summary>ID del navegador</summary>
                        <code>{device?.id}</code>
                      </details>
                    </div>
                  )}
                </div>
              )}
              <div className="viewer-controls">
                <label htmlFor="layout">Distribución visual</label>
                <select
                  id="layout"
                  value={preference.layout}
                  onChange={(event) =>
                    setPreferences({
                      ...preference,
                      layout: event.target.value as Preferences["layout"],
                    })
                  }
                >
                  <option value="auto">
                    Automática · {layouts[identity?.layout ?? "xbox"]}
                  </option>
                  {Object.entries(layouts).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              {sample && sample.mapping !== "standard" && (
                <div className="mapping-notice">
                  {sample.mapping === "" ? (
                    <>
                      <p>
                        El navegador no garantiza la posición de las entradas;
                        se mantienen sus índices crudos.
                      </p>
                      <label className="mapping-toggle">
                        <input
                          type="checkbox"
                          checked={preference.manualMapping}
                          onChange={(event) =>
                            setPreferences({
                              ...preference,
                              manualMapping: event.target.checked,
                            })
                          }
                        />
                        Probar distribución estándar manualmente
                      </label>
                    </>
                  ) : (
                    <p>
                      El mapeo {sample.mapping} no corresponde a un mando
                      estándar; se muestran sus índices crudos.
                    </p>
                  )}
                </div>
              )}
              <ControllerView
                layout={layout}
                sample={sample}
                standard={standard}
              />
              <p id="activity">
                <ActiveButtons names={active.map(({ name }) => name)} />
              </p>
            </section>
            <section className="panel buttons">
              <div className="heading">
                <h2>Botones</h2>
                <span>{active.length} activos</span>
              </div>
              <div className="inputs">
                {buttons.map(({ name, pressed, value, index }) => (
                  <div
                    className={pressed ? "input active" : "input"}
                    key={index}
                  >
                    <strong title={"Botón " + index}>
                      <ButtonLabel name={name} />
                    </strong>
                    <span>{value.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </section>
            <Axes
              axes={current?.axes ?? []}
              standard={standard}
              triggers={triggers}
              triggerLabels={[
                buttonName(layout, true, 6),
                buttonName(layout, true, 7),
              ]}
              reset={resetAxes}
            />
            <Battery key={source} demo={demo} identity={identity} />
          </div>
        )}
      </main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
