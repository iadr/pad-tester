# Validacion manual

Ejecutar con mandos fisicos en Windows de escritorio y Chrome o Edge. Registrar por fila modelo exacto, revision o firmware cuando este disponible, modo, transporte, navegador, sistema y resultado independiente para entradas y bateria.

| Mando | Modo y transporte | Entradas | Bateria |
| --- | --- | --- | --- |
| Nintendo Switch Pro original | Bluetooth | Objetivo | Objetivo WebHID |
| Nintendo Switch Pro original | USB de datos | Objetivo | Explorar inicializacion USB |
| 8BitDo Pro 2 | Switch por Bluetooth | Objetivo | Objetivo WebHID |
| 8BitDo Pro 2 | DInput y XInput, USB donde aplique | Objetivo por modo | DInput por verificar; XInput sin compromiso de carga |
| 8BitDo Ultimate 2 Wireless | DInput y receptor 2.4 GHz, por separado | Candidato | Experimental; confirmar variante y reportes |
| Otro mando estandar | USB | Control de referencia | No requerida |

## Criterios de salida del PoC

Aplicar tambien la [validacion manual del visor SVG](visor.md#validacion-manual).

- Confirmar botones, cruceta, gatillos y sticks con el Switch Pro y al menos un 8BitDo. Registrar controles especiales que el navegador no exponga.
- Confirmar una lectura real repetible en Switch Pro Bluetooth y una combinacion de 8BitDo. Comparar con el indicador del mando o del sistema cuando exista y comprobar cambios de carga cuando el protocolo los informe.
- Con dos mandos conectados, cambiar de entrada y verificar que el nivel nunca se atribuya al mando equivocado. Verificar tambien cancelacion, desconexion, reconexion y lectura vencida.
- Comprobar que las entradas funcionen sin permiso HID y que un reporte inesperado no se muestre como 0%.
- Publicar como verificada solo cada combinacion probada. Si Pro 2 no entrega carga fiable en modo Switch, probar el siguiente modo candidato y registrar el resultado antes de prometer cobertura.

La validacion queda pendiente de ejecucion manual.