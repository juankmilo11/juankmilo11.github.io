# FCT · Balance de Cartas 960

## Contrato de la variante

La configuración del modo principal es idéntica para ambos bandos: formación
Chess960 reflejada, hasta cinco cartas distintas de movimientos posibles,
tres acciones ordenadas y Esperar repetible fuera de la mano. Las cartas se
reparten una vez por ronda; editar un plan no permite volver a tirar el azar.
La iniciativa alterna durante veinte rondas completas de seis acciones.
La captura al paso conserva una oportunidad independiente para cada bando
hasta su primera acción en la siguiente ronda; así puede entrar en el nuevo
reparto sin añadir cartas extra durante el intercambio.

La victoria inmediata exige eliminar el ejército entero. Al completar la ronda
20 gana la mayor cantidad de piezas supervivientes; cantidades iguales empatan.
Todas cuentan una, incluido el rey. El jaque no fuerza una respuesta ni produce
victoria. El rey puede ser capturado y el enroque ignora amenazas, manteniendo
los requisitos de piezas sin mover y recorridos libres de otras piezas.

Estas son decisiones de diseño de una variante, no reglas de competición de
ajedrez convencional. El modo clásico opcional permanece separado.

## Equidad del reparto

El muestreo es uniforme **entre movimientos completos distintos**, sin reemplazo,
no entre tipos de pieza ni entre piezas. Una torre con catorce destinos tiene
más oportunidades de aparecer que un peón con un avance. Las cuatro elecciones
de una promoción cuentan como cuatro movimientos; pueden aparecer varias cartas
de promoción con el mismo destino y distinto tipo. No se añade una garantía
oculta de captura, movimiento de rey ni diversidad de piezas.

La formación inicial es común a ambos ejércitos, con alfiles de colores opuestos
y rey entre torres. Esto limita una asimetría inicial innecesaria sin borrar la
variedad de Chess960. Cada bando recibe una mano propia; no se garantiza que las
dos manos sean equivalentes. Alternar la iniciativa da diez aperturas de ronda
a cada lado y los mismos sesenta huecos máximos.

Esperar evita bloqueos de interfaz por una mano pequeña o por cartas que no se
puedan encadenar. No regenera la mano, no recupera una carta ya usada y no evita
que el rival ejecute su acción. El jugador puede encadenar cartas de la misma
pieza cuando sus destinos siguen siendo válidos en la previsión del plan.
Al reordenar se vuelven a validar las dependencias. Durante el intercambio el
rival puede invalidar esa previsión y el intento consume su hueco.

## Incentivos y compromisos

- Conservar peones tiene valor real: dos piezas supervivientes ganan a una
  reina, aunque la reina tenga mucha más movilidad. La interfaz debe mostrar
  cantidades y no confundir el resultado con una suma de puntos materiales.
- Capturar una reina puede mejorar la capacidad futura de captura, pero no
  compensa automáticamente perder dos piezas. El rey cuenta una y no recibe
  una prioridad terminal artificial.
- Esperar puede ser una buena defensa cuando el plan rival se cruza con un
  destino. También existe el incentivo de proteger una ventaja al acercarse
  la ronda 20. El límite de rondas evita partidas infinitas, pero no garantiza
  que una estrategia pasiva pierda contra toda formación y mano.
- La iniciativa importa en capturas recíprocas e intercepciones. Su alternancia
  corrige una ventaja persistente por color; no prueba que cada ronda o cada
  partida aislada esté equilibrada.
- La captura al paso clásica caducaría antes de poder repartirse una carta.
  Su ventana se traslada a la primera acción del bando habilitado en la siguiente
  ronda. Esperar o elegir otra carta en ese hueco la consume; el peón vulnerable
  debe seguir en su casilla. Se conservan dos oportunidades independientes para
  que el avance doble de un color no borre el derecho del otro.
- El reparto completo, en vez de renovar tras cada selección, permite planear
  y limita la pesca de cartas. La mano fija también exige aceptar Esperar
  cuando las alternativas de una misma pieza no son compatibles.

No se modifican probabilidades según quién va perdiendo ni se entregan cartas
especiales de recuperación. Los resultados de una muestra de semillas deben
interpretarse como pruebas de ingeniería, no como una garantía de balance humano.

## Decisión de la IA

`src/tactics-ai.js` enumera las secuencias válidas de la mano propia. Con cinco
cartas distintas y tres huecos, el máximo combinatorio es 136: una secuencia de
solo esperas, quince de un movimiento, sesenta de dos y sesenta de tres. Las
dependencias del tablero pueden reducir ese conjunto.

La búsqueda conserva veinte candidatos diversos y los prueba con el motor real
contra respuestas de tres manos rivales hipotéticas, muestreadas de movimientos
públicos, y una respuesta de esperas. El presupuesto normal limita el trabajo
a 320 parejas (la configuración habitual usa como máximo 260). La ponderación
combina la media de resultados con el peor resultado de ese conjunto restringido.
Esto reduce ciertas capturas especulativas sin suponer que el adversario posee
siempre todas las cartas más peligrosas.

