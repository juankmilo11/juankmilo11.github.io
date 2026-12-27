# JUANKA: parque ligero y satélites con profundidad

Esta entrega sustituye el parque WebGL/vídeo por dos imágenes del escenario 3D
original (PC y móvil). No utiliza la fotografía como fondo. Los visitantes se
exportan desde los mismos modelos en atlas transparentes: peatones, familia,
perro, ciclista, coche, paloma y avión. Una actividad adquiere la escena entera;
puede incluir una familia o una persona con su perro. Termina fuera del extremo
opuesto antes de programar otra. Hay 26s iniciales sin visitantes y 45–90s de
pausa entre recorridos. La imagen del primer plano oculta a los visitantes detrás
del poste y los árboles. Ocultar pestaña, abrir una aplicación o salir de la página
pausa el recorrido; movimiento reducido y ahorro de datos conservan el parque
quieto. Los MP4/GIF antiguos son archivos de descarga, sin uso en producción.

La órbita utiliza una cámara PerspectiveCamera y un anillo alrededor de Z con
inclinación hacia la cámara. La perspectiva cambia la escala entre 0,645 y 2,22
(3,44 veces entre el lado lejano y el cercano). Una fase común mantiene separados
los satélites; cada esfera conserva su propia rotación. Entrada de 5,4s y
reorganización de 6,2s, una vuelta, con aceleración y frenado suaves. La fase se
conserva al reorganizar. Los clics permanecen bloqueados hasta el último fotograma.
En pantallas pequeñas los radios se ajustan para evitar recortes y cruces.

Los contornos originales de Permanent Marker se dibujan a 1024px y se aplican a
una superficie curva en 3D. Se retiran tres copias de cada halo extruido y las
llamadas de brillo de opacidad cero. Sin hover, la escena pasa de 45 llamadas y
156.940 triángulos a 21 llamadas y 50.332 triángulos, incluido el organizador.
El modelo anatómico de los gatos sigue en 3D con materiales Standard; se elimina
el shader de pelo subpíxel. El lienzo mantiene al menos resolución CSS nativa:
no se degrada progresivamente al 45%, que era una causa de pixelación. El límite
es 30fps en dispositivos de presupuesto bajo y 60fps en los demás; no es una
promesa de FPS de hardware concreto. El botón fijo tiene una esfera WebGL con
bandera esmaltada, reflejos y flotación visual; el área de clic no se mueve.

La intro PARQUE 01 combina el graffiti original con un boleto de arcade,
Monserrate, edificios recortados y una barra por segmentos. El mínimo artístico
es 2,6s, pero espera fuentes, imágenes y primer render real. La salida dura 0,85s
con una transferencia del graffiti hacia la cabecera. No hay filtros de desenfoque
ni partículas WebGL a pantalla completa. Movimiento reducido acorta la entrada.

## Reproducción y pruebas

- `scripts/render-park-sprites.cjs`: recompone atlas de un ciclo completo de paso
  con los modelos originales y exporta fondos vacíos/oclusiones. Requiere Chromium,
  Playwright y sus dependencias existentes; no descarga modelos de terceros.
- `npm run validate`, `npm run validate:jk` y pruebas `orb-life`, `park-schedule`,
  `kinetic-trail`, `home` y `orb-spin`.
- `scripts/qa-park-calm.cjs`: exclusión mutua, pausas, entrada/salida completas,
  preferencia de movimiento reducido, ausencia de vídeo y de motor 3D del parque.
- `scripts/qa-orbital-art.cjs`: entrada/reorganización, perspectiva, hit targets,
  bloqueo de navegación, presupuesto de dibujo y variantes PC/móvil/fallback.
- `scripts/qa-orb-hit-targets.cjs`: clic y toque reales abren/cerran Unwind.
- `scripts/qa-juanka-intro.cjs` y `qa-jk-device-budget.cjs`: intro y agenda accesible
  en la configuración de recursos bajos y sin WebGL.

La API, sesiones, agenda, cuentas y el contenido de Unwind no cambian. La creación
de la cuenta real de Cris conserva el pendiente de sesión administradora anterior.
