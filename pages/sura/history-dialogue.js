// Original conversation for Elena in Vacatá. Sources are primary institutional
// references. The 2026 chapter is a reflection, not an account of breaking news.
export const colombiaChapters = [
  {
    id: 'local-democracy',
    title: '1986–1990 · Decidir más cerca',
    paragraphs: [
      'Elena despliega un mapa de Colombia. «Empecemos en 1986. Una reforma abrió el camino a la elección popular de alcaldes, que se realizó por primera vez en 1988. Era un cambio importante: las comunidades podían escoger directamente a quien dirigía su municipio».',
      '«La apertura democrática convivió con graves violencias y con un conflicto armado que venía de antes. No fue una historia de avances en línea recta. Mirar lo local ayuda a entender algo: una decisión nacional se vive de maneras distintas en una ciudad, una vereda o un territorio apartado».'
    ],
    question: 'Elena señala tu municipio imaginario. «¿Qué te gustaría entender primero?»',
    choices: [
      { label: 'Cómo se toman las decisiones locales', reply: '«Podemos empezar por la alcaldía y el concejo: tienen responsabilidades diferentes. Saber quién decide cada asunto ayuda a formular una solicitud y a pedir cuentas sin esperar que una sola persona lo resuelva todo».' },
      { label: 'Cómo cambia la vida según el territorio', reply: '«Miremos distancias, caminos y servicios. La misma medida puede encontrar condiciones muy distintas en cada lugar. Escuchar a sus habitantes permite ver lo que un mapa general deja fuera».' }
    ],
    sources: [
      { label: 'Registraduría Nacional · información electoral', url: 'https://www.registraduria.gov.co/' },
      { label: 'Constitución de 1991 · organización territorial', url: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=4125' }
    ]
  },
  {
    id: 'constitution-1991',
    title: '1991 · Un nuevo marco común',
    paragraphs: [
      'Elena abre un libro con muchas cintas de colores. «La Constitución de 1991 definió a Colombia como un Estado social de derecho. Reconoció la diversidad étnica y cultural, amplió herramientas de participación y dio un lugar central a los derechos fundamentales. No todas las personas llegaron a este momento con las mismas experiencias o expectativas».',
      '«La tutela permitió pedir protección judicial de derechos fundamentales bajo sus condiciones legales. También se fortaleció un modelo de organización descentralizada. Pero escribir una garantía y hacerla efectiva son tareas diferentes: se necesitan instituciones, recursos, conocimiento de los derechos y posibilidades reales de acceder a ellos».'
    ],
    question: '«Si este libro fuera una puerta, ¿por dónde entrarías?»',
    choices: [
      { label: 'Por los derechos de las personas', reply: '«Empezaríamos por una situación concreta: qué derecho está en juego, qué respuesta se necesita y cuál es la vía adecuada. Conocer una herramienta no significa que todas las solicitudes se resuelvan del mismo modo».' },
      { label: 'Por la diversidad del país', reply: '«Entonces escucharíamos voces de distintas comunidades y regiones. Reconocer la diversidad implica respetar diferencias y examinar quién puede participar de verdad en las decisiones que le afectan».' }
    ],
    sources: [
      { label: 'Constitución Política · derechos, participación y territorio', url: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=4125' }
    ]
  },
  {
    id: 'victims-memory',
    title: '1990–2011 · Las personas y la memoria',
    paragraphs: [
      'Elena coloca pequeñas casas sobre el mapa. «Durante estas décadas, el conflicto armado dejó desplazamientos, pérdidas y rupturas en muchas comunidades. Hubo responsabilidades de distintos actores, que deben establecerse con pruebas y sin atribuir culpas colectivas. Las experiencias de las víctimas tampoco son todas iguales».',
      '«La Ley de Víctimas y Restitución de Tierras de 2011 estableció medidas de atención, asistencia y reparación. La memoria permite escuchar lo ocurrido desde las personas y los territorios. Escuchar no obliga a una víctima a contar su historia ni a perdonar: su dignidad, su seguridad y su decisión importan».'
    ],
    question: '«¿Qué parte de este mapa cuidarías al escuchar una historia?»',
    choices: [
      { label: 'La voz y los límites de quien la cuenta', reply: '«Podemos preguntar si desea hablar, escuchar sin exigir detalles y respetar un silencio. Una persona es mucho más que el daño que sufrió. Acompañar también significa reconocer su autonomía».' },
      { label: 'Las distintas fuentes y experiencias', reply: '«Podemos comparar testimonios, documentos y decisiones judiciales, distinguiendo qué demuestra cada fuente. Las diferencias no deben borrarse ni usarse para negar hechos que han sido establecidos».' }
    ],
    sources: [
      { label: 'Ley 1448 de 2011 · víctimas y restitución de tierras', url: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=43043' },
      { label: 'Comisión de la Verdad · Hay futuro si hay verdad', url: 'https://www.comisiondelaverdad.co/hay-futuro-si-hay-verdad' }
    ]
  },
  {
    id: 'agreement-2016',
    title: '2016 · Un acuerdo, muchas tareas',
    paragraphs: [
      'Elena une dos partes del mapa con un puente. «En 2016, el Gobierno nacional y las FARC-EP suscribieron un acuerdo final de paz. Incluyó compromisos sobre el campo, la participación política, el fin del conflicto con esa organización, las drogas ilícitas, las víctimas y la implementación. No fue un acuerdo con todos los grupos armados».',
      '«El acuerdo contempló un sistema con mecanismos de verdad, justicia, reparación y no repetición, entre ellos la JEP, la Comisión de la Verdad y la búsqueda de personas dadas por desaparecidas. Firmar un texto no completa sus compromisos. Para valorar su cumplimiento hay que distinguir lo acordado, lo realizado y los obstáculos, usando información fechada y contrastable».'
    ],
    question: '«Al estudiar un acuerdo tan amplio, ¿qué te ayudaría más?»',
    choices: [
      { label: 'Leer un compromiso concreto', reply: '«Elegiríamos un punto y preguntaríamos: ¿qué se prometió?, ¿a quién corresponde?, ¿cómo se puede comprobar el avance? Así podemos conversar sobre hechos específicos en vez de reducir todo a una sola etiqueta».' },
      { label: 'Escuchar a las comunidades', reply: '«Buscaríamos experiencias de distintas regiones, incluidas las de las víctimas. Un informe y una experiencia local aportan cosas diferentes; ponerlos en diálogo ayuda a comprender resultados y pendientes sin generalizar».' }
    ],
    sources: [
      { label: 'JEP · Acuerdo Final de 2016', url: 'https://www.jep.gov.co/Normativa/Paginas/Acuerdo-Final.aspx' },
      { label: 'Comisión de la Verdad · Informe Final', url: 'https://www.comisiondelaverdad.co/hay-futuro-si-hay-verdad' }
    ]
  },
  {
    id: 'health-equality',
    title: '1993–2015 · La salud en la vida diaria',
    paragraphs: [
      'Elena acerca una farmacia y un centro de salud al río del mapa. «La Ley 100 de 1993 organizó el sistema de seguridad social integral. Más adelante, la Ley Estatutaria 1751 de 2015 reconoció y reguló la salud como un derecho fundamental autónomo. Son momentos distintos de una historia en la que también han intervenido pacientes, trabajadores, comunidades, instituciones y jueces».',
      '«Una norma no describe por sí sola lo que vive cada persona. Para entender el acceso hay que mirar distancias, transporte, disponibilidad de personal, trámites y condiciones económicas. Tener afiliación y recibir atención oportuna no son exactamente lo mismo. Comparar territorios exige datos del mismo periodo y escuchar las barreras concretas, sin suponer que toda región enfrenta las mismas».'
    ],
    question: '«¿Con qué pregunta mirarías el acceso a la salud?»',
    choices: [
      { label: 'Qué pasos necesita recorrer una persona', reply: '«Podemos dibujar su recorrido: solicitar atención, desplazarse, recibir una respuesta y continuar el cuidado. Identificar dónde aparece una barrera ayuda a describir el problema con precisión, sin convertir a la persona en culpable del trámite».' },
      { label: 'Qué muestran los datos y qué dejan fuera', reply: '«Revisaríamos fecha, territorio y qué mide cada indicador. Después escucharíamos experiencias. Un porcentaje nacional puede orientar, pero no cuenta por sí solo si alguien tuvo que viajar horas o pedir ayuda para acceder».' }
    ],
    sources: [
      { label: 'Ley 100 de 1993 · seguridad social integral', url: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=5248' },
      { label: 'Ley 1751 de 2015 · derecho fundamental a la salud', url: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=60733' }
    ]
  },
  {
    id: 'participation-2026',
    title: 'Hacia 2026 · Una página abierta',
    paragraphs: [
      'Elena deja la última página sin dibujo. «La historia continúa. Llegar a 2026 no significa que todos los problemas estén resueltos ni permite adivinar lo que acaba de ocurrir. Para hablar de un hecho reciente, necesitamos una fuente identificable, su fecha y otras referencias que permitan contrastarlo. Este recorrido ofrece contexto, no noticias en tiempo real».',
      '«La participación puede pasar por votar, reunirse, hacer una petición, ejercer veeduría o conversar sobre un problema común. También requiere escuchar desacuerdos y reconocer límites: no todo depende de una decisión individual. Las desigualdades de tiempo, recursos, conectividad o acceso a información pueden facilitar o dificultar que una voz sea escuchada».'
    ],
    question: '«Antes de cerrar el mapa, ¿qué herramienta te llevarías?»',
    choices: [
      { label: 'Una forma de comprobar información', reply: '«Mira quién publica, cuándo, con qué evidencia y sobre qué territorio. Separa el dato de la opinión y busca el documento original cuando sea posible. Si falta información, podemos dejar una pregunta abierta».' },
      { label: 'Una forma de escuchar y preguntar', reply: '«Podemos empezar por una pregunta concreta, dejar espacio a otras experiencias y averiguar qué institución tiene la responsabilidad. No hace falta estar de acuerdo en todo para tratar a los demás con respeto».' }
    ],
    sources: [
      { label: 'Constitución Política · participación y control ciudadano', url: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=4125' },
      { label: 'Registraduría Nacional · información electoral', url: 'https://www.registraduria.gov.co/' }
    ]
  }
];
