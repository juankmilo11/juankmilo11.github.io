# Fontana · reconstrucción tridimensional

La fotografía del usuario se usa únicamente como referencia de composición y
ambiente. **No se carga ni se proyecta esa foto en la escena.** El terreno,
edificios, árboles, parque infantil, poste, cables, bicicleta y aves son geometría
nueva. Las imágenes de hojas, ramaje, corteza, césped y cielo son materiales nuevos
generados para esta reconstrucción. El equipamiento descubierto del parque es una
interpretación creativa autorizada; no un levantamiento exacto del conjunto.

## Elementos y movimiento

`shared/fontana-park.js` genera 35 grupos: cielo/nubes, césped/terreno, hierba en
relieve, sombras de contacto, calzada, aceras/bordillos, fachadas de ladrillo,
ventanas retranqueadas, tejados con hastiales, torre distante, plataforma infantil,
escalera/tobogán, estructura de columpios y asientos independientes, cerramiento,
árboles lejanos, árbol cercano con raíces enterradas, follaje cercano/lejano, troncos/frondas de
palma, poste/herrajes, cables, papeleras, sendero de salida, bicicleta, aves y hojas caídas, además del poste
cercano, cables de conexión, superficie de seguridad/pasamanos, tres relieves de
montaña con una referencia artística a Monserrate, tránsito vecinal y alcorques.

- Hojas y hierba se flexionan mediante shaders, con fases según posición. Los
  troncos y edificios quedan anclados. Las frondas tienen bases fijas y
  puntas más flexibles; los dos columpios llevan oscilaciones suaves desfasadas.
- Circulan una bicicleta con su ciclista, dos coches de sentidos opuestos y once
  vecinos repartidos en familia con niños, pareja, amigos y pareja mayor. Las entradas y salidas ocurren fuera de cuadro. Los
  coches y la bicicleta no coinciden en sus intervalos de circulación. Ruedas
  ligadas a la velocidad, pedales y piernas del ciclista con dos segmentos;
  cada vecino usa una malla articulada de 14 huesos. La cadencia depende de la
  velocidad y escala; durante el apoyo el pie queda fijo sobre la acera. El
  pedaleo y las ruedas giran en el sentido del avance.
- Las aves tienen vuelo en ambos sentidos, aterrizaje amortiguado y perchas
  separadas de la copa de la palmera. Plumaje gris azulado, bandas oscuras, cuello
  verde/violeta, ojos ámbar y patas rosadas siguiendo la referencia del usuario.
- Bucle de 40 segundos sin apagón entre ciclos. La cámara permanece anclada a
  altura sentada. El puntero y los toques no cambian el fondo, su luz ni su enfoque.
- El móvil usa otra posición de cámara para conservar el parque infantil y el
  encuadre del árbol, con menor número de instancias cercanas.

## Rendimiento y respaldo visual

Mismo contexto Three.js del fondo, máximo 30 Hz, DPR 1,25 y 1,2 millones de píxeles.
Vegetación instanciada y geometría estática agrupada por material/capa. Materiales
Lambert para superficies mates y PBR donde aporta relieve/reflexión; sombras VSM
calculadas una vez, con sombras de contacto suaves. Evita recalcular sombras de
miles de hojas cada fotograma. PC: unas 16.000 briznas y 11.000 tarjetas de ramaje;
móvil reduce el número cercano. El cielo es una textura nueva independiente.
La vegetación, el metal perforado y los vecinos comparten materiales y geometría
cuando es posible. El presupuesto de QA es de 180 llamadas de dibujo; no es un
benchmark de FPS de hardware. Las ventanas y el metal reflejan un entorno
procedural de baja resolución, calculado una sola vez.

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
Si el navegador bloquea autoplay, un toque/clic o una tecla de confianza vuelve
a intentar el vídeo dentro de ese gesto, sin alterar cámara/luz ni activar
efectos del puntero. Movimiento reducido y ahorro de datos se respetan.
`scripts/qa-fontana-autoplay.cjs` simula el bloqueo y verifica la recuperación.
El GIF es descargable y no se decodifica detrás de la escena. Las imágenes/atlas
de la entrega anterior se conservan como archivo y no se usan en la escena activa.

## Reproducción de las entregas

```sh
# Playwright + Chromium; el comando guarda muestras PNG para revisar composición.
node scripts/render-fontana.cjs
node scripts/render-fontana.cjs --mobile
# Secuencia del fondo: JPEG de alta calidad para limitar el coste del readback.
PARK_RENDER_WIDTH=960 PARK_RENDER_HEIGHT=530 PARK_RENDER_DIR=/workspace/research/fontana-families/desktop-master node scripts/render-fontana.cjs --frames
PARK_RENDER_DIR=/workspace/research/fontana-families/desktop-master node scripts/encode-fontana.cjs
PARK_RENDER_WIDTH=390 PARK_RENDER_HEIGHT=844 PARK_RENDER_DIR=/workspace/research/fontana-families/mobile-master node scripts/render-fontana.cjs --frames --mobile
PARK_RENDER_DIR=/workspace/research/fontana-families/mobile-master node scripts/encode-fontana.cjs --mobile
```

