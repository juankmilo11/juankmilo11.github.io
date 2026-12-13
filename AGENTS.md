# Trabajo y publicación de juankmilo

## Preferencia del propietario

El propietario pidió el 7 de diciembre de 2026 trabajar desde Codex Cloud,
tanto en PC como en celular. Cuando solicite implementar cambios en este
proyecto, el alcance incluye probarlos, guardarlos en GitHub y publicar las
aplicaciones afectadas. No dejar una implementación terminada únicamente en
un checkout, un ZIP, una vista previa o un PR sin integrar, salvo bloqueo real
o instrucción posterior que limite la tarea a revisión, propuesta o borrador.
No solicitar otra aprobación de publicación para ese mismo alcance autorizado.
Respetar los controles de acceso y las confirmaciones obligatorias de la plataforma.

## Fuente y acceso

- Repositorio: `https://github.com/juankmilo11/juankmilo11.github.io.git`.
- Producción: rama `main`. Al empezar, comprobar remoto, HEAD y cambios locales;
  actualizar la referencia remota y conservar cambios pendientes ajenos.
- Trabajar en Cloud. El nombre `juankmilo_1` y la ruta de Windows son copias
  locales, no dependencias de producción. No borrar esa copia: contiene posibles
  originales ignorados por Git que no se han migrado ni respaldado aquí.
- Un dispositivo distinto no requiere copiar archivos ni compartir credenciales
  por el chat: continuar el mismo chat Cloud con la misma cuenta, o seleccionar
  el mismo repositorio en otro chat Cloud.

## Completar una solicitud de cambios

1. Implementar y ejecutar las comprobaciones proporcionales al cambio. Consultar
   el README de la aplicación afectada. Para PACA, `npm run validate:paca`;
   para la portada, `node --test scripts/tests/home.test.cjs`. Los cambios de
   interacción requieren las pruebas de navegador pertinentes.
2. Revisar `git diff --check`, crear commit y subir la rama. Si el acceso de
   GitHub devuelve 403, verificarlo con la conexión; no confundir lectura de
   un repositorio público con permiso de escritura ni reintentar indefinidamente.
3. Integrar los cambios comprobados en `main`, con un PR si corresponde.
   Respetar checks/protecciones, comprobar de nuevo la base remota y resolver
   conflictos conservando cambios concurrentes. No hacer force push a `main`.
4. Esperar las publicaciones correspondientes al commit integrado y verificar
   las URLs públicas. Una respuesta HTTP 200 o un push exitoso no prueban que
   el contenido nuevo esté publicado. `npm run verify:published` compara archivos
   locales con las dos webs y comprueba la API sin crear citas reales.
5. Informar commit, URLs, validación y cualquier bloqueo concreto. No afirmar
   que algo quedó publicado si el despliegue sigue pendiente o falló.

## Destinos

| Cambio | Publicación y verificación |
| --- | --- |
| Portada, clientes, FCT | GitHub Pages: `https://juankmilo11.github.io/`. El push a `main` activa el despliegue existente. FCT requiere compilar y versionar `FCT/` junto con sus fuentes; el proyecto Cloudflare Pages `fct-juankmilo` ejecuta `node scripts/build-fct-cloudflare.mjs` y publica `dist/fct-cloudflare/` en `https://fct-juankmilo.pages.dev/FCT/`. |
| Vacatá | Frontend en `pages/sura/`; paquete independiente `node scripts/build-lbds.mjs`, salida `dist/lbds`. Servidor y usuarios en el Site existente de servicios. No crear otra DB para desplegar el frontend. Ver `pages/sura/README.md`. |
| JK completo e independiente | `npm run validate:jk`, salida `dist/jk`, conserva PACA y Vacatá. Configuración preparada de integración Git en `docs/jk-vacata-hosting.md`; confirmar creación, URL y CORS antes de afirmar publicación. |
| PACA y ADMIN independiente | Cloudflare Pages: `https://paca-paula-daniela.pages.dev/`. La integración Git de `main` ejecuta `npm run validate:paca` y publica `dist/paca/`. No añadir otro publicador Wrangler ni subir ZIPs como flujo habitual. |
| Servidor, migraciones o configuración de API | Actualizar el Site existente `appgprj_6afaacd174788191809f7822eb5adaf6`, URL `https://juankmilo-apps-api.camilo200181.chatgpt.site`, siguiendo la skill de Sites y `projects/services-api/README.md`. Un push a GitHub no publica ese servidor. |

Conservar el Site, D1, R2, sesiones y datos de producción. No crear otro servidor
o base de datos para actualizar el frontend. No subir secretos ni datos de
clientes. Una modificación exclusivamente del frontend no requiere redesplegar
la API que ya funciona.

Ver `docs/cloud-development.md` y `docs/paca-hosting.md`.
