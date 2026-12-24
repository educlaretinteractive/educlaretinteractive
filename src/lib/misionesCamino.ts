import type { EjercicioExtendido, SeccionExtendida } from "./contenidoExtendido";

type Mision = readonly [nombre:string, situacion:string, pregunta:string, correcta:string, error1:string, error2:string, espanol:string, ingles:string, pista:string];
const misiones: readonly Mision[] = [
 ["Conoce a alguien nuevo","You're new at school. A classmate smiles and says, “Hi! I'm Sam.”","¿Cómo te presentas?","Hi, I'm Alex.","I'm fine yesterday.","Goodbye, Sam.","Mucho gusto.","Nice to meet you.","Hi y I'm sirven para saludar y presentarte."],
 ["Primer día de clase","A teacher asks where you are from. Your notebook is on your desk.","¿Qué respondes si eres de Colombia?","I'm from Colombia.","I'm Colombia from.","I'm at Colombia.","Este es mi cuaderno.","This is my notebook.","From indica el origen de una persona."],
 ["En la papelería","You need two blue pencils. The cashier shows you one red pencil.","¿Cómo aclaras tu pedido?","Two blue pencils, please.","One red pencil, please.","Two blue pencil, please.","Gracias por tu ayuda.","Thank you for your help.","Después de two, pencil va en plural."],
 ["Buenos días, clase","The teacher asks if the students are ready. Everyone has their books.","¿Qué respuesta encaja?","Yes, we are.","Yes, we is.","Yes, we am.","Estamos listos.","We are ready.","We se combina con are."],
 ["Tu ficha de inscripción","You are filling in a school form. It asks for your name and age.","¿Qué pregunta pide tu edad?","How old are you?","How are you?","Where are you?","Tengo dieciséis años.","I am sixteen years old.","How old pregunta por la edad."],
 ["Pedido en la cafetería","The menu lists tea for $2 and juice for $3. You want tea.","¿Qué pides?","Tea, please.","Please, three juices.","A tea costs three dollars.","Quisiera una taza de té.","I'd like a cup of tea.","I'd like expresa un pedido cortés."],
 ["Prepara un almuerzo","There are three apples and some bread on the table.","¿Qué pregunta permite contar las manzanas?","How many apples are there?","How much apples are there?","How old are the apples?","Hay tres manzanas.","There are three apples.","How many se usa con sustantivos contables."],
 ["Un regalo para alguien","A shop assistant asks whether you need help. You just want to look around.","¿Qué dices?","I'm just looking, thanks.","I'm looking just you.","I need a refund.","¿Cuánto cuesta esto?","How much is this?","Just looking indica que estás mirando sin comprar todavía."],
 ["Personaliza tu pedido","A server offers a small or large sandwich. You want the large one.","¿Qué respuesta elegirías?","The large one, please.","The small one, please.","I don't want sandwich large.","¿Puedo pedir agua?","Can I order water?","One sustituye a sandwich para evitar repetirlo."],
 ["Compra para el picnic","You want an apple and a banana. Your friend asks what to buy.","¿Qué frase usa correctamente los artículos?","An apple and a banana.","A apple and an banana.","An apple and an banana.","Necesitamos una bolsa.","We need a bag.","An precede un sonido vocálico; a, uno consonántico."],
 ["Encuentra la biblioteca","The library is next to the bank. The bank is opposite the park.","¿Dónde está la biblioteca?","Next to the bank.","Opposite the bank.","Inside the park.","Gira a la izquierda.","Turn left.","Next to significa al lado de."],
 ["Viaje en bus","Your bus leaves at 8:10. You're at the stop at 8:00.","¿Cuánto falta?","Ten minutes.","Ten hours.","Twenty minutes.","La parada está aquí.","The bus stop is here.","10 minutos separan las ocho de las ocho y diez."],
 ["Ayuda en la ciudad","You're lost, and someone tells you the museum is a five-minute walk away.","¿Qué puedes preguntar para confirmar la distancia?","Is it far?","What time is your name?","How many museums?","¿Me puedes ayudar?","Can you help me?","Is it far? permite preguntar si queda lejos."],
 ["No pierdas el tren","Your ticket says Platform 4, departure at 10:30.","¿A qué andén vas?","Platform four.","Platform ten.","Platform thirty.","El tren sale a las diez y media.","The train leaves at half past ten.","Half past indica treinta minutos después de la hora."],
 ["Cruza con cuidado","A friend asks how to get to the station. Go straight and turn right at the first corner.","¿Cuál es la primera instrucción?","Go straight.","Turn left.","Stop at the station.","¿Dónde está la estación?","Where is the station?","Go straight significa sigue derecho."],
 ["Una mañana organizada","Mia gets up at six and walks to school on Mondays and Fridays.","¿Con qué frecuencia camina a la escuela?","Twice a week.","Every day.","Once a week.","Ella se levanta a las seis.","She gets up at six.","Twice a week significa dos veces por semana."],
 ["Organiza una salida","Your friend is free on Friday at four. On Saturday, they have a music lesson.","¿Cuándo puedes quedar?","On Friday at four.","On Saturday at four.","Every morning.","Nos vemos el viernes.","See you on Friday.","On se usa con días; at con horas."],
 ["La rutina de tus amigos","Leo plays tennis and Ana reads after class.","¿Qué oración describe a Leo?","He plays tennis.","He play tennis.","He playing tennis.","Ella lee después de clase.","She reads after class.","He y she requieren -s en presente simple."],
 ["Semana de estudio","The group has English on Tuesday and science on Thursday.","¿Cuándo tienen ciencias?","On Thursday.","On Tuesday.","Every day.","Estudio los martes.","I study on Tuesdays.","Thursday es jueves."],
 ["Un plan saludable","You go for a walk after school and bring a bottle of water.","¿Qué hábito describe la situación?","I walk after school.","I sleeps after school.","I walk before school.","Bebo agua todos los días.","I drink water every day.","Every day expresa un hábito."],
 ["Devuelve un producto","The store accepts returns with a receipt within 30 days.","¿Qué necesitas llevar?","The receipt.","A new warranty.","A second product.","Quisiera devolver esto.","I'd like to return this.","Receipt significa recibo de compra."],
 ["Una queja educada","The headphones don't work. The assistant offers to check them.","¿Qué petición es cortés?","Could you check these, please?","Fix these now!","You check please could.","Lo siento por el retraso.","I'm sorry for the delay.","Could you…? permite solicitar algo con cortesía."],
 ["Sigue tu pedido","The shop says your package has shipped but hasn't arrived yet.","¿Qué significa?","It is on its way.","It has been delivered.","It has been cancelled.","Mi pedido no ha llegado.","My order hasn't arrived.","Hasn't arrived yet indica que aún no ha llegado."],
 ["Encuentra tu talla","The jacket is too small. The shop has a larger size.","¿Qué pedirías?","Could I try a larger size?","Could I try a smaller size?","Could I size a larger try?","Me gustaría cambiarlo.","I'd like to exchange it.","Larger indica un tamaño mayor."],
 ["Resuelve la reclamación","The item arrived damaged. The seller agrees to replace it.","¿Qué solución ofreció?","A replacement.","A delivery fee.","A new complaint.","El producto llegó dañado.","The product arrived damaged.","Replacement es un reemplazo."],
 ["Compara opiniones","Nora prefers studying at home. Tom prefers studying with friends.","¿Qué expresa Nora?","I'd rather study at home.","I'd rather studying at home.","I'd rather study with friends.","Prefiero estudiar en casa.","I prefer studying at home.","Rather va seguido del verbo base."],
 ["Cuenta una experiencia","Last year, the school trip was rainy, although everyone enjoyed it.","¿Qué expresa el contraste?","Although it rained, we enjoyed it.","Because it rained, nobody enjoyed it.","It rained unless we enjoyed it.","Disfrutamos el viaje.","We enjoyed the trip.","Although introduce una concesión."],
 ["Elige una opción","The blue backpack costs less than the red one but is heavier.","¿Qué comparación es correcta?","The blue one is cheaper.","The red one is cheaper.","The blue one is lighter.","Este bolso es más pesado.","This bag is heavier.","Cheaper significa más barato."],
 ["Defiende tu propuesta","The school considers planting trees because they provide shade.","¿Qué argumento apoya la idea?","Trees provide shade.","Trees remove all the shade.","Trees never grow.","Estoy de acuerdo con la propuesta.","I agree with the proposal.","Because conecta una afirmación con su razón."],
 ["Haz una recomendación","The first option is affordable, whereas the second is more durable.","¿Qué ventaja tiene la segunda?","It lasts longer.","It costs less.","It is smaller.","La segunda opción dura más.","The second option lasts longer.","Whereas contrasta dos características."],
 ["Plan alternativo","If it rains tomorrow, the club will meet indoors.","¿Qué pasa si llueve?","The club meets indoors.","The club meets outside.","The club cancels the meeting.","Si llueve, nos quedaremos dentro.","If it rains, we'll stay indoors.","La condición real usa presente después de if."],
 ["Convence al equipo","Your friend doubts a plan. You want to encourage them politely.","¿Qué frase invita a intentarlo?","Why not give it a try?","You must agree now.","You're wrong about everything.","¿Podríamos probar otra idea?","Could we try another idea?","Why not introduce una sugerencia."],
 ["Evita malentendidos","A sign says the library is closed, but the bookstore is open.","¿Dónde se pueden comprar libros?","At the bookstore.","At the library.","At the closed library.","La biblioteca está cerrada.","The library is closed.","Library es biblioteca, bookstore es librería."],
 ["Da retroalimentación","A report is well researched but needs a shorter introduction.","¿Qué comentario es útil y específico?","Try shortening the introduction.","It's terrible.","Don't write anything.","La introducción podría ser más corta.","The introduction could be shorter.","Could suaviza una sugerencia."],
 ["Llega a un acuerdo","The group accepts a two-day extension provided everyone submits an outline today.","¿Qué condición deben cumplir?","Submit an outline today.","Submit the final essay today.","Skip the outline.","Tenemos que llegar a un acuerdo.","We need to reach an agreement.","Provided introduce una condición."],
 ["Entiende la expresión","After an easy exam, Ava says, “It was a piece of cake!”","¿Qué quiere decir?","It was easy.","It was delicious.","It was expensive.","El examen fue fácil.","The exam was easy.","A piece of cake es una expresión idiomática."],
 ["Lee entre líneas","After missing the bus again, Tom says, “Well, that was perfect timing.”","¿Qué expresa Tom?","Frustration through irony.","Genuine praise.","A request for directions.","El autobús llegó tarde.","The bus arrived late.","El contexto contradice el elogio literal."],
 ["Elige el matiz","An editor calls a proposal 'viable' but says it needs more evidence.","¿Qué implica viable?","It could work.","It cannot work.","It has already succeeded.","La propuesta necesita más evidencia.","The proposal needs more evidence.","Viable expresa posibilidad, no certeza."],
 ["Presenta una crítica formal","A reviewer finds the argument persuasive but the conclusion too broad.","¿Qué sugerencia mantiene el tono formal?","The conclusion could be more specific.","The ending is totally awful.","Just fix it.","El argumento es convincente.","The argument is persuasive.","Could be ofrece una crítica moderada."],
 ["Supera un imprevisto","A project faces a setback, but the team adapts and produces a revised plan.","¿Qué muestra el equipo?","Resilience.","Indifference.","Confusion.","El equipo se adaptó al cambio.","The team adapted to the change.","Resilience implica recuperarse ante un obstáculo."],
];
export function misionDeUnidad(etapa:number,numero:number) {
  return misiones[(etapa-1)*5+Math.floor((numero-1)/10)];
}
export function tituloMision(etapa:number,numero:number) {
  return numero%10===0 ? misionDeUnidad(etapa,numero)?.[0] : undefined;
}
export function enriquecerIntento(seccion:SeccionExtendida, ejercicios:EjercicioExtendido[], _semilla:number, prng:()=>number):EjercicioExtendido[] {
  const m=misionDeUnidad(seccion.etapaNumero,seccion.numero);
  if(!m)return ejercicios;
  const [nombre,situacion,pregunta,correcta,error1,error2,espanol,ingles,pista]=m;
  const jefe=seccion.numero%10===0;
  const disponibles=ejercicios.map((e,i)=>({e,i})).filter(({e})=>e.formato==="significado"||e.formato==="leer_contexto");
  const copia=[...ejercicios];
  const poner=(pos:number|undefined, item:Omit<EjercicioExtendido,"id"|"contexto"|"saltable">)=>{
    if(pos!==undefined)copia[pos]={...item,id:ejercicios[pos].id,contexto:nombre,saltable:item.tipo==="escuchar"||item.tipo==="hablar"};
  };
  // La misma situación puede practicarse como lectura, producción o comprensión oral.
  if(jefe || (seccion.numero%5===0)){
    poner(disponibles.shift()?.i,{tipo:"opcion_multiple",formato:"leer_contexto",idiomaOpciones:"en",enunciado:situacion+"\n\n"+pregunta,opciones:[correcta,error1,error2],respuestaCorrecta:correcta,explicacion:pista});
  }
  if(jefe){
    poner(disponibles.shift()?.i,{tipo:"escribir",formato:"ordenar_traduccion",enunciado:espanol,fichas:ingles.split(" "),respuestaCorrecta:ingles,explicacion:ingles});
    poner(disponibles.shift()?.i,{tipo:"escuchar",formato:"dictado",enunciado:"Escucha la frase de la misión y escríbela.",audioTexto:ingles,respuestaCorrecta:ingles,explicacion:pista});
  }else{
    const v=seccion.vocabulario.filter(x=>x.ingles.includes(" "))[Math.floor(prng()*seccion.vocabulario.filter(x=>x.ingles.includes(" ")).length)];
    if(v && disponibles.length){
      const palabras=v.ingles.split(" ");
      if(palabras.length>=2 && prng()<.5){
        poner(disponibles.shift()?.i,{tipo:"escribir",formato:"ordenar_traduccion",enunciado:v.espanol,fichas:[...palabras].reverse(),respuestaCorrecta:v.ingles,explicacion:v.ejemplo});
      }else{
        poner(disponibles.shift()?.i,{tipo:"escuchar",formato:"dictado",enunciado:"Escucha y reconstruye la expresión.",audioTexto:v.ingles,respuestaCorrecta:v.ingles,explicacion:v.espanol});
      }
    }
  }
  // Alternar el modo de algunos ejercicios sin repetir la misma combinación fija.
  if(!jefe)for(const {e,i} of disponibles){
    const v=seccion.vocabulario.find(x=>x.espanol===e.respuestaCorrecta);
    if(v && prng()<.35)poner(i,{tipo:"escribir",formato:"traduccion",enunciado:"Escribe en inglés: "+v.espanol,respuestaCorrecta:v.ingles,explicacion:v.ejemplo});
  }
  // Las fichas se mezclan de forma reproducible.
  return copia.map((e,i)=>e!==ejercicios[i]&&e.fichas?{...e,fichas:e.fichas.map(x=>({x,r:prng()})).sort((a,b)=>a.r-b.r).map(x=>x.x)}:e);
}
