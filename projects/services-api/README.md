# Servicios persistentes de juankmilo

Worker Cloudflare para PACA y el panel ADMIN del sitio GitHub Pages. Los datos
operativos viven en D1 y las fotografías privadas en R2, no en Git, memoria del
servidor, `localStorage` ni archivos de la computadora del visitante. Reiniciar
un navegador, cambiar de equipo o publicar código no elimina esos registros.

## Despliegue

La identidad de Sites está en `.openai/hosting.json`. Los bindings lógicos son
`DB` (D1) y `BUCKET` (R2). Sites provisiona los recursos y aplica las migraciones
versionadas de `drizzle/` al publicar. No ejecutar DDL durante una petición.
Una migración aplicada es inmutable; posteriores cambios requieren otra
migración y otra entrada en `drizzle/meta/_journal.json`.

```powershell
node --test tests/worker.test.mjs
node build.mjs
```

La salida es `dist/server/index.js`. El helper de empaquetado Sites incluye el
manifiesto y las migraciones. El propietario del proyecto gestiona publicación,
acceso público al servicio de solicitudes y secretos de producción mediante
Sites. El repositorio contiene únicamente nombres de variables y configuración
no secreta.

Variables de entorno:

- `ALLOWED_ORIGINS`: lista exacta separada por comas de orígenes admitidos. En
  producción incluye `https://juankmilo11.github.io` y el origen del servicio.
  Agregar un origen local solo para pruebas, nunca un comodín.
- `ADMIN_SETUP_TOKEN_HASH`: SHA-256 hexadecimal del token aleatorio de activación
  de un solo uso. El token original no se incorpora al código ni al repositorio.
- `ADMIN_SETUP_EXPIRES_AT`: fecha ISO de caducidad de la activación. El servidor
  rechaza activaciones vencidas o si ya existe el administrador.
- `RATE_LIMIT_SECRET`: valor aleatorio privado para derivar claves de limitación
  de intentos sin conservar IP ni WhatsApp en la tabla de contadores.
- `ADMIN_PASSWORD_HASH`: alternativa para una instalación preconfigurada; formato
  `pbkdf2-sha256$100000$sal-base64$hash-base64`. En la instalación normal se usa
  la activación y el hash se conserva en D1. Nunca configurar una contraseña en
  texto plano como variable del proyecto o código del cliente.

La contraseña la elige el propietario en la pantalla de activación. Hasta
completarla no se aceptan solicitudes laborales: el servidor devuelve
`503 setup_required`. No existe contraseña pública, contraseña predeterminada
ni ruta de lectura anónima de solicitudes o fotografías.

## Modelo de operación

- Una solicitud nueva tiene estado `pending`: pide atención y no confirma una
  cita. ADMIN revisa el trabajo, fija su duración real y la confirma. Una
  duración toma inicialmente el máximo del rango estimado para ofrecer espacios suficientes.
  Paula puede ajustar la duración real al confirmar.
- Las confirmaciones bloquean su intervalo. Triggers de SQLite rechazan de
  forma atómica confirmaciones solapadas, incluso con dos operaciones simultáneas.
- El calendario público recibe únicamente fechas y franjas ocupadas, nunca
  nombres, contactos, notas o imágenes.
- La hora de referencia es `America/New_York`, con sus cambios estacionales;
  las fechas y horas ingresadas son locales a New Jersey.
- El cliente envía una clave aleatoria de idempotencia. Reintentar un envío
  exitoso devuelve el mismo identificador. Reutilizar la clave con otro contenido
  se rechaza. Una huella sin datos personales se retiene tras borrar una
  solicitud para impedir que un reintento tardío vuelva a crearla.
- Editar o eliminar requiere la versión vista por ADMIN. Otra edición concurrente
  produce `409 version_conflict`, evitando sobrescribir trabajo más reciente.
- La eliminación retira los datos de contacto, solicitud y referencias. El
  registro de auditoría conserva solo UUID, acción, versión y fecha. Un buzón
  persistente de eliminación reintenta borrar los objetos de R2 que no pudieran
  eliminarse por un fallo temporal; se procesa en las siguientes peticiones
  autenticadas de ADMIN. Las fotos retiradas dejan de tener ruta de lectura.

## Seguridad y mantenimiento

El acceso ADMIN valida la contraseña en el servidor, usa PBKDF2-SHA-256 con sal
aleatoria y sesiones aleatorias de una hora. D1 almacena únicamente el hash del
token de sesión. Cerrar sesión lo revoca; cambiar la contraseña revoca todas
las sesiones. El navegador mantiene el token en memoria durante la sesión.
Todas las operaciones privadas comprueban autorización; ocultar la burbuja o
su HTML no constituye la protección.

Se limitan los intentos de acceso y los envíos por ventanas temporales. Las
consultas SQL son parametrizadas, los cuerpos tienen límites y las fotos se
limitan a JPEG/PNG/WebP de hasta 8 MB, con revisión de firma de archivo y lectura
privada autenticada. No se publican las fotografías como enlaces compartidos.

