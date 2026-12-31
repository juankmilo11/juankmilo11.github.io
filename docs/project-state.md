# Entrega activa — luz centrada, relieve y movimiento consistente

Ver [luz, cortinas y tiempos](polished-light-motion.md). Halos centrados y más
contenidos, rótulos con tinta/relieve y respaldo elevado. Faros y moto refinados
con piezas agrupadas; velocidades del parque según distancias de cámara y
continuidad al redimensionar. 256 cortinas individuales en un material, exactamente
tres tags blancos. Iris con 2s de negro y 9s de apertura; Yin Yang, organizador y
título aparecen con partículas. Órbita de 84s y cursor naranja con copias roja y
amarilla retardadas. Compilación previa de actores/día/noche y calidad adaptada
del fondo conservando las esferas definidas. API/datos y cambio ajeno de
`pages/construccion/index.html` preservados.

# Entrega anterior — parque vivo, noche y amanecer

Ver [escena, introducción e interacción](living-park-dawn.md). Se restaura el
parque 3D original con viento y actores articulados, compartiendo un renderizador
con las esferas. Una sola actividad con pausas inferiores a un segundo; nuevas
motos y gatos, vuelo curvo, humo visible y graffiti en canecas. Intro sin marco,
iris negro, glitch, disolución de partículas y amanecer de 16s con luces/insectos.
Órbitas con paso posterior real, giro propio y arrastre que sólo separa una
esfera. Cursor negro con sombra roja retardada, sin contorno blanco. Conservar
API/datos, las otras apps y la modificación ajena en construcción.

Los registros siguientes describen entregas anteriores; sus decisiones sobre
parque estático, pausas largas, intro PARQUE 01 y luz del cursor quedan sustituidas.

# Entrega anterior — gatos definidos, contactos visibles y luz corta

Ver [definición y contactos](crisp-orbs-light.md). Se repara la junta dorsal del
modelo anatómico activo, se conserva el frente durante el giro automático y se
retiran fibras subpíxel del LOD. Rótulos legibles y colisiones con radio proyectado,
sin mover la distribución orbital mediante un segundo solver. JUANKA cambia la
cuerda del cursor por luz radial corta; Unwind conserva su estela y agenda.

El siguiente registro conserva las entregas previas.

# Entrega activa — parque ligero y órbita con profundidad

Ver [parque y satélites](park-calm-orbits.md). La nueva versión reduce la carga
visual: un solo visitante/actividad, pausas largas, parque original prerenderizado
sin segundo motor WebGL ni vídeo continuo. Órbitas de 5,4/6,2s con perspectiva
marcada, giro propio y separación verificada; organizador esférico fijo y
flotación visual. Intro retro PARQUE 01 con el graffiti original. Se conserva
la agenda/API y el cambio ajeno de `pages/construccion/index.html`.

El siguiente registro conserva las entregas previas.

# Entrega activa — arte orbital de JUANKA y jardín de Unwind

Ver [arte, órbitas y verificación](orbital-art.md). Nueva introducción urbana,
recorridos independientes en3D con varios giros, alineación de controles por
fotograma, estela física del kanji y parque permanente sin selector de colores.
Unwind incorpora arte editorial propio, intro botánica, cursor de hoja,
jardín interactivo y controles de pausa/movimiento reducido. Agenda/API v13
conservadas; no se modificaron datos ni se creó la cuenta pendiente de Cris.

El siguiente registro conserva las entregas previas.

# Entrega activa — Unwind / Cris y burbujas con perspectiva

Ver [Unwind, agenda y acceso de Cris](unwind-cris.md). Nueva aplicación pública
bajo JK `/unwind/`, cuenta de negocio aislada y calendario con confirmación.
Servidor versión13 publicado con migración0012 y datos existentes conservados.
La creación de la cuenta real requiere la sesión del administrador; comprobar el
estado de entrega antes de afirmar que fue creada. Agenda cerrada por defecto.
Nueva cámara de perspectiva y escala de hit targets; modo económico del parque
sin perder controles. No rerenderizar el parque para estas modificaciones.

El siguiente registro conserva las entregas previas.

# Entrega vigente — parque tranquilo e introducción radial

Fuente de esta entrega: menos concurrencia del parque, rutas por césped con
separación de la palmera, tirantes continuos y patas de perros articuladas con
paso continuo. Dos peatones de calle, un auto con cruce de20s, una paloma y visitas
con perros escalonadas. Intro con iris circular y terreno original por bloques;
reorganización de una vuelta/4,2s, llegada curva y órbita con profundidad suave.
Se conservan los bloqueos de entrada/reorganización y movimiento reducido.
Los fondos PC/móvil/GIF se exportan desde las mismas fuentes, con hashes en
img/fondos/fontana/sources.json. Detalles en docs/fontana-park.md.

