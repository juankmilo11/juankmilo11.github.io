# Definición, contactos visibles y luz de cursor

Los contactos libres se resuelven ahora con el radio proyectado que ve el usuario,
incluyendo profundidad y crecimiento. El radio original del modelo se restaura
antes de pintar y serializar el estado. Los límites de arrastre usan ese mismo
radio. La órbita conserva su distribución cinemática, sin aplicar después una
segunda corrección física que desplazara sus posiciones; su fase se detiene al
sujetar/girar una esfera y los fragmentos heredan la profundidad del progenitor.

El vidrio conserva el giro propio. Sus rótulos curvos permanecen mirando a la
cámara; el clic derecho gira también el rótulo y, al terminar la inercia manual,
vuelve suavemente a la vista legible. Los gatos mantienen la cara visible durante
el giro automático en Z y una inclinación pequeña; el clic derecho permite mirar
el volumen en cualquier eje. El lomo del modelo anatómico activo distribuye la
zona compartida mediante una deformación monótona, conservando la malla cerrada.
Se mantiene el modelo de estudio y se retiran del LOD las fibras que producían
ruido a tamaño pequeño. El LOD pasa de 928.060 a 566.772 bytes y 34.064 triángulos.
Respiración compartida, antialias y resolución nativa evitan reintroducir ruido.

JUANKA usa `mountLight`: tres manchas radiales aditivas, separadas como máximo
10px y con extinción en 180ms. No genera SVG, segmentos, curvas ni una cuerda de
puntos. Se suspende con movimiento reducido, ahorro de datos, ventanas abiertas
y pestaña oculta. La API anterior de estela queda para Unwind, sin cambiar su
experiencia ni los datos/servicios.

Pruebas: `npm run validate`, `npm run validate:jk`, `qa-crisp-orbs.cjs` (arrastre
nativo, contactos proyectados, posiciones, rótulos, frente de los gatos, nueva
luz y reorganización), `render-yin-cats.cjs` (vistas del LOD y cobertura central),
pruebas de órbitas, física y clic/toque en los controles existentes. Se conserva
el cambio ajeno de `pages/construccion/index.html`.
