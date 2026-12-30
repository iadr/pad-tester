# Visor de mandos

El SVG del mando activo va junto a la grilla de botones. Ambos consumen la misma muestra de Gamepad API. Mostrar el modelo seleccionado y permitir cambiarlo si el ID es ambiguo, por ejemplo cuando un 8BitDo se presenta como Xbox o Switch. Mantener la grilla por indices para mapeos desconocidos.

## Assets

Usar los archivos locales de pads como base e integrar el SVG en el DOM para actualizar sus partes. Empezar con Xbox One y PlayStation. Agregar Switch, Switch Pro, Switch 2 Pro y Joy-Con segun se identifiquen sus piezas y se verifique su mapeo. Mouse y teclado quedan fuera del visor de mandos.

Reusar IDs de piezas donde existan. PlayStation expone leftStick y rightStick; Xbox One y Switch tienen IDs para el clic de stick. Switch Pro y Switch 2 Pro requieren identificar y agrupar piezas. Definir por dibujo la correspondencia entre control y elemento SVG, incluyendo las diferencias de rotulos entre Xbox, PlayStation y Nintendo. Un 8BitDo puede usar el dibujo de su modo de emulacion con seleccion manual.

## Movimiento

- Botones y cruceta: desplazar ligeramente la pieza y cambiar su relleno o sombra al presionarla. Restaurar al soltar. Permitir direcciones simultaneas.
- Sticks: trasladar la tapa desde su centro segun los ejes X/Y, con recorrido visual acotado. Aplicar el estado de clic a la tapa en su posicion actual.
- Gatillos: reflejar el recorrido proporcional cuando haya valor analogico; usar dos estados para entradas digitales.
- Actualizar por cuadro sin reconstruir el SVG. Limpiar posiciones y estados al cambiar de mando o desconectarlo. La grilla sigue mostrando indices y valores.

## Validacion manual

Comprobar pulsacion, suelta, diagonal, movimiento simultaneo de ambos sticks, clic con el stick desplazado y gatillos a medio recorrido. Confirmar que SVG y grilla coinciden y que el cambio de mando limpia el dibujo.
## Implementación en React

El frontend actual implementa identificación por VID/PID y nombre, un visor Xbox por defecto y selección visual de PlayStation, Switch Pro y Switch 2 Pro. La animación del SVG reutiliza sus zonas y las tapas existentes, manteniendo el DOM montado entre cuadros. Los valores crudos siguen visibles para distribuciones desconocidas; el usuario puede probar el orden estándar bajo su responsabilidad.

Se han verificado con muestras sintéticas en navegador: pulsación/suelta, cruceta diagonal, clic con un stick desplazado, dos sticks simultáneos, gatillos parciales, cambio de mando, distribuciones alternativas, mapeo manual y desconexión. Sigue pendiente la validación con hardware real indicada arriba.