Bucle 40 s, vídeo 15 fps (600 cuadros) y GIF 10 fps (400 cuadros, paleta completa
256 colores), sin audio. El render permite cambiar dimensiones y FPS con
`PARK_RENDER_WIDTH`, `PARK_RENDER_HEIGHT`, `PARK_RENDER_FPS`; `PARK_RENDER_DIR`
selecciona la carpeta. `SIGUSR2` pausa/reanuda la captura entre cuadros manteniendo
el tiempo de animación determinista. Los PNG/JPEG intermedios son reproducibles;
conservar el código, texturas, metadatos y archivos finales.
Para revisar detalles sin cambiar la escena, `PARK_RENDER_CAMERA` acepta seis
números JSON: posición XYZ y objetivo XYZ; usa FOV 40 sólo en esa captura.

El GIF conserva 960 px y tiene un presupuesto de 50 MiB, sólo para descarga;
los vídeos que sí usa la página tienen un límite de 16 MiB cada uno. La opción
`--reuse-mp4` permite ajustar la paleta reutilizando el vídeo del mismo render;
`--verify-only` vuelve a comprobar los archivos existentes sin recodificarlos.

`scripts/qa-fontana.cjs` revisa PC/móvil, geometría nueva, actores, límites,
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
llevan basamento y postes; las tres canecas, bastidor, cilindros perforados y bases.
Se retiraron los cuatro bolardos amarillos.

`shared/fontana-wildlife.js` modela palomas con cuello, pico/cera, ojos, bandas de
plumas, cola y patas que agarran los cables. Alas y patas llevan poses de vuelo y
reposo. El ciclista conserva la cinemática de pedaleo y suma ropa, casco, mochila,
radios, frenos, guardabarros y transmisión. Las piezas estáticas se agrupan para
limitar llamadas de dibujo. Árboles con copas por racimos y sotobosque; terreno
con relieve suave y hierba que deja libre el sendero.

Los reflejos y la refracción ligados al puntero se retiraron. No se reserva un
render target ni un canvas 2D adicional para ese efecto: la escena se dibuja
directamente y el vídeo mantiene su nitidez. Los carritos Road Fighter del HUD
siguen desactivados; el tránsito nuevo es geometría del parque. El cursor fino de
PC es un coche amarillo de 6×10,5 px sin bloquear clics, y no aparece en táctil.
`scripts/qa-fontana-depth.cjs` verifica ambos casos y compila la escena real con
una ruta de prueba pequeña en la GPU por software de Cloud.

## Horizonte y detalles vecinales

Tres mallas con variación de color por relieve aportan profundidad detrás de las
viviendas. La iglesia de dos torres y cruz alude a Monserrate; su posición y escala
son una interpretación para esta composición, no una orientación topográfica
verificada. Los postes llevan un transformador cilíndrico, ménsulas, abrazaderas,
aisladores de porcelana y derivaciones que conectan con los cables combados.
El poste cercano incorpora el mismo graffiti de la cabecera, envuelto sobre su
superficie. Alcorques con suelo, acolchado y borde separan árboles y palmeras del
pavimento. Las canecas siguen la referencia: tres cilindros abiertos de acero perforado,
bandas negras, rebordes redondeados, herrajes y soporte común. El rótulo central
dice RECICLABLES. El pasamanos queda dentro de la plataforma infantil, separado
de las casas. Las fachadas tienen remates, ventilación, bajantes y doce variantes
de cristales con reflejos, cortinas parciales y persianas. Las ventanas laterales
de la torre quedan limitadas a la altura real de cada ala; no hay piezas flotantes.
El poste cercano es liso, con graffiti y sin franjas blancas. El árbol sobre césped
no tiene alcorque ni raíces radiales expuestas.

`shared/fontana-street-life.js` conserva carrocería, cristales, ruedas y brazos/
piernas como grupos identificables. Comparte materiales y agrupa geometría para
limitar las llamadas. Los recorridos y poses son periódicos: la frontera 0/40 s
conserva el mismo estado visible, incluso cuando un peatón cruza esa frontera.

La introducción usa el PNG original `shared/assets/juanka-tag.png` en capas de
relieve de vidrio translúcido con perspectiva, reflejo en el suelo, una pasada
de luz y el paisaje pixelado anterior, atenuado como contexto. No usa el antiguo
monograma JK. Dura aproximadamente 2,65 s (0,8 s con movimiento reducido). La esfera central conserva los modelos editables de los gatos,
con diámetro y radio físico al 25 % de la escala anterior. El reloj y la nave ya no se cargan en la portada: tampoco su temporizador ni
sus controles. El organizador tiene insignia de 16 px en PC y 15 px en móvil,
la mitad de la anterior; conserva una zona táctil transparente de 44 px.
El favicon propio `img/juanka-yin-3d.svg` y su PNG de 256 px representan un yin yang
con volumen mediante bordes, luces y sombras. Son dibujo vectorial reproducible,
no un modelo 3D adicional descargado al abrir la pestaña.

