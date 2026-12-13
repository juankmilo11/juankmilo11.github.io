# Vacatá

Aplicación original para Luz Biviana Díaz Sánchez, asesora de seguros SURA,
radicada en Bogotá con atención nacional. No es una entidad pública, EPS ni IPS.

## Disponible

- Ciudad pixel art con diez edificios, desplazamiento por teclado o palanca y viajes desde el atlas.
- Introducción, menú y OST Web Audio originales; sonido opcional y pausa en segundo plano.
- Rutas de afiliación, citas/teleconsulta, medicamentos, incapacidades, vacunas,
  PQRS, seguros y prevención con enlaces a fuentes oficiales.
- Bitácora temporal en memoria sin cuenta y privada en D1 con cuenta. Estados declarados por el
  visitante, no estados oficiales de EPS. Actualización con control de versión.
- Calendario ICS y exportación JSON, borradores PQRS descargados solo en dispositivo.
- Comparador multicriterio transparente usando valoraciones confirmadas por el
  visitante; no hay ranking clínico ni tarifas inventadas.
- Simulador aritmético de salud/pensión sobre IBC declarado, con límites visibles.
- Registro y acceso por contraseña, aislamiento por usuario, borrado en cascada,
  acceso ADMIN JK y presencia compartida opcional con polling cada 5 segundos.
- Público: alias, avatar, coordenadas del mundo virtual. Privado: cuenta/contacto,
  gestiones. Sin chat abierto, geolocalización física ni datos clínicos.
- Sin conexión: mapa/guías/herramientas/bitácora local tras la primera carga online.
  No se hacen colas de escritura de cuenta offline ni se afirman envíos exitosos.

## Cuentas y menores

No se guarda información de usuario en localStorage, sessionStorage ni cookies.
Cada visitante empieza de cero al recargar. La sesión y la identificación de visita
son efímeras; por ello no se afirma una restricción de una cuenta por dispositivo.
Solo las cuentas guardan progreso en la base de datos existente.
El registro requiere autorización del titular adulto o del acudiente. No valida
identidad del acudiente: biometría/Registraduría quedan fuera de esta versión.
No se recopila edad exacta. No hay correo verificado ni recuperación de contraseña
por email todavía. La sesión se conserva en memoria del documento; recargar exige
iniciar sesión otra vez. Contraseñas PBKDF2 con sal, tokens solo hash en D1.

## Integraciones pendientes

NEXO identificado como proyecto sobre Escala: https://crm.escala.com/login y
https://training.escalapages.com/proyectonexo_hub. Para sincronizar se requiere:
contrato/documentación de API o esquema CSV anonimizado, permisos del responsable,
campos a sincronizar, identificador externo, reglas de duplicados y revocación.
Nunca importar producción por scraping ni guardar credenciales en el frontend.
Crear adaptador servidor idempotente y auditoría antes de activar sincronización.

ADRES/Sisbén/REPS: consultas externas oficiales, no automatización de portales
privados ni evasión de CAPTCHA. Citas/dispensación/historia clínica requieren APIs
habilitadas y acuerdos con prestadores. No hay stock ni reservas simuladas.

Brújula: orientador determinista local. IA generativa requiere proveedor/modelo,
contenidos revisados, gestión de consentimiento, límites y trazabilidad; no se
anuncia un modelo activo. Telemedicina: preparación y canal oficial; no consulta
clínica, diagnóstico, segunda opinión o videollamada integrada. Donaciones: destino Nequi / llave Bre-B del propietario, con QR informativo;
no procesa ni confirma transferencias. nexSalud/VitaEPS/ModSyncCol: ideas, no aseguradores acreditados.

Pendientes solicitados por propietario: WhatsApp/correo y política formal. El aviso
de registro describe los datos guardados. Antes de ampliar a historia clínica o
integraciones se debe definir responsable, finalidades y canal de derechos.

## Ejecutar y publicar

`npm run dev` desde la raíz. Abrir `/pages/sura/`.
`node scripts/build-lbds.mjs`: paquete independiente `dist/lbds` para Cloudflare
Pages, build command `node scripts/build-lbds.mjs`, rama de producción `main`.
API en Site existente `appgprj_6afaacd174788191809f7822eb5adaf6` y migración
`0003_lbds_ciudad.sql`, sin reemplazar DB/BUCKET ni citas PACA.
Pruebas: `npm --prefix projects/services-api test`, `node scripts/qa-lbds.cjs`.
QA usa Worker local y SQLite sintético; no crea usuarios en producción.