La persistencia depende de conservar la cuenta, el proyecto y sus recursos del
proveedor. No equivale a una garantía de disponibilidad ilimitada ni a un
respaldo independiente. ADMIN permite exportar los registros y la configuración
para conservar una copia fuera del servicio. El JSON exportado incluye metadatos
de fotos, no sus bytes: las fotografías deben descargarse por separado desde
ADMIN para respaldarlas fuera de R2. Establecer una frecuencia de respaldos,
verificar periódicamente la recuperación y administrar acceso a las copias.
No borrar el Site ni sus bindings al publicar una actualización.

## API

Las respuestas fallidas son `{ "error": { "code": "...", "message": "..." } }`.
Las operaciones públicas son `GET /api/availability` y
`POST /api/appointments`; las nuevas solicitudes requieren multipart (`payload` JSON,
`currentPhoto` opcional, `inspirationPhoto` obligatoria) y `Idempotency-Key`.
Las nuevas solicitudes JSON o sin imagen de inspiración reciben `400 inspiration_required`.
Los reintentos idénticos de solicitudes anteriores y la edición ADMIN se conservan.

ADMIN utiliza `POST /api/admin/setup`, `POST /api/admin/login`,
`POST /api/admin/logout`, `POST /api/admin/password`,
`GET /api/admin/appointments`, `GET/PATCH/DELETE /api/admin/appointments/:id`,
`GET /api/admin/attachments/:id`, `GET/PUT /api/admin/schedule`,
`POST /api/admin/schedule/preview` y
`GET/PUT /api/admin/templates` y `GET /api/admin/export`. Las rutas privadas requieren `Authorization: Bearer`.
`GET /health` informa únicamente estado técnico del servicio, sin datos privados.

`tests/adapter.mjs` adapta `node:sqlite` a D1 y simula R2 para las pruebas; nunca
se importa en producción. Las pruebas incluyen conservación al reabrir SQLite,
activación y caducidad, autorización y límites, idempotencia, prevención de
solapamientos simultáneos, versiones, fotos privadas, reintento de borrado,
exportación sin secretos y revocación por cambio de contraseña.

## Rangos y vista previa de disponibilidad

Los nueve rangos iniciales están versionados en `worker/initial-estimates.json`.
Son sugerencias orientativas autorizadas para arrancar, no tarifas confirmadas
de Paula ni promedios de mercado. ADMIN permite editar mínimo y máximo de
minutos y precio USD por servicio, incluido el retiro adicional. Los valores
se validan en el servidor y se conservan con la configuración en D1.

Al leer una configuración anterior se añaden solo los rangos ausentes; se
conservan sus días cerrados, bloqueos y plazo. Al guardar desde la interfaz,
los rangos reemplazan las duraciones simples anteriores. El calendario y el
servidor usan el máximo del rango; el retiro se suma solo para uñas y una sola
vez. La duración real de una cita confirmada sigue siendo editable.

La vista previa privada valida el borrador y combina sus bloqueos con citas
confirmadas, sin guardar cambios. Su consulta mensual incluye todos los estados,
también canceladas e históricas, con nombre, servicio, hora y duración. Estos
registros requieren sesión ADMIN y no aparecen en la API pública. Las canceladas,
completadas y pendientes no bloquean horarios. No se cargan contactos, notas ni
fotografías en esta consulta. Los ejemplos grises de
los campos no son cierres guardados. El aviso indica qué está guardado y qué
es un cambio pendiente. La migración 0002 comprueba atómicamente la versión
de disponibilidad y las citas confirmadas al insertar una solicitud, para
rechazar cambios concurrentes durante la subida de fotos.

## Plantillas de mensajes

La colección inicial está en `worker/templates.json` e incluye recepción,
depósito, confirmación, recordatorio, cancelación/reagenda y seguimiento.
GET devuelve `{items,version}`; PUT recibe la colección completa con la versión
leída. Se guarda en la tabla existente `settings` bajo la clave `templates`,
sin migración ni alteración de citas o fotos. Se validan títulos, mensajes, IDs
únicos y un máximo de 100 plantillas. Un borrado total se conserva vacío.
La compilación incorpora el JSON en el Worker y el respaldo incluye la colección.

La publicación del servidor es independiente del push a GitHub. La versión
del servidor debe publicarse en el Site existente antes de usar Plantillas
en producción; el push de GitHub Pages solo actualiza los clientes.

## Ciudad Salud · LBDSeguros

Migración aditiva `0003_lbds_ciudad`: cuentas, vínculos de navegador, sesiones,
gestiones y presencia. `worker/lbds.js` se incorpora en el Worker al compilar.
`POST /api/lbds/register` y `/login`; el resto requiere token privado de usuario:
GET/DELETE `/me`, POST `/logout`, GET/POST `/journeys`, PATCH `/journeys/:id`,
POST `/presence` (visibilidad voluntaria; alias/avatar/posición solamente).
ADMIN autenticado: GET `/api/admin/lbds/users` (máximo 500 registros por consulta).
No hay lectura pública de usuarios, emails o gestiones. Las presencias expiran;
no se almacena ubicación real. La eliminación de cuenta borra por cascada.
Las fechas de recordatorio son elegidas por el usuario, no vencimientos legales.
Ver `pages/sura/README.md` en el repositorio principal para alcance e integraciones.

