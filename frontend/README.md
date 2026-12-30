# PadChecker

La nueva web usa React con TypeScript y Vite. Adopta la propuesta 1, Visor central. El visor ocupa la izquierda y Botones, Ejes y Bateria se apilan a la derecha. En pantallas estrechas los paneles pasan a una columna.

Desde este directorio, instala las dependencias con `npm install`. Usa `npm run dev` para abrir la web en localhost o `npm run build` para generar `dist/`.

La demo simula entradas y bateria. Un mando fisico se lee mediante Gamepad API.

Los prototipos anteriores se conservan en `../docs/propuestas/` y `../v0/`.

## Detección y visor interactivo

- `src/controllers.ts` resuelve la identidad **reportada** por Gamepad API con una tabla VID:PID, los formatos de ID de Chromium/Firefox y coincidencias de nombre. La tabla se puede ampliar sin tocar la UI (referencia: [SDL controller_list.h](https://github.com/libsdl-org/SDL/blob/main/src/joystick/controller_list.h)). Incluye, entre otros, Xbox, DualShock/DualSense, Switch Pro/Switch 2 Pro y 8BitDo Ultimate 2C (2DC8:301B y 2DC8:310A).
- `src/gamepad.ts` obtiene una muestra por cuadro. El panel, los gráficos y el visor consumen esa misma muestra. Cambiar el mando o desconectarlo reinicia el estado y los extremos.
- `src/controller-view.tsx` reutiliza los SVG de `../pads/`, con Xbox por defecto (también para XInput explícito). El modelo o la distribución mostrados no garantizan la identidad física: un dispositivo puede emular otro VID/PID. La Gamepad API tampoco expone con certeza el transporte USB, Bluetooth o receptor 2,4 GHz.
- Se puede elegir manualmente el dibujo Xbox, PlayStation, Switch Pro o Switch 2 Pro sin cambiar el mando de entrada. Se conservan los nombres de los botones según su posición en el dibujo: por ejemplo, índice 0 = A en Xbox, B en Nintendo y × en PlayStation. Los dibujos son representaciones de familia, no réplicas por revisión de hardware. Los archivos Switch Pro tienen sus logos cruzados en el repositorio original; el import se hace según el logo visible.
- Solo el mapeo `standard` confirma posiciones. Si el navegador devuelve una cadena de mapeo vacía, se mantienen los índices B0, B1, E0, E1, etc. Si se activa el mapeo manual, se interpreta el dispositivo **por suposición** como estándar. Las entradas adicionales (share, touchpad, capture, C, palancas traseras, etc.) permanecen por índice hasta disponer de un mapeo específico verificado. Identificar un Joy-Con no significa que posea todas las entradas de un mando completo.
- Los botones, cruceta y gatillos iluminan sus zonas SVG; los gatillos analógicos reflejan también valores intermedios. Ambas tapas de los sticks se desplazan con los dos ejes, sin zona muerta y con el mismo límite radial de los gráficos. El clic ilumina la tapa donde esté desplazada.

## Comprobaciones

```sh
npm ci
npm test        # Node.js >= 22.6 (strip-types experimental; recomendado 22 LTS actualizado o 24 LTS)
npm run build
npm run dev
```

`npm test` comprueba IDs, familias, mapeo, posiciones de los botones, sticks y gatillos con datos sintéticos.
La verificación física por modelo, modo, firmware y sistema operativo sigue pendiente. Consultar [validación del visor](../docs/visor.md).
