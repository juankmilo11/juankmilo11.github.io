# Fondos JK en profundidad

`shared/depth-wallpaper.js` recrea los cinco GIF originales con geometría WebGL
procedural, sin descargar imágenes ni modelos. Los GIF se conservan y siguen
siendo el fondo de reserva si WebGL falla o se pierde el contexto.

| Índice | Original | Escena 3D |
| --- | --- | --- |
| 0 | gif3.gif | Bonsái violeta, ramas volumétricas y esporas luminosas |
| 1 | gif4.gif | Galaxia espiral de cuatro brazos y núcleo luminoso |
| 2 | gif6.gif | Carretera nocturna, farolas, reflejos y marcas en movimiento |
| 3 | gif7.gif | Superficie de cromo líquido con luces violetas |
| 4 | gif9.gif | Cristales facetados azules, magenta y dorados |

La portada envía `jk:wallpaper` con `{index: 0..4}` tras seleccionar un GIF y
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
