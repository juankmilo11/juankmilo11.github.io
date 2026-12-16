# Divina Esencia

Vite, Three.js y GSAP. El catálogo muestra referencias de inspiración para Divina Esencia. Las notas proceden de fichas oficiales de las fragancias de referencia; presentaciones, precios y disponibilidad DVE se consultan en el WhatsApp real de la tienda. No se copió código de Celsius.

- `npm ci` y `npm run dev`: puerto 3000, ruta `/pages/divina-esencia/`.
- `npm test` y `npm run build`: compila en `../../pages/divina-esencia/`, publicado con JUANKA por GitHub Pages.
- Fuentes y procesamiento de recursos: [docs/sources.json](docs/sources.json).
- Editable: `art/perfume.blend`. Cuatro GLB: `public/models/{asad,khamrah,yara,yara-candy}/perfume.glb`.
- Revisiones de los GLB refinados: `art/views/studio-front.png`, `studio-side.png`, `studio-top.png`. La calibración de siluetas, fuentes adicionales y límites están en [docs/model-research.md](docs/model-research.md). Las vistas anteriores se conservan como historial.

## Modelos

El cliente `art/mcp-client.py` consulta y ejecuta herramientas del servidor oficial `mcp-for-blender` sobre Blender 4.3.2. Se consultó la escena antes de modelar. La escena original y la primera escena de modelado se conservan; la reconstrucción actual está en «Divina Esencia - Precisión fotográfica». Cada GLB exporta sólo su escena activa, mallas, materiales y texturas, sin Cube de prueba, cámaras ni luces.

Con Blender y el addon oficial abiertos: `uvx --from mcp-for-blender python art/mcp-client.py get_scene_info '{}'`. Para ejecutar un script, usar `execute_blender_code` con `code_file` y `user_prompt`. En Cloud con home de sólo lectura, anteponer `UV_CACHE_DIR=/workspace/.cache/uv UV_TOOL_DIR=/workspace/.tools/uv`.

Para reconstruir desde esta carpeta en un proceso nuevo, sin abrir trabajo ajeno:

```
blender --background --factory-startup --python art/precision-perfumes.py
```

Cuerpos, base, hombro, borde, apertura y tapa son piezas identificables. Las UV frontales conservan fotografías originales con texto sin espejo. Los perfiles siguen los contornos observados en las fotos. Bandas y medallones tienen espesor propio; las inscripciones son mapas RGBA de detalle sobre UV curvas. Khamrah tiene tapa al 40 % de altura, placa casi cuadrada y facetas continuas en espiga. Los acabados tienen biseles finos, reflejos y barniz. El fondo 3D participa en el pase de refracción para evitar el blanco interno de un canvas transparente. El líquido interior usa una aproximación opaca por las limitaciones de refracción anidada en WebGL. Las dimensiones y materiales se estiman visualmente, sin afirmar una reconstrucción exacta.

## Recorrido continuo

`src/loop-scroll.js` conserva el desplazamiento nativo con rueda y gesto vertical. Al cruzar un extremo, recoloca el scroll y suma/resta ciclos. GSAP sigue una distancia sin límite: no rebobina la animación al saltar el scroll nativo. `src/choreography.js` hace coincidir las poses iniciales y finales; el perfume elegido se mantiene al completar vueltas en cualquier sentido. El recorrido muestra carrusel, perfil, notas y regreso al carrusel. No hay pie de página ni barra lateral de navegación o desplazamiento.

El carrusel se maneja con arrastre horizontal, flechas y teclado. En el perfil, el arrastre y las flechas giran el frasco. La última selección cancela la anterior sin cancelar el recorrido vertical. La marca de la cabecera regresa en 3,1 segundos; el usuario puede interrumpirla con un gesto. El encabezado mide 54px en PC y 46px en móvil y ofrece directamente el ícono de fotografía con nombre accesible. Se retiraron el texto de ayuda y la línea numerada inferior.

Las fotografías PNG tienen canal alfa. Asad, Khamrah y Yara son recortes preparados desde las referencias mediante imagegen y pueden reconstruir detalles finos; Yara Candy conserva el PNG original del fabricante. Las texturas de etiqueta de los modelos no se sustituyeron por esas preparaciones. Las fotografías permiten navegar tanto por elección del usuario como ante fallos de GLB o WebGL.

## Identidad y rendimiento

