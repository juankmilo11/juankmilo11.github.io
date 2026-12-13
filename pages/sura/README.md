# Vacatá

Ciudad de exploración, lectura y orientación informativa. No es una EPS, IPS ni
entidad pública; no consulta historias clínicas, citas o inventarios reales.

## Versión actual

- Diez destinos, interiores y conversaciones; misiones con Alma, bicicleta,
  monopatín, skateboard y una casa para descansar.
- Ariel comparte tres cuentos completos originales de Rafael Pombo, en dominio
  público y sin preguntas que interrumpan la lectura. Las estanterías mantienen
  ocho comentarios originales sobre libros, identificados como resúmenes.
- Elena conversa sobre Colombia con fuentes; los vecinos aportan humor y
  reflexiones. Sara ofrece Verde, Blanco y Azul; los pedidos anteriores se
  conservan compatibles.
- Flores y girasoles, peces y transeúntes ocasionales, iluminación según Colombia,
  bancas, palomas, tren y tráfico aéreo. Las colisiones de aviones dejan una breve
  explosión de píxeles. Se respeta movimiento reducido.
- Leo acompaña rutinas de bienestar; no indica tratamientos ni sustituye
  atención profesional. Las solicitudes con Sara requieren autorización y
  confirmación; no representan disponibilidad comercial garantizada.

## Oro y rutas diarias: activación pendiente

El cofre privado, los puntos de oro y dos rutas diarias de comida están
implementados y probados. **Su activación pública espera actualizar el servidor
existente** desde una sesión que pueda gestionarlo. El cliente conserva la
compatibilidad con la versión anterior y no presenta saldos ficticios.

Cada lugar conocido acredita una sola vez. Tras las cuatro misiones iniciales,
las rutas para animales y vecinos dan un punto cada una por día de Colombia.
Los puntos son elementos del juego sin valor monetario. El cofre solo aparece
para su titular dentro de Casa; no está disponible para visitantes. JK permite
al administrador consultar los movimientos de cada cuenta.

## Cuentas y privacidad

ADMIN JK habilita las cuentas. El progreso de un visitante se reinicia al salir;
las cuentas guardan su personaje, misiones y registros personales en el servicio.
Los datos personales y las solicitudes son visibles solo para su titular y JK.
La presencia es voluntaria: comparte alias, avatar y posición virtual exterior,
no ubicación física. Al entrar en un edificio se oculta. La conversación del mapa
es temporal; quien la recibe puede copiarla o capturarla. No compartir información
privada en el chat. El usuario puede eliminar su cuenta desde Casa.

La orientación utiliza fuentes oficiales externas; no hay conexión automática
con NEXO, EPS o entidades públicas. Donaciones muestra un destino informativo,
sin procesar ni confirmar pagos.

## Desarrollo y publicación

- Fuente: `pages/sura/`. Ejecutar `npm run dev` en la raíz y abrir `/pages/sura/`.
- Validación y paquete: `npm run validate:vacata` → `dist/lbds`.
- Producción: https://vacata-juankmilo.pages.dev/, conectada a GitHub `main`.
- La portada mantiene la ventana integrada y abre Cloudflare al elegir otra pestaña.
- [Contexto vigente del proyecto](../../docs/project-state.md).
- [Reglas, fuentes, pruebas y activación de oro](../../docs/vacata-gold-release.md).
- [Configuración de publicación](../../docs/jk-vacata-hosting.md).

Las pruebas de navegador usan cuentas y datos sintéticos aislados. No crean
usuarios ni pedidos en producción. Conservar el servicio y los datos existentes
al publicar; guardar código en GitHub no publica el servidor automáticamente.
