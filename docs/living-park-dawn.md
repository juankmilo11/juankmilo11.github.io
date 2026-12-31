# Parque vivo, noche y amanecer

La portada vuelve a dibujar el parque original en 3D. `depth-wallpaper.js`
prepara `fontana-park.js` y comparte el renderizador de `orb-surfaces.js`:
primero pinta el parque en una textura reutilizada y después las esferas, con
su propia cámara. Árboles, personas, rejas y postes del parque comparten un
buffer de profundidad real. No hay capas de personas recortadas ni otro canvas
WebGL. Los pósteres se mantienen como respaldo si WebGL falla.

`fontana-cinema.js` conserva los modelos originales, el viento por shader y los
recorridos por césped que evitan troncos y palmeras. Recupera peatones, grupos,
perros, bicicletas, autos y aves; añade moto con conductor y ruedas articuladas,
gato con cuatro patas y cola segmentada. Palomas y avión siguen curvas espaciales
con orientación tangente. Las canecas llevan el graffiti original.

`park-timeline.js` programa una sola actividad, con intervalos de 0,65–0,95s y
arranque a los 0,55s del lanzamiento. Los extremos se calculan proyectando la
cámara de cada formato; las visitas usan el tramo visible de la ruta original.
El humo de la ventana aparece como un evento con entrada y salida gradual.
La animación se pausa al ocultar la pestaña o abrir una aplicación. Movimiento
reducido mantiene la escena, luces de día y controles sin tráfico ni viento.

## Introducción

El iris negro abre en 3,2s sobre el mismo parque de noche, con el graffiti sin
marco y breves fallos de señal. La barra representa los hitos reales de carga,
sin porcentaje textual. Se espera al primer dibujo y a los recursos de esferas
y parque. Graffiti y barra se deshacen en partículas durante 2,3s; entonces
comienza un amanecer de 16s junto a la salida orbital de 16,5s. Las dos luminarias
y la ventana tienen iluminación cálida; los fallos de las lámparas son locales
y suaves, y los insectos se alejan y desaparecen al amanecer. No se reproduce
música ni se consulta la API para esta secuencia.

## Esferas e interacción

La órbita conserva una fase compartida y separación física en 3D. Su profundidad
varía entre −0,70 y +0,70 distancias de cámara; la llegada comienza a −2,8.
El arco lejano cruza detrás del Yin Yang también en móvil. La entrada tiene dos
vueltas, variación angular pequeña por satélite y continuidad C2 al asentarse;
reorganizar reúne detrás del núcleo y devuelve las esferas en 9,5s. Las letras
permanecen sobre la superficie en movimiento, con una segunda cara legible.

El giro derecho conserva la órbita. Arrastrar separa únicamente esa esfera; los
demás satélites quedan cinemáticos, también durante contactos con la esfera
libre. Reorganizar vuelve a adjuntar todas. Entrada y reorganización mantienen
bloqueados clic, teclado, giro y arrastre hasta dibujar la pose final.

El kanji del cursor es negro, sin contorno blanco, con una copia roja ligeramente
retardada y un desplazamiento limitado a 13px. No hay cuerda ni estela de luz en
JUANKA; la estela independiente de Unwind se conserva.

## Presupuesto y comprobaciones

El fondo se actualiza a 30Hz, 20Hz en equipos modestos y 12Hz en renderizado por
software; las esferas conservan su resolución y antialias. La vegetación usa
instancias y shaders, con densidad de 0,65/0,32/0,20 según el equipo. Los móviles
modestos usan iluminación Lambert para césped y hojas; las sombras del parque
se cachean en GPU y se omiten por software. El render de fondo está limitado a
2M/800k/220k píxeles; el canvas de las esferas conserva su presupuesto separado.
Estos límites no son una garantía de FPS en todos los dispositivos.

- `npm run validate` y `npm run validate:jk`.
- `scripts/qa-live-park.cjs`: escena real, noche/día, actores articulados,
  cámara móvil, un solo contexto, desaparición de partículas y recursos listos.
- `scripts/qa-orbital-art.cjs`: cámaras y controles en cuatro formatos, profundidad,
  bloqueos, superficies y botones sincronizados, giro derecho, separación de una
  esfera arrastrada y reorganización.
- Pruebas de dominio: intervalos/eventos, continuidad del amanecer, parpadeo
  local, separación física y encuadre de órbitas, giros y gaits existentes.

Los vídeos, GIF y atlas anteriores siguen archivados con sus hashes originales;
no se regeneraron ni se cargan como animación activa. API, datos y aplicaciones
conectadas conservan su implementación. `pages/construccion/index.html` mantiene
su cambio local ajeno a esta entrega.
