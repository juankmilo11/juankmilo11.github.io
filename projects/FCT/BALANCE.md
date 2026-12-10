# Balance · Dos acciones libres

La variante usa dos acciones por bando y ronda, sin reloj ni cartas. Se admite
como máximo un ataque por ronda: limita la limpieza consecutiva de líneas y
corresponde a combinar movimiento y ataque o dos movimientos. Además cada pieza
especial tiene un solo disparo por partida; los peones no tienen ese límite. La
IA conserva el disparo cuando no aporta beneficio. Los intentos diagonales de
peón permiten anticipar el movimiento rival y gastan acción si fallan. Esperar siempre
permite completar un plan. La iniciativa alterna; en veinte rondas cada lado
inicia diez y dispone de cuarenta acciones.

Los ataques se calculan al ejecutar y eliminan también aliados. Los rayos se
cierran sobre la primera pieza antes de retirar víctimas, evitando que una
explosión atraviese sucesivamente toda una fila. Esto limita el alcance a las
reglas habituales y hace relevante despejar el propio ejército antes de disparar.
Los movimientos siguen sin poder capturar aliados.

La victoria valora cantidad de piezas, sin preferencia terminal por el rey.
El fuego aliado tiene por tanto un coste inmediato real. El límite de veinte
rondas evita partidas infinitas; proteger una ventaja con Esperar puede seguir
siendo una estrategia válida. No se introdujeron bonificaciones ocultas.

## IA y validación

La IA genera movimientos libres y ataques, conserva candidatos de varios
actores y espera, y compara secuencias completas de dos acciones contra
respuestas plausibles del tablero público. Ejecuta los intercambios con el
motor real, incluyendo bajas propias y acciones que fallan por interferencia.
Usa un máximo predeterminado de 78 parejas simuladas, en un Worker. No consulta
los planes privados del jugador. El recuento pesa más que sus ajustes posicionales.

Las pruebas cubren geometría de cada pieza, bloqueos, bajas múltiples, fuego
aliado, cadenas con la misma pieza, movimiento más ataque, actores capturados,
enroque, promoción, captura al paso, resolución de cuatro acciones y resultado
por conteo. El navegador comprueba los controles, revisión y formatos móviles.
La muestra anterior de partidas con cartas ya no describe esta variante y se
retiró. No se afirma equilibrio competitivo: requiere partidas humanas.

## Futura versión en línea

Por ahora el juego es local contra IA. Una versión en línea necesitará estado
autoritativo del servidor, validación de dos acciones y límite de un ataque,
planes ocultos hasta que ambos confirmen, resolución reproducible y políticas
de desconexión. El navegador local no constituye una frontera de seguridad.