## Aventura a pantalla completa

El mapa ocupa toda la pantalla, con cámara y colisiones. Pulsar un edificio
planifica el recorrido hasta su puerta y entra al llegar; pulsar un NPC permite
acercarse y hablar. WASD/flechas o la palanca cancelan el recorrido automático. Entrar en una puerta cambia a un interior de 640×480 con mostrador y
personaje propio. Las conversaciones solo se abren junto al encargado; las respuestas tienen
regreso a las preguntas. Las herramientas personales siguen en el menú y la bitácora.
WASD/flechas, E/Enter y palanca táctil con zona muerta; atlas, menú, bitácora
y misiones accesibles también mediante botones. Los diez sellos solo reconocen
exploración, no salud ni cumplimiento de tratamientos. Ningún trámite queda
bloqueado por progreso de juego. El atlas permite viajar, sin iniciar conversaciones a distancia.

Arte, sprites, interiores, emblema y música son originales. La referencia es la
exploración cenital y los menús de aventuras de 16 bits; no se distribuyen ROM,
sprites, pistas de audio ni marcas de Nintendo. Música adaptada a interiores,
efectos opcionales y pausa al ocultar la página. La presencia pública se oculta
automáticamente dentro de un edificio; solo representa el mapa exterior.

## Navegación y presentación

La ciudad mide 1440 × 1080 unidades: 50 % más por eje, manteniendo el tamaño de
los edificios para separar fachadas y caminos. Los diez accesos se verifican con
A*. La cámara inicial es más amplia; +/−, rueda y pellizco permiten ajustar el zoom
entre 60 % y 165 %, con reinicio a 100 % por visita. Las coordenadas
de presencia se convierten al protocolo original de 960 × 720 al enviar/recibir,
sin migrar datos ni cambiar la API de cuentas existente.

La cabecera compacta reúne perfil, libro de misiones desplegable, bitácora, atlas,
menú, instrucciones, urgencias y sonido. El minimapa y su leyenda ya no ocupan la esquina inferior: allí solo queda el estado
de conexión. Los controles de zoom se despliegan desde la cabecera.
La interacción usa E también en el botón táctil. Las fachadas tienen escaparates,
letreros montados y emblemas; nueve apariencias de aldeanos combinan siluetas,
peinados, tonos de piel y vestuario. El título del menú usa tipografía editorial.

`node scripts/qa-lbds-interface.cjs` comprueba cabecera, misiones, zoom, pellizco,
conversaciones por proximidad, regreso, iluminación táctil e instrucciones; usa el
servidor de `npm run dev` en 4173, o `LBDS_QA_URL` para otro destino.

## Conversaciones y tacto visual

La selección Hombre/Mujer elige únicamente la apariencia del personaje y se guarda
solo durante la visita, o en la cuenta al iniciar sesión; no registra sexo. Los vecinos de la calle
tienen diálogos distintos de los encargados. Sus ubicaciones son transitables.

Los NPC presentan una o dos preguntas. La farmacia muestra una única consulta y
una respuesta local de demostración: no consulta entregas reales
ni crea trámites o reclamaciones. Las guías existentes se añaden desde la bitácora.

El zoom interpola la cámara sin redimensionar el lienzo; los gestos no vacían el
búfer de dibujo. La iluminación de fachadas responde al mouse, al toque/arrastre
y a la cercanía de una puerta. Todo conserva el dibujo pixelado y respeta movimiento
reducido. El título usa cursiva con relieve; la indicación de interacción tiene fondo y marco.

## Dirección de arte e interacción

Las diez fachadas se dibujan en `building-art.js`: tejas escalonadas, piedra,
porticados, escaparates, emblemas, faroles y sombras. `rooms.js` compone nueve
interiores con su propia paleta, revestimientos y mobiliario: botica, biblioteca,
clínica, casa, oficina, gimnasio, archivo, atención ciudadana y bóveda. El decorado
se genera una vez por escena; solo se animan algunos puntos de luz/polvo.

Los rótulos de las fachadas se colocan a resolución de pantalla, con nombres
compactos. El nombre completo ocupa el título superior durante el hover/toque,
también para NPCs. Ambos reciben contorno e iluminación. La selección femenina
usa camisa rosada, cabello largo y una silueta propia.

El buscador de caminos alinea al personaje con una celda libre, evita cortar
esquinas y elige un punto transitable dentro del alcance del NPC. Si pierde
progreso, recalcula; no abre conversaciones a distancia. Los interiores encuadran
la habitación al entrar y al salir recuperan el zoom exterior. El búfer del lienzo
no cambia al acercar/alejar. Los diálogos son compactos, con burbujas de pregunta
y respuesta y navegación hacia atrás.

