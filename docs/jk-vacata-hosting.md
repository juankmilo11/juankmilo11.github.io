# JK y Vacatá en Cloudflare Pages

Ambos aplicativos están versionados en este repositorio. La publicación de cada
frontend usa un proyecto Pages independiente, conectado a GitHub, igual que PACA
y FCT. Los archivos no dependen de la copia local de Windows.

## Configuración de los proyectos

| Ajuste | JK (ADMIN) | Vacatá |
| --- | --- | --- |
| Repositorio | `juankmilo11/juankmilo11.github.io` | El mismo |
| Production branch | `main` | `main` |
| Framework preset | `None` | `None` |
| Root directory | Raíz del repositorio | Raíz del repositorio |
| Build command | `npm run validate:jk` | `npm run validate:vacata` |
| Build output directory | `dist/jk` | `dist/lbds` |
| Node.js | `24`, desde `.node-version` | El mismo |

Crear cada proyecto mediante la integración Git de Pages y habilitar los
despliegues de producción. Conservar el plan gratuito y la autorización existente
de Cloudflare para este repositorio. No añadir un segundo publicador con Wrangler
o un workflow de carga directa. Los workflows de este repositorio solo validan;
Cloudflare vuelve a validar y compilar antes de publicar.

Creación y primer despliegue comprobados el 13 de diciembre de 2026, desde
`main` en el commit `9369c99`:

| Proyecto | URL | Primer despliegue exitoso |
| --- | --- | --- |
| `jk-juankmilo` | https://jk-juankmilo.pages.dev/ | `f839505d-8527-447d-b26b-451e3c3fc2d0` |
| `vacata-juankmilo` | https://vacata-juankmilo.pages.dev/ | `2cdc1619-61b7-45b9-a047-e5982a153f40` |

Los 50 archivos públicos comparados coinciden con el build local. También pasan
los dos checks de CORS y acceso protegido: preflight `204`, rutas privadas sin
sesión `401` y origen no autorizado `403`. Ver el [estado del proyecto](project-state.md).

También se puede configurar la conexión mediante la API oficial. `npm run
configure:cloudflare` muestra el plan sin hacer peticiones. Los nombres usados
son `jk-juankmilo` y `vacata-juankmilo`; la cuenta se verificó en los checks de los
proyectos existentes. El script comprueba primero la conexión Git de PACA y no
sobrescribe proyectos con otra configuración.

Para aplicar el plan, configurar `CLOUDFLARE_API_TOKEN` mediante los secretos del
entorno, con permiso **Account → Cloudflare Pages → Edit** limitado a esa cuenta.
No escribir el token en el chat, argumentos, archivos del repo ni GitHub Actions.
Ejecutar `npm run configure:cloudflare -- --apply` y comprobar el resultado. No
se suben paquetes ni se crea otro publicador: los despliegues siguen perteneciendo
a la integración Git de Cloudflare. El primer build Git se inició una vez mediante
la API de despliegues; las actualizaciones posteriores pertenecen a los pushes a `main`.
No reintentar un POST de resultado incierto;
consultar el proyecto por su nombre antes de repetir la operación.

## Paquetes

`npm run build:jk` conserva el panel completo de PACA y Vacatá, su icono y el
calendario compartido. Reescribe las referencias para servir desde `/`, sin
copiar el catálogo de PACA ni ocultar el módulo de Vacatá. El paquete no contiene
contraseñas, usuarios, sesiones, registros de citas ni fotos privadas. Los
encabezados de JK impiden almacenar la página en caché e indican a los buscadores
que no la indexen. La API sigue exigiendo autenticación por ruta.

`npm run build:lbds` conserva la ciudad, los módulos, el manifiesto y el cache de
recursos públicos de Vacatá. El build comprueba también los imports de módulos y
todos los recursos del service worker. Las rutas históricas `/pages/admin/` y
`/pages/sura/` redirigen dentro de sus respectivos paquetes independientes.

## Acceso al servidor existente

La actualización de cofres, oro y rutas diarias requiere además publicar la
API con la migración 0011. Los frontends pueden actualizarse de forma compatible
antes; no se deben anunciar esas funciones como activas hasta completar
[esta comprobación del servidor](vacata-gold-release.md).

Conservar el Site `appgprj_6afaacd174788191809f7822eb5adaf6`, sus bindings D1/R2 y
todos sus datos. `shared/api-config.js` ya señala a ese servidor. No crear otra
API ni otra base de datos para publicar estos frontends.

Cuando Cloudflare confirme las dos URLs, añadir sus orígenes HTTPS exactos a
`ALLOWED_ORIGINS`, conservando todos los anteriores. No usar comodines ni
autorizar todos los dominios `pages.dev`. El cambio de variable requiere publicar
la versión vigente del mismo Site, sin reemplazarla por fuentes antiguas.
Consultar `projects/services-api/README.md` y la skill de Sites. No activar los
nuevos enlaces como funcionales hasta que CORS esté comprobado.

## Comprobación

```sh
npm run validate:jk
npm run validate:vacata
ADMIN_QA_ROOT="$PWD/dist/jk" ADMIN_QA_PATH=/ node scripts/qa-admin-vacata-care.cjs
ADMIN_QA_ROOT="$PWD/dist/jk" ADMIN_QA_PATH=/ ADMIN_QA_WIDTH=390 node scripts/qa-admin-vacata-care.cjs
# Con npm run dev en 4173:
VACATA_QA_URL=http://127.0.0.1:4173/dist/lbds/ node scripts/qa-vacata-leo-care.cjs
```

Las pruebas de navegador usan registros sintéticos y no modifican producción.
Después del push y de los despliegues del mismo commit, ejecutar:

```sh
JK_DEPLOYMENT_URL=<URL-HTTPS-confirmada-de-JK> \
VACATA_DEPLOYMENT_URL=<URL-HTTPS-confirmada-de-Vacatá> npm run verify:standalone
```

Reemplazar cada marcador por la URL real entre comillas; no ejecutar los marcadores
`<…>` literalmente. Usar las URLs raíz con `/` final. La verificación
compara todos los recursos con los paquetes locales y comprueba preflight CORS
y rechazo de acceso anónimo. No envía contraseñas ni crea cuentas o citas.