## Vacatá · revisión de hábitos

Migración aditiva 0004, sin modificar tablas existentes. Rutas autenticadas:
GET `/api/lbds/vacata`, GET/PUT `/vacata/profile`, POST `/vacata/habit`,
`/vacata/checkin`, `/vacata/review`. El prefijo completo es `/api/lbds`.
ADMIN: GET `/api/admin/vacata/reviews`, hasta 500 revisiones codificadas recientes.
No se admiten diagnósticos, medicamentos ni texto clínico libre. El servidor
impide aplicar cambios ante duda clínica o confianza baja; control de versión
y unicidad por revisión aplicada evitan sobrescritura concurrente.
El borrado de cuenta elimina por cascada todos estos datos.

## Vacatá · misiones y Sara

Migración 0005 aditiva. GET/PUT `/api/lbds/vacata/game` guarda monedas, encuentro
de mascotas y bicicleta por cuenta; unión monotónica para visitas concurrentes.
GET/POST `/api/lbds/vacata/sara` lee/envía sabores codificados con autorización
expresa y un intervalo de doce horas calculado por servidor. Un trigger refuerza
el límite atómicamente. ADMIN autenticado utiliza GET `/api/admin/vacata/sara`
y PATCH `/api/admin/vacata/sara/:id`, con versión optimista y transiciones
pendiente→aprobada/rechazada; aprobada→finalizada. Se conserva el historial,
con máximo 500 entradas recientes por lectura/exportación de interfaz.
No se recopilan direcciones, pagos ni información clínica en estas solicitudes.

## Guía genérica de Leo

La migración aditiva `0007_vacata_habit_goal` conserva todos los registros y añade
el rumbo `build`/`leave` a la guía, además de instantáneas de rumbo y modo genérico
en cada revisión. No se solicita ni almacena el nombre del hábito. Las cuentas
anteriores siguen siendo compatibles: el rumbo por omisión es `build` y el modelo
numérico anterior continúa para clientes antiguos. La interfaz nueva envía
`kind: generic` y `generic: true`; sus ajustes no modifican intensidades ocultas.
PUT `/api/lbds/vacata/habit` cambia rumbo y señal con consentimiento y versión.
Los registros diarios siguen representando si se logró el paso propuesto,
incluida una alternativa cuando el objetivo es dejar un hábito. Las rutas de
duda clínica y confianza baja no aplican un ajuste. El historial guarda el rumbo
que tenía cada revisión, aun después de cambiar de camino.

## Vacatá · cuentas, calendario y encuentros (versión actual)

`POST /api/lbds/register` está deshabilitado con 403. Solo la sesión ADMIN puede
crear cuentas en `POST /api/admin/lbds/users`; el primer login vincula navegador
atómicamente y no existe contraseña en texto plano en respuestas o exportaciones.

Migración 0008: señales mañana/tarde/noche, ciclos y entradas únicas por
usuario/ciclo/fecha Colombia/señal. POST checkin es inmutable, no un upsert.
PUT habit con restart:true exige versión y abre un ciclo conservando el anterior.
GET ADMIN `/api/admin/vacata/habits` muestra ciclos/entradas con límites explícitos;
`?userId=UUID&cycle=N` permite cargar un ciclo particular y entriesComplete informa
si el resultado está completo. Se mantienen revisiones anteriores por compatibilidad.

Migración 0009: permisos de pedido predeterminados en falso y solicitudes de Sara
con versiones, ofertas de 1–3 lugares y tres horarios. PATCH propio select emite un
reto de 5 minutos (solo hash en D1); confirm requiere ese reto y horario futuro.
Cancelación/caducidad no reinician created_at ni el intervalo de doce horas.
Se conservan solicitudes anteriores mediante copia aditiva, sin eliminar su tabla.
Todos los datos son del propietario de la cuenta o de ADMIN autenticado.

Migración 0010: presencia de chat vinculada a sesión, claves públicas efímeras y
buzón AES-GCM cifrado por destinatario. `/api/lbds/social/presence` y `/messages`
exigen sesión y presencia exterior vigente; destinatario/sesión/claves se obtienen
por servidor. TTL 120 s, consumo una vez, controles de tamaño/tasa/idempotencia,
y limpieza al salir u ocultarse. La depuración física ocurre con actividad;
la caducidad de acceso se verifica siempre. ADMIN no tiene ruta de chat/exportación.
El servicio autentica el intercambio de claves públicas; no hay verificación de
huellas fuera de banda. La presencia representa el estado del cliente del juego,
no una simulación física autoritativa. Ver privacidad completa en pages/sura/README.
