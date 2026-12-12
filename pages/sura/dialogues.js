import {buildings} from './data.js';
import {doorOf} from './navigation.js';

// Short conversations. Demonstration replies never query or infer clinical records.
export const conversations={
 town:{hello:'Hola, ¿en qué te puedo orientar?',options:[
  {label:'Preguntarle por mi afiliación',text:'Puedes consultar tu EPS en ADRES. Todavía no puedo consultar tu afiliación desde aquí.',link:['Consultar en ADRES','https://www.adres.gov.co/consulte-su-eps']},
  {label:'Preguntarle cómo organizar un trámite',text:'En tu bitácora puedes guardar una guía y anotar tus avances.',page:'journal',action:'Abrir mi bitácora'}]},
 pharmacy:{hello:'Hola, ¿qué necesitas?',options:[{label:'Preguntarle por mis medicamentos pendientes',text:'No tengo ningún medicamento pendiente para ti.',demo:true}]},
 insurance:{hello:'Hola, soy Luz. ¿Qué te gustaría saber?',options:[
  {label:'Preguntarle por los seguros de salud',text:'Podemos revisar qué cubre cada opción y sus condiciones antes de elegir.',page:'coverage',action:'Ver coberturas'},
  {label:'Preguntarle cómo comparar opciones',text:'Puedes comparar las opciones que ya verificaste para tu municipio.',page:'compare',action:'Comparar opciones'}]},
 university:{hello:'Hola, ¿tienes alguna duda sobre tus derechos?',options:[{label:'Preguntarle qué hacer si no me responden',text:'Conserva tus fechas y radicados. Puedes preparar una PQRS y enviarla por el canal oficial.',page:'pqrs',action:'Preparar un borrador'}]},
 clinic:{hello:'Hola, ¿en qué puedo ayudarte?',options:[{label:'Preguntarle por mis citas',text:'Todavía no puedo consultar tus citas. Revisa la agenda directamente con tu EPS o IPS.'},{label:'Preguntarle por una teleconsulta',text:'La cita se solicita con tu prestador. Puedo mostrarte cómo prepararte.',page:'telemedicine',action:'Ver preparación'}]},
 library:{hello:'Bienvenido. ¿Qué información buscas?',options:[{label:'Preguntarle dónde consultar información oficial',text:'Aquí tienes los portales de salud y trámites de Colombia.',page:'sources',action:'Ver portales oficiales'}]},
 gym:{hello:'Hola, ¿cómo va tu día?',options:[{label:'Pedirle una idea para cuidarme',text:'Empieza por una meta pequeña que puedas mantener, respetando las indicaciones de tu equipo de salud.'}]},
 park:{hello:'Qué gusto verte por la plaza.',options:[{label:'Preguntarle cómo encontrar a otros visitantes',text:'Con una cuenta puedes compartir tu alias y avatar. Tú eliges cuándo estar visible.',page:'presence',action:'Mi presencia'}]},
 bank:{hello:'Hola, ¿quieres saber cómo ayudar?',options:[{label:'Preguntarle por las donaciones',text:'Todavía no recibimos donaciones aquí. Antes de donar, verifica la entidad y sus canales oficiales.'}]}
};

export function createResidents(){
 const at=(id,dx,dy)=>{const d=doorOf(buildings.find(b=>b.id===id));return {x:d.x+dx,y:d.y+dy};};
 return [
  {id:'alma-walk',alias:'Alma',look:0,palette:0,...at('town',-95,86),hello:'Estoy tomando un poco de aire.',question:'Preguntarle por la ciudad',response:'La Alcaldía está al norte de la plaza. Allí te puedo orientar sobre trámites.'},
  {id:'leo-garden',alias:'Leo',look:3,palette:4,...at('gym',56,39),hello:'Estoy cuidando este jardín.',question:'Preguntarle por las flores',response:'Un poco de paciencia y agua les sienta bien. Esta es mi pausa favorita del día.'},
  {id:'sara-plaza',alias:'Sara',look:8,palette:4,...at('park',-30,42),place:'park'},
  {id:'ines',alias:'Inés',look:7,palette:2,...at('library',100,50),hello:'Qué tranquila está la tarde.',question:'Saludarla',response:'¡Hola! Voy camino a la biblioteca. Nos vemos por la ciudad.'},
  {id:'samuel',alias:'Samuel',look:1,palette:1,...at('clinic',-100,44),hello:'Estoy esperando a un amigo.',question:'Preguntarle por el barrio',response:'Me gusta pasar por la plaza antes de volver a casa. Siempre hay alguien para saludar.'},
  {id:'eva',alias:'Eva',look:2,palette:3,...at('insurance',-100,52),hello:'Estoy conociendo la ciudad.',question:'Saludarla',response:'¡Qué gusto! Estoy buscando un rincón para leer un rato.'},
  {id:'marcos',alias:'Marcos',look:5,palette:0,...at('bank',90,24),hello:'Hoy salí a caminar.',question:'Preguntarle por su paseo',response:'Doy una vuelta por el río y regreso. El puente tiene una vista muy bonita.'}
 ];
}