`node scripts/qa-lbds-art.cjs` genera láminas de revisión visual en `/tmp/` a
partir del arte real. La QA de interfaz verifica recorridos por clic/toque,
cruces del río, hover de NPCs/edificios, título contextual y ventanas de charla.

## Ciudad viva y controles

La navegación superior se recoge en una esfera de latón. En PC se abre al entrar
con el mouse y se cierra al salir; en táctil se abre con un toque y permanece
abierta hasta tocar fuera. Los desplegables de misiones/zoom pertenecen a la misma
zona. También admite foco de teclado y Escape.

El paisaje combina pavimento continuo, riberas y puentes con barandas, árboles
de cuatro familias, arbustos, piedras, flores y juncos. La plaza es una composición
única con fuente, pérgola, bancos y el mismo contorno para dibujar y seleccionar.
El mobiliario exterior se ordena por profundidad con los personajes y sus
obstáculos forman parte de la navegación.

Hay diez aves en tierra, siete volando, tres perros y tres gatos. Los animales
terrestres pasean en zonas acotadas, verifican el terreno y se detienen al abrir
un diálogo; con movimiento reducido permanecen quietos. Los sprites se reutilizan.
La bicicleta junto a la plaza se puede seleccionar o montar con E/B al acercarse.
B permite bajar; entrar a un edificio desmonta automáticamente. La velocidad pasa
de 100 a 156 unidades/s con control manual y de 126 a 174 en recorridos automáticos.
No cambia coordenadas ni protocolos de presencia.

Los mostradores tienen una capa frontal que tapa la parte inferior del NPC; el
mortero de la farmacia está sobre el mostrador, separado de la vitrina. Las
respuestas ofrecen una despedida contextual para cerrar la charla y sus opciones
tienen texto centrado y detalles retro.

## Biblioteca y Leo

Ocho resúmenes originales en `reading-content.js`, cinco páginas cada uno, sin
PDFs ni textos completos protegidos. Los libros de las estanterías permiten
lectura paginada; Ariel cuenta tres adaptaciones interactivas de Rafael Pombo.
Referencias: `docs/vacata-reading-sources.md`.

Leo registra una rutina no médica, marcas diarias y revisiones de cinco preguntas
con ramificación. Aviso al vencer siete días, tras tres días fallidos distintos
desde la revisión, o revisión a demanda. Solo se avisa mientras la app está
abierta; no hay push ni tareas en segundo plano. La confianza menor a 8 bloquea
el cambio; molestias o dudas de límites lo pausan para validarlo profesionalmente.
Reducir minutos significa dividir realmente a la mitad, con mínimo uno; nunca
se modifican dosis ni tratamientos. El servidor decide y valida cada resultado.

La migración aditiva `0004_vacata_habits` guarda rutinas, revisiones codificadas,
registros diarios y personaje/lugares visitados de las cuentas; todo con FK y
borrado en cascada. ADMIN JK → Vacatá muestra y exporta cuentas y las últimas
500 revisiones. Todas las lecturas privadas requieren sesión del propietario
o de ADMIN. El lector conserva solo un marcador en memoria durante la visita.

`node scripts/qa-vacata.cjs` prueba escritorio/móvil contra SQLite sintético: no
registra usuarios en producción. `projects/services-api/tests/vacata.test.mjs`
verifica seguridad, aislamiento, persistencia, versiones y rutas de decisión.
La ruta histórica `/pages/sura/` y el prefijo API `/api/lbds/` se conservan para
no romper enlaces ni cuentas. La bicicleta vuelve a su origen al entrar y salir.

## Ciudad, conversaciones y solicitudes de Sara

Alcaldía y Universidad son los nombres visibles unificados. Alma guía la
exploración y lee el estado de las cuatro misiones: cinco monedas, acompañar a
Miel hasta Luna, el primer paseo en bicicleta y conocer tres edificios.
Las monedas son coleccionables sin valor monetario. El perro sigue caminos
transitables, espera fuera de los edificios y se reúne con la gata sin teletransporte.
El progreso de cuentas se combina de forma monotónica entre dispositivos.
Los visitantes conservan únicamente el estado de la visita actual.

