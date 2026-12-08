# Fondos de la portada

Tres GIF activos, recreados como escenarios WebGL:

- `gif6.gif`: carretera nocturna y deriva libre.
- `gif4.gif`: galaxia espiral y atracción orbital suave.
- `gif7.gif`: líquido morado y flotación oscilante.

Cada ciclo visita los tres sin repeticiones adyacentes. Los originales sirven
como reserva sin WebGL; solo se prepara el siguiente archivo. Bonsái (`gif3.gif`)
y cristales (`gif9.gif`) se conservan en `archive/` y ya no se cargan.

El inventario vive en `fondosGif` de `script.js`. Ejecutar
`node scripts/check-site.mjs` y `node --test scripts/tests/home.test.cjs` para
comprobar rutas y rotación. Ver [escenas y ondas](DEPTH.md).
