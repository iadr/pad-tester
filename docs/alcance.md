# PadChecker

Herramienta web de escritorio para comprobar que cada entrada de un mando llega al navegador y consultar su nivel de carga cuando el dispositivo lo expone. HTML, CSS y JavaScript nativos, servidos por HTTPS o localhost. Sin cuentas ni servidor de aplicacion.

## Prototipo

1. Conectar por USB o emparejar por Bluetooth desde el sistema. Pulsar un boton para que el navegador detecte el mando.
2. Elegir el mando y ver botones, cruceta, gatillos y ejes en vivo. Acompanar la grilla con el [visor SVG animado](visor.md). Mostrar nombres conocidos con mapeo estandar e indices y valores con mapeo generico.
3. Comprobar reposo y recorrido de cada stick. Mostrar coordenadas, desplazamiento del centro y extremos observados, con opcion de reiniciar la captura al cambiar de mando o repetir la prueba.
4. Pulsar "Leer bateria" para elegir el dispositivo en el selector WebHID. Si hay varios mandos, identificar por separado el origen de las entradas y de la bateria hasta poder vincularlos con certeza.
5. Mostrar una ayuda breve cuando falte permiso, el navegador carezca de WebHID o el modo de conexion no exponga carga.

La primera pantalla abre directamente en la prueba de entradas. La bateria y la tabla de compatibilidad aparecen debajo. Los datos quedan en el navegador. Circularidad, latencia, vibracion, voltaje y calibracion quedan fuera del prototipo.

## Referencias

- [Gamepad Bench](https://gamepadbench.com/) para reposo y recorrido de sticks.
- [Hardware Tester](https://hardwaretester.com/gamepad) como referencia de visor general. La pagina no expuso contenido legible en esta revision.
- [Keymap](https://keymap.io/switch-pro-controller-battery-check/) para el flujo de permiso y la presentacion de niveles Nintendo.

Continuar con [PoC tecnico](poc.md) y [validacion manual](validacion.md).