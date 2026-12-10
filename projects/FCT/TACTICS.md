# FCT · Cartas 960

El modo principal combina un tablero Chess960 con planes secretos de tres
acciones. La partida clásica del menú conserva sus reglas propias.

## Objetivo y duración

Gana quien elimina todas las piezas rivales. Si ambos ejércitos siguen en juego,
la batalla termina después de **20 rondas completas** y gana quien conserve más
piezas. Cada pieza cuenta como una, incluido el rey; una reina no vale más que
un peón para decidir el resultado. Un empate en cantidad termina en tablas.

Una ronda contiene tres acciones por bando: seis acciones intercaladas. Empiezas
las rondas impares y la IA las pares. De este modo cada bando tiene diez rondas
con iniciativa y hasta sesenta acciones en toda la batalla. Eliminar un ejército
termina la partida inmediatamente; alcanzar la ronda 20 se evalúa al completar
las seis acciones de esa ronda.

No hay reloj por acción ni límite para preparar tu plan. Capturar al rey,
producir jaque o dejar un rey sin salida no termina la batalla. Puedes seguir
jugando después de perderlo.

## Formación Chess960

Cada batalla reparte de nuevo la primera fila entre las 960 formaciones válidas:
los alfiles están en casillas de distinto color y el rey queda entre las dos
torres. Ambos bandos reciben la misma formación reflejada en su propia fila;
los ocho peones permanecen en su fila habitual. La altura del campo es visual
y no modifica alcances ni capturas.

## Elegir y ordenar cartas

Al comenzar cada ronda recibes **cinco cartas de movimiento distintas**, tomadas
al azar de los movimientos que tu ejército puede hacer en ese momento. Si quedan
menos de cinco movimientos disponibles recibes todos los que existan. Las cartas
no son una selección uniforme de piezas: una pieza con más movimientos posibles
puede aparecer más veces. Las cuatro elecciones de promoción son movimientos
distintos.

1. En **Tus 5 cartas**, toca una carta para ver su pieza, origen y destino.
2. Añade acciones hasta completar **Tu plan · 3 de 3**. **Esperar** siempre está
   disponible aparte de la mano y puede ocupar varios huecos.
3. Usa **Subir acción**, **Bajar acción** o quitar para cambiar el orden. El
   tablero muestra la previsión de tus propias acciones.
4. Pulsa **Confirmar 3 acciones**. Cuando ambos planes están cerrados se revelan
   sus tres elecciones y comienza el intercambio.

Cada carta de movimiento se usa una sola vez en esa ronda. Esperar se puede
repetir. No se renuevan las cartas al seleccionar, quitar o reordenar acciones.
No puedes inventar un movimiento arrastrando una pieza fuera de tu mano.

Una misma pieza puede usar varias cartas si los destinos siguen siendo posibles
en el orden elegido. Por ejemplo, dos destinos de torre en la misma columna
pueden encadenarse; dos saltos alternativos de caballo quizá dejen de ser
compatibles después del primero. Una acción incompatible debe quitarse o
reordenarse antes de confirmar. Esperar permite completar el plan incluso
cuando no hay tres movimientos compatibles.

## Intercambio y cambios del tablero

Las cartas se reparten sobre la posición inicial de la ronda. Tu previsión no
incluye las decisiones secretas del rival. Si A tiene iniciativa, el orden real
es **A1 → B1 → A2 → B2 → A3 → B3**. Verás ambos planes durante su ejecución y
podrás volver a consultar el último intercambio.

Una pieza capturada antes de actuar pierde su acción. Si su posición prevista
cambió o el rival bloqueó un recorrido, el intento puede cancelarse o terminar
antes del destino. El hueco se consume aunque no haya desplazamiento:

- Torres, alfiles, reinas y reyes capturan al primer enemigo del recorrido.
- Ante un aliado se detienen antes de él; no existe fuego aliado.
- Los peones no capturan avanzando recto y solo capturan en diagonal.
- Los caballos saltan piezas intermedias, pero no pueden caer sobre un aliado.
- Una captura diagonal de peón falla si el enemigo ya no está y no existe una
  captura al paso válida.

Las cartas que se ofrecen al repartir sí deben ser movimientos posibles sobre
el tablero actual: no se reparten diagonales vacías de peón ni movimientos a
través de bloqueos como predicciones. La incertidumbre aparece cuando el rival
actúa entre tus cartas.

## Movimientos especiales

Los peones avanzan una casilla, o dos desde su fila inicial si todavía no se han
movido y el camino está libre. Promocionan a reina, torre, alfil o caballo.
La captura al paso se adapta a la mano fija: un avance doble enemigo puede
generar una carta válida en el reparto de la siguiente ronda. Si la recibes,
debes colocarla en tu **primera acción** de esa nueva ronda; al resolver esa
acción caduca la oportunidad, aunque hayas elegido Esperar o el intento falle.
Las acciones del otro bando no consumen tu ventana. Mover o capturar al peón
vulnerable la cancela. Cada bando conserva su propia oportunidad, de modo que
un avance doble tuyo no borra la del rival. No se añade una carta extra durante
el intercambio ni se garantiza que esa captura aparezca entre las cinco.

El enroque requiere que el rey y la torre sigan en sus posiciones iniciales y no
se hayan movido, y que sus recorridos estén libres de otras piezas. En Chess960
el rey termina en c/g y la torre en d/f, incluso cuando inicialmente ya ocupan
alguna de esas casillas o deben intercambiar sus lugares. **Se permite enrocar
estando en jaque, pasando por jaque y terminando bajo ataque.** Una amenaza no
anula este movimiento. Perder el rey o moverlo elimina su posibilidad de enrocar.

## Ayuda, revisión y controles

El menú principal incluye **Tutorial**, con pasos y una práctica de ordenar
cartas. Durante la partida puedes consultar las reglas y alternar las vistas
2D/3D. El HUD prioriza ronda de 20, iniciativa, piezas restantes y preparación
del plan; no presenta una cuenta regresiva.

La revisión conserva cada posición, las elecciones de ambos bandos y los
resultados reales de sus intentos. Reproduce o revierte capturas, enroques y
promociones sin cambiar la partida en curso. Salir pide confirmación.
La música y sus preferencias se conservan al volver al menú. Los controles
respetan teclado, tacto y la preferencia de movimiento reducido.

## IA, azar y comprobaciones

La IA dispone de su propia mano y del tablero público. Estudia planes posibles
con respuestas rivales hipotéticas; no consulta tu mano ni el plan que hayas
preparado. Su prioridad es conservar más piezas y reducir las del adversario.
Movilidad, amenazas y material ayudan a escoger entre posiciones con cantidades
parecidas; no cambian el resultado por conteo.

Las decisiones de diseño, mediciones reproducibles y límites de la muestra se
describen en [BALANCE.md](BALANCE.md). El juego actual es local contra la IA.
Una futura versión en línea necesitará repartir y validar las cartas en un
servidor; no se incluye multijugador ni se envían tus elecciones a otros usuarios.
