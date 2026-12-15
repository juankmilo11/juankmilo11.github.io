# Divina Esencia

Vite, Three.js y GSAP ScrollTrigger. La web representa referencias de inspiración de la tienda; no presenta las botellas originales como producto comercial DVE. Las notas de las referencias originales se consultaron en sus fichas oficiales y se identifican como tales. Volúmenes, precios y disponibilidad DVE se consultan con la tienda. El pedido se consulta en el WhatsApp real de la tienda.

- `npm ci` y `npm run dev`: puerto 3000, ruta `/pages/divina-esencia/`.
- `npm test` y `npm run build`: compila en `../../pages/divina-esencia/`, publicado por GitHub Pages junto con JUANKA.
- Cada GLB tiene su fotografía y textura auténtica distinta. Geometría compartida para la familia cilíndrica; Khamrah tiene una geometría de cristal rectangular.
- Fuentes: [docs/sources.json](docs/sources.json), fotos originales en `art/references/`.
- Editable: `art/perfume.blend`; exportaciones: `public/models/{asad,khamrah,yara,yara-candy}/perfume.glb`.
- Revisión de frente, costado y arriba: `art/views/web-front.png`, `web-side.png` y `web-top.png` muestran los GLB finales. Las vistas `front.png`, `side.png`, `top.png` registran también la revisión de Blender/Cycles anterior al ajuste fino de las UV.

## Modelado reproducible

La primera creación y sus correcciones se ejecutaron con `execute_blender_code` del servidor oficial `mcp-for-blender` 2.6.5 sobre Blender 4.3.2, después de consultar la escena con `get_scene_info`. La escena inicial con Cube/Camera/Light se conservó. Las exportaciones incluyen únicamente mallas, materiales y texturas.

Con Blender abierto y el addon oficial activo, `uvx --from mcp-for-blender python art/mcp-client.py get_scene_info '{}'` consulta la escena por MCP. El cliente también acepta `execute_blender_code` con `code_file` y `user_prompt`; no crea un servidor alternativo. En Cloud con caché de home de sólo lectura, anteponer `UV_CACHE_DIR=/workspace/.cache/uv UV_TOOL_DIR=/workspace/.tools/uv`.

En un proceso nuevo de Blender, sin abrir trabajo ajeno, se puede reconstruir con:

```
blender --background --factory-startup --python art/model-perfumes.py --python art/refine-perfumes.py --python art/conform-labels.py --python art/review-views.py
```

Ejecutar desde esta carpeta. `review-views.py` agrega el estudio sólo al editable, sin incluirlo en los GLB. Cada cuerpo tiene UV de tira y la etiqueta frontal tiene UV explícitas con el texto sin espejo. Las proporciones y materiales se estiman visualmente: no son mediciones ni documentación de fabricación.

## Interacción y recuperación

La colección es un carrusel 3D horizontal continuo: los cuatro GLB comparten una escena y cada copia reutiliza geometrías, materiales y texturas. Se navega por arrastre, flechas, teclado o una línea de selección. La última selección cancela la anterior y mantiene sincronizados el frasco, el nombre, las notas y la consulta de pedido. Las opciones también están disponibles en el menú.

El desplazamiento vertical nativo controla una coreografía con GSAP ScrollTrigger: el frasco elegido sale de la colección, pasa por su perfil y pirámide olfativa, gira y vuelve a reunirse con los demás sobre el cierre de contacto. `src/choreography.js` contiene las poses e interpolación independientes del renderizador. Se puede recorrer en ambos sentidos. No hay un carrusel HTML separado, una sección genérica de marca ni un bloque extra de contacto.

La cabecera mide 52px en escritorio y 44px en móvil. El arrastre horizontal no captura el desplazamiento vertical táctil. En el recorrido, arrastrar horizontalmente o pulsar las flechas gira el frasco. Movimiento reducido elimina la flotación, la inercia y los giros automáticos, y aplica directamente la selección y los cambios de capítulo. Los fallos de WebGL o de un GLB muestran la fotografía local correspondiente; el menú permite elegir voluntariamente la vista fotográfica.

El render se limita a 30 Hz, pixel ratio máximo 1,35 y unos 1,25 millones de píxeles, con reducción adaptativa si los fotogramas son lentos, atendiendo también al intervalo real entre dibujos. Los cambios de fragancia conservan su duración real cuando el dispositivo pierde fotogramas. Las cargas usan dos turnos concurrentes. El renderer se pausa con el menú abierto y en pestaña oculta. Sólo se dibujan los miembros próximos del carrusel. Fuentes Barlow Condensed y DM Sans empaquetadas localmente.

Prueba de navegador: `node scripts/qa-divina.cjs` desde la raíz del repositorio, con Playwright disponible. Comprueba 1440×900, 390×844 y 390×650: cuatro GLB, encuadre en cada capítulo, carrusel real, selección por teclado/arrastre, scroll táctil, menú, selección rápida, regreso de la colección, presupuesto de render y fotografías ante fallos de GLB/WebGL. `DIVINA_QA_URL` permite apuntar al build estático o a producción.

Dependencias: Three.js (MIT), Vite (MIT), fuentes Barlow Condensed y DM Sans (OFL), GSAP (licencia estándar GSAP). Fotos y marcas pertenecen a sus respectivos titulares; se registran sus URLs originales como referencias del catálogo solicitado. No se copió código de Celsius.

## Identidad y entrada

El monograma DVE adjunto por el usuario se preparó en alta resolución conservando el círculo y las letras negras/doradas; editable de referencia en `art/references/dve-monogram-prepared.png`. La web sirve una versión WebP de 512px y favicons PNG de 32/180px. Se utiliza en la cabecera, el menú y la introducción. La paleta cambia a crema, dorado suave y rosas pastel según la referencia.

`src/intro.js` presenta la marca al cargar, muestra el progreso de los intentos de carga y revela la colección con GSAP. La espera está acotada: se puede entrar inmediatamente; las conexiones lentas pueden empezar con las fotos locales. Movimiento reducido entra sin desplazamientos de la pantalla. La página comienza en la colección al recargar. El cursor de frasco es un SVG local de 32px, sólo para ratón de precisión, sin seguimiento ni trabajo por fotograma.

La prueba `scripts/qa-divina-intro.cjs` comprueba también la regresión de cambiar fragancia y luego hacer scroll: cancelar el giro horizontal debe conservar la animación vertical de ScrollTrigger. El selector cancela únicamente las propiedades que controla.