El siguiente texto conserva el contexto de servicios y entregas anteriores.

# Contexto breve para continuar

Estado revisado el 20 de diciembre de 2026, hora de Colombia. GitHub `main` es
la fuente común y el desarrollo se realiza en Cloud. Leer `AGENTS.md` antes de
trabajar; conserva el alcance autorizado y los cuidados de los datos existentes.

## Publicaciones

| Aplicación | URL | Fuente y build |
| --- | --- | --- |
| JUANKA | https://juankmilo11.github.io/ | Raíz del repositorio; GitHub Pages |
| Divina Esencia | https://juankmilo11.github.io/pages/divina-esencia/ | `build:divina` → `pages/divina-esencia` |
| PACA | https://paca-paula-daniela.pages.dev/ | `validate:paca` → `dist/paca` |
| FCT | https://fct-juankmilo.pages.dev/FCT/ | `scripts/build-fct-cloudflare.mjs` → `dist/fct-cloudflare` |
| JK | https://jk-juankmilo.pages.dev/ | `validate:jk` → `dist/jk` |
| Vacatá | https://vacata-juankmilo.pages.dev/ | `validate:vacata` → `dist/lbds` |

Los cinco proyectos Cloudflare están conectados a GitHub `main`. Esperar sus
checks y el de GitHub Pages, y comprobar los archivos publicados antes de
informar una actualización terminada. No hacen falta tokens nuevos de Cloudflare
para el flujo habitual.

## Servidor y acceso resuelto

La API existente conserva su URL, configuración y datos. Está publicada como
versión **12**, con oro, dos misiones diarias y presencia adaptativa activos.
La migración nueva está aplicada y las pruebas de conexión y acceso protegido
pasan. Los frontends permanecen compatibles con versiones anteriores.

El bloqueo se debía a que el chat y el Site pertenecían a cuentas distintas.
La propietaria concedió **Editor** a la cuenta de desarrollo desde el panel de
compartir de Space. Desde este chat ya se comprobaron edición de fuente, guardado
y publicación del mismo servicio. No se migraron los datos ni se cambió la
propiedad. La lectura de variables de producción todavía no estaba disponible
como Editor; para esa operación concreta usar la cuenta propietaria.

Antes de una actualización de servidor, abrir su fuente vigente con Sites,
conservar los cambios concurrentes y probar antes de publicar. GitHub no publica
esa API automáticamente. No incorporar credenciales ni registros reales al repo.
La configuración de identidad existente se conserva en los archivos del servicio.

## Cambios recientes

- Fontana conserva 35 grupos y añade once vecinos articulados: familia con dos
  niños, pareja, amigos y pareja mayor. Caminata con pies apoyados sin deslizamiento
  y pedaleo en el sentido del avance. Cristales delanteros/traseros independientes
  de las carrocerías, reflejos y doce variantes de cortinas/persianas en las casas.
  Canecas cilíndricas de acero perforado según la referencia, pasamanos separado de
  las casas, ventanas de torre sin piezas flotantes y poste sin franjas blancas.
  El árbol del césped tiene raíces enterradas y carece de alcorque.
  Conserva montañas/Monserrate, palomas y cámara estable sin efecto del puntero.
  Intro con el graffiti original en vidrio con relieve, reflejos, luz y panorama
  pixelado atenuado. Reloj y nave retirados de la portada. Organizador visual al
  50 % (16/15 px), zona táctil de 44 px. Yin yang y cursor conservan su tamaño
  compacto. Los carritos Road Fighter del HUD continúan desactivados.

- Yin yang con dos gatos anatómicos creados en Blender MCP: cráneo/hocico,
  párpados, orejas, patas recogidas, colas y cuerpos curvados con volumen envolvente.
  GLB de una escena/dos gatos, pelaje mate con fibras y respiración sutil; agrupado
  por material, conserva giro, inercia y movimiento reducido. Ver [editable y reproducción](../art/sleeping-cats/README.md).

- Divina Esencia también se publica en https://divina-esencia-juankmilo.pages.dev/
  mediante GitHub main, build:divina:cloudflare a dist/divina-cloudflare con base /.
  La pestaña nueva desde JUANKA usa ese destino. Las ventanas ocupan todo el viewport;
  Divina tiene marco oro animado. Cursor moneda pequeño centrado, firma Allura
  local en intro sin botón visible y destellos suaves. Yin yang con dos gatos
  dormidos de volumen real e impactos luminosos con envolvente suave.


