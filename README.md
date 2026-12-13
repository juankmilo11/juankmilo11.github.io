# Sitio personal · juankmilo11.github.io

Portada y aplicaciones en GitHub Pages; PACA, FCT, JK y Vacatá también tienen
proyectos independientes en Cloudflare Pages conectados a `main`. El flujo es
Codex Cloud → GitHub → Cloudflare Pages. Para continuar sin reconstruir el historial,
leer [el estado breve y los pendientes](docs/project-state.md) y `AGENTS.md`.
La configuración está en las guías de [PACA](docs/paca-hosting.md) y
[JK/Vacatá](docs/jk-vacata-hosting.md). Los frontends nuevos de JK y Vacatá están
publicados; su acceso a cuentas sigue pendiente de autorizar sus orígenes en la API.
El agendamiento utiliza un servidor independiente en Sites con base de datos
Cloudflare D1 y fotografías privadas en R2. Los datos de clientes no se guardan
en GitHub ni en archivos del navegador.

## Estructura y fuentes de verdad

| Ruta | Responsabilidad | Cómo editar |
| --- | --- | --- |
| `index.html`, `styles.css`, `script.js` | Portada, reloj, fondos y ventanas con iframe | Directamente |
| `img/` | Iconos y fondos de la portada | Recursos estáticos |
| `pages/paula/` | PACA: página, estilos y filtros | Directamente; única fuente de PACA |
| `pages/admin/` | Acceso protegido y gestión de solicitudes y disponibilidad | Cliente del servidor; nunca incluir credenciales |
| `shared/` | Cliente HTTP y dirección pública del servicio | Configuración pública sin secretos |
| `projects/services-api/` | Servidor, migraciones D1, acceso ADMIN y fotos privadas | Probar y publicar con Sites |
| `projects/PACA/` | Selección del catálogo y preparación del material de Paula | Originales locales; recursos publicados en `pages/paula/assets/` |
| `pages/sura/` | Vacatá: ciudad retro, biblioteca y seguimiento de hábitos | Directamente |
| `pages/construccion/` | Antigua sección en construcción, sin acceso desde la portada | Compatibilidad |
| `pages/fct/` | Redirección de la ruta antigua del juego | Conservar compatibilidad |
| `projects/FCT/` | Fuentes, dependencias y recursos del juego | Editar y compilar |
| `FCT/` | Salida de producción del juego en `/FCT/` | Generar con Vite |
| `scripts/` | Comprobaciones del repositorio | Herramientas de desarrollo |
| `docs/architecture.md` | Mapa técnico y decisiones de organización | Actualizar con cambios estructurales |

## Desarrollo local

Para las páginas estáticas, servir **la raíz del repositorio** con Node.js:

```powershell
node scripts/serve-static.cjs
```

Abrir `http://127.0.0.1:4173/`. Así funcionan las rutas absolutas de FCT.
PACA se edita en `pages/paula/`; ya no requiere sincronización manual.
La versión independiente para Cloudflare Pages se genera con `npm run build:paca`.
`npm run validate:paca` prueba y genera exclusivamente PACA, sin instalar FCT.
Incluye el acceso protegido `/admin/` para Paula y conserva el servidor de datos
existente. Ver [publicación de PACA](docs/paca-hosting.md).

Para el juego se necesita Node.js compatible con el Vite fijado en su lockfile:

```powershell
cd projects/FCT
npm ci
npm run dev
```

Abrir la URL que indique Vite bajo `/FCT/`. Ver [FCT](projects/FCT/README.md),
[PACA](pages/paula/README.md) y el [mapa técnico](docs/architecture.md).

## Validación y publicación

Desde la raíz:

`npm run validate` ejecuta las comprobaciones estáticas, las pruebas de la
portada/PACA/API/FCT y la compilación del Worker en orden, deteniéndose ante
el primer fallo. No instala dependencias ni publica. FCT requiere sus
dependencias locales (`npm --prefix projects/FCT ci`). Las pruebas de navegador
se ejecutan por separado con `npm run qa:online`, `npm run qa:paca` y
`npm run qa:fct`; requieren Playwright y un navegador compatible. La integración
PACA acepta `PACA_BROWSER_EXECUTABLE=/usr/bin/chromium` en Cloud; sin esa variable
conserva el canal Edge predeterminado.

```powershell
node scripts/check-site.mjs
node --test scripts/tests/*.test.cjs
node scripts/check-paca.mjs
node scripts/test-paca-booking.cjs
node --test projects/services-api/tests/worker.test.mjs
npm --prefix projects/FCT run build
node scripts/check-site.mjs
git diff --check
```

La comprobación verifica referencias locales de HTML/CSS publicados y detecta
la reintroducción de la antigua copia de PACA. Antes de publicar, revisar también
la portada, sus ventanas, los filtros de PACA y una partida en las vistas 2D/3D,
incluyendo móvil.

La compilación reemplaza `FCT/`; incluir su salida junto con los cambios de
fuentes en el commit. Los recursos repetidos entre `projects/FCT/` y `FCT/`
son fuente y salida de publicación y se conservan para servir el juego.
Las siete esferas comparten un único renderizador WebGL local. Los nombres,
Instagram y 光 son geometría en relieve sobre superficies esféricas transparentes;
el Yin Yang conserva el mismo relieve y reflejos con una superficie opaca;
los accesos ya no contienen iconos PNG separados. Los controles HTML mantienen
su nombre accesible, foco y funciones, con un acabado CSS de reserva si WebGL falla.
El acabado elimina aros rígidos y usa la fuente local Permanent Marker para
letras sólidas de graffiti; su licencia se conserva en `shared/assets/`.
JUANKA ocupa un cuarto de sus dimensiones anteriores y es un tag original entrelazado, con remates largos y gesto de tinta,
creado a partir de la referencia gráfica del propietario. Una máscara PNG local
se dibuja de una sola pieza, sin uniones entre letras durante el glitch. Las seis
celdas invisibles conservan las colisiones; los contactos iluminan la tinta.
El botón del título reenvía su clic al Yin Yang: marcha suave, rápida y parada/cambio de velocidad,
con acceso por Enter/Espacio; en móvil, pasar el dedo por el título desde cualquier punto o mantenerlo pulsado activa el mismo prisma y aura del hover de escritorio, sin cambiar la marcha al soltar un arrastre; el pulsador inferior organiza las esferas. Si falla la imagen, queda el
lettering de aerosol anterior como reserva funcional. Su fuente Rubik Spray Paint
y licencia SIL OFL siguen en `shared/assets/`.
La inclinación amplia del frontal y los reflejos muestran el volumen de cada esfera.
Los colores son intensos y las letras tienen neón de alto contraste, con tres
capas de resplandor ligadas a la velocidad del Yin Yang y con fases distintas
por esfera. El hover con ratón o un dedo que pase desde el fondo ilumina todo el cristal; también lo hace mientras se arrastra una esfera, intensifica las letras y emite un halo suave unido a la esfera; despliega tres planos orbitales inclinados RGB: sus
electrones se ocultan detrás de la esfera sin dibujar trayectorias ni estelas y responden a su movimiento
y color. Siguen la posición realmente dibujada por WebGL, se mantienen durante
el arrastre y acompañan brevemente el lanzamiento. El cambio de burbuja funde como máximo dos conjuntos (seis electrones
transitorios); los destellos conservan el pool acotado. El vidrio deja ver más fondo. 光 usa seis
trazos pequeños con presión y remates de pincel, en relieve.
Instagram conserva su degradado de marca incluso al rebotar.

La portada presenta un JK de graffiti en 8 bits, con veinte capas de extrusión SVG (doce en móvil), cámara 3D y un
acercamiento rápido desde lejos. El paisaje pixelado inspirado en Windows XP
sustituye al negro; píxeles cercanos con paralaje, ráfagas de aire neón RGB y destellos completan una secuencia
de 2,7 segundos rodeada por dos segundos de desenfoque a foco al inicio, dos de foco a desenfoque al salir y dos de enfoque del escritorio. Las transiciones funden capas de desenfoque fijo mediante opacidad; el escritorio inicia sus animaciones al terminar el enfoque, evitando recalcular el blur sobre los canvas en movimiento. JK invierte los colores del paisaje: verde arriba, azul abajo. Los recursos lentos
continúan cargando sobre sus reservas funcionales sin prolongar la intro. No se
añade otro contexto WebGL. La presentación no contiene textos inferiores
ni semáforo visible, y la nave conserva ese mismo criterio. Un punto rojo sustituye el cursor nativo mientras está visible y sigue al ratón con un leve
retraso, sin interceptar pulsaciones ni aparecer al usar gestos táctiles.