Elena presenta seis conversaciones históricas de 1986 a 2026 con fuentes y
elecciones reflexivas; no se inventan sucesos recientes. Los vecinos ofrecen
preguntas adicionales. Sol y Luz conservan las respuestas cortas solicitadas.
La casa tiene dormitorio, cocina, sala, acuario, tortugas y hámster en una esfera.
No tiene NPC ni mostrador; entrar/registrarse requiere estar fuera de la casa.
La profundidad interior se dibuja con caras laterales, sombras, luz y materiales
precocinados en canvas, sin añadir contextos WebGL ni renderizados borrosos.
Viento, remolinos, pájaros y un avión ocasional usan planos con distintas escalas
y velocidades; respetan movimiento reducido y pausa en segundo plano.

Sara permite elegir varios sabores. Las cuentas envían una solicitud privada a
JK, con estados pendiente → aprobada → finalizada, o pendiente → rechazada.
El tiempo para una nueva solicitud es de doce horas desde el envío, sin depender
de una tarea programada ni del navegador. El historial permanece en ADMIN; una
nueva solicitud no borra las anteriores. La conversación abierta revisa cambios
cada diez segundos; volver a hablar consulta inmediatamente. El modo visitante
no envía solicitudes ni guarda decisiones.

La migración aditiva 0005 añade solicitudes y progreso a D1. Un trigger evita
solicitudes simultáneas dentro del intervalo; las decisiones ADMIN requieren
versión y transición válida. Todos los registros pertenecen a la cuenta y se
eliminan por cascada al borrarla. QA: `node scripts/qa-vacata-city.cjs`, con
Worker/SQLite sintéticos, en PC y móvil.

## Acceso y perfiles JK

Inicio de sesión y registro solo en la pantalla inicial; Salir en la cabecera
vuelve allí y revoca la sesión. Visitante abre información de perfil, sin login
durante el juego. Solo el UUID opaco `vacata-device` persiste en el navegador
para vincularlo con una cuenta; borrarlo impide garantizar esa vinculación.
Se mantiene la restricción única y su validación atómica en el servidor.
Alma ofrece misiones por aceptación explícita. Progresión sustituye la bitácora
en la interfaz y muestra logros derivados del progreso guardado en JK. Los datos
anteriores de gestiones se conservan en la base, sin borrado ni migración destructiva.
Leo solo atiende dentro de Bienestar. E permite montar/desmontar; B se retira.
El menú Información y límites sustituye Ayuda urgente.
La migración 0006 añade aceptación y estado de entrega. ADMIN modifica ese estado
con versión optimista; Tomás consulta únicamente el estado de la cuenta activa.
QA de acceso: `node scripts/qa-vacata-access.cjs`, con base sintética.

## Diálogos y progresión

Las preguntas de vecinos se consumen dentro de cada conversación. Los diálogos
anima su entrada, respuesta y salida con transform/opacity; Escape, cierres
repetidos y reapertura inmediata conservan el comportamiento del modal.
Movimiento reducido evita estas animaciones. Los avisos tienen borde fino,
tamaño compacto y transición breve. Progresión distingue logros, misiones en
curso y propuestas de Alma, con barras y acceso al siguiente paso.
Los controles no seleccionan texto ni abren el menú contextual táctil; los
campos de cuenta permiten editar, seleccionar y pegar normalmente.
QA: `node scripts/qa-vacata-dialogues.cjs` (PC, móvil y horizontal reducido).

## Guía de Leo y movilidad

Leo acompaña de forma genérica la incorporación o abandono de un hábito, sin
solicitar ni guardar su nombre. La elección diaria genera una respuesta del
personaje y una despedida; no se convierte en aviso flotante ni reabre el menú.
La cuenta conserva rumbo, señal, revisión codificada y registro diario en JK.
La migración aditiva 0007 preserva hábitos anteriores y distingue las respuestas
genéricas de las revisiones numéricas antiguas.

Sara presenta sabores como botones de texto multiselección con aria-pressed.
La ciudad incorpora punteros SVG propios para PC, diamante verde del jugador,
libros separados con blancos táctiles amplios y puntos de aproximación únicos.
E monta/desmonta bicicleta, monopatín o skateboard; las tres posiciones se
restablecen al entrar/salir. Solo la bicicleta concede su misión específica.
La vía y el tren del norte son escénicos y no bloquean caminos.

QA integrada: `node scripts/qa-vacata-world-guide.cjs`; pruebas específicas de
Leo y vehículos en `scripts/qa-vacata-leo.cjs` y `scripts/qa-vacata-world-rides.cjs`.
Las solicitudes de prueba usan Worker/SQLite sintéticos, sin registros reales.