- Divina Esencia conserva su aplicación y enlace directo. La burbuja Divina Esencia está nuevamente visible.
  Sólo VACATÁ permanece oculta en template#vacata-pending; JUANKA mantiene siete
  esferas y cuatro aplicativos visibles. Para reactivar VACATÁ, extraer su enlace
  del template. Fuente
  Vite en projects/divina-esencia, publicación en pages/divina-esencia. Cuatro
  referencias con fotos reales y modelos editables creados con Blender MCP.
  Three.js y GSAP: entrada con un frasco sobre fondo oscuro que forma el carrusel,
  inclinación suave y respuesta amortiguada a ratón/toque, perfil, notas y regreso
  continuo al mismo carrusel. La pestaña se titula «Divina Esencia».
  La distancia animada admite ciclos ilimitados en ambos sentidos conservando la
  selección y el scroll vertical nativo. Sin barra lateral ni cierre finito.
  Cabecera de 54/46px con ícono de fotografía y logo moneda giratorio; sin línea
  inferior numerada ni texto de arrastre. PNG transparentes, logo con
  relieve y cursor moneda CSS 3D en PC; paleta amarillo oro, Cormorant Garamond
  y DM Sans locales. Modelos reconstruidos mediante Blender MCP desde perfiles fotográficos, bandas
  y medallones con espesor, UV de detalle y cristal en espiga;
  sin cámaras, luces ni Cube de prueba en los GLB. Render 30Hz, resolución
  adaptativa y pausa al ocultar pestaña o pasar a fotografía. Movimiento reducido,
  teclado, gestos y último perfume solicitado sincronizados. Notas oficiales de
  referencia y pedido por consulta en WhatsApp; no se inventan datos de venta.
  Ver projects/divina-esencia/README.md para fuentes, GLBs, editable y reproducción.

- Las etiquetas 3D de las burbujas se construyen desde el nombre real del enlace,
  conservando PACA/FCT/JK al ocultar otras apps. Los choques con paredes, otras
  burbujas y letras iluminan con menor intensidad que el hover; los impactos
  de fragmentos resuelven su propio modelo. Los estallidos disparan láseres neón
  radiales finitos y acotados. La función de nave/reloj está retirada.
- El título de la pestaña principal es JUANKA. El clic derecho queda bloqueado en toda
  la portada de PC, incluso al soltar fuera de una burbuja o si falla WebGL; el giro
  en su eje con ratón sigue activo.
- Las esferas usan giro 3D en tres ejes con inercia, respuesta al arrastre y
  torque por impactos; conservan su forma esférica. Los nombres se orientan hacia
  el usuario al seleccionarlos; una etiqueta discreta identifica las apps cuando
  el texto gira hacia atrás. Se conserva el renderizador Three.js existente.
- El yin yang usa un patrón esférico continuo, meridianos complementarios y ojos
  geodésicos: conserva 50–50 de blanco/negro sin repetir la proyección plana en
  ambas caras. Malla 96×64 y material de reflejos moderados, sin tinte de hover.
- Con ratón de PC, mantener clic derecho y arrastrar gira la esfera en su sitio.
  La rapidez del gesto determina el impulso; frena exponencialmente en unos
  segundos (máximo seis), sin que el hover fuerce la cara durante ese intervalo.
  Se cancela con pérdida de captura/foco, suspensión o reorganización. Se excluye
  en móviles; movimiento reducido permite giro directo sin inercia automática.
- El retorno de las caras al pasar el cursor es más lento: amortiguación 1,25/s.
- Las ondas de agua se compactan de nuevo: radio y banda a 0,5 del original,
  un cuarto del área original, tanto en WebGL como en el respaldo de vídeo.
- Los fondos antiguos se conservan como archivo; la escena activa de Fontana es
  única y continua. El selector de color y el yin yang siguen funcionando.
- Reorganizar reúne los satélites, completa dos vueltas suaves en 5,4 segundos y
  vuelve a su órbita lenta. Movimiento reducido conserva un retorno breve. El reloj y la nave ya no se
  cargan ni intervienen en la física.

- La portada recupera burbujas sin nudos, cuerdas, átomos de hover ni cubo.
  Al entrar, seis satélites giran lentamente alrededor del yin yang;
  arrastrar permite volver a la física libre. El yin yang tiene corona y destellos
  suaves. El fondo queda definido al mover el puntero y el cursor es un coche
  amarillo de 6×10,5 px sólo en PC.
