# Trabajo y publicación de juankmilo

Trabajar en Codex Cloud, tanto para PC como para celular. Repositorio:
`https://github.com/juankmilo11/juankmilo11.github.io.git`, producción en `main`.
Para retomar: [estado y contexto breve](docs/project-state.md).

## Alcance autorizado

Implementar incluye probar, guardar en GitHub, integrar y publicar lo afectado.
No terminar solo con un checkout, ZIP, preview o PR sin integrar, salvo bloqueo
real o instrucción de revisión/propuesta/borrador. No pedir otra aprobación de
publicación para ese alcance. Respetar confirmaciones y controles de la plataforma.

## Proceso

1. Comprobar remoto, HEAD y cambios locales, actualizar referencias y preservar
   cambios ajenos. No borrar la copia Windows `juankmilo_1`: contiene posibles
   originales ignorados sin respaldo. No es una dependencia de Cloud.
2. Probar proporcionalmente: portada `node --test scripts/tests/home.test.cjs`;
   PACA/JK/Vacatá `npm run validate:paca`, `validate:jk`, `validate:vacata`.
   Revisión general `npm run validate`, y QA de navegador según el cambio.
3. `git diff --check`, commit, subida e integración con PR si corresponde. Respetar
   checks/protecciones y cambios concurrentes; nunca force push a `main`. Lectura
   pública no prueba escritura: ante 403 verificar GitHub, sin reintentos indefinidos.
4. Esperar despliegues del commit y ejecutar `npm run verify:published`; JK/Vacatá
   usan `npm run verify:standalone` con sus URLs. HTTP 200 o push no prueban una
   publicación. Informar commit, URLs, validación y bloqueos concretos.

## Fuentes y destinos

| Aplicación | Fuente y build | Producción |
| --- | --- | --- |
| Portada | `index.html`, `script.js`, `styles.css`, `shared/` | `https://juankmilo11.github.io/` |
| Divina Esencia | `projects/divina-esencia/` → `npm run build:divina` → `pages/divina-esencia/` | `https://divina-esencia-juankmilo.pages.dev/` y GitHub Pages |
| PACA y su ADMIN | `pages/paula/`, `pages/admin/`; `validate:paca` → `dist/paca` | `https://paca-paula-daniela.pages.dev/` |
| FCT | `projects/FCT/` → compilar/versionar `FCT/`; `scripts/build-fct-cloudflare.mjs` → `dist/fct-cloudflare` | `https://fct-juankmilo.pages.dev/FCT/` y GitHub Pages |
| JK completo | `pages/admin/`; `validate:jk` → `dist/jk` | `https://jk-juankmilo.pages.dev/` |
| Vacatá | `pages/sura/`; `validate:vacata` → `dist/lbds` | `https://vacata-juankmilo.pages.dev/` |

Los cuatro proyectos Pages están conectados a GitHub `main`. No añadir otro
publicador Wrangler ni ZIPs como flujo habitual. Ver [PACA](docs/paca-hosting.md),
[JK/Vacatá](docs/jk-vacata-hosting.md) y [Cloud](docs/cloud-development.md).

## Servidor y datos

Conservar el Site `appgprj_6afaacd174788191809f7822eb5adaf6`, D1/R2, sesiones y
registros: `https://juankmilo-apps-api.camilo200181.chatgpt.site`. Usar la skill
Sites y `projects/services-api/README.md` para servidor/configuración: GitHub
no publica esa API. No crear otro servidor/DB para actualizar frontends, ni subir
secretos/datos de clientes. Nuevos orígenes requieren `ALLOWED_ORIGINS` exactos,
conservando los anteriores, y republicar el mismo Site para aplicar la variable.
Para futuros cambios de API revisar el acceso de gestión en `docs/project-state.md`;
distinguir frontend publicado de API funcional y no eludir CORS con comodines.
