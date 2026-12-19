# Fontana · un parque vivo para JUANKA

Fondo exclusivo inspirado en la fotografía aportada por el usuario de Fontana
Grande Reservado II, Bogotá. Cámara fija a altura de una persona sentada, cielo
nublado, césped, edificios, palmas, postes y árbol cercano. El usuario autorizó
**mostrar abierto el parque infantil**: el equipamiento descubierto es una
reconstrucción creativa, no un registro verificado del lugar.

## Técnica y recursos

- `shared/fontana-park.js`: capas fotográficas WebP con alfa, Three.js existente,
  viento localizado, cielo lento y paralaje amortiguado de unos pocos píxeles.
  Los edificios, postes, raíces y cables permanecen firmes.
- Familia, caminante, bicicleta y coche: atlas fotográficos generados, recorridos
  a escala de la calle y transiciones cortas entre pasos. Postes, palmera y árbol
  cercano ocultan a los actores al cruzarlos. Nunca coinciden coche y bicicleta;
  hay más de veinte segundos sin vehículos en cada ciclo.
- Tres aves pequeñas: vuelo, aterrizaje en los cables, descanso y salida.
- Bucle de **40 segundos**, con fases periódicas. Los actores entran y salen fuera
  del encuadre; el caminante continúa por la unión del ciclo. No hay un fundido
  negro cada 25 segundos. El botón de color y el yin yang conservan sus funciones.
- PC y móvil comparten la escena, con encuadre independiente de la vegetación
  cercana en vertical para conservar la sensación de profundidad.

En la página se usa la escena por capas. Si falla WebGL o una textura se ofrece
el MP4 H.264, en silencio y en bucle; si también falla, queda la foto. Hay un póster vertical específico para móviles. La foto se
usa directamente con movimiento reducido o ahorro de datos. El GIF es una
entrega descargable y **no se decodifica detrás de WebGL**.

El render está limitado a 30 Hz, DPR 1,25 y 1,2 millones de píxeles. No añade otro
contexto al fondo existente, ni luces/sombras dinámicas costosas. Pausa al abrir
una ventana, ocultar la pestaña o suspender la página. Las ondas del ratón
mantienen el radio compacto anterior y sólo activan su pase extra mientras viven.

## Archivos y reproducción

Recursos publicados en `img/fondos/fontana/`; fuentes y procedencia en
`sources.json`. Las fotos de capas y atlas se produjeron con imagegen nativo,
usando la foto del usuario como referencia. No se generó vídeo mediante OpenArt
ni se consumieron créditos de ese servicio. El movimiento es código reproducible.

Requiere Playwright, Chromium y ffmpeg. `NODE_PATH` sólo hace falta si Playwright
está instalado fuera del proyecto. Desde la raíz:

```sh
node scripts/render-fontana.cjs --frames
```

El comando guarda 800 PNG a 1280×706, 20 fps, y `render.json` en
`/workspace/research/fontana-park/desktop` (se puede cambiar con
`PARK_RENDER_DIR`). Sin `--frames` guarda muestras en 0, 3,5, 12, 20, 30, 39,95
y 40 segundos para revisar la unión; `--mobile` revisa el encuadre 720×1280.
Después, `node scripts/encode-fontana.cjs` codifica y valida ambos archivos.
Sus comandos de ffmpeg equivalentes son:

```sh
ffmpeg -framerate 20 -i /workspace/research/fontana-park/desktop/frame-%04d.png -c:v libx264 -crf 21 -preset slow -pix_fmt yuv420p -movflags +faststart -an img/fondos/fontana/fontana-park.mp4
ffmpeg -i img/fondos/fontana/fontana-park.mp4 -vf 'fps=10,scale=960:-1:flags=lanczos,palettegen=max_colors=256:stats_mode=full' /workspace/research/fontana-park/palette.png
ffmpeg -i img/fondos/fontana/fontana-park.mp4 -i /workspace/research/fontana-park/palette.png -lavfi 'fps=10,scale=960:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle' -loop 0 img/fondos/fontana/fontana-park.gif
```

Los originales PNG se conservan fuera del repositorio, junto con el respaldo de
publicación. No hacen falta credenciales ni servicios externos para reproducir
la animación a partir de los recursos versionados.

## Investigación y límites

Consulta pública a Nominatim / OpenStreetMap: `Fontana Grande Reservado II Bogotá`,
objeto [way 544699183](https://www.openstreetmap.org/way/544699183), localidad de
Suba. © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
datos bajo ODbL 1.0. Esa consulta ayuda a situar el ambiente; no identifica a los
actores generados ni verifica el equipamiento que ocultaba el cerramiento.

Es un cinemagraph de capas fotográficas, no una grabación real del conjunto ni
una reconstrucción volumétrica completa. Los recorridos se limitan al plano de
la calle y el parque. El GIF reduce color y frecuencia para contener su peso;
la versión por capas conserva mejor detalle y movimiento.
