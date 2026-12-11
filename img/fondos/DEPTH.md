# Fondos JK en profundidad

`shared/depth-wallpaper.js` recrea los dos GIF activos con geometría WebGL
procedural, sin descargar imágenes ni modelos. La misma animación se conserva en MP4 para el respaldo si WebGL falla o pierde el contexto. Los GIF originales quedan para navegadores donde tampoco funciona el vídeo.

| Índice | Original | Escena 3D |
| --- | --- | --- |
| 0 | gif6.gif | Carretera nocturna, reflejos y perspectiva de avance |
| 1 | gif4.gif | Galaxia espiral con estrellas en varios planos |

La portada envía `jk:wallpaper` con `{index: 0..1}` tras seleccionar un GIF y
`jk:wallpaper-color` al seleccionar un color sólido. `jk:app-focus` con
`{open: true}` pausa el fondo mientras una aplicación está abierta. El módulo
debe cargarse con `defer` antes de `script.js` para escuchar la primera selección.
Si falla WebGL se emite `jk:wallpaper-fallback` con el último `{index}` solicitado.

El renderizado se limita a 30 fotogramas/s y una densidad máxima de 1,25.
Se pausa en pestañas ocultas, conserva una imagen estática con movimiento
reducido y libera los recursos al abandonar la página. `window.JKDepthWallpaper`
expone el índice, el nombre, el estado y el número de puntos/llamadas de dibujo
para diagnóstico. La clase `body.depth-ready` indica que existe un fotograma 3D
válido; nunca se activa solamente por haber creado el canvas.

El movimiento del puntero crea ondas de agua que desplazan únicamente la imagen
del fondo: el título, el reloj, las esferas y los botones conservan su geometría.
Cuatro fuentes como máximo siguen el cursor con suavizado, se propagan y se
desvanecen en aproximadamente 1,65 segundos; el desplazamiento combinado no supera
30 píxeles CSS. El color sólido y la preferencia de movimiento reducido no generan
ondas. Las aplicaciones abiertas y las pestañas ocultas pausan su actualización.

El efecto comparte el contexto WebGL existente. Cada escena se dibuja en un
único render target de hasta 1.200.000 píxeles y pasa por un triángulo de pantalla
completa; la salida se limita a 1.200.000 píxeles y DPR 1,25. No hay un segundo
contexto, copia de píxeles en CPU ni historial de texturas.

Si WebGL falla, `.depth-gif-water` contiene un único vídeo H.264 silenciado,
en bucle y con reproducción en línea. La galaxia baja de 21,3 a 3,8 MB y la
carretera de 1,1 MB a 80 KB, conservando dimensiones, colores y movimiento.
El módulo suprime el GIF subyacente, pausa el vídeo con aplicaciones o pestañas
ocultas y libera su fuente al recuperar WebGL o seleccionar un color sólido.
Si el vídeo falla se permite el GIF como último respaldo.

Las ondas usan un canvas 2D de hasta 550.000 píxeles. Solo se copia el fotograma
de vídeo una vez y se refractan hasta cuatro anillos recortados; no hay filtro
SVG de turbulencia a pantalla completa ni nuevos SVG por fotograma. El bucle
de ondas duerme tras la última onda, aunque el vídeo continúa en su reproductor
nativo. Se liberan ambos canvas y el vídeo al abandonar la página.

`JKDepthWallpaper.water` ofrece un diagnóstico de solo lectura con `enabled`,
`backend` (`webgl`, `canvas` o `none`), `activeRipples`, `maxSources`, `maxAmplitude`,
`renderCount`, `targetSize`, `pointer` y una copia de las cuatro `sources`. También incluye `fallbackPixels`, `fallbackCopies`, `sourceCopies` y `media` para comprobar los límites y el reproductor.

La carga dibuja el primer fotograma y espera `jk:launch` para animar. El reloj-nave
y los controles no atraviesan el pase de agua; la distorsión se limita al fondo.
