# Fontana · reconstrucción tridimensional

La fotografía del usuario se usa únicamente como referencia de composición y
ambiente. **No se carga ni se proyecta esa foto en la escena.** El terreno,
edificios, árboles, parque infantil, poste, cables, bicicleta y aves son geometría
nueva. Las imágenes de hojas, ramaje, corteza, césped y cielo son materiales nuevos
generados para esta reconstrucción. El equipamiento descubierto del parque es una
interpretación creativa autorizada; no un levantamiento exacto del conjunto.

## Elementos y movimiento

`shared/fontana-park.js` genera 31 grupos: cielo/nubes, césped/terreno, hierba en
relieve, sombras de contacto, calzada, aceras/bordillos, fachadas de ladrillo,
ventanas retranqueadas, tejados con hastiales, torre distante, plataforma infantil,
escalera/tobogán, estructura de columpios y asientos independientes, cerramiento,
árboles lejanos, árbol cercano/raíces, follaje cercano/lejano, troncos/frondas de
palma, poste/herrajes, cables, papeleras, sendero de salida, bicicleta, aves y hojas caídas, además del poste
cercano, cables de conexión y superficie de seguridad/pasamanos.

- Hojas y hierba se flexionan mediante shaders, con fases según posición. Los
  troncos, raíces y edificios quedan anclados. Las frondas tienen bases fijas y
  puntas más flexibles; los dos columpios llevan oscilaciones suaves desfasadas.
- Sólo circula **una bicicleta con su ciclista**. Ruedas ligadas a la velocidad,
  pedales y piernas con articulación de dos segmentos. No hay peatones ni coches.
- Las aves tienen vuelo, aterrizaje amortiguado, descanso en cables y salida.
- Bucle de 40 segundos sin apagón entre ciclos. Movimiento del ratón/toque aporta
  un paralaje pequeño y amortiguado desde una cámara de altura sentada.
- El móvil usa otra posición de cámara para conservar el parque infantil y el
  encuadre del árbol, con menor número de instancias cercanas.

## Rendimiento y respaldo visual

Mismo contexto Three.js del fondo, máximo 30 Hz, DPR 1,25 y 1,2 millones de píxeles.
Vegetación instanciada y geometría estática agrupada por material/capa. Materiales
Lambert para superficies mates y PBR donde aporta relieve/reflexión; sombras VSM
calculadas una vez, con sombras de contacto suaves. Evita recalcular sombras de
miles de hojas cada fotograma. PC: unas 16.000 briznas y 11.000 tarjetas de ramaje;
móvil reduce el número cercano. El cielo es una textura nueva independiente.

Pausa al abrir una ventana, ocultar la pestaña o suspender la página. Movimiento
reducido y ahorro de datos usan un póster renderizado de esta reconstrucción. Si
falla WebGL/materiales, se reproduce el MP4 nuevo; si también falla, queda el póster.
Las GPU por software usan directamente ese vídeo para reservar capacidad a las
burbujas. En hardware, un presupuesto de cuadros sostenidamente insuficiente
reduce primero la resolución y después selecciona el vídeo. La versión vertical
se renderiza con su propia cámara, no recortando el vídeo horizontal.
Al recuperar el foco o interactuar se revalida la preferencia de movimiento. Si
el navegador demora su notificación, el póster visible comprueba sólo esa
preferencia cada dos segundos, sin renderizar ni descargar animaciones. La
comprobación se cancela con ventanas, pestaña oculta o fondo de color.
Los eventos de reproducción del vídeo revalidan también la preferencia para
detener y descargar el medio si cambia a movimiento reducido o ahorro de datos.
El GIF es descargable y no se decodifica detrás de la escena. Las imágenes/atlas
de la entrega anterior se conservan como archivo y no se usan en la escena activa.

## Reproducción de las entregas

```sh
# Playwright + Chromium; el comando guarda muestras PNG para revisar composición.
node scripts/render-fontana.cjs
node scripts/render-fontana.cjs --mobile
# Secuencia del fondo: JPEG de alta calidad para limitar el coste del readback.
PARK_RENDER_WIDTH=960 PARK_RENDER_HEIGHT=530 PARK_RENDER_DIR=/workspace/research/rebuilt-park/desktop-master node scripts/render-fontana.cjs --frames
PARK_RENDER_DIR=/workspace/research/rebuilt-park/desktop-master node scripts/encode-fontana.cjs
PARK_RENDER_WIDTH=390 PARK_RENDER_HEIGHT=844 PARK_RENDER_DIR=/workspace/research/rebuilt-park/mobile-master node scripts/render-fontana.cjs --frames --mobile
PARK_RENDER_DIR=/workspace/research/rebuilt-park/mobile-master node scripts/encode-fontana.cjs --mobile
```