- La introducción muestra el graffiti original JUANKA en capas de relieve con
  una llegada amortiguada y un barrido de luz. Conserva el bloqueo de controles
  hasta terminar y respeta movimiento reducido; no añade desenfoque al escritorio.
  El favicon SVG/PNG tiene un acabado con volumen.
- El aura del yin yang es compacta y apenas visible: dos ondas levemente elípticas,
  inclinadas y desfasadas sugieren un campo magnético con profundidad. Respiran
  con ciclos de 4,5 segundos y desaparecen por completo; corona y rayos tienen luz
  muy tenue. Todas las animaciones del aura avanzan al doble de velocidad.
  Se pausa con las ventanas
  y conserva una luz estática si el usuario pide movimiento reducido.
- JUANKA abre JK y Vacatá en Cloudflare al elegir otra pestaña. Los iframes
  mantienen su funcionamiento integrado.
- El organizador de burbujas tiene una insignia vectorial de 16 px en escritorio
  y 15 px en móvil, con objetivo táctil transparente de 44 px.
- Ariel ofrece los tres cuentos completos originales de Pombo sin preguntas
  intermedias. Elena empieza directamente; los vecinos tienen humor y reflexiones.
- Sara muestra Verde, Blanco y Azul conservando la compatibilidad de pedidos.
- Peces y transeúntes ocasionales, más flores/girasoles y colisiones aéreas con
  explosión de píxeles. Se respeta movimiento reducido.
- Puntos de oro y cofre privado por cuenta dentro de Casa; los visitantes no
  tienen cofre. Las cuatro misiones iniciales desbloquean las dos rutas diarias.
  JK permite consultar los movimientos. Ver [reglas](vacata-gold-release.md).
- Presencia más frecuente cuando hay actividad y buena conexión, con reducción
  automática del ritmo en equipos o redes lentas.

## Validación

- `scripts/qa-fontana.cjs`: fondo adaptativo junto a las burbujas en 1440/390,
  límites de resolución/draw calls, encuadre, vista estable sin efecto del puntero, pausa por ventana y
  visibilidad, póster renderizado con movimiento reducido, recuperación MP4/póster. Las pruebas
  de dominio verifican recorridos continuos, intervalos sin tráfico y encuadres.
  `render-fontana.cjs` y `encode-fontana.cjs` reproducen las entregas GIF/MP4.

- Validación general: 246 pruebas; Vacatá: 39; servicio existente: 61.
- QA sintética con navegador: cofres separados, entregas, lectura completa,
  visitante, movimientos en JK y dos usuarios conectados.
- Mundo, Sara y sesiones a 1440/390 px; diálogos a 1440/390/844 px.
- Portada: pruebas y QA de arrastre, impactos, organizador y redimensionamiento.
- `scripts/qa-home-solar.cjs`: entrada breve, órbitas, arrastre con ratón/táctil,
  reorganización, pausa por ventana y movimiento reducido a 1440/390/844/320 px.
  Con `--visual` comprueba las superficies 3D reales; las luces no crean otro canvas.
- `scripts/qa-divina.cjs`: GLB y PNG reales, encuadre, selección rápida, teclado,
  arrastre, ciclos hacia delante/atrás y gesto táctil en 1440×900 y 390×844/650;
  fotografías y recorrido conservados ante fallos simulados de GLB/WebGL.
  `qa-divina-loop.cjs` comprueba que el viaje animado nunca retrocede al cruzar
  la unión del bucle con movimiento normal. `qa-divina-intro.cjs` verifica
  entrada, recarga, omisión y cambio de preferencia de movimiento.
- `scripts/qa-home-divina.cjs`: nombres construidos en las mallas y enlaces
  correspondientes, impactos suaves, láseres finitos, ocultación y clic derecho.
- `scripts/qa-home-spheres.cjs`: WebGL real, giro derecho sin traslación, inercia,
  cancelación, vuelo de regreso, continuidad del giro del núcleo y exclusión móvil.
- `verify:published` y `verify:standalone` pasan con la API nueva, sin crear
  usuarios ni pedidos de producción.

## Checkouts y continuidad

El checkout es `/workspace/juankmilo11.github.io`. Conservar la diferencia de
finales de línea preexistente en `pages/construccion/index.html`; no incluirla
por accidente. La copia Windows `juankmilo_1` sigue siendo un respaldo sin
inspeccionar desde este chat: preservar sus cambios y originales ignorados antes
de actualizarla. No usar `reset --hard` para sincronizarla.

