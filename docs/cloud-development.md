# Desarrollo desde PC y celular

Para retomar rápidamente: [estado y contexto breve](project-state.md).

El repositorio de GitHub es la fuente versionada y Codex Cloud ejecuta el
trabajo. El PC y el celular sirven para enviar prompts y revisar resultados;
no necesitan tener un editor, Node.js o el servidor local encendidos.

Para continuar desde otro dispositivo, entrar con la misma cuenta y abrir
este mismo chat Cloud. En un chat Cloud nuevo, seleccionar el repositorio
`juankmilo11/juankmilo11.github.io`, o indicar su URL para que el agente lo clone.
El agente debe leer `AGENTS.md`, que conserva la preferencia de completar
implementación, pruebas, subida e integración/publicación.

Una sesión Cloud tiene su propio checkout. Los archivos pendientes de commit
y push no aparecen automáticamente en otra sesión. Los commits que lleguen
a `main` son la referencia común entre dispositivos. La vista previa privada
del entorno es temporal; las URLs de producción siguen disponibles sin que
el PC o la sesión de desarrollo estén encendidos.

## Conexión de GitHub

El conector oficial ChatGPT Codex debe estar autorizado para este repositorio.
Poder ver un repositorio público no demuestra permiso para subir cambios.
Si aparece un 403, comprobar la autorización de la aplicación y la conexión
de GitHub en la misma cuenta de Codex antes de reintentar.
No crear ni pegar tokens, claves o contraseñas en prompts o archivos del repo.

En este chat se solicitó añadir el repositorio a la configuración de la
instancia Cloud. Esa configuración no crea por sí sola una plantilla reusable
para futuros chats. Si se utiliza una configuración guardada, añadir allí el
repositorio y publicar/promover los ajustes desde la interfaz cuando esté
disponible. También se puede usar Default y clonar la fuente al iniciar.

## Del prompt a producción

```text
PC o celular → chat Cloud → pruebas → commit y push → main
                                                    ├─ GitHub Pages: portada y FCT
                                                    └─ Cloudflare Pages: PACA, FCT, JK y Vacatá

Cambio de servidor → pruebas de API → publicar el Site existente → comprobar API
```

Los cuatro proyectos Cloudflare ya tienen integración Git; no necesitan un token adicional en
GitHub Actions ni otra automatización de despliegue. Las comprobaciones de
GitHub incluyen `Cloudflare Pages` y `pages build and deployment`.
Esperar los checks del commit publicado y comprobar el contenido público.
Los cambios de servidor se publican por separado con Sites, preservando D1/R2.

Para una actualización de PACA y la portada:

```sh
npm run validate:paca
node --test scripts/tests/home.test.cjs
# Ejecutar también la QA de navegador correspondiente al cambio.
git diff --check
# Commit, push e integración de los cambios comprobados en main.
# Esperar los despliegues de ese commit.
npm run verify:published
```

`verify:published` requiere `dist/paca/` generado desde la revisión que se quiere
verificar. Compara bytes de los documentos y recursos principales, el catálogo
y los clientes de API/ADMIN, y comprueba salud/disponibilidad/CORS. No inicia
sesión de ADMIN ni crea, cambia o elimina citas. Si encuentra una diferencia,
la publicación no está verificada; esperar el despliegue o investigar el fallo.
La QA visual y del calendario sigue disponible en `qa-paca-deployment.cjs`.

## Copia del PC

Eliminar `juankmilo_1` de Windows no facilita el acceso desde el celular ni
arregla permisos de GitHub. Se conserva como respaldo: `projects/PACA/paulaadaniiela/`
y `projects/PACA/work/`, entre otros archivos ignorados, pueden contener
originales que nunca estuvieron en GitHub. Antes de retirar esa copia, hay
que inventariar y respaldar sus cambios pendientes y archivos exclusivos.
La publicación actual usa los recursos preparados incluidos en el repositorio.

## URLs de producción

- Portada y FCT: <https://juankmilo11.github.io/>.
- PACA: <https://paca-paula-daniela.pages.dev/>.
- Administración de PACA: <https://paca-paula-daniela.pages.dev/admin/>.
- JK completo: <https://jk-juankmilo.pages.dev/>.
- Vacatá: <https://vacata-juankmilo.pages.dev/>.
- API: <https://juankmilo-apps-api.camilo200181.chatgpt.site/health>.

JK y Vacatá: archivos publicados verificados; autorizar sus orígenes en el Site
existente antes de considerar funcional el acceso a cuentas. Ver `project-state.md`.