El título es JUANKA y el cristal translúcido cubre toda la pantalla. Las siete
esferas tienen movimiento sin gravedad, arrastre con ratón/tacto, lanzamiento
y colisiones elásticas sin pérdida gradual de velocidad. Cada rebote en el borde
cambia su color; el Yin Yang tiene 40 veces más masa y responde con resistencia.
La física ocupa todo el viewport y reconoce las letras del título, el reloj
y el botón inferior como obstáculos redondeados. Los pequeños huecos de las
esquinas siguen siendo transitables; no hay franjas invisibles reservadas.
El contacto cambia suavemente el color de la letra, reloj o botón y lo devuelve
a su color normal. Las colisiones se recalculan al cambiar el tamaño.
El reloj ocupa la mitad de sus dimensiones anteriores (56 × 26 px en escritorio; 41 × 22 px en móvil), permanece rectangular con esquinas redondeadas e ilumina su carcasa al pasar el cursor o el dedo. Los impactos de burbujas generan una presión breve y un destello del color del impacto. La nave conserva su largo y sus dígitos giran con la carrocería. Dos pulsaciones seguidas en la misma dirección activan un turbo breve, con escape más largo y aceleración progresiva. Solo con el Yin Yang
al máximo (0,5 s) puede desplegar sus paneles y aletas como una nave inspirada
en Cadillac: cromo, esmalte, parrilla y cabina. En escritorio, WASD o flechas
inician un despliegue mecánico de 1,55 s por fases: carcasa, carrocería, aletas,
cabina e ignición. El repliegue dura 1,45 s. Los paneles articulados y herrajes
mantienen la forma rectangular del reloj en reposo; el vuelo conserva inercia. En móvil hay que tocar el reloj y
arrastrar un joystick tenue. Tocar el fondo vacío teletransporta su base a ese punto sin activar otros controles. Su base sigue el dedo más allá de 48 px; una zona
muerta de 8 px permite mantenerlo quieto. Al soltar se detiene con suavidad y,
tras 3,25 s de reposo una vez terminado el despliegue, se pliega de nuevo. Cambiar de velocidad bloquea el vuelo
y repliega la nave. La silueta física cambia con el despliegue y el giro.
Abajo queda un pulsador pequeño con la bandera de Colombia, sin texto visible, que
organiza y reconstruye las esferas; conserva nombre accesible y uso por teclado.
Un toque conserva la acción original y un arrastre no abre ventanas. Las flechas
con Shift ajustan la esfera enfocada. La nave cambia de color al tocar bordes,
orienta el escape con su avance y conserva el glitch de dígitos a máxima velocidad.
Las aletas recorren colores RGB; los tooltips nativos se eliminan conservando
los nombres accesibles. El tag y el pulsador emiten aura al pasar el ratón; la tinta añade un brillo prismático e inclinación local. El tag gotea sutilmente y no hace glitch al cargar: este
se activa únicamente al usar el Yin Yang o el propio tag.
Los lanzamientos se atenúan y tienen un tope de
850 píxeles/s, también al recibir impulsos de otras esferas.
La preferencia de movimiento reducido inicia la física en pausa.
Todas las esferas comienzan quietas, con cualquier preferencia de movimiento.
El arrastre filtra los primeros cinco píxeles y conserva el punto de contacto,
con una presión visual más discreta para reducir el salto al seleccionar.

