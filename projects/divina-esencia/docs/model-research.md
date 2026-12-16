# Frascos: referencias y reconstrucción

La revisión se hizo sobre las fotografías de Lattafa y la galería de Lattafa USA, consultadas el 16 de diciembre de 2026. Las imágenes de la tienda DVE muestran fragancias de inspiración; el modelo representa el frasco de referencia. No cambia los datos comerciales DVE.

| Referencia | Ficha principal | Galería adicional |
| --- | --- | --- |
| Asad | https://lattafa.com/product/asad/ | https://lattafa-usa.com/products/asad |
| Khamrah | https://lattafa.com/product/khamrah/ | https://lattafa-usa.com/products/khamrah |
| Yara | https://lattafa.com/product/yara/ | https://lattafa-usa.com/products/yara |
| Yara Candy | https://lattafa.com/product/yara-candy/ | https://lattafa-usa.com/products/yara-candy |

La galería ofrece imágenes de frascos y embalajes. Se utilizó especialmente la vista oblicua de Khamrah para estudiar profundidad, tapa y tallado. `art/references/khamrah-angle.png` conserva esa referencia; su URL original está en `sources.json`. Candy incorpora el PNG original de mayor resolución (1170×2362), frente a la miniatura anterior.

## Qué se corrigió

Las siluetas de Asad/Yara/Candy se reconstruyen con perfiles de revolución de 80–96 segmentos y puntos de anchura tomados de la fotografía. En esas tres referencias, la tapa ocupa alrededor del 21,7–21,8 % de la altura visible. En Khamrah ocupa aproximadamente el 40 %, con una anchura frontal cercana al 60 % de la altura del conjunto. El modelo anterior tenía una tapa de cristal sensiblemente más baja y estrecha.

`art/precision-perfumes.py` registra los puntos en píxeles. Los límites verticales usados son 565–1973 en la foto de Asad, 611–2189 en Yara y 42–991 en las coordenadas de la miniatura Candy, proyectadas a su fuente grande. `art/precision-measurements.json` registra las proporciones exportadas. Son medidas de imagen, no cotas de fabricación: la perspectiva de las fotos impide garantizar dimensiones exactas, y las alturas absolutas en metros sólo normalizan la escena.

- Tapas, labios, bases cóncavas, cuellos y collares tienen perfiles y biseles propios. Se separa ligeramente el metal de la laca para evitar superficies coincidentes.
- Dos bandas metálicas continuas rodean cada frasco cilíndrico, con espesor y cantos redondeados. El medallón es un disco inclinado con doble borde físico. El texto y el dibujo proceden de la fotografía original.
- Las inscripciones tienen UV independientes sobre el cuerpo curvo; se hornean mapas de material RGBA desde sus regiones originales, conservando el texto. La máscara de color elimina el fondo de la fotografía; no se inventan letras ni logotipos. Se evita envolver una fotografía plana de todo el frontal sobre la geometría.
- Khamrah tiene cuerpo ancho, base gruesa, placa casi cuadrada, pulverizador bajo la tapa y facetas de cristal en espiga. Las facetas son polígonos planos continuos recortados contra los límites de cada cara; una rejilla muestreada producía reflejos cuadriculados y se descartó.

## Materiales e iluminación

Las fotos permiten observar el acabado, sin confirmar si los adornos son metal macizo o plástico metalizado. Los parámetros PBR representan esa apariencia: metalness 1 y roughness 0,18–0,22 para cromo/oro; laca satinada con roughness 0,25–0,32 y barniz suave; cristal IOR 1,5, roughness 0,035–0,045 y volumen óptico estimado de 2 mm en paredes/12 mm en tapa.

Se utiliza transmisión y volumen glTF (`KHR_materials_transmission`, `KHR_materials_volume`). Referencia técnica: https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_materials_volume . El líquido ámbar mantiene una aproximación opaca interior para que el pase de refracción de Three.js pueda mostrarlo dentro del cristal. No es una simulación volumétrica completa de líquido y vidrio anidados.

`src/studio.js` genera dos paneles grandes de luz para reflejos continuos sobre metal y laca, con PMREM local y sin descargar un HDR. La refracción usa media resolución; las copias comparten geometría/materiales. Los modelos mantienen menos de 18.000 triángulos por referencia y un presupuesto de 900 kB por GLB con detalles fotográficos incorporados.

La escena «Divina Esencia - Precisión fotográfica» se crea mediante el servidor oficial Blender MCP. Se conservan las escenas anteriores. El editable y los cuatro GLB se guardan desde la misma ejecución; sólo se exportan mallas, materiales y texturas de la escena seleccionada. Las vistas web de frente, costado y arriba permiten revisar materiales, siluetas y orientación de las UV.