La diferencia de cantidades pesa 1000 por pieza. El conjunto de ajustes de
material, amenazas y espacio se limita a ±300; no puede superar una diferencia
entera de conteo dentro de una evaluación estática. El rey tiene una prioridad
de movilidad ordinaria. El resultado terminal por eliminación o por conteo de
la ronda 20 prevalece sobre esos ajustes. La valoración de futuros escenarios
es una heurística con información incompleta, no una búsqueda exhaustiva ni
un equilibrio demostrado.

El Worker deriva sus desempates del tablero público y de su mano. La mano del
adversario, sus órdenes, preparación y registros privados no participan.
`publicView` oculta tanto la mano contraria como el RNG privado antes de la
revelación. El cálculo no altera una elección después de verla ejecutarse.

## Reproducibilidad y mediciones

El motor usa semillas para reproducir formaciones y repartos. El script
`node projects/FCT/scripts/simulate-card-balance.mjs` examina manos iniciales
y planes compatibles; con `--games=4` también ejecuta autojuego de presupuesto
reducido. La salida incluye las semillas, parámetros, rondas completadas,
resultados, esperas e intentos fallidos. Los presupuestos reducidos aceleran la
comprobación y no representan la fuerza del Worker de producción.

Ejecución de esta versión, con el en passant de próxima ronda y oportunidades
independientes por bando:

- Se enumeraron los 960 índices: 960 formaciones distintas, todas con alfiles
  de colores opuestos y rey entre torres.
- Se repartieron 400 manos iniciales en 200 semillas, que visitaron 184
  formaciones distintas. No hubo cartas inválidas ni duplicadas. La mano
  incluyó una media de 4,52 piezas distintas.
- Cada mano permitió tres movimientos compatibles sin Esperar: 400 de 400.
  Hubo una media de 123 planes completos compatibles, con mínimo 76 y máximo
  136. Esto mide aperturas; no promete tres movimientos compatibles en todo
  final de partida.

Autojuego de presupuesto reducido: `pairBudget=52`, dos manos hipotéticas y tres
respuestas por mano; se evaluaron como máximo 49 parejas por decisión. Ambos
bandos usaron la misma búsqueda y solo su información permitida.

| Semilla | Resultado por conteo | Piezas blancas/negras | Esperas | Intentos fallidos | Reyes capturados |
| --- | --- | --- | --- | --- | --- |
| 2141 | Blancas | 4 / 2 | 23 | 3 | 1 |
| 3137 | Blancas | 7 / 6 | 37 | 3 | 1 |
| 2663 | Blancas | 7 / 6 | 22 | 3 | 1 |
| 4211 | Negras | 5 / 9 | 29 | 5 | 0 |

Las cuatro partidas completaron veinte rondas y 120 acciones cada una. No se
rechazó ningún plan. En las 480 acciones hubo 82 capturas, 111 esperas (23,1 %)
y 14 intentos fallidos (2,9 %). Tres reyes fueron capturados sin terminar la
batalla antes del límite. El coste en Node fue de unos 311 ms de media por plan
y 602 ms en el percentil 95; no es una medición del Worker con presupuesto
normal ni de teléfonos físicos.

Tres victorias blancas y una negra no demuestran una ventaja estable por color,
ni la ausencia de ella. La muestra detecta errores de reglas, bloqueos y planes
inválidos, pero requiere más semillas reservadas y partidas humanas para juzgar
la estrategia pasiva, el valor práctico de la iniciativa y la diversión.

Los benchmarks anteriores de captura del rey, mate y presupuestos 2/1 no son
comparables y no se presentan como evidencia del sistema de cartas. Los scripts
históricos `benchmark-tactics.mjs`, `reference-tactics-ai.mjs` y
`check-mate-oracle.mjs` describen reglas anteriores; no son el comando de balance
ni una validación del objetivo actual.

## Antes de una futura versión en línea

El juego actual es local. El estado JavaScript del navegador no es una frontera
de confianza, aunque la IA use vistas filtradas. Una versión en línea debe:

- Mantener formación, manos y planes en un servidor autoritativo, con azar
  criptográfico y estado de reparto privado. El PRNG reproducible local no debe
  convertirse en el secreto de seguridad de un servidor.
- Enviar a cada participante solo el tablero público y su propia mano; no
  publicar una semilla con la que se reconstruya la mano rival.
- Validar identidad de carta, uso único, orden de tres acciones y estado de
  ronda en el servidor, con mensajes numerados e idempotentes.
- Bloquear ambos planes antes de revelar cualquiera. La iniciativa publicada
  determina el orden real, independientemente de la latencia de red.
- Reproducir capturas y resultados desde un registro común, y definir política
  de reconexión/abandono sin introducir un reloj local oculto.

No se implementan salas, cuentas, emparejamiento ni decisiones de servidor en
esta publicación. Para balance competitivo harán falta partidas humanas,
semillas nuevas reservadas para validación y mediciones en móviles físicos.
