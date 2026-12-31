# Luz, relieve y tiempos de JUANKA

Esta revisión corrige la perspectiva de los halos: su ancla coincide con el
centro de cada esfera, sin desplazamiento en Z. Se reduce su extensión/intensidad
y se desactiva el brillo CSS duplicado cuando WebGL está listo. Los rótulos
mantienen sus contornos originales, con tinta granulada, relieve por mapa de
altura y un respaldo curvo elevado. La emisión moderada permite ver la textura.

Los faros tienen brazo curvo, abrazaderas, soporte, carcasa y difusor LED; el del
poste lejano queda al otro lado del transformador y debajo de los cables. La moto
incorpora radios, frenos, suspensión, guardabarros, motor, espejos, luces y un
conductor sentado con guantes y casco con visor. Se agrupan las piezas fijas por
material y sólo las ruedas conservan transformaciones independientes.

## Escala y rendimiento

Los intervalos de los eventos se calculan con las distancias que cubre la cámara,
en lugar de asignar el mismo número de segundos a cualquier ancho de pantalla.
La bicicleta avanza a 2,8 unidades de escena/s y la moto a 3,8. Las mediciones en
900×640, 390×844 y 1440×900 dan 2,92–2,96 para autos y 0,84–0,88 para la familia.
Se conserva una sola actividad y sus pausas breves. Al redimensionar se mantiene
el evento, su progreso y su ciclo. Las palomas frenan antes de apoyar las patas
y aceleran al despegar. La órbita pasa de 72 a 84s; su reloj usa tiempo transcurrido
independiente del paso acotado de la simulación de colisiones.

El parque y las esferas siguen compartiendo un renderizador. Antes de completar
la carga se compilan los materiales de todos los actores, tanto de día como de
noche. Las luces, halos y manchas de luz nocturnos dejan de dibujarse de día.
El fondo reduce resolución y densidad de hojas ante fotogramas lentos, con
recuperación gradual y límites; las esferas conservan su resolución. El orden
espacial de las instancias permite reducir densidad sin borrar ramas enteras.
Esto no garantiza una tasa concreta de FPS en todos los dispositivos.

## Cortinas y graffiti

Las 256 ventanas tienen paneles individuales, generados de forma determinista:
ocho familias de tejidos, pliegues, encajes, flores, rayas, cuadros y persianas,
con distintas aperturas y colores. Un atlas de 1024×1728 y un único material
sustituyen los doce materiales repetidos; se conservan reflejos sobre el vidrio.

Hay exactamente tres mallas de graffiti blanco: una en el poste cercano, otra en
la caneca central y una muy pequeña en la parte alta del edificio lejano. La
pintura usa el alfa del graffiti original con RGB blanco, sin teñir la imagen
crema original ni duplicar los tags en los otros recipientes.

## Introducción e interacción

La apertura conserva negro puro durante 2s y abre el iris durante 9s. La
presentación mínima es 12s; sigue esperando los recursos reales si tardan más.
Después se disuelven graffiti/barra y comienza el amanecer ya existente.

El Yin Yang y el organizador se forman mediante partículas muestreadas de sus
propios vértices, con revelado gradual de sus materiales. El título superior se
forma con partículas del alfa del graffiti. Sus apariciones se solapan con el
amanecer y la salida de los satélites. Los controles siguen bloqueados hasta
terminar la trayectoria y el ensamblaje. Movimiento reducido evita estas esperas
y los efectos decorativos; el respaldo sin WebGL conserva una aparición suave.

El cursor principal es naranja. La copia roja queda debajo, hacia abajo/derecha;
la amarilla queda por encima de ambas, hacia arriba/izquierda. Tienen seguimiento
exponencial independiente y un desplazamiento máximo de 13px, sin cuerda. Las
tres capas se ocultan al usar toque, entrar en iframes o perder el foco.

## Validación

- `npm run validate` y `npm run validate:jk`.
- `scripts/qa-live-park.cjs`: escena real, materiales nocturnos/diurnos, actores,
  velocidades en tres formatos, 256 cortinas y tres tags blancos; detalles de
  faro/moto y página completa con un contexto, sin partículas residuales.
- `scripts/qa-polished-intro.cjs`: negro inicial, iris de 9s y ensamblaje del
  título, en PC/móvil y movimiento reducido.
- `scripts/qa-orbital-art.cjs`: perspectiva, controles alineados, halos, presupuesto
  de dibujo, bloqueo, giro, arrastre, reorganización y capas del cursor.

No se modifican el servicio API, sus datos ni los aplicativos conectados.
