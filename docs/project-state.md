# Contexto breve para continuar

Estado revisado el 13 de diciembre de 2026. La fuente común es GitHub `main`;
el desarrollo se ejecuta en Cloud. `AGENTS.md` conserva las reglas del propietario.

## Actualización Vacatá: lectura, mundo y oro

La portada abre JK y Vacatá en sus dominios Cloudflare cuando se pulsa otra
pestaña; los iframes conservan su origen. Ariel tiene tres originales completos
de Pombo, sin preguntas intermedias. Se actualizan conversaciones, Elena sin
«Hola», colores de Sara, flores/girasoles, peces, transeúntes ocasionales y
colisiones de aviones con explosión de píxeles. El service worker pasa a v15.

Cofre privado, oro y dos misiones diarias están implementados y probados con
Worker/SQLite y usuarios sintéticos, incluido el libro de movimientos en JK.
**Su activación pública está pendiente de publicar el mismo Site de API con la
migración 0011**: el acceso de gestión de esta conversación sigue devolviendo
`project_not_found`. Ver [pasos concretos y reglas](vacata-gold-release.md).
El cliente es compatible con la API anterior: no impide iniciar sesión, no
inventa saldos y mantiene presencia a 4,5 s hasta recibir `pollAfterMs:1000`.
Después de actualizar la API, cofre/rutas y latidos adaptativos de hasta 1 s
se habilitan al ingresar, sin otra publicación del frontend.

Comprobaciones nuevas: `npm run validate:vacata` (39 pruebas), cinco pruebas
de API de oro (aislamiento, concurrencia, medianoche de Colombia y migración),
y `node scripts/qa-vacata-gold.mjs` (cofres por cuenta, entregas, cuentos completos,
visitantes, tabla JK y dos clientes en línea). QA de mundo y acceso móvil pasan;
Sara pasa a 1440/390 px con los nuevos colores y los IDs existentes.
`npm run validate` suma 215 pruebas aprobadas; `validate:jk`, build del Worker,
QA de portada y diálogos a 1440/390/844 px también pasan. El menú táctil abre
al finalizar el toque, evitando activar Atlas al expandirse en horizontal.

## Publicaciones

| Aplicación | URL | Automatización |
| --- | --- | --- |
| Portada | https://juankmilo11.github.io/ | GitHub Pages desde `main` |
| PACA | https://paca-paula-daniela.pages.dev/ | Pages: `npm run validate:paca` → `dist/paca` |
| FCT | https://fct-juankmilo.pages.dev/FCT/ | Pages: `node scripts/build-fct-cloudflare.mjs` → `dist/fct-cloudflare` |
| JK completo | https://jk-juankmilo.pages.dev/ | Pages: `npm run validate:jk` → `dist/jk` |
| Vacatá | https://vacata-juankmilo.pages.dev/ | Pages: `npm run validate:vacata` → `dist/lbds` |

Los cuatro proyectos Cloudflare están conectados al mismo repositorio y a `main`.
JK y Vacatá se crearon con la API oficial; su primer build Git, commit `9369c99`,
terminó correctamente. Los 50 archivos públicos de ambos paquetes coinciden con
el checkout y las comprobaciones de CORS/acceso protegido pasan. Los pushes a
`main` activan los cuatro proyectos; esperar los checks del commit antes de informar éxito.

## Servidor y acceso

La API existente es `https://juankmilo-apps-api.camilo200181.chatgpt.site`, Site
`appgprj_6afaacd174788191809f7822eb5adaf6`. D1/R2 y los datos siguen allí.
Acepta los orígenes de GitHub Pages y PACA, y los nuevos de JK y Vacatá. Se verificó
preflight `204` para ambos, rechazo `401` de rutas privadas sin sesión y `403` para
un origen no autorizado. No se crearon cuentas ni citas reales para comprobarlo.

Para futuros cambios de servidor: Sites en esta conversación no lista proyectos editables y devuelve
`project_not_found` al pedir variables/acceso de fuente de ese Site. Su metadata
pública y la API sí responden; eso no prueba permiso de administración. Las
aprobaciones de bajo riesgo están habilitadas y no hubo un rechazo de auto-review.
El lector del hilo original tampoco estuvo disponible (host `durable`).

La autorización de estos dos orígenes ya está aplicada en producción:

```text
https://jk-juankmilo.pages.dev
https://vacata-juankmilo.pages.dev
```

Para cambiar la API, usar una sesión que pueda gestionar el Site, conservar todos
los orígenes y publicar su versión vigente, sin fuentes antiguas, nuevas DB ni
migraciones innecesarias. Comprobación de los frontends y su conexión:

```sh
JK_DEPLOYMENT_URL=https://jk-juankmilo.pages.dev/ \
VACATA_DEPLOYMENT_URL=https://vacata-juankmilo.pages.dev/ npm run verify:standalone
```

## Revisión general

- `npm run validate`: 210 pruebas aprobadas, referencias del sitio y build del Worker correctos.
- `npm run build:fct`: reproducible, sin diferencias en el directorio versionado `FCT/`.
- FCT, QA de acciones a 1280×900: movimientos, ataque, resolución, replay,
  tutorial, límites de pantalla y vista 3D aprobados.
- `PACA_BROWSER_EXECUTABLE=/usr/bin/chromium npm run qa:online`: flujo completo con
  navegador/Worker/SQLite/R2 sintéticos aprobado: persistencia, dos sesiones ADMIN,
  foto privada, edición, conflictos, disponibilidad, eliminación y cierre de sesión.
- JK independiente: QA sintética aprobada a 1120 y 390 px; Vacatá: hábitos a
  1440/390 px y acceso/cierre por inactividad en móvil aprobados.
- Portada: pruebas unitarias y `qa-home.cjs --viewport` aprobadas. La prueba de
  impulso ahora observa el evento de liberación, antes de futuras colisiones;
  se comprobaron arrastre, obstáculos, impactos y redimensionamiento.
- QA de navegador contra PACA público bloqueada por `ERR_CERT_AUTHORITY_INVALID`
  en el Chromium de pruebas de este entorno. No se deshabilitó TLS. Las peticiones
  HTTP verificadas y la comparación de archivos públicos sí funcionan.

Si npm no puede escribir su cache predeterminada en Cloud, usar
`npm --cache /tmp/jk-npm-cache --prefix projects/FCT ci`, sin cambiar el lockfile.

## Checkouts y continuidad

El checkout de esta conversación es `/workspace/juankmilo11.github.io`.
Conservar la diferencia de finales de línea preexistente en `pages/construccion/index.html`;
no incluirla por accidente en otros cambios. La copia Windows `juankmilo_1` no se
ha podido inspeccionar ni actualizar desde este chat. Allí revisar `git status`
y actualizar con `git pull --ff-only` cuando sus cambios estén preservados; nunca
borrar sus originales ignorados de PACA ni usar `reset --hard` para sincronizar.

Para empezar desarrollo: consultar este documento, verificar HEAD remoto y cambios
locales, editar la fuente correspondiente de la tabla en `AGENTS.md`, probar y
completar la integración/publicación. No hacen falta tokens nuevos de Cloudflare
para las actualizaciones normales por Git. Revocar el token temporal usado en esta
sesión; no se incorporó al repositorio ni se necesita para los builds automáticos.
