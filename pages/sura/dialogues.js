import {buildings} from './data.js';
import {doorOf} from './navigation.js';

// Short conversations. Demonstration replies never query or infer clinical records.
export const conversations={
 town:{hello:'Bienvenido a Vacatá. ¿Qué te gustaría conocer?',options:[{label:'Preguntarle por la ciudad',text:'Vamos a conocer el barrio a tu ritmo.'},{label:'Preguntarle por mis misiones',text:'Revisemos qué aventuras tienes pendientes.'}]},
 pharmacy:{hello:'Hola, ¿qué necesitas?',options:[{label:'Preguntarle por mis medicamentos pendientes',text:'No tengo ningún medicamento pendiente para ti.',demo:true}]},
 insurance:{hello:'Hola. Hoy tengo la agenda llena; dime, ¿qué necesitas?',options:[{label:'Preguntarle por los seguros',text:'Ahora estoy ocupada'}]},
 university:{hello:'Conversemos sobre la historia reciente de Colombia.',options:[{label:'Conocer la historia de Colombia',text:'Hay muchas voces y procesos que vale la pena comprender.'}]},
 clinic:{hello:'Hola, soy Sol. Te escucho.',options:[{label:'Preguntarle por las citas',text:'Todavía no puedo consultar tus citas.'},{label:'Preguntarle por una teleconsulta',text:'Por ahora no hay especialistas disponibles.'}]},
 library:{hello:'Tengo historias de Rafael Pombo para compartir contigo.',options:[{label:'Escuchar un cuento',text:'Elige una historia y conversemos mientras la contamos.'}]},
 gym:{hello:'Revisemos tu rutina, un paso a la vez.',options:[{label:'Revisar mi hábito',text:'Busquemos un ajuste pequeño y manejable.'}]},
 park:{hello:'¿Te apetece un BonIce?',options:[{label:'Elegir mis sabores',text:'Tenemos Sandía, Guanábana y Mango Biche.'}]},
 bank:{hello:'Hola, ¿quieres saber cómo ayudar?',options:[{label:'Preguntarle por las donaciones',text:'Puedes apoyar a Vacatá por Nequi o llave Bre-B. Verifica el destinatario antes de confirmar en tu banco.'}]}
};

export function createResidents(){
 const at=(id,dx,dy)=>{const d=doorOf(buildings.find(b=>b.id===id));return {x:d.x+dx,y:d.y+dy};};
 return [
  {id:'alma-walk',alias:'Alma',look:0,palette:0,...at('town',-95,86),hello:'Estoy tomando un poco de aire.',question:'Preguntarle por la ciudad',response:'La Alcaldía está al norte de la plaza. Desde allí te muestro los rincones del barrio y revisamos tus misiones. A mí me gusta empezar cada paseo por la Biblioteca.',followups:[{label:'¿Tienes un lugar favorito?',text:'La orilla del río al caer la tarde. A veces pasan aves muy cerca del puente. Conviene detenerse un momento y mirar.'},{label:'¿Hay algo para hacer por aquí?',text:'Miel busca a su amiga Luna. También he visto monedas brillando junto a los caminos. Las pequeñas vueltas suelen traer sorpresas.'}]},
  {id:'leo-garden',alias:'Leo',look:3,palette:4,...at('gym',56,39),hello:'Estoy cuidando este jardín.',question:'Preguntarle por el jardín',response:'Un poco de paciencia y agua les sienta bien. Esta es mi pausa favorita del día.'},
  {id:'sara-plaza',alias:'Sara',look:8,palette:4,...at('park',-30,42),place:'park'},
  {id:'ines',alias:'Inés',look:7,palette:2,...at('library',100,50),hello:'Qué tranquila está la tarde.',question:'Saludarla',response:'¡Hola! Voy camino a la Biblioteca. Hay días para leer muchas páginas y otros para quedarse con una sola idea. Hoy llevo ganas de escuchar a Ariel.',followups:[{label:'¿Qué te gusta leer?',text:'Las historias con personajes que cambian de opinión. Me recuerdan que conocer a alguien lleva más de una conversación.'},{label:'¿Me recomiendas una lectura?',text:'Prueba El principito si quieres una pausa breve; en las estanterías hay un resumen por páginas. Después puedes contarme qué pregunta te dejó.'}]},
  {id:'samuel',alias:'Samuel',look:1,palette:1,...at('clinic',-100,44),hello:'Estoy esperando a un amigo.',question:'Preguntarle por el barrio',response:'Me gusta pasar por la plaza antes de volver a casa. Siempre hay alguien para saludar. A veces una conversación corta termina siendo lo mejor del paseo.',followups:[{label:'¿A quién estás esperando?',text:'A un amigo que siempre dice «ya voy». Mientras llega, prefiero disfrutar del barrio. Sara suele tener algo refrescante que ofrecer.'},{label:'¿Qué hay de nuevo?',text:'Un perrito está buscando compañía para encontrar a una gatita. Si te acercas con calma, puede que quiera seguirte.'}]},
  {id:'eva',alias:'Eva',look:2,palette:3,...at('insurance',-100,52),hello:'Estoy conociendo la ciudad.',question:'Saludarla',response:'¡Qué gusto! Estoy buscando un rincón para leer un rato. La ciudad se ve distinta cuando dejas de correr de un lado a otro.',followups:[{label:'¿Qué te llamó la atención?',text:'Las casas tienen detalles distintos. Me gusta adivinar qué habrá dentro antes de entrar, aunque la Biblioteca ya me ganó.'},{label:'¿Vienes de paseo?',text:'Sí. Hoy mi plan es sencillo: conocer tres edificios y saludar a alguien. Tener una misión pequeña hace más fácil empezar.'}]},
  {id:'marcos',alias:'Marcos',look:5,palette:0,...at('bank',90,24),hello:'Hoy salí a caminar.',question:'Preguntarle por su paseo',response:'Doy una vuelta por el río y regreso. En el puente se oye distinto el viento; uno termina caminando un poco más despacio.',followups:[{label:'¿Siempre haces el mismo recorrido?',text:'Casi siempre, pero cambio un pequeño desvío. Así descubro flores, un gato al sol o un vecino que no había saludado.'},{label:'¿Has visto alguna moneda?',text:'Vi algo dorado al sur, cerca del camino que pasa junto a Donaciones. Puede ser una buena excusa para dar otra vuelta.'}]}
 ].filter(n=>n.id!=='leo-garden');
}