## Refinamiento botánico

La vegetación se construye en `shared/fontana-vegetation.js` con su propio generador
reproducible, separado del de la arquitectura. La comparación de atributos de
geometría conserva exactamente las otras 26 capas del escenario. No se cambia la
cámara, la iluminación global ni los recorridos de personas, coches o aves.

El árbol cercano utiliza 26.840 hojas individuales curvadas, materiales PBR con
nervaduras y variación de tono/oclusión interior; los árboles distantes conservan
ramaje curvo con grupos de follaje de menor coste. Troncos y ramas son tubos
curvos y afilados. Las palmeras tienen cicatrices fibrosas y 27 frondas de distintas
longitudes, inclinaciones y edades, con foliolos geométricos independientes.
La copa principal se reduce a una altura de tronco de 7,1 m: queda más de un metro
por debajo de los cables, también durante el viento. El pasto añade briznas finas,
variación local de altura y tono y microrelieve de 3 mm, con sombras de follaje
calculadas una sola vez. El puntero no altera el fondo.

Para equipos con poco disco, `PARK_RENDER_STREAM=1` con `--frames` envía los JPEG
directamente a FFmpeg y guarda sólo los extremos y los metadatos. Conserva los
600 fotogramas reales del vídeo a 15 fps, sin interpolarlos. Después ejecutar
`encode-fontana.cjs --reuse-mp4` (y `--mobile` para retrato) para crear el GIF y
validar duración, fotogramas, audio y presupuesto. `progress.json` informa el avance.
`PARK_RENDER_STREAM_OUTPUT` permite probar el codificador en otro archivo sin tocar
los vídeos del sitio. El modo normal sigue guardando todos los fotogramas.

## Inicio despejado y vida del parque

Los horarios ya no envuelven edades negativas al final del ciclo: los primeros
cuatro segundos no contienen tráfico, ciclista ni aves. La intro mantiene el
reloj detenido y al salir reinicia el vídeo/escena en cero. Tanto el vídeo como
el póster se generan con esa pose despejada.

La escena tranquila conserva dos peatones de calle (adulto y niño) y dos vecinos
con perros que realizan recorridos separados: nunca aparece más de un paseante
con perro a la vez. Las rutas curvas se miden en metros, atraviesan el césped y
mantienen más de 1,3 m de distancia de la palmera/arriate de entrada, tanto para
el vecino como para su perro. Cada personaje apoya los pies a la altura real del
césped o del sendero elevado, con transición suave en el borde. Los tirantes son
curvas continuas desde la mochila, sobre los hombros y de vuelta al anclaje bajo.

Las patas de los perros tienen cadera, rodilla y tobillo: cinemática inversa de
dos segmentos y trayectoria periódica C1, con apoyo que cancela el desplazamiento
del cuerpo y elevación suave durante el avance. El paso depende de la velocidad
real sobre la ruta. No se desplazan patas rígidas como bloques independientes.

Un solo auto tarda 20 s en cruzar (antes 9/10 s por auto), sin coincidir con el
ciclista. Una sola paloma llega después del avión; la ventana del avión baja de
18 a 10 s. Los vecinos con perros se alternan en 5–23 y 24–39 s. El adulto de la
ventana permanece con su animación tenue. Todos los desplazamientos comienzan y
terminan fuera del encuadre; primer tramo de 4 s y unión del bucle despejados.
Árboles, palmeras, pasto y cámara conservan el refinamiento botánico anterior.

La introducción abre un iris circular de 1,8 s sobre negro. Luego ensambla 45
bloques de terreno original en profundidad, del centro a los extremos, bajo el
graffiti. Presentación mínima 4,6 s, salida gradual 0,9 s; sigue esperando los
recursos reales si tardan más. No se falsea un porcentaje de bytes: la barra mide
los hitos de recursos del sitio. Movimiento reducido evita iris y construcción.
Los satélites emergen en arcos de 2,25 s con separación de 0,32 s, desde detrás del
Yin Yang. La órbita lenta añade profundidad tenue. Reorganizar conserva reunión
central y bloqueo de interacción, pero vuelve con una sola vuelta en 4,2 s en vez
de dos en 6,4 s. La navegación se habilita tras pintar el último estado.

En Linux con Xorg dummy y Mesa ya disponibles se puede exportar con
`PARK_RENDER_BACKEND=mesa DISPLAY=:99`. `scripts/render-display.conf` describe una
pantalla privada de 1920×1080; arrancar el servidor X con ese archivo y un log en
un directorio del usuario. Este modo usa EGL/llvmpipe y comprueba el controlador
real; conserva MSAA, resolución, materiales y cada fotograma. El modo habitual
headless sigue siendo el predeterminado. Los metadatos registran modo, controlador
y duración de captura; `progress.json` añade segundos transcurridos. Es una mejora
del exportador, no una afirmación de rendimiento del sitio en otros dispositivos.
