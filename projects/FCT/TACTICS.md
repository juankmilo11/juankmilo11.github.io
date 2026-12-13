# FCT · Dos acciones y fuego aliado

Cada ronda da **dos acciones libres** a cada bando, sin reloj. No hay cartas,
manos ni reparto de movimientos. Puedes mover dos piezas, mover la misma dos
veces o combinar un movimiento y un ataque, en cualquier orden. Esperar ocupa
un hueco y puede repetirse. Hay como máximo un ataque por bando y ronda. Cada pieza especial puede disparar
una sola vez por partida; los peones pueden repetir. Un ataque vacío también
gasta el uso. Una acción que falla antes de disparar no lo gasta.

Selecciona una pieza en el tablero y el destino para moverla. Para atacar,
selecciona la pieza y pulsa **Preparar ataque**. Revisa la zona naranja y el
recuento de aliados/rivales, confirma con ✓ o cancela con ×. Edita las dos
acciones y pulsa **Confirmar 2 acciones**. Ambos planes se revelan y alternan
cuatro acciones; la iniciativa cambia cada ronda.

## Ataque sin desplazamiento

El ataque alcanza todas las casillas que la pieza ataca normalmente, desde su
posición al ejecutar. Toda pieza alcanzada muere, **incluidos los aliados**.

- Peón: sus dos diagonales delanteras; nunca la casilla de enfrente.
- Caballo: sus ocho saltos, ignorando casillas intermedias.
- Rey: sus ocho casillas vecinas.
- Torre, alfil y reina: sus direcciones normales, hasta la primera pieza por
  dirección inclusive. No atraviesan piezas ni obstáculos.

Los objetivos se calculan juntos antes de retirar víctimas. Eliminar un
bloqueador no permite alcanzar lo que estaba detrás con ese mismo ataque.
Atacar no desplaza la pieza ni cuenta como haberla movido para el enroque.
Un actor capturado o que no llegó al origen previsto pierde su acción.

## Movimiento, peones y especiales

El desplazamiento puede capturar aliados. Alfil, torre y reina pueden declarar
un destino más allá de piezas presentes durante la planificación. El recorrido
se vuelve a evaluar al ejecutar: capturan la primera pieza que siga viva y se
detienen en su casilla, sea aliada o rival. Si una acción anterior retiró o movió
ese bloqueo, continúan hasta el siguiente bloqueo o hasta el destino declarado.
Los obstáculos de terreno no se atraviesan. La sombra marca el destino deseado;
el marcador de parada y el aviso muestran la intercepción prevista con el
tablero actual, sin revelar el plan enemigo. La segunda acción de una misma
pieza sigue dependiendo del origen previsto: si la primera acabó en otra
casilla, esa segunda acción falla. Los peones pueden declarar un intento de captura diagonal aunque esté vacío.
Si al ejecutar no hay pieza ni captura al paso, falla sin desplazarse.
Avanzan de frente sin capturar.
Pueden avanzar dos desde su fila inicial y promocionar a reina, torre, alfil o
caballo. La captura al paso conserva la ventana de planificación: puede usarse
como primera acción de la ronda siguiente al avance doble, si el peón vulnerable
no se movió ni fue capturado. Esperar consume esa oportunidad.

La formación inicial compartida es Chess960, con alfiles en colores opuestos y
rey entre torres. El enroque exige rey y torre sin mover y camino libre; puede
hacerse estando, pasando o terminando bajo ataque. El rey no tiene protección
especial contra capturas y el jaque no obliga a responder.

## Victoria y revisión

Ganas eliminando todo el ejército rival o conservando más piezas al terminar
**20 rondas completas**. Cada pieza cuenta una, incluido el rey. Cantidades
iguales empatan. Capturar al rey o dar mate no termina por sí solo la partida.
La revisión muestra las elecciones y permite reproducir/restaurar todas las
víctimas de un ataque sin alterar la partida real. El tutorial del menú explica
las acciones y el fuego aliado. El modo principal sigue siendo local contra IA.

Publicación Cloudflare: https://fct-juankmilo.pages.dev/FCT/ .
