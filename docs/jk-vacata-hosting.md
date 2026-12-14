# JK y Vacatá en Cloudflare Pages

Los dos frontends se publican automáticamente desde GitHub `main`, igual que
PACA y FCT. La API se publica por separado con Sites.

| Ajuste | JK | Vacatá |
| --- | --- | --- |
| Producción | https://jk-juankmilo.pages.dev/ | https://vacata-juankmilo.pages.dev/ |
| Fuente | `pages/admin/` | `pages/sura/` |
| Comando | `npm run validate:jk` | `npm run validate:vacata` |
| Salida | `dist/jk` | `dist/lbds` |

La raíz del build es la raíz del repositorio; Node se fija en `.node-version`.
La integración Git de Cloudflare pertenece al repositorio actual. No añadir
otro publicador para las actualizaciones habituales.

JUANKA conserva las ventanas integradas y abre los dominios Cloudflare al elegir
otra pestaña. El panel JK sigue exigiendo autenticación para consultar datos.
Los paquetes públicos no incluyen cuentas, contraseñas ni registros de usuarios.

Cofres, oro y rutas diarias ya están activos con la API versión 12. La cuenta de
desarrollo tiene acceso Editor al servicio existente; no se trasladaron datos.
Ver [contexto vigente](project-state.md) y [reglas de oro](vacata-gold-release.md).

## Comprobación

```sh
npm run validate:jk
npm run validate:vacata
JK_DEPLOYMENT_URL=https://jk-juankmilo.pages.dev/ \
VACATA_DEPLOYMENT_URL=https://vacata-juankmilo.pages.dev/ npm run verify:standalone
```

Esperar los checks del commit antes de verificar. La comprobación compara los
archivos publicados y comprueba la conexión de ambos frontends con el servicio,
sin iniciar sesión ni crear registros de producción.