Paleta amarillo oro, fondo oscuro cálido y fuentes locales Cormorant Garamond y DM Sans (OFL). El monograma DVE del usuario se preparó como PNG con relieve; se usa en favicon, icono Apple, cabecera, introducción y cursor moneda. La cabecera también muestra el giro 3D en PC y móvil; el cursor se mantiene sólo en PC. El cursor, sólo para ratón de precisión, gira sobre Y mediante CSS 3D: dos caras y siete capas de canto, sin otro renderer. Reflejos y destellos breves se aplican sobre las dos caras con CSS, acompasados con el giro; no añaden partículas ni otro bucle JavaScript.

El título de pestaña es «Divina Esencia». La introducción aparece en cada carga, sigue intentos reales de carga y permite entrar de inmediato. La identidad se desvanece sobre un único frasco con fondo oscuro; en 2,1 segundos se despliega el resto del carrusel con una leve inclinación. Clics, arrastres y navegación permanecen bloqueados hasta que el carrusel termina la apertura y se pinta su posición final; las entradas tempranas se descartan. La entrada también funciona con las fotos PNG si falla WebGL. El puntero mueve suavemente la inclinación y los reflejos de los perfumes, con amortiguación y menor fuerza durante el arrastre. En móvil responde al toque, vuelve al reposo al soltar y conserva el desplazamiento vertical nativo. Tiene espera máxima acotada y comienza en el carrusel al recargar. Movimiento reducido elimina entrada desplazada, flotación, giros automáticos, inercia, animación del cursor y transiciones de selección.

Render máximo de 30 Hz, pixel ratio máximo 1,35 y unos 1,25 millones de píxeles, con resolución adaptativa y refracción a media resolución. Los modelos conservan menos de 18.000 triángulos y 900 kB cada uno. Los cuatro modelos y sus copias comparten geometrías, materiales y texturas; sólo se dibujan los cercanos. Hover con raycast acotado y elevación suave; iluminación cálida y sombras de contacto ligeras. Las cargas GLB tienen plazo de 15 segundos y dos turnos concurrentes. Se reciben todos los buffers antes de montar las mallas; un fallo de red transitorio se reintenta una vez antes de conservar la foto alternativa. El dibujo se pausa en pestaña oculta y en vista fotográfica completa.

Desde la raíz, `node scripts/qa-divina.cjs` con Playwright comprueba escritorio 1440×900, móviles 390×844/650, encuadre, selección rápida, navegación, ciclos en ambos sentidos, gestos reales, PNG alternativos, cursor, movimiento reducido y presupuesto de render. `DIVINA_QA_URL` permite apuntar al build estático o producción. `scripts/qa-divina-arrival.cjs` comprueba el frasco inicial, formación del carrusel, inclinación, respuesta amortiguada y gestos. `scripts/qa-divina-intro.cjs` revisa entrada, recarga, omisión y la regresión de seleccionar una fragancia y luego desplazar. `scripts/qa-divina-loop.cjs` muestrea el viaje animado durante los cruces del bucle en ambos sentidos con movimiento normal, verificando que nunca rebobine.

Dependencias: Three.js/Vite (MIT), GSAP (licencia estándar), Cormorant Garamond/DM Sans (OFL). Fotos y marcas pertenecen a sus respectivos titulares, registradas como referencias del catálogo solicitado.

## Publicación Cloudflare y acabado oro

Cloudflare Pages `divina-esencia-juankmilo` sigue GitHub main. `npm run build:divina:cloudflare` desde la raíz genera `dist/divina-cloudflare` con base `/`; GitHub Pages conserva su build con base `/pages/divina-esencia/`. La pestaña independiente desde JUANKA abre https://divina-esencia-juankmilo.pages.dev/. No requiere cambios de API: Divina no consume datos privados.

Allura (OFL, Fontsource) aporta la firma de la introducción; licencia en `public/Allura-OFL.txt`. Destellos discretos y brillo de texto se desactivan con movimiento reducido. La entrada no tiene botón visible; Escape/Enter permiten omitirla. Cursor moneda centrado22px, sin punto ni desplazamiento diagonal. JUANKA abre todas las apps a pantalla completa, manteniendo cerrar/abrir pestaña y marco dorado para Divina.

La firma se revela de izquierda a derecha con una máscara progresiva, primero Divina y luego Esencia; la salida normal espera a que termine la escritura. Movimiento reducido muestra la firma de inmediato y evita la entrada automática.
