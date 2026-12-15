# Divina Esencia

Vite, Three.js, GSAP y carrusel Embla. La web representa referencias de inspiración de la tienda; no presenta las botellas originales como producto comercial DVE. Las notas, volúmenes, precios y disponibilidad no confirmados no se afirman. El pedido se consulta en el WhatsApp real de la tienda.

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

La última selección gana mediante un contador de solicitudes; GSAP cancela la transición anterior, gira ocho vueltas en un segundo, sustituye a 0,5s y revela el nombre desde 0,7s. La rotación manual no se superpone. Movimiento reducido cambia directamente. WebGL/GLB fallidos conservan la fotografía local correspondiente. El render se limita a 30 Hz y pixel ratio 1,5, y se pausa fuera del visor o en pestaña oculta. Las cuatro referencias se cargan bajo demanda y se reutilizan.

Prueba de navegador: `node scripts/qa-divina.cjs` desde la raíz del repositorio, con Playwright disponible. Comprueba escritorio/móvil, coincidencia de modelo/nombre/miniatura tras selección rápida, teclado, arrastre, scroll táctil, movimiento reducido y fotografía alternativa.

Dependencias: Three.js y Embla (MIT), Vite (MIT), GSAP (licencia estándar GSAP). Fotos y marcas pertenecen a sus respectivos titulares; se registran sus URLs originales como referencias del catálogo solicitado. No se copió código de Celsius.
