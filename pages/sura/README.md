# LBDSeguros · Ciudad Salud

Aplicación original para Luz Biviana Díaz Sánchez, asesora de seguros SURA,
radicada en Bogotá con atención nacional. No es una entidad pública, EPS ni IPS.

## Disponible

- Ciudad pixel art con diez edificios, teclado/WASD y acceso directo por toque/lista.
- Introducción, menú y OST Web Audio originales; sonido opcional y pausa en segundo plano.
- Rutas de afiliación, citas/teleconsulta, medicamentos, incapacidades, vacunas,
  PQRS, seguros y prevención con enlaces a fuentes oficiales.
- Bitácora local sin cuenta y privada en D1 con cuenta. Estados declarados por el
  visitante, no estados oficiales de EPS. Actualización con control de versión.
- Calendario ICS y exportación JSON, borradores PQRS descargados solo en dispositivo.
- Comparador multicriterio transparente usando valoraciones confirmadas por el
  visitante; no hay ranking clínico ni tarifas inventadas.
- Simulador aritmético de salud/pensión sobre IBC declarado, con límites visibles.
- Registro y acceso por contraseña, aislamiento por usuario, borrado en cascada,
  acceso ADMIN JK y presencia compartida opcional con polling cada 5 segundos.
- Público: alias, avatar, coordenadas del mundo virtual. Privado: cuenta/contacto,
  gestiones. Sin chat abierto, geolocalización física ni datos clínicos.
- Sin conexión: mapa/guías/herramientas/bitácora local tras la primera carga online.
  No se hacen colas de escritura de cuenta offline ni se afirman envíos exitosos.

## Cuentas y menores

Una vinculación por almacenamiento de navegador, verificada también por servidor.
No es una identidad de hardware: borrar datos/reinstalar no puede impedirse sin
verificación adicional. Una cuenta puede entrar en otros navegadores/dispositivos.
El registro requiere autorización del titular adulto o del acudiente. No valida
identidad del acudiente: biometría/Registraduría quedan fuera de esta versión.
No se recopila edad exacta. No hay correo verificado ni recuperación de contraseña
por email todavía. La sesión se conserva en memoria del documento; recargar exige
iniciar sesión otra vez. Contraseñas PBKDF2 con sal, tokens solo hash en D1.

## Integraciones pendientes

NEXO identificado como proyecto sobre Escala: https://crm.escala.com/login y
https://training.escalapages.com/proyectonexo_hub. Para sincronizar se requiere:
contrato/documentación de API o esquema CSV anonimizado, permisos del responsable,
campos a sincronizar, identificador externo, reglas de duplicados y revocación.
Nunca importar producción por scraping ni guardar credenciales en el frontend.
Crear adaptador servidor idempotente y auditoría antes de activar sincronización.

ADRES/Sisbén/REPS: consultas externas oficiales, no automatización de portales
privados ni evasión de CAPTCHA. Citas/dispensación/historia clínica requieren APIs
habilitadas y acuerdos con prestadores. No hay stock ni reservas simuladas.

Brújula: orientador determinista local. IA generativa requiere proveedor/modelo,
contenidos revisados, gestión de consentimiento, límites y trazabilidad; no se
anuncia un modelo activo. Telemedicina: preparación y canal oficial; no consulta
clínica, diagnóstico, segunda opinión o videollamada integrada. Donaciones: sin
recaudo. nexSalud/VitaEPS/ModSyncCol: ideas, no aseguradores acreditados.

Pendientes solicitados por propietario: WhatsApp/correo y política formal. El aviso
de registro describe los datos guardados. Antes de ampliar a historia clínica o
integraciones se debe definir responsable, finalidades y canal de derechos.

## Ejecutar y publicar

`npm run dev` desde la raíz. Abrir `/pages/sura/`.
`node scripts/build-lbds.mjs`: paquete independiente `dist/lbds` para Cloudflare
Pages, build command `node scripts/build-lbds.mjs`, rama de producción `main`.
API en Site existente `appgprj_6afaacd174788191809f7822eb5adaf6` y migración
`0003_lbds_ciudad.sql`, sin reemplazar DB/BUCKET ni citas PACA.
Pruebas: `npm --prefix projects/services-api test`, `node scripts/qa-lbds.cjs`.
QA usa Worker local y SQLite sintético; no crea usuarios en producción.

## Aventura a pantalla completa

El mapa ocupa toda la pantalla, con cámara, colisiones y A* para recorridos por
clic. Entrar en una puerta cambia a un interior de 640×480 con mostrador y
personaje propio. Hablar con el encargado abre el servicio correspondiente.
WASD/flechas, E/Enter y palanca táctil con zona muerta; atlas, menú, bitácora
y misiones accesibles también mediante botones. Los diez sellos solo reconocen
exploración, no salud ni cumplimiento de tratamientos. Ningún trámite queda
bloqueado por progreso de juego. El atlas ofrece servicios directos.

Arte, sprites, interiores, emblema y música son originales. La referencia es la
exploración cenital y los menús de aventuras de 16 bits; no se distribuyen ROM,
sprites, pistas de audio ni marcas de Nintendo. Música adaptada a interiores,
efectos opcionales y pausa al ocultar la página. La presencia pública se oculta
automáticamente dentro de un edificio; solo representa el mapa exterior.

## Navegación y presentación

La ciudad mide 1440 × 1080 unidades: 50 % más por eje, manteniendo el tamaño de
los edificios para separar fachadas y caminos. Los diez accesos se verifican con
A*. La cámara inicial es más amplia; +/−, rueda y pellizco permiten ajustar el zoom
entre 60 % y 165 %, con reinicio a 100 % y preferencia local. Las coordenadas
de presencia se convierten al protocolo original de 960 × 720 al enviar/recibir,
sin migrar datos ni cambiar la API de cuentas existente.

La cabecera compacta reúne perfil, libro de misiones desplegable, bitácora, atlas,
menú, instrucciones, urgencias y sonido. Las misiones de exploración/rutas
pendientes aparecen en dorado en el minimapa. No indican disponibilidad clínica.
La interacción usa E también en el botón táctil. Las fachadas tienen escaparates,
letreros montados y emblemas; nueve apariencias de aldeanos combinan siluetas,
peinados, tonos de piel y vestuario. El título del menú usa tipografía editorial.

`node scripts/qa-lbds-interface.cjs` comprueba cabecera, misiones, zoom, pellizco,
entrada por clic, marcadores, instrucciones y vistas vertical/horizontal; usa el
servidor de `npm run dev` en 4173, o `LBDS_QA_URL` para otro destino.
