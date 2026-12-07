# PoC tecnico

## Punto de partida

El [README de v0](../v0/README.md) describe un PoC estatico. [app.js](../v0/dist/app.js) ya contiene lectura Gamepad API, selectores independientes, conexion HID, Bluetooth LE y demo. [protocol.js](../v0/dist/protocol.js) contiene decodificadores y [protocol.cjs](../v0/tests/protocol.cjs) usa reportes sinteticos. La tabla de v0 enumera candidatos; el soporte fisico queda pendiente de verificacion.

## Entradas

Reusar la lectura con Gamepad API. Mostrar valores crudos entregados por el navegador, sin aplicar zonas muertas al visor. Limpiar extremos y estados al desconectar, cambiar de mando o reiniciar. Probar primero reposo, recorrido, diagonales y gatillos independientes. Advertir cuando el navegador presenta ejes o botones genericos. [Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad)

## Bateria

Extraer de v0 la sesion WebHID y conservar el decodificador puro aparte. Probar primero Switch Pro original por Bluetooth y 8BitDo Pro 2 en modo Switch. Ensayar USB por separado y revisar la inicializacion USB de Nintendo si no llegan reportes. Validar identificadores, modo, ID, longitud y estructura del reporte antes de interpretar bytes o enviar consultas de lectura. En v0, la coincidencia por nombre y un reporte de caracteristicas no vacio resultan insuficientes para confirmar el formato mejorado de 8BitDo. [WebHID](https://developer.chrome.com/docs/capabilities/hid) | [FAQ Pro 2](https://support.8bitdo.com/faq/pro2.html)

Mostrar nivel discreto para Nintendo, porcentaje solo cuando lo reporte el protocolo, estado de carga si existe y hora de la ultima lectura. Distinguir esperando, lectura vigente, lectura anterior, desconectado y no disponible. Cancelar el selector deja operativa la prueba de entradas. Desconectar limpia la sesion y su lectura.

Mantener DInput mejorado y el receptor Ultimate 2 como candidatos hasta capturar reportes fisicos. Bluetooth LE Battery Service, Sony y Joy-Con quedan como extensiones del prototipo. Conservar v0 como referencia y organizar el prototipo en modulos pequenos de entradas, bateria, decodificacion y vista, sin dependencias nuevas.