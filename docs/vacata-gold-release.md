# Vacatá: oro, lectura y presencia

## Fuente y activación pendiente de API

Los cambios de cliente pertenecen a `main` y se publican por la integración Git
de Cloudflare Pages. El servidor se publica separadamente mediante
[Sites](../projects/services-api/README.md). La conversación de desarrollo recibe
`project_not_found` al pedir credenciales del Site existente: no puede publicar
esa API ni aplicar su migración. No crear un Site o una base de datos sustitutos.

Hasta actualizar la API, el cliente conserva el ritmo anterior de presencia,
tolera la ausencia de la ruta de oro sin impedir el ingreso y no presenta un
cofre ficticio ni las dos misiones diarias. Los demás cambios visuales, cuentos,
diálogos y enlaces funcionan con el servidor anterior. La activación se detecta
en cada ingreso; no requiere otro cambio de cliente después de publicar la API.

## Publicación desde una sesión con acceso al mismo Site

1. Abrir con la skill Sites el proyecto
   `appgprj_6afaacd174788191809f7822eb5adaf6`. Conservar audiencia, variables,
   D1 `DB`, R2 `BUCKET`, contraseñas, sesiones y todos los datos. Comprobar sus
   fuentes vigentes y conservar cualquier cambio concurrente.
2. Integrar los cambios de `projects/services-api/` de este repositorio, incluido
   `worker/gold.js`, los cuatro módulos que lo usan, el empaquetador y
   `drizzle/0011_vacata_gold.sql` con su entrada de journal. No modificar
   migraciones anteriores ni ejecutar un reset de la DB.
3. Ejecutar `npm test` y `npm run build` en el directorio del servicio. Empaquetar
   y publicar la fuente actualizada en el **mismo Site** mediante Sites. El
   publicador aplica 0011; no ejecutar SQL de creación en una petición HTTP.
4. Comprobar `/api/health`: debe incluir
   `features: {vacataGold: 1, presencePollMs: 1000}`. Revisar los logs si falla
   una migración. Sin sesión, `/api/lbds/vacata/gold` y
   `/api/admin/vacata/gold` deben devolver 401. Mantener los orígenes exactos de
   GitHub Pages, PACA, JK y Vacatá ya autorizados.
5. Con una cuenta autorizada de prueba comprobar aviso de nuevo punto, cofre
   propio en Casa, desbloqueo tras las cuatro misiones iniciales, ambas rutas
   diarias y movimientos desde JK. No crear cuentas reales sin necesidad para
   una comprobación anónima del despliegue.

## Reglas de oro y privacidad

- Cada edificio conocido acredita un punto de oro una sola vez. La migración
  conserva los lugares ya visitados por cuentas existentes, sin alterar su
  personaje, contraseña, tareas o hábitos.
- El cofre solo se dibuja para su titular dentro de Casa. Visitantes no tienen
  cofre ni hacen peticiones de oro. Otros jugadores no reciben saldos ni
  movimientos por presencia, chat u otra ruta pública.
- Completar y aceptar las cuatro misiones iniciales deja las rutas diarias
  desbloqueadas permanentemente. Una pestaña antigua guardando progreso
  incompleto no vuelve a bloquearlas.
- Animales y vecinos tienen tres entregas por ruta. Cada ruta terminada da un
  punto por fecha del servidor en `America/Bogota`. El cliente no puede elegir
  la fecha ni la cantidad. Reintentos y pestañas simultáneas no duplican puntos:
  recibos y recompensa se confirman en una transacción con claves únicas.
- D1 conserva el libro de movimientos; JK muestra total, puntos diarios y
  tabla paginada de 50 movimientos. Al eliminar la cuenta se eliminan también
  oro, desbloqueo y recibos por cascada.
- Los puntos de oro son elementos del juego sin valor monetario. La misión
  inicial de cinco monedas sigue siendo una aventura independiente.

## Mundo y lectura

Ariel ofrece sin preguntas intermedias los tres textos completos de Rafael
Pombo en dominio público. Se conservan versos y estrofas de las fuentes:

| Texto | Wikisource, revisión verificada |
| --- | --- |
| El renacuajo paseador | https://es.wikisource.org/w/index.php?oldid=1225798 |
| Simón el bobito | https://es.wikisource.org/w/index.php?oldid=1631933 |
| La pobre viejecita | https://es.wikisource.org/w/index.php?oldid=1382766 |

Los ocho libros de las estanterías conservan sus comentarios originales; no se
anuncian como libros completos. Sara muestra Verde, Blanco y Azul conservando
los identificadores de pedidos existentes `watermelon`, `soursop` y `mango`.

Flores y girasoles se pintan una vez sobre el mapa. Transeúntes decorativos:
máximo tres, una ruta compartida por grupo y pausa de 35–80 segundos entre
grupos. No tienen conversaciones, colisión ni presencia de red. Peces: máximo
cuatro, tres variedades y pausas de 18–40 segundos entre apariciones. Aviones
que chocan se retiran durante ese cruce y dejan una explosión original de píxeles
de 650 ms, sin sonido adicional ni daño. Se respeta movimiento reducido.

## Sincronización y pruebas

El servidor anuncia `pollAfterMs:1000`. Solo entonces el cliente usa hasta un
latido por segundo al caminar o ver otros jugadores; solo en el exterior y con
presencia voluntaria. Sin compañeros y quieto: 4 segundos. Ahorro de datos,
2G o dibujo lento: 4,5 segundos. RTT alto y errores producen espera creciente;
hay una petición en vuelo, un temporizador y ninguna cola de posiciones.
Ocultar la página, entrar a un edificio o salir retira la presencia. El chat
mantiene su frecuencia propia y sus claves efímeras. No hay extrapolación de
posiciones a través de obstáculos. El límite servidor es 75 latidos/minuto por
cuenta, con limpieza de presencia caducada amortizada por minuto.

```sh
npm run validate
npm run validate:jk
npm run validate:vacata
node scripts/qa-vacata-gold.mjs
# Con npm run dev en 4173:
node scripts/qa-vacata-world-care.cjs
node scripts/qa-vacata-access-idle.cjs
node scripts/qa-vacata-dialogues.cjs
node scripts/qa-vacata-sara-care.cjs
```

La QA de oro usa navegador, Worker real y SQLite/R2 aislados; comprueba cuentas
separadas, notificación, seis entregas, saldo, lectura continua completa,
visitante sin cofre, tabla JK y presencia entre dos clientes. En Cloud se
observaron 12 latidos en unos 6 segundos para dos usuarios, menos de 10 ms de
servicio local y unos 45 ms entre dibujos con varias ventanas de prueba. Estas
mediciones locales no son una promesa de latencia en Internet.
