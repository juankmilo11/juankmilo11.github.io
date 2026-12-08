# Fondos JK en profundidad

`shared/depth-wallpaper.js` recrea los tres GIF activos con geometría WebGL
procedural, sin descargar imágenes ni modelos. Los GIF se conservan y siguen
siendo el fondo de reserva si WebGL falla o se pierde el contexto.

| Índice | Original | Escena 3D |
| --- | --- | --- |
| 0 | gif6.gif | Carretera nocturna, reflejos y perspectiva de avance |
| 1 | gif4.gif | Galaxia espiral con estrellas en varios planos |
| 2 | gif7.gif | Cromo líquido morado con relieve y normales analíticas |

La portada envía `jk:wallpaper` con `{index: 0..2}` tras seleccionar un GIF y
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
único render target de hasta 640.000 píxeles y pasa por un triángulo de pantalla
completa; la salida se limita a 1.200.000 píxeles y DPR 1,25. No hay un segundo
contexto, copia de píxeles en CPU ni historial de texturas. El cromo líquido usa
normales analíticas de su superficie en lugar de reconstruirlas por triángulos.

Si WebGL falla, un hijo `.depth-gif-water` muestra el GIF original. Un filtro SVG
localizado produce una versión ligera de las ondas sobre ese hijo, sin filtrar
el contenedor ni su pseudo-elemento de oscurecimiento. El filtro y su bucle JS se
desactivan cuando termina la última onda. El hijo no tiene imagen ni se muestra
mientras funciona el fondo 3D o está seleccionado un color sólido. Al abandonar
la página se liberan el render target, el pase de agua y los elementos SVG.

`JKDepthWallpaper.water` ofrece un diagnóstico de solo lectura con `enabled`,
`backend` (`webgl`, `svg` o `none`), `activeRipples`, `maxSources`, `maxAmplitude`,
`renderCount`, `targetSize`, `pointer` y una copia de las cuatro `sources`.

La carga dibuja el primer fotograma y espera `jk:launch` para animar. El reloj-nave
y los controles no atraviesan el pase de agua; la distorsión se limita al fondo.
