# Yin yang · dos gatos arrunchados

Modelo anatómico nuevo creado mediante Blender MCP oficial en una escena nueva,
conservando las escenas anteriores. `sculpt.py` reproduce cuerpos curvados,
vientres y ancas, cráneos, orejas con pliegue interior, hocico/nariz, párpados
cerrados, patas recogidas y colas afinadas. Los volúmenes se fusionan por voxel y
se suavizan; el pelaje lleva fibras cortas agrupadas y microvariación antialias.
Son dos cuerpos simétricos opuestos con materiales marfil/carbón equilibrados,
no un patrón facial sobre una esfera. El volumen es envolvente, no un medallón.

- Editable: `art/sleeping-cats/sleeping-cats.blend` (comprimido; escenas previas
  conservadas). Script con semilla fija, unidades normalizadas para esfera de radio1.
- Navegador: `shared/assets/sleeping-cats/sleeping-cats.glb`, una escena, dos raíces
  de gato. Sólo mallas/materiales; sin Cube, cámaras, luces, animaciones ni recursos
  externos. Aproximadamente 103.748 triángulos y menos de 3 MB.
- `JKYinCats.prepare()` carga con GLTFLoader oficial; `build()` agrupa por material
  dentro de cada gato. Microrelieve mate, brillo de pelaje moderado y respiración
  compartida menor al 0,15%, desactivada con movimiento reducido. Giro e inercia usan el mismo
  grupo y renderer existentes. Si falla GLB, queda el modelo procedural anterior.
- `scripts/render-yin-cats.cjs` produce vistas frontal/lateral/posterior y el póster
  transparente `shared/assets/orb-fallback/yin.webp` a partir de estas mismas mallas.

Addons de Three.js vendoreados en `shared/vendor/`: GLTFLoader/BufferGeometryUtils/SkeletonUtils
oficiales de Three 0.187.0, importaciones adaptadas al mismo core local 0.187. Compatibilidad
comprobada con este GLB sencillo. Licencia MIT incluida; no añadir otro motor.

Ejecutar el script en Blender por MCP después de consultar la escena. No requiere
plugins de generación pagada, claves ni servicios de modelos externos.

LOD interactivo: `sleeping-cats-lite.glb` conserva las mismas piezas y materiales
con 34.064 triángulos (menos de 1 MB), adecuados para el tamaño del control. El
modelo de estudio conserva 103.748 triángulos. `export-interactive-lod.py` deriva
la copia reduciendo sólo los torsos y no altera el escultórico. La web carga el
LOD; las vistas de estudio usan el modelo detallado explícitamente.

El lomo y las ancas posteriores se fusionan con masas más amplias y se redondean
con una envolvente dorsal continua y un pulido suave. No se añade una tapa plana;
las caras, patas y proporción opuesta de los gatos se conservan.

La revisión de definición añade `close-back-seam.py`: reparte el volumen dorsal
con un límite curvo suave y monótono, manteniendo la malla cerrada y la anatomía
frontal. Los dos gatos comparten la respiración para no invadir la junta. El LOD
excluye las fibras triangulares subpíxel (se conservan en el modelo de estudio),
queda en 566.772 bytes y no cambia el número de polígonos del escultórico.
`YIN_DETAIL=interactive node scripts/render-yin-cats.cjs` verifica cobertura
central frontal/posterior y actualiza el respaldo transparente desde el LOD real.
Al revisar un blend guardado usar la escena anatómica activa y no la primera
escena histórica con un nombre parecido.