El Yin Yang alterna tres estados: libera una marcha suave, acelera la marcha
y frena donde estén las esferas durante unos dos segundos. La carretera las
libera en una corriente común; la galaxia inicia trayectorias orbitales. Los
rebotes conservan su dirección y el arrastre permite salir de la marcha individualmente.
El pulsador inferior las reúne con trayectorias curvas y
una llegada suave a sus posiciones iniciales, adaptadas al tamaño de pantalla.
El regreso incluye el Yin Yang y dura unos 2,6 segundos; con movimiento reducido
es breve y directo. Arrastrar una esfera interrumpe solamente su propio regreso.
Después de frenar o reunirlas, un nuevo lanzamiento recupera la física sin fricción.
En reposo no se mantienen fotogramas de física innecesarios. Cada clic cuenta
como un paso del ciclo, incluso al pulsar rápidamente.
Al pulsar una esfera, una deformación de cristal, destellos y ondas de color
responden al gesto, sin alterar su posición física ni la apertura de aplicaciones.
Seis esferas llevan un nudo de látex y una cuerda fina; el Yin Yang y sus
descendientes conservan su forma de burbuja sin cuerda. Ocho segmentos Verlet
por cuerda simulan tensión, inercia y resistencia del aire: siguen el arrastre,
el lanzamiento y los cambios de rumbo, y se relajan al parar. El acabado usa una
única capa SVG nativa: cuello de látex plegado, nudo torcido, boca enrollada y
atadura de hilo con luces y sombras. Los nudos son un 20 % más pequeños; la piel
superior es translúcida (32 % de relleno), y los pliegues superpuestos tienen
distintas densidades. Un resorte amortiguado curva y estira el cuello desde su
unión con el globo, responde a velocidad, aceleración y tensión de la cuerda, y
relaja el extremo con una torsión leve. La unión superior permanece anclada;
la atadura y la cuerda siguen el extremo flexible. Un aliento mínimo de la piel
y sus reflejos se anima con CSS, se pausa al ocultar la pestaña o abrir una app
y respeta movimiento reducido. La cuerda también es translúcida (72 % de opacidad
del conjunto), es un 20 % más corta y toma el color actual de su globo,
incluidos los cambios al rebotar. Conserva un perfil fino con sombra, reflejo
lateral y pequeñas variaciones de brillo que sugieren fibras.
Los trazos se mantienen nítidos a la densidad real de cada pantalla. La capa no
intercepta gestos ni añade WebGL, filtros o temporizadores; comparte el bucle de
física, duerme al estabilizarse y se pausa con las aplicaciones o la pestaña
oculta. Si el detalle vectorial no carga, permanece el acabado Canvas de respaldo.

Los choques entre esferas emiten partículas (máximo 120). Cada rebote real contra
un borde tiene una probabilidad del 1 % de dividir la esfera en dos hijas al 72 %
del radio, con la misma función y controles. El impacto de la nave desplegada
tiene una probabilidad independiente del 2 %, con una sola tirada por contacto
(no por iteración del solver); el reloj sin desplegar no provoca daño. Cada hija
puede dividirse una vez más en dos esferas decorativas sin controles. Estas últimas
pueden estallar por los mismos impactos, sin crear más descendientes. Hay como
máximo cuatro hojas por original (28 en total); el pulsador restaura las siete
originales. Los estallidos combinan destello, dos ondas expansivas y fragmentos
de látex que caen y se desvanecen: máximo cinco estallidos y 70 fragmentos, sin
alterar el fondo ni sacudir la pantalla. Las luces de impacto de la nave siguen
la silueta SVG y giran con ella, sin el rectángulo horizontal del reloj.
Las hijas comparten geometría 3D y conservan materiales propios para color y
brillo; se liberan al reorganizar, junto con sus cuerdas.


Los dos fondos activos son carretera y galaxia, recreados con
perspectiva, reflejos y relieve WebGL. Alternan sin repetirse por ciclo,
sin el desenfoque del cristal superior y usando toda la resolución de dibujo. El paso de ondas solo se ejecuta mientras existan ondas activas. La resolución está acotada y ambos fondos mantienen 30 Hz,
con un segundo para oscurecer, otro para aclarar y cinco de imagen. Las mismas animaciones en MP4
sirven de reserva si WebGL no está disponible; los GIF originales quedan como último recurso si el vídeo no puede reproducirse; no se decodifican
de nuevo mientras el renderizador 3D esté activo. Ver [fondos 3D](img/fondos/DEPTH.md).
El movimiento del cursor genera ondas intensas de agua en el fondo, sin deformar
esferas, textos ni controles. Se reutiliza el contexto WebGL del propio fondo
y cuatro ondas de hasta 30 píxeles; color manual y movimiento reducido las
desactivan. La carretera permite deriva libre, la galaxia añade atracción orbital
suave. Los campos solo afectan a esferas
que ya se están desplazando; cargar, frenar u organizar mantiene el reposo.
El color manual de 光 permanece hasta pulsar el Yin Yang, que también cambia
su velocidad de giro. El glitch del título dura 2,4 segundos tras cada cambio,
salvo a velocidad máxima (0,5 s), cuando permanece hasta cambiar de velocidad.
Las esferas no tienen glitch. Las ventanas conservan su tamaño adaptable.
Las animaciones se pausan al ocultar la pestaña; física y fondos 3D también
se pausan mientras hay una aplicación abierta, conservando su estado.
Pequeños UFO, alienígenas, cruceros y cometas de píxeles cruzan ocasionalmente
el fondo: un solo visitante a la vez, con entradas y salidas a distintas alturas, sentidos aleatorios y pausas de
55–90 s tras cada paso (20–34 s para el primero).
Usan SVG local y animación del navegador, sin otro bucle de renderizado.
El reloj reutiliza su formateador y solo se actualiza al cambiar de minuto,
con una actualización inmediata al volver a la pestaña.
El inventario de fondos vive en [img/fondos](img/fondos/README.md);
la comprobación detecta referencias a archivos eliminados o sin registrar.

