# Vacatá: oro, lectura y presencia

## Estado publicado

La API versión **12** y los clientes de GitHub/Cloudflare ya activan cofres,
oro, rutas diarias y presencia adaptativa. Se conservaron el servicio y los datos
existentes. La cuenta de desarrollo recibió Editor de la propietaria y publicó
esta versión desde el chat; no fue necesaria una migración de datos.

Para futuras actualizaciones, usar Sites y la fuente vigente del mismo servicio.
Conservar su configuración, probar el cambio y publicar el código junto con sus
migraciones. Guardar código en GitHub no publica esa API automáticamente.
La configuración del servicio y `AGENTS.md` identifican los recursos que deben
conservarse. Nunca incluir credenciales o registros de producción en Git.

## Reglas de oro

- Cada edificio conocido acredita un punto una sola vez. Se conservaron los
  lugares ya visitados por cuentas existentes.
- El cofre aparece para su titular dentro de Casa. Visitantes no tienen cofre;
  otros jugadores no reciben saldos ni movimientos personales.
- Las cuatro misiones iniciales desbloquean permanentemente dos rutas diarias.
  Una pestaña antigua no vuelve a bloquearlas.
- Animales y vecinos tienen tres entregas por ruta. Cada ruta completada da
  un punto por día de Colombia. Reintentar una entrega no duplica recompensas.
- JK muestra total, puntos diarios y movimientos paginados por cuenta. Eliminar
  la cuenta elimina también sus recompensas y entregas.
- Son elementos del juego sin valor monetario. La misión inicial de cinco
  monedas sigue siendo una aventura independiente.

## Lectura y mundo

Ariel ofrece los originales completos de Pombo en dominio público, sin
preguntas intermedias. Fuentes verificadas:

| Texto | Fuente |
| --- | --- |
| El renacuajo paseador | https://es.wikisource.org/w/index.php?oldid=1225798 |
| Simón el bobito | https://es.wikisource.org/w/index.php?oldid=1631933 |
| La pobre viejecita | https://es.wikisource.org/w/index.php?oldid=1382766 |

Las estanterías mantienen ocho comentarios originales de libros, identificados
como resúmenes. Sara muestra Verde, Blanco y Azul; los pedidos anteriores siguen
siendo compatibles.

Flores y girasoles amplían el mapa. Peces y pequeños grupos de transeúntes aparecen
ocasionalmente; no añaden interacciones ni tráfico de red. Aviones que chocan se
retiran durante ese cruce y dejan una explosión breve de píxeles, sin daño al
usuario. Se respeta movimiento reducido.

## Movimiento compartido y comprobación

El cliente aumenta la frecuencia de presencia solo cuando el servidor lo admite.
Reduce el ritmo al estar quieto y solo, con ahorro de datos, conexión lenta o
rendimiento bajo. Entrar en un edificio, ocultar la página o salir retira la
presencia. El chat conserva su frecuencia propia. No se predicen recorridos a
través de obstáculos.

```sh
npm run validate
npm run validate:jk
npm run validate:vacata
node scripts/qa-vacata-gold.mjs
```

Con `npm run dev` en 4173 también están disponibles las QA de mundo, sesiones,
diálogos y Sara. Usan cuentas y datos sintéticos aislados.

La QA de oro comprueba cofres por cuenta, notificación, ambas rutas, saldo,
cuentos completos, visitante sin cofre, tabla JK y presencia entre dos clientes.
La API conserva 61 pruebas aprobadas; las comprobaciones públicas de conexión y
acceso protegido pasan. Las mediciones locales no garantizan latencia en Internet.
