# JUANKA: tinta urbana, órbitas y luz

La introducción compone el graffiti original sobre el parque, con volumen, trazos
de tinta dorados/menta, planos orbitales, reflejos y carga real de recursos.
La espera mínima es6,5s; la salida dura0,9s. El movimiento reducido conserva
una entrada breve. La escena permanece visible al reorganizar: se retiró la
función de alternar fondos de colores sólidos.

Cada satélite describe dos o tres revoluciones en un plano que precesa sobre
los tres ejes. Tiene su propia fase, inclinación, curva de aceleración y duración:
19–24,7s al aparecer, con salida escalonada, y24–29s al reorganizar. Primero
convergen detrás de los gatos, vuelven a desplegarse y se acomodan a la órbita.
El núcleo también vuelve de forma continua si había sido arrastrado. Las áreas
interactivas permanecen bloqueadas hasta pintar el último fotograma de llegada.

La cámara conserva perspectiva real. El tamaño visible depende de la profundidad.
Los botones usan traslación independiente de la escala y las coordenadas del
último fotograma dibujado. Esto corrige el desplazamiento producido por escalar
una traslación CSS. Instagram deja de heredar el tamaño fijo del antiguo enlace
social; todos los controles comparten contexto y orden de profundidad.

El kanji conserva su icono. La estela dorada usa una cadena de15 resortes
amortiguados, dos trazos SVG, retraso físico y desaparición gradual. No crea
partículas sin límite, no captura clics y duerme al terminar el movimiento.
Se desactiva con movimiento reducido, ahorro de datos o ventanas activas.

El parque mantiene sus fuentes y vídeos. La resolución de la superficie de
burbujas baja progresivamente si pierde fotogramas, hasta45% de su presupuesto
inicial, conservando geometrías e interacción. No se ajusta durante un giro
manual. Las animaciones cinemáticas siguen el tiempo visible sin simular pasos
físicos enormes; ocultar la pestaña mantiene la pausa. No se promete una tasa
específica en dispositivos que no se hayan medido.

Verificaciones: `npm run validate`, `npm run validate:jk`,
`node --test scripts/tests/kinetic-trail.test.cjs`,
`node scripts/qa-orbital-art.cjs` y `node scripts/qa-juanka-intro.cjs`.
El QA compara centros/radios de cada botón nativo con la superficie proyectada,
además de fases, bloqueo, movimiento reducido y fallback responsive.

## Unwind

La pieza editorial de seda/olivo/cristal fue generada para este proyecto y se
identifica como arte ilustrativo; no representa instalaciones reales de Cris.
`pages/unwind/assets/ritual-art.webp` optimiza la imagen a unos170KB.
La introducción botánica espera fuentes/imagen con un tiempo máximo de seguridad;
al terminar libera el contenido. Los fallos decorativos no sustituyen el calendario.

El cursor de hoja, el jardín de intenciones, los pétalos limitados, los pequeños
momentos y los botones reactivos no envían información personal. Las animaciones
fuera de vista/ocultas se detienen; el control de pausa mantiene las funciones
utilizables. Los diálogos y campos recuperan el cursor nativo. El progreso de
lectura responde al scroll sin un bucle de animación permanente.

La agenda y sus permisos se conservan: no hay cambios de API ni de datos.
`qa-unwind-motion.cjs` prueba interacción, pausa, cursor y tamaños320/390/844/1440;
`qa-unwind.cjs` conserva el flujo completo contra Worker/D1 sintético.
