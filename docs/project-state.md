# Contexto breve para continuar

Estado revisado el 13 de diciembre de 2026. La fuente común es GitHub `main`;
el desarrollo se ejecuta en Cloud. `AGENTS.md` conserva las reglas del propietario.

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
terminó correctamente. Se compararon los 50 archivos públicos de ambos paquetes:
coinciden con el checkout. El siguiente push a `main` debe activar los cuatro
proyectos automáticamente; comprobar los checks del nuevo commit antes de informar éxito.

## Pendiente principal: acceso a cuentas desde los nuevos dominios

La API existente es `https://juankmilo-apps-api.camilo200181.chatgpt.site`, Site
`appgprj_6afaacd174788191809f7822eb5adaf6`. D1/R2 y los datos siguen allí.
Acepta los orígenes actuales de GitHub Pages y PACA. Los nuevos orígenes de JK y
Vacatá reciben `403 origin_not_allowed`: el frontend está publicado, pero no debe
presentarse como plenamente conectado para iniciar sesión o consultar datos privados.

La integración Sites de esta conversación no lista proyectos editables y devuelve
`project_not_found` al pedir variables/acceso de fuente de ese Site. Su metadata
pública y la API sí responden; eso no prueba permiso de administración. Las
aprobaciones de bajo riesgo están habilitadas y no hubo un rechazo de auto-review.
El lector del hilo original tampoco estuvo disponible (host `durable`).

Desde una sesión que pueda gestionar el Site, conservar todos los valores de
`ALLOWED_ORIGINS` y añadir únicamente:

```text
https://jk-juankmilo.pages.dev
https://vacata-juankmilo.pages.dev
```

Publicar la versión vigente del mismo Site para aplicar la variable, sin fuentes
antiguas, nuevas DB, migraciones innecesarias ni cambios de audiencia. Después:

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
