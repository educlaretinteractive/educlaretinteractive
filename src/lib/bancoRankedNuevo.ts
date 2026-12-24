import type { PreguntaRanked, RangoPreguntaRanked } from "./preguntasRanked";

// Situaciones cotidianas y académicas. Cada plantilla practica una estructura
// distinta con una frase completa; el vocabulario y las formas se revisan aquí.
const acciones = [
  ["read","reads","read","read","reading","the report"],
  ["write","writes","wrote","written","writing","the essay"],
  ["check","checks","checked","checked","checking","the schedule"],
  ["make","makes","made","made","making","a model"],
  ["bring","brings","brought","brought","bringing","the supplies"],
  ["find","finds","found","found","finding","the answer"],
  ["draw","draws","drew","drawn","drawing","a diagram"],
  ["choose","chooses","chose","chosen","choosing","a topic"],
  ["send","sends","sent","sent","sending","the email"],
  ["open","opens","opened","opened","opening","the window"],
  ["take","takes","took","taken","taking","a photo"],
  ["buy","buys","bought","bought","buying","a ticket"],
  ["prepare","prepares","prepared","prepared","preparing","the presentation"],
  ["learn","learns","learned","learned","learning","the song"],
  ["finish","finishes","finished","finished","finishing","the project"],
  ["clean","cleans","cleaned","cleaned","cleaning","the classroom"],
  ["print","prints","printed","printed","printing","the worksheet"],
  ["record","records","recorded","recorded","recording","the interview"],
  ["explain","explains","explained","explained","explaining","the rule"],
  ["solve","solves","solved","solved","solving","the puzzle"],
] as const;
const situaciones = [
  ["the library","the librarian","borrow books","quiet"],
  ["the museum","the guide","view exhibits","interesting"],
  ["the bakery","the baker","buy bread","busy"],
  ["the classroom","the teacher","study English","bright"],
  ["the garden","the gardener","plant flowers","peaceful"],
  ["the station","the attendant","catch a train","crowded"],
  ["the café","the barista","order a drink","small"],
  ["the market","the vendor","buy vegetables","lively"],
  ["the studio","the artist","paint pictures","spacious"],
  ["the workshop","the instructor","build models","noisy"],
  ["the cinema","the usher","watch a film","dark"],
  ["the gym","the coach","exercise","large"],
  ["the laboratory","the technician","conduct tests","modern"],
  ["the theater","the director","rehearse a play","impressive"],
  ["the gallery","the curator","admire paintings","elegant"],
  ["the bookshop","the bookseller","buy novels","cozy"],
  ["the pool","the lifeguard","practice swimming","warm"],
  ["the park","the ranger","explore trails","green"],
  ["the auditorium","the organizer","attend a talk","comfortable"],
  ["the school office","the secretary","request information","orderly"],
] as const;
type Opc = readonly [string,string,string,string];
export function construirBancoNuevo(rango:RangoPreguntaRanked):PreguntaRanked[]{
  const banco:PreguntaRanked[]=[];
  const nivel=({Bronce:1,Plata:2,Oro:3,Platino:4,Diamante:5} as const)[rango];
  function agregar(categoria:string,enunciado:string,opciones:Opc,explicacion:string){
    if(new Set(opciones).size!==4) throw new Error("Opciones repetidas: "+enunciado);
    const offset=banco.length%4;
    const o=[...opciones.slice(offset),...opciones.slice(0,offset)] as unknown as Opc;
    banco.push({id:"rk-v2-"+rango.toLowerCase()+"-"+(banco.length+1),rango,categoria,enunciado,opciones:o,respuesta:opciones[0],explicacion,dificultad:nivel});
  }
  acciones.forEach(([v,s,p,pp,ing,obj],i)=>{
    const [lugar,persona,actividad,adj]=situaciones[i];
    const a=agregar;
    if(rango==="Bronce"){
      a("Presente simple", "Every Monday, she ___ "+obj+".",[s,v,ing,"will "+v],"Con she en una rutina se usa la tercera persona: "+s+".");
      a("Pasado simple","Yesterday, we ___ "+obj+".",[p,s,ing,"will "+v],"Yesterday indica pasado simple: "+p+".");
      a("Presente continuo","Look! They ___ "+obj+" right now.",["are "+ing,"is "+ing,"are "+v,v],"They are + verbo en -ing expresa una acción en curso.");
      a("Negación","He ___ "+obj+" on weekdays. (Elige la negación correcta.)",["doesn't "+v,"don't "+v,"doesn't "+s,"not "+v],"Doesn't va seguido del verbo base.");
      a("Futuro","I will ___ "+obj+" tomorrow.",[v,s,ing,"to "+v],"Después de will va el verbo base.");
      a("Pregunta","___ she "+v+" "+obj+" every week?",["Does","Do","Is","Are"],"Does introduce preguntas de rutina con she.");
      a("Vocabulario","Who typically works at "+lugar+"?",[persona,situaciones[(i+7)%20][1],situaciones[(i+11)%20][1],situaciones[(i+13)%20][1]],"Una ocupación asociada a este lugar es "+persona+".");
      a("Artículos","It is "+adj+" inside "+lugar+". ___ place is open today.",["The","An","Many","These"],"The se usa para un lugar ya mencionado.");
      a("Preposiciones","We are waiting ___ "+lugar+". (en el lugar)",["at","from","of","to"],"At señala un lugar.");
      a("Peticiones","Could you ___ "+obj+", please?",[v,s,ing,"to "+v],"Could you + verbo base es una petición cortés.");
    }else if(rango==="Plata"){
      a("Presente perfecto","She has already ___ "+obj+".",[pp,s,ing,"to "+v],"Has + participio forma el presente perfecto.");
      a("Pasiva","The task of "+ing+" "+obj+" will ___ by the team.",["be completed","completed","be completing","been completed"],"Will be + participio forma la pasiva en futuro.");
      a("Infinitivo","We decided ___ "+obj+" before lunch.",["to "+v,ing,s,"to "+ing],"Decide va seguido del infinitivo con to.");
      a("Gerundio","He suggested ___ "+obj+" together.",[ing,"to "+v,s,"to "+ing],"Suggest admite el gerundio para proponer una acción.");
      a("Primer condicional","If they ___ "+obj+" today, we will have more time tomorrow.",[v,s,"will "+v,ing],"If + presente simple, will + verbo base.");
      a("Relativos","That's "+persona+" ___ helped us at "+lugar+".",["who","where","whose","when"],"Who se refiere a una persona que realiza la acción.");
      a("Obligación","Visitors ___ show their passes at "+lugar+". (Es obligatorio.)",["must","might","could","would"],"Must expresa obligación.");
      a("Propósito","We went to "+lugar+" ___ "+actividad+".",["to","for","so","because"],"To + verbo expresa propósito.");
      a("Comparativo","¿Cómo expresas que "+lugar+" es menos "+adj+" que otro sitio?",["less "+adj+" than","least "+adj+" than","as "+adj+" than","less "+adj+" as"],"Less + adjetivo + than indica inferioridad.");
      a("Duración","They have worked at "+lugar+" ___ three months.",["for","since","at","during of"],"For introduce una duración.");
    }else if(rango==="Oro"){
      a("Tercer condicional","If I had ___ "+obj+", we would have been ready.",[pp,s,ing,"to "+v],"If + had + participio expresa una condición pasada irreal.");
      a("Segundo condicional","If I had more time, I ___ "+obj+".",["would "+v,"will "+v,"would "+ing,"would to "+v],"Would + verbo base expresa el resultado hipotético.");
      a("Pasado perfecto","By the time the meeting began, she had already ___ "+obj+".",[pp,s,ing,"to "+v],"Had + participio sitúa una acción anterior a otra en el pasado.");
      a("Deducción pasada","He was abroad all week, so he ___ visited "+lugar+" yesterday.",["can't have","must have","should have","would rather"],"Can't have + participio expresa una deducción negativa.");
      a("Estilo indirecto","She said she ___ "+obj+" the following day. (Estilo indirecto de will.)",["would "+v,"will "+v,"would "+ing,"would to "+v],"Will normalmente pasa a would en estilo indirecto pasado.");
      a("Deseos","I wish I ___ "+obj+" yesterday.",["had "+pp,"have "+pp,"will "+v,"would "+ing],"Wish + pasado perfecto expresa arrepentimiento pasado.");
      a("Pasiva perfecta",obj.charAt(0).toUpperCase()+obj.slice(1)+(obj==="the supplies"?" have":" has")+" been ___ by our team. (Verbo: "+v+")",[pp,s,ing,"to "+v],"Has been + participio expresa una acción pasiva completada.");
      a("Concesión","___ "+lugar+" was crowded, we managed to "+actividad+".",["Although","Despite","Because of","In spite of"],"Although introduce una oración con sujeto y verbo.");
      a("Hábito pasado","We used ___ "+obj+" by hand.",["to "+v,ing,s,"to "+ing],"Used to + verbo base describe un hábito pasado.");
      a("Preferencia","I'd rather ___ "+obj+" myself.",[v,"to "+v,ing,s],"Would rather + verbo base expresa preferencia.");
    }else if(rango==="Platino"){
      a("Inversión negativa","Not until the deadline did they ___ "+obj+".",[v,s,ing,"to "+v],"Después de did se conserva el verbo base.");
      a("Condicional invertido","Had we ___ "+obj+" sooner, we would have avoided the delay.",[pp,s,ing,"to "+v],"Had + sujeto + participio reemplaza if en el tercer condicional.");
      a("Modal perfecto","We needn't have ___ "+obj+"; it was already ready.",[pp,s,ing,"to "+v],"Needn't have + participio expresa una acción pasada innecesaria.");
      a("Subjuntivo formal","The chair insisted that she ___ "+obj+" before the vote. (Subjuntivo formal)",[v,s,ing,"to "+v],"El subjuntivo mandativo formal usa la forma base.");
      a("Causativa","We had the assistant ___ "+obj+" for us.",[v,s,ing,"to "+v],"Have + persona + verbo base expresa encargo.");
      a("Conector formal","___ the crowds at "+lugar+", we were able to "+actividad+".",["Notwithstanding","Even though","Whereas","Provided that"],"Notwithstanding admite un grupo nominal y expresa concesión.");
      a("Participio inicial","Having ___ "+obj+", the team moved on to the next task.",[pp,s,ing,"to "+v],"Having + participio señala una acción anterior.");
      a("Preferencia pasada","I'd rather they had ___ "+obj+" before the meeting.",[pp,s,ing,"to "+v],"Would rather + sujeto + pasado perfecto expresa una preferencia pasada.");
      a("Énfasis","What we need to do is ___ "+obj+". (Infinitivo sin to)",[v,s,ing,"to "+ing],"La construcción enfática admite el infinitivo sin to.");
      a("Obligación pasada","The workers were supposed ___ "+obj+" by noon.",["to "+v,ing,s,"to "+ing],"Be supposed to + verbo base expresa expectativa u obligación.");
    }else{
      a("Inversión formal","Under no circumstances should you ___ "+obj+" without permission.",[v,s,ing,"to "+v],"Después de should va el verbo base incluso con inversión.");
      a("Condicional formal","Were we ___ "+obj+" tomorrow, the plan would change.",["to "+v,s,"to "+ing,"would "+v],"Were + sujeto + to + verbo base introduce una hipótesis formal.");
      a("Subordinación","Lest anyone forget, it is essential that everyone ___ "+obj+". (Subjuntivo formal)",[v,s,ing,"to "+v],"En el subjuntivo mandativo no se añade -s.");
      a("Aspecto perfecto","She claimed to have ___ "+obj+" before the announcement.",[pp,s,ing,"to "+v],"To have + participio sitúa la acción antes de claimed.");
      a("Inversión temporal","No sooner had he ___ "+obj+" than the power went out.",[pp,s,ing,"to "+v],"No sooner had + participio + than expresa sucesión inmediata.");
      a("Elipsis","They intend to "+v+" "+obj+", and so ___ we.",["do","are","have","will"],"So do we retoma el presente simple intend.");
      a("Precisión formal","___ "+lugar+" remain closed, visitors will be notified. (Condicional invertido)",["Should","Would","Had","Might"],"Should + sujeto + verbo base equivale a if en una eventualidad.");
      a("Concesión avanzada","Much as we would like to "+actividad+", "+lugar+" is closed. ¿Qué relación expresa Much as?",["Concesión","Causa directa","Resultado","Orden temporal"],"Much as reconoce un deseo pese al obstáculo.");
      a("Matiz modal","For all we know, they may have ___ "+obj+".",[pp,s,ing,"to "+v],"May have + participio expresa posibilidad pasada, no certeza.");
      a("Construcción enfática","Only after she had ___ "+obj+" did the team proceed.",[pp,s,ing,"to "+v],"Had + participio indica anterioridad; la principal usa inversión con did.");
    }
  });
  return banco;
}