Si la cache predeterminada de npm no es escribible, usar una cache temporal en
`/tmp`. Para retomar: comprobar HEAD y cambios locales, editar la fuente indicada
en `AGENTS.md`, probar y completar integración/publicación de lo afectado.

La esfera yin yang usa dos gatos anatómicos modelados en Blender MCP, con cráneo,
hocico, párpados, patas recogidas y colas de geometría real. Fuente reproducible
`art/sleeping-cats/sculpt.py` y editable `.blend`; LOD interactivo de 38.864
triángulos y modelo de estudio de 103.748. `shared/yin-cats.js` carga y agrupa las
mallas por material, con respaldo procedural ante fallo. Conserva el giro/inercia
y la forma esférica de colisión.
Las ventanas abren/cierran por escala y opacidad con Web Animations; los cierres
son idempotentes e interrumpibles y movimiento reducido los hace inmediatos.
La firma de Divina espera a `document.fonts.load(Allura)` antes de mostrarse,
evitando la tipografía provisional sin bloquear la entrada si falla la descarga.

Los propulsores comparten SVG y transformaciones con el casco; sus dos orígenes
coinciden con el centro de cada tobera durante todo el regreso, sin desplazamientos
CSS separados. Los gatitos tienen rostros/orejas más proporcionados, unión más
fina y acabado mate suave; el respaldo se renderiza de esas mismas mallas.
Divina mantiene controles y navegación inertes hasta terminar y pintar la entrada
del carrusel. Los gestos tempranos se descartan. La firma se escribe de izquierda
a derecha y la salida normal espera a que termine, respetando movimiento reducido.

## La Cajita y carga de portada

VACATÁ está visible y La Cajita tiene burbuja propia. Juego en pages/cajita,
Cloudflare en https://jk-juankmilo.pages.dev/cajita/ mediante build-jk.
Modalidades veintiuno y paradas, rival automático o dos jugadores locales;
reglamentos de esta edición y probabilidades explícitas, sin afirmar origen
histórico verificado ni reglas universales. Ver pages/cajita/README.md.
Intro espera fuentes, imagen, título, motores y vídeo listo (o respaldo estático);
progreso0–100 por seis hitos de recursos de portada, no estimación de bytes.
La interfaz se revela bajo la salida gradual de la intro y sólo entonces se habilita.

## Vegetación y controles de portada

Árboles, palmeras y césped refinados en fontana-vegetation.js. Generador de
vegetación independiente; las otras 26 capas conservan su geometría. Copa de
palmera por debajo del cableado con más de 1 m de separación. Cámara/luz global
sin cambios. El render puede codificar en streaming para conservar los respaldos
originales pese al límite de disco. Ver docs/fontana-park.md.
Yin Yang intercambia su radio con los controles Instagram y luz; éstos conservan
zona táctil de44px. Cursor-auto12×21px sólo PC. Etiquetas visibles: EN CONSTRUCCIÓN,
PAULA DANIELA, FCT, ADMIN, Divina Esencia y CAJITA, conservando sus destinos.
Órbitas con distancia de recorrido uniforme para nueve controles sin solaparse en
pantallas cortas. Caché vectorial de tipografía ampliada para incluir todas las
letras y tildes de los nombres nuevos, sin sustituir los contornos existentes.

## Salida de las esferas y controles simplificados

La intro conserva el graffiti y la barra con porcentaje; se retiran el texto
inferior, la cuadrícula y el panorama pixelado. `jk:ready` sólo informa recursos
preparados. `jk:launch` inicia la salida sucesiva desde el Yin Yang y el motor
habilita la interfaz con `jk:orbits-ready` tras dibujar la pose final. Se bloquean
clic, teclado, arrastre y giro derecho durante la salida y la reorganización.
Esta última reúne primero las esferas detrás del núcleo, hace una breve pausa
y las devuelve en dos vueltas suaves a su órbita de 150 segundos.

Visibles: PACA, FCT, Divina Esencia e Instagram, más el Yin Yang. CAJITA y EN
CONSTRUCCIÓN se conservan ocultas; ADMIN y la burbuja de luz salen de la portada.
El organizador reconstruye/reúne y cambia el color de fondo; el Yin Yang permite
volver al parque. Cursor PC: 光 dibujado a pincel, negro con contorno blanco,
14×16 px; no aparece en pantallas táctiles. QA reproducible:
`node scripts/qa-juanka-arrivals.cjs` y `--real` para el motor WebGL.
