# Servicios de JUANKA

Código del servicio persistente utilizado por PACA, JK y Vacatá. Los registros
reales de usuarios, citas, solicitudes y fotografías no pertenecen al repositorio.

## Preparar una actualización

Desde este directorio:

```sh
npm test
npm run build
```

Las pruebas usan datos sintéticos aislados. La compilación prepara el paquete de
publicación; guardar cambios en GitHub no publica automáticamente este servicio.

Publicar con la skill Sites en el proyecto existente, conservando su identidad,
configuración, recursos y datos. Abrir primero la fuente vigente y preservar
cambios concurrentes. No crear otro servicio para actualizar los frontends.

La versión de oro de Vacatá requiere publicar el código y su migración juntos.
La versión 13 añade agenda y usuarios aislados de Unwind, conservando oro y rutas diarias. El rol Editor de la cuenta
de desarrollo ya permite gestionar fuente y publicación del Site existente.
Consultar el [plan de publicación](../../docs/vacata-gold-release.md) y el
[contexto vigente](../../docs/project-state.md).

No incorporar credenciales, datos de clientes, exportaciones ni archivos de
producción al código o a los resultados de pruebas.