Bucle 40 s, vídeo 15 fps (600 cuadros) y GIF 10 fps (400 cuadros, paleta completa
256 colores), sin audio. El render permite cambiar dimensiones y FPS con
`PARK_RENDER_WIDTH`, `PARK_RENDER_HEIGHT`, `PARK_RENDER_FPS`; `PARK_RENDER_DIR`
selecciona la carpeta. `SIGUSR2` pausa/reanuda la captura entre cuadros manteniendo
el tiempo de animación determinista. Los PNG/JPEG intermedios son reproducibles;
conservar el código, texturas, metadatos y archivos finales.
El GIF conserva 960 px y tiene un presupuesto de 50 MiB, sólo para descarga;
los vídeos que sí usa la página tienen un límite de 16 MiB cada uno. La opción
`--reuse-mp4` permite ajustar la paleta reutilizando el vídeo del mismo render;
`--verify-only` vuelve a comprobar los archivos existentes sin recodificarlos.

`scripts/qa-fontana.cjs` revisa PC/móvil, geometría nueva, sólo bicicleta, límites,
pausas, controles, reducido y fallos. En Cloud con GPU por software usa DPR 0,6
manteniendo viewport 1440×900/390×844; no es una medición de FPS de hardware real.
`PARK_QA_SCENE_ONLY=1` y `PARK_QA_FALLBACK_ONLY=1` separan la prueba de escena y medios.

Procedencias y dimensiones finales en `img/fondos/fontana/sources.json`.
Referencia geográfica pública de contexto: [OSM way 544699183](https://www.openstreetmap.org/way/544699183),
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.

## Profundidad y arquitectura a partir de la referencia completa

`shared/fontana-architecture.js` separa la fila central distante de dos alas de
viviendas que avanzan hacia el observador. Las fachadas tienen zócalo, marcos,
vidrios variados, alféizares, puertas, bajantes, hastiales y cubierta con relieve.
La torre crema incorpora pisos, ventanas, retranqueos y parapeto. El poste cercano
y los cables diagonales ocupan otro plano; en vertical se reencuadran junto al
sendero de salida. Los cables se reconectan y la sombra se actualiza al girar el
dispositivo. La fotografía completa sigue siendo sólo una guía visual.

Calzada de asfalto oscuro, cunetas, sumideros y aceras elevadas con juntas y
bordillos distinguen las superficies. El sendero curvo tiene pavimento y bordes.
El recinto infantil conecta plataforma, barandas, escalera y rodadero apoyado;
columpios con cadenas y asientos, pasamanos y superficie de seguridad. Las rejas
llevan basamento y postes; las dos canecas, bastidor, cestas perforadas y bases.
Se retiraron los cuatro bolardos amarillos.

`shared/fontana-wildlife.js` modela palomas con cuello, pico/cera, ojos, bandas de
plumas, cola y patas que agarran los cables. Alas y patas llevan poses de vuelo y
reposo. El ciclista conserva la cinemática de pedaleo y suma ropa, casco, mochila,
radios, frenos, guardabarros y transmisión. Las piezas estáticas se agrupan para
limitar llamadas de dibujo. Árboles con copas por racimos y sotobosque; terreno
con relieve suave y hierba que deja libre el sendero.

El efecto del puntero usa reflejos ámbar y oro con una mancha de luz acotada, tanto
en WebGL como en vídeo. No activa una capa de niebla en toda la pantalla.
Los carritos Road Fighter que atravesaban la pantalla están desactivados; el
cursor fino de PC es un pequeño coche amarillo de 12×21 px, sin bloquear clics.
El tacto conserva su interacción nativa. `scripts/qa-fontana-depth.cjs` verifica
el cursor, ausencia de tráfico y el shader cálido mediante una ruta de prueba
a resolución pequeña que fuerza ese código en la GPU por software de Cloud.
