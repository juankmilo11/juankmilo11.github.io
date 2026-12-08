# JK · punto de continuación

Pausa solicitada por el propietario el 8 de diciembre de 2026 a las 01:13
(America/Bogota), para retomar aproximadamente tres horas después al renovar
su límite. Detener el trabajo mientras tanto. Esta rama es trabajo incompleto;
no integrar/publicar hasta completar la implementación y las pruebas.

## Estado

- Rama `codex/immersive-orb-surfaces`, base publicada `529aeb5` en `main`.
- Checkout `/workspace/juankmilo_1`; checkout configurado secundario
  `/workspace/repos/juankmilo` conserva una edición ajena de saltos de línea en
  `pages/construccion/index.html`: no sobrescribirla.
- AGENTS.md autoriza implementar, probar, guardar en GitHub e integrar/publicar
  sin otra confirmación. Conservar originales de Windows y API/datos existentes.
- Puerto 3000 ya responde al servidor estático de este checkout; reutilizar.

## Solicitud pendiente

Esferas por toda la pantalla, rebotes en letras/título, reloj y botón además de
bordes y otras esferas; menos desplazamiento al empezar a arrastrar. Fusionar
icono/superficie/nombre en botones realmente 3D; quitar textos inferiores y
dejar solo pausa. Reloj y diseño general con profundidad moderna. Conservar
freno/retorno del Yin Yang y accesos de aplicaciones.

## Ya realizado en esta rama

- `shared/orb-physics.js`: obstáculos rectangulares redondeados elásticos,
  callback `onObstacle` y `projectBody(body,options)`. 16 pruebas unitarias
  pasaron; alta velocidad, esquinas, cuerpo sostenido, resize y energía cubiertos.
- `shared/zero-gravity.js`: límites completos, obstáculos de letras/reloj/pausa,
  hogares proyectados, proyección de arrastres, menor umbral/salto, seguimiento
  algo más directo del Yin Yang. Snapshot incluye `obstacles` y `obstacleHits`.
  Emite `jk:orbs-painted` con cuerpos y `rotationSeconds`, y `jk:orb-impact`.
- HTML: retirados cuatro PNG internos, título dividido en `.title-letter`, reloj
  con `.clock-digits`, footer solo botón. `script.js` actualiza esos dígitos y
  emite `jk:rotation`.
- NUEVOS `shared/orb-surfaces.js` y `.css`: un canvas Three transparente para
  siete esferas, cintas modeladas, nombres en relieve, IG/光 geométricos y Yin
  sobre esfera. API `JKOrbSurfaces.snapshot()`, clase `orb-surfaces-ready`,
  pausa/context-loss/fallback. Sintaxis comprobada; falta revisión visual final.
- `scripts/qa-home.cjs`: agente añadió QA de obstáculos, bordes, selección sin
  salto y visual/fallback. Falta ejecutarla con integración acabada.

## Próximos pasos concretos

1. Enlazar `orb-surfaces.css` después de `zero-gravity.css` y JS después de
   `zero-gravity.js`, antes de `orb-feedback.js`; actualizar claves de caché.
2. Falta CSS de composición general (crear `shared/desktop-depth.css`): título
   compacto arriba a la izquierda, celdas de letra inline-block de ancho `.72em`
   y altura estable; el controlador calcula sus obstáculos por offset de layout
   para no crear paredes invisibles con el ancho completo del h1. Mantener glitch.
   Reloj arriba a la derecha con carcasa/dígitos en profundidad, pausa inferior
   sola. Plan: `.pagina` z2, canvas superficies z1, footer z4; nativos transparentes
   cuando surfaces-ready y accesibles por teclado/fallback. Mejorar fondo/bisel
   general sin recargar ni romper fondos 3D existentes.
3. Reducir compresión CSS al pulsar de `.945 .97` a aproximadamente `.985 .99`
   y rebote WAAPI de `orb-feedback.js` de `.97/1.035` a `.99/1.015`.
4. Revisar retorno con obstáculos, resize/fonts/ResizeObserver y app pausa.
   El JS reciente solo pasó sintaxis/diffcheck; no confundir con QA completa.
5. Añadir archivos nuevos a `scripts/verify-published.mjs`, actualizar README.
   Ejecutar pruebas home/physics y QA nativa en 3000 (abortar ambos módulos
   WebGL en pruebas de física para evitar latencia SwiftShader); humo 3D aparte.
6. Commit final, push/PR, esperar checks e integrar main; esperar Pages/Cloudflare
   y `npm run verify:published` (requiere `npm run validate:paca` para dist/paca).
   No redesplegar API por este cambio visual. Sin force push.

Subagentes `/root/depth_backdrops` y `/root/viewport_qa` fueron interrumpidos
al pausar, y `/root/sphere_physics` había terminado. Reutilizar si aún existen;
evitar repetir análisis y pruebas ya satisfactorias sin cambios que lo justifiquen.
