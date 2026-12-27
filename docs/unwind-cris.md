# Unwind in Motion with Cris

Web pública: https://jk-juankmilo.pages.dev/unwind/ . Fuente `pages/unwind/`,
se publica con el build de JK en el proyecto Cloudflare existente. Burbuja UNWIND
en JUANKA; la pestaña nueva usa esa URL. Textos, servicios y arte botánico son
provisionales: no atribuir a Cris precios, dirección, formación ni resultados médicos.

## Agenda y acceso

En JK, el administrador conserva PACA, Vacatá y Unwind. Abrir Unwind → Crear el
acceso de Cris genera el usuario `cris` y un enlace privado de activación de un
solo uso, válido siete días. Cris elige su contraseña (mínimo14 caracteres).
Un enlace nuevo invalida el anterior. Una cuenta ya activa no se reinicia así.
Las contraseñas y sesiones se protegen en el servidor; no guardar enlaces privados
ni datos de clientes en Git. La sesión no se persiste en localStorage.

La cuenta `cris` ve exclusivamente su calendario, solicitudes, horarios y cambio
de contraseña. La API comprueba este límite en cada consulta y modificación.
Los accesos antiguos de administrador siguen funcionando y conservan sus datos.

La agenda empieza cerrada. Antes de abrirla, Cris debe confirmar zona horaria,
servicios/duración, días y horas, margen entre citas y antelación. No se conoce su
ubicación: `America/New_York` es un valor inicial configurable, no una afirmación
sobre dónde atiende. El calendario público cerrado permite explorar una muestra
sin pedir datos personales ni crear reservas.

Una solicitud real entra como **pendiente**, con un bloqueo de30 minutos.
Confirmarla desde JK reserva el horario de forma duradera. Una pendiente caducada
sigue visible, pero no retiene el hueco; confirmarla vuelve a comprobarlo.
No se envían correos, SMS ni recordatorios automáticos. La confirmación se comunica
por el medio de contacto acordado. Descargar calendario exporta citas confirmadas
del mes a ICS; no supone sincronización bidireccional con Google/Apple Calendar.

## Servidor y seguridad

Site existente `appgprj_6afaacd174788191809f7822eb5adaf6`, versión13,
fuente8440fc09aab6a98f1b3ab32b977c505d4931b71d. Migración0012 añade tablas
separadas sin modificar las de PACA/Vacatá. CORS mantiene orígenes exactos.
Tokens opacos de una hora, invitación de un solo uso, límites de intentos,
consultas parametrizadas, versiones optimistas, idempotencia y protección SQL
contra solapamientos. La consulta pública devuelve únicamente huecos disponibles.
El formulario no pide información de salud. CSP específica de Unwind bloquea
scripts ajenos; recursos gráficos y tipografías locales con licencias incluidas.

## Verificación

`npm run validate`, `validate:jk`, `validate:vacata`, `validate:paca`;
`NODE_PATH=… node scripts/qa-unwind.cjs` prueba navegador PC/móvil contra el
Worker real con D1 sintético. `qa-juanka-arrivals.cjs --real` comprueba perspectiva,
entrada/reorganización y bloqueos; sin flag comprueba fallback responsive.
`qa-jk-device-budget.cjs` comprueba selección de vídeo sin descargar la escena
costosa del parque, controles 3D y fallback accesible. No modifica clientes reales.

La optimización usa vídeo del mismo parque en equipos de hasta4 núcleos/4GB o
ahorro de datos; las burbujas mantienen perspectiva3D, interacción y fallback.
No se rerenderizaron ni sustituyeron los vídeos del parque.

La evolución visual incluye arte editorial original, fondo con textura botánica,
introducción animada, cursor de hoja, jardín de intenciones y pausa de animaciones.
Detalles y comprobaciones en [arte orbital](orbital-art.md). La agenda continúa
siendo el mismo sistema; las interacciones decorativas no hacen reservas.