Comprobaciones de la portada: `node --test scripts/tests/home.test.cjs scripts/tests/orb-physics.test.cjs scripts/tests/orb-life.test.cjs scripts/tests/balloon-strings.test.cjs scripts/tests/ship-controls.test.cjs`
y `node scripts/qa-home.cjs` con el servidor local en el puerto 3000.
`node scripts/qa-aura-march.cjs` comprueba marcha, aura, giro, turbo y joystick;
`--visual` comprueba el cristal y las ondas de clic con WebGL real.
`node scripts/qa-jk-worlds.cjs` comprueba presentación, nave y controles táctiles;
`node scripts/qa-jk-worlds.cjs --visual` comprueba escenarios y neón reales.
`node scripts/qa-jk-fractures.cjs` comprueba divisiones con contactos reales,
estallido terminal mediante un callback de borde inyectado y restauración;
`--webgl` comprueba también los descendientes 3D, y `--visual` vidrio, pincel y neón.
`node scripts/qa-jk-balloons.cjs` comprueba cuerdas, inercia, reposo, impacto real
de nave, brillo de su silueta y arrastre táctil.
`node scripts/qa-jk-cruiser.cjs` comprueba bloqueo, transformación, regreso por
reposo, hover, joystick móvil y visitantes ocasionales; `--visual` comprueba
el acabado real de neón, aerosol y nave.
`qa-tag-title.cjs`, `qa-intro-cinema.cjs`, `qa-clock-cinema.cjs` y
`qa-atomic-visitors.cjs`, en `scripts/`, verifican los nuevos gestos del tag,
la intro finita, las fases mecánicas y las órbitas/visitantes, respectivamente.

Subir los commits al `origin` configurado:
[juankmilo11.github.io](https://github.com/juankmilo11/juankmilo11.github.io).
La activación de GitHub Pages depende de la configuración del repositorio remoto.

## Agendamiento en línea y JK

La burbuja JK pide la contraseña antes de cargar registros. La activación
inicial usa un enlace privado de un solo uso, con caducidad; la contraseña la
elige el propietario en esa pantalla. No se solicita por chat ni se incluye en
el repositorio. Hasta activar ADMIN el servidor no acepta solicitudes de citas.

PACA pide WhatsApp obligatorio e Instagram opcional. El calendario se abre en
otra subventana. Tras revisar y enviar, el comprobante solo aparece cuando el
servidor confirma que guardó la solicitud. JK permite editar, confirmar,
cancelar y eliminar, consultar fotos privadas y exportar un respaldo de datos.
Las solicitudes pendientes no reservan un horario; las citas confirmadas sí.
Las horas mostradas en JK incluyen AM/PM. PACA exige una imagen de inspiración;
la foto actual sigue siendo opcional. El cliente acepta cancelar o reagendar
con al menos un día de anticipación, nunca el mismo día, y realizar un depósito
mínimo de $20 USD cuando Paula Daniela le contacte por WhatsApp para confirmar.
JK incluye Plantillas con mensajes editables, copia al portapapeles y guardado
en el servidor. La publicación del Worker en Sites es independiente del push a
GitHub: ambos clientes y servidor deben actualizarse para habilitar este módulo.
Vacatá dispone de cuentas, revisiones de hábitos de Leo y solicitudes de Sara en su módulo privado de ADMIN JK.

El servicio está en [Juankmilo Apps API](https://juankmilo-apps-api.camilo200181.chatgpt.site).
Mantener ese proyecto y sus bindings: publicar una nueva versión conserva D1/R2;
eliminar el servicio o su almacenamiento afecta los datos. La continuidad exige
mantener la cuenta y respaldos independientes. El JSON exporta registros y
configuración; respaldar las fotos por separado. Ver el [manual del servidor](projects/services-api/README.md)
y las [instrucciones de ADMIN](pages/admin/README.md).

Las pruebas completas con navegador están en `scripts/qa-online.mjs`: cliente
real, Worker, SQLite persistente de prueba y adaptador de R2; no usan datos ni
credenciales de producción. Requieren Playwright y Edge, como las pruebas PACA.

## Desarrollo desde PC y celular

La fuente versionada está en
<https://github.com/juankmilo11/juankmilo11.github.io>. El trabajo se realiza en
Codex Cloud; el PC y el celular permiten continuar el mismo chat con la misma
cuenta, sin mantener un servidor en el PC. `AGENTS.md` conserva la preferencia
del propietario de probar, subir e integrar/publicar las implementaciones
solicitadas. Los cambios pendientes sin push no se sincronizan entre sesiones.

Ver [flujo de trabajo y publicación](docs/cloud-development.md) para conexiones,
comprobaciones y conservación de los originales locales. Para iniciar una
vista previa HTTP en un entorno con ese puerto configurado:

```sh
HOST=0.0.0.0 PORT=3000 npm run dev
```

Después de integrar un cambio y esperar sus despliegues, `npm run verify:published`
compara las webs públicas con los archivos de la revisión local y comprueba
la API existente. Requiere ejecutar antes `npm run validate:paca` para generar
la salida esperada de PACA. La publicación del servidor en Sites es independiente
y solo se necesita cuando cambie su código o configuración.

`node scripts/qa-rgb-opening.cjs` y `--visual` comprueban el plazo de entrada,
la tinta continua, la ausencia de etiquetas, el seguimiento de órbitas y RGB.

La onda del fondo también responde a una pulsación sin movimiento, con un
máximo de cuatro frentes de onda y sin interceptar los botones ni las ventanas.

Un cubo pixelado original recorre ocasionalmente el borde inferior con saltos y
giros aleatorios. El avance horizontal lineal es independiente de los arcos balísticos y la sombra de contacto, sin frenadas en cada salto. Solo hay uno activo; su animación usa el compositor y se pausa
al abrir aplicaciones u ocultar la pestaña. No añade otro bucle de física.
Para validar estas interacciones: `node scripts/qa-jk-fractures.cjs`,
`node scripts/qa-jk-fractures.cjs --webgl` y `node scripts/qa-jk-fractures.cjs --visual`.

El fondo también recibe un coche pixelado original inspirado en los juegos de
carretera de NES: cambia de color entre apariciones y cruza verticalmente hacia
arriba o abajo por un carril aleatorio. Solo hay un coche activo; la animación
lineal se pausa junto con los demás visitantes y nunca intercepta el tacto.

La comprobación táctil usa `node scripts/qa-jk-touch-sweep.cjs` (y `--visual`
para las superficies WebGL). `node scripts/qa-jk-clock-feedback.cjs` verifica
el reloj, la nave y los choques; `node scripts/qa-jk-runner.cjs` comprueba la
velocidad continua, los saltos, el tráfico vertical y sus pausas.

La carga 3D reintenta dos veces los fallos transitorios de red o contexto gráfico.
Un fallo de importación usa una URL nueva para evitar la promesa de módulo fallida
que conserva el navegador. Las esferas de respaldo se renderizan desde la misma
geometría aprobada (`node scripts/build-jk-surface-fallback.cjs`), conservando
volumen, letras e iconos aunque WebGL no esté disponible. Los fondos 3D pueden
arrancar sin esperar a que termine de descargarse un GIF.
`node scripts/qa-jk-render-recovery.cjs` verifica red, letras, pérdida de contextos
y el acabado con GPU no disponible.

El respaldo de galaxia conserva 480 × 480 y 24 fps en un MP4 de 3.762.261 bytes
(frente a 21.348.144 del GIF); la carretera pasa de 1.061.216 a 79.816 bytes.
`node scripts/build-jk-background-video.mjs` reproduce la conversión con ffmpeg.
Un único vídeo silenciado se pausa al abrir aplicaciones u ocultar la pestaña y
se libera al volver a WebGL/color. No se descarga el GIF debajo de ese vídeo.
Las ondas del respaldo copian una sola vez cada fotograma necesario y refractan
solo cuatro anillos sobre un canvas de hasta 550.000 píxeles; desaparecen el
filtro SVG de turbulencia de pantalla completa y su reconstrucción por fotograma.
`node scripts/qa-jk-background-video.cjs` verifica esos presupuestos y el ciclo
de vida. En una comparación local controlada, sin GPU WebGL a 1900 × 936 y con
ondas activas, el intervalo RAF medio pasó de 120 ms a 48,4 ms; es una referencia
de ese entorno de prueba, no una medición del PC del propietario.
