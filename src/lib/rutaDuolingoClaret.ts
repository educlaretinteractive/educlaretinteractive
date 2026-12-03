export interface VocabularioItem {
  ingles: string;
  espanol: string;
  ejemplo: string;
}

export interface EjercicioCotidiano {
  id: string;
  tipo: "opcion_multiple" | "completar" | "ordenar_frase";
  situacion: string;
  instruccion: string;
  prompt: string;
  opciones?: string[];
  palabrasDesordenadas?: string[];
  respuestaCorrecta: string;
  explicacion: string;
}

export interface PreguntaExamenSalto {
  id: string;
  temaPrevio: string;
  dificultadExamen: string;
  enunciado: string;
  opciones: string[];
  respuestaCorrecta: string;
  pistaTrampa: string;
}

export interface EstacionRuta {
  id: string;
  etapaNumero: number;
  etapaTitulo: string;
  nivelIngles: "A1" | "A2" | "B1" | "B2" | "C1";
  etiquetaNivel: string;
  titulo: string;
  situacionCotidiana: string;
  resumenGuia: string;
  vocabulario: VocabularioItem[];
  ejercicios: EjercicioCotidiano[];
}

export interface ConfiguracionEtapa {
  etapaNumero: number;
  etapaTitulo: string;
  nivelIngles: "A1" | "A2" | "B1" | "B2" | "C1";
  etiquetaNivel: string;
  situacionPrincipal: string;
  resumenGuia: string;
  examenSalto: PreguntaExamenSalto[];
}

export type NivelDificultadAdaptativa = "facil" | "intermedio" | "dificil";

export interface PreguntaAdaptativa {
  id: string;
  nivelDificultad: NivelDificultadAdaptativa;
  temaPrevio: string;
  enunciado: string;
  opciones: string[];
  respuestaCorrecta: string;
  pistaTrampa: string;
}

export const TIEMPO_POR_NIVEL_SEGUNDOS: Record<"A1" | "A2" | "B1" | "B2" | "C1", number> = {
  A1: 35,
  A2: 30,
  B1: 25,
  B2: 22,
  C1: 18,
};

export const LONGITUD_EXAMEN_POR_NIVEL: Record<"A1" | "A2" | "B1" | "B2" | "C1", number> = {
  A1: 6,
  A2: 7,
  B1: 8,
  B2: 9,
  C1: 10,
};

export const VIDAS_POR_NIVEL: Record<"A1" | "A2" | "B1" | "B2" | "C1", number> = {
  A1: 2,
  A2: 3,
  B1: 3,
  B2: 4,
  C1: 4,
};

export const CONFIGURACION_ETAPAS: ConfiguracionEtapa[] = [
  {
    etapaNumero: 1,
    etapaTitulo: "Etapa 1 · Saludos y entorno inmediato",
    nivelIngles: "A1",
    etiquetaNivel: "A1 · Básico inicial",
    situacionPrincipal: "Presentarte, saludar y pedir cosas básicas",
    resumenGuia:
      "Base del idioma: presentarte, preguntar origen, pedir bebidas o comida simple y entender saludos cotidianos.",
    examenSalto: [],
  },
  {
    etapaNumero: 2,
    etapaTitulo: "Etapa 2 · Cafetería, precios y compras simples",
    nivelIngles: "A1",
    etiquetaNivel: "A1 · Básico consolidado",
    situacionPrincipal: "Pedir en tiendas, preguntar precios y dar las gracias",
    resumenGuia:
      "Frases esenciales para comprar, preguntar 'how much', agradecer y responder de forma cortés en la calle.",
    examenSalto: [],
  },
  {
    etapaNumero: 3,
    etapaTitulo: "Etapa 3 · Ciudad, direcciones y transporte",
    nivelIngles: "A2",
    etiquetaNivel: "A2 · Elemental activo",
    situacionPrincipal: "Moverte por la ciudad, ubicar lugares y tomar transporte",
    resumenGuia:
      "Preposiciones de lugar ('next to', 'across from'), indicaciones ('turn left', 'go straight') y transporte urbano.",
    examenSalto: [],
  },
  {
    etapaNumero: 4,
    etapaTitulo: "Etapa 4 · Rutinas, hábitos y planes semanales",
    nivelIngles: "A2",
    etiquetaNivel: "A2 · Pre-intermedio",
    situacionPrincipal: "Hablar de horarios, rutinas de estudio y planes con amigos",
    resumenGuia:
      "Presente simple con tercera persona, frecuencia ('usually', 'hardly ever') y coordinar planes diarios.",
    examenSalto: [],
  },
  {
    etapaNumero: 5,
    etapaTitulo: "Etapa 5 · Compras, cambios y resolver imprevistos",
    nivelIngles: "B1",
    etiquetaNivel: "B1 · Intermedio umbral",
    situacionPrincipal: "Pedir cambios, explicar problemas cotidianos y negociar",
    resumenGuia:
      "Resolución de problemas reales: tallas, recibos, disculpas, pedir ayuda y explicar qué salió mal.",
    examenSalto: [],
  },
  {
    etapaNumero: 6,
    etapaTitulo: "Etapa 6 · Opiniones, acuerdos y experiencias pasadas",
    nivelIngles: "B1",
    etiquetaNivel: "B1 · Intermedio sólido",
    situacionPrincipal: "Argumentar posturas, comparar opciones y narrar experiencias",
    resumenGuia:
      "Expresa preferencias ('I'd rather'), contrasta ideas ('although', 'however') y relata experiencias pasadas con claridad.",
    examenSalto: [],
  },
  {
    etapaNumero: 7,
    etapaTitulo: "Etapa 7 · Matices, hipótesis y comunicación persuasiva",
    nivelIngles: "B2",
    etiquetaNivel: "B2 · Intermedio alto",
    situacionPrincipal: "Plantear hipótesis, matizar críticas y convencer con argumentos",
    resumenGuia:
      "Condicionales, matices de cortesía ('unless', 'provided that', 'it turns out') y argumentos estructurados.",
    examenSalto: [],
  },
  {
    etapaNumero: 8,
    etapaTitulo: "Etapa 8 · Precisión idiomática y dominio avanzado (C1)",
    nivelIngles: "C1",
    etiquetaNivel: "C1 · Dominio avanzado",
    situacionPrincipal: "Ironía, sutileza, colocaciones naturales y expresión de alto nivel",
    resumenGuia:
      "Nivel C1: entender sobreentendidos, matices sutiles, colocaciones naturales y responder con fluidez y precisión.",
    examenSalto: [],
  },
];

export const BANCO_ADAPTATIVO_SALTO: Record<number, PreguntaAdaptativa[]> = {
  2: [
    {
      id: "ad-2-1",
      nivelDificultad: "facil",
      temaPrevio: "Etapa 1 · Saludos y presentación",
      enunciado: "Complete the greeting: 'Hi! ______ to meet you.'",
      opciones: ["Nice", "Good", "Tall", "Fast"],
      respuestaCorrecta: "Nice",
      pistaTrampa: "'Nice to meet you' es la expresión estándar para presentarse.",
    },
    {
      id: "ad-2-2",
      nivelDificultad: "intermedio",
      temaPrevio: "Etapa 1 · Edad y verbo to be",
      enunciado: "Which sentence correctly expresses age in English?",
      opciones: ["I am sixteen years old.", "I have sixteen years old.", "I am sixteen year.", "Me have sixteen."],
      respuestaCorrecta: "I am sixteen years old.",
      pistaTrampa: "La edad usa el verbo 'to be' ('I am'), nunca 'have'.",
    },
    {
      id: "ad-2-3",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 1 · Registro y respuesta natural",
      enunciado: "A classmate asks: 'How's it going?' Which reply sounds natural and avoids literal translation?",
      opciones: ["Not bad, thanks! How about you?", "I go well in the road.", "My going is good.", "Yes, I am going."],
      respuestaCorrecta: "Not bad, thanks! How about you?",
      pistaTrampa: "Evita traducir literalmente 'ir' como 'going' para hablar de tu estado.",
    },
    {
      id: "ad-2-4",
      nivelDificultad: "facil",
      temaPrevio: "Etapa 1 · Origen",
      enunciado: "Where ______ you from?",
      opciones: ["are", "is", "has", "do"],
      respuestaCorrecta: "are",
      pistaTrampa: "Con 'you' para origen se usa 'are': 'Where are you from?'.",
    },
    {
      id: "ad-2-5",
      nivelDificultad: "intermedio",
      temaPrevio: "Etapa 1 · Pedidos básicos",
      enunciado: "Choose the polite way to ask for water:",
      opciones: ["Can I have some water, please?", "Give me water now.", "I want water you.", "Where water is?"],
      respuestaCorrecta: "Can I have some water, please?",
      pistaTrampa: "'Can I have..., please?' es natural y educada.",
    },
    {
      id: "ad-2-6",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 1 · Artículos y sustantivos",
      enunciado: "Pick the grammatically accurate sentence:",
      opciones: ["He is an honest student.", "He is a honest student.", "He is honest student.", "He has an honest student."],
      respuestaCorrecta: "He is an honest student.",
      pistaTrampa: "'Honest' empieza con sonido vocálico ('o'), por lo que lleva 'an'.",
    },
  ],
  3: [
    {
      id: "ad-3-1",
      nivelDificultad: "facil",
      temaPrevio: "Etapas 1–2 · Precios",
      enunciado: "How ______ is this coffee?",
      opciones: ["much", "many", "long", "far"],
      respuestaCorrecta: "much",
      pistaTrampa: "Para preguntar precio se usa 'How much'.",
    },
    {
      id: "ad-3-2",
      nivelDificultad: "intermedio",
      temaPrevio: "Etapas 1–2 · Plurales en compras",
      enunciado: "How much ______ these two sandwiches?",
      opciones: ["are", "is", "does", "has"],
      respuestaCorrecta: "are",
      pistaTrampa: "'These two sandwiches' es plural, por eso usa 'are'.",
    },
    {
      id: "ad-3-3",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 2 · Cortesía en caja",
      enunciado: "The cashier says 'Here you are' while handing your change. Best response?",
      opciones: ["Thanks a lot! Have a good one.", "You are here.", "No, I don't want.", "I am sixteen."],
      respuestaCorrecta: "Thanks a lot! Have a good one.",
      pistaTrampa: "'Here you are' significa 'Aquí tienes' al entregar algo.",
    },
    {
      id: "ad-3-4",
      nivelDificultad: "facil",
      temaPrevio: "Etapa 1 · Saludos formales/informales",
      enunciado: "Which greeting fits 8:00 AM at school?",
      opciones: ["Good morning!", "Good evening!", "Good night!", "See you last night."],
      respuestaCorrecta: "Good morning!",
      pistaTrampa: "'Good morning' aplica en la mañana; 'Good night' es despedida nocturna.",
    },
    {
      id: "ad-3-5",
      nivelDificultad: "intermedio",
      temaPrevio: "Etapa 2 · Pedir la cuenta o precio",
      enunciado: "You want to know the total price of your order. You ask:",
      opciones: ["How much is that altogether?", "How many is that?", "What age is that?", "Where cost that?"],
      respuestaCorrecta: "How much is that altogether?",
      pistaTrampa: "'Altogether' indica el total de lo pedido.",
    },
    {
      id: "ad-3-6",
      nivelDificultad: "dificil",
      temaPrevio: "Etapas 1–2 · Estructura y concordancia",
      enunciado: "Select the only grammatically correct option:",
      opciones: ["There are two buses at the stop.", "There is two buses at the stop.", "There are two bus at the stop.", "It are two buses at the stop."],
      respuestaCorrecta: "There are two buses at the stop.",
      pistaTrampa: "Plural ('two buses') requiere 'There are' y sustantivo en plural.",
    },
    {
      id: "ad-3-7",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 2 · Comprensión en contexto",
      enunciado: "'Sorry, we're out of iced tea today.' What does this mean?",
      opciones: ["Se agotó el té helado por hoy.", "El té helado está en oferta.", "El té helado es gratis.", "Abrimos más tarde."],
      respuestaCorrecta: "Se agotó el té helado por hoy.",
      pistaTrampa: "'Be out of [something]' significa haberse quedado sin existencias.",
    },
  ],
  4: [
    {
      id: "ad-4-1",
      nivelDificultad: "facil",
      temaPrevio: "Etapa 3 · Direcciones",
      enunciado: "Go ______ ahead and turn left at the corner.",
      opciones: ["straight", "street", "strong", "sleep"],
      respuestaCorrecta: "straight",
      pistaTrampa: "'Go straight ahead' significa seguir derecho.",
    },
    {
      id: "ad-4-2",
      nivelDificultad: "intermedio",
      temaPrevio: "Etapa 3 · Ubicación",
      enunciado: "The bakery is ______ the bookstore.",
      opciones: ["next to", "since", "ago", "during"],
      respuestaCorrecta: "next to",
      pistaTrampa: "'Next to' indica estar al lado de otro lugar.",
    },
    {
      id: "ad-4-3",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 3 · Dar indicaciones precisas",
      enunciado: "How do you tell someone the station is right across from the park?",
      opciones: ["It's right across from the park.", "It's across of the park.", "It's front to the park.", "It's next of the park."],
      respuestaCorrecta: "It's right across from the park.",
      pistaTrampa: "La colocación correcta es 'across from' (al otro lado de).",
    },
    {
      id: "ad-4-4",
      nivelDificultad: "facil",
      temaPrevio: "Etapas 1–2 · Preguntas básicas",
      enunciado: "Choose the right question for origin:",
      opciones: ["Where are you from?", "Where do you from?", "How are you from?", "What are you from?"],
      respuestaCorrecta: "Where are you from?",
      pistaTrampa: "Pregunta estándar de origen: 'Where are you from?'.",
    },
    {
      id: "ad-4-5",
      nivelDificultad: "intermedio",
      temaPrevio: "Etapa 3 · Transporte",
      enunciado: "You need to get off at the next stop. You say:",
      opciones: ["I'm getting off at the next stop.", "I'm going down the next stop.", "I'm closing at the next stop.", "I'm buying the next stop."],
      respuestaCorrecta: "I'm getting off at the next stop.",
      pistaTrampa: "'Get off' se usa para bajarse de un bus o transporte.",
    },
    {
      id: "ad-4-6",
      nivelDificultad: "dificil",
      temaPrevio: "Etapas 2–3 · Precisión léxica",
      enunciado: "'Turn right after the traffic light.' What is a 'traffic light'?",
      opciones: ["Un semáforo", "Una linterna", "Una estación de tren", "Un cruce peatonal"],
      respuestaCorrecta: "Un semáforo",
      pistaTrampa: "'Traffic light' es semáforo.",
    },
    {
      id: "ad-4-7",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 3 · Combinación de instrucciones",
      enunciado: "Which instruction correctly combines direction and distance?",
      opciones: ["Walk two blocks and turn right.", "Walk two blocks and turn to right.", "Go two blocks and make right.", "Turn two blocks straight right."],
      respuestaCorrecta: "Walk two blocks and turn right.",
      pistaTrampa: "Verbo de movimiento + distancia + 'turn right'.",
    },
  ],
  5: [
    {
      id: "ad-5-1",
      nivelDificultad: "facil",
      temaPrevio: "Etapa 4 · Rutinas",
      enunciado: "I ______ study in the afternoon.",
      opciones: ["usually", "yesterday", "tomorrow", "now"],
      respuestaCorrecta: "usually",
      pistaTrampa: "'Usually' expresa frecuencia habitual.",
    },
    {
      id: "ad-5-2",
      nivelDificultad: "intermedio",
      temaPrevio: "Etapa 4 · Tercera persona",
      enunciado: "She ______ her English vocabulary every day.",
      opciones: ["practices", "practice", "practicing", "are practice"],
      respuestaCorrecta: "practices",
      pistaTrampa: "Con 'She' en presente simple se añade '-s' ('practices').",
    },
    {
      id: "ad-5-3",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 4 · Preguntas en presente simple",
      enunciado: "Choose the grammatically accurate question about a routine:",
      opciones: ["Does your brother play football on Fridays?", "Do your brother plays football on Fridays?", "Is your brother play football on Fridays?", "Does your brother plays football on Fridays?"],
      respuestaCorrecta: "Does your brother play football on Fridays?",
      pistaTrampa: "Con 'Does' el verbo principal va en forma base ('play').",
    },
    {
      id: "ad-5-4",
      nivelDificultad: "facil",
      temaPrevio: "Etapa 4 · Planes sociales",
      enunciado: "Let's ______ out after class on Friday.",
      opciones: ["hang", "cook", "sleep", "drive"],
      respuestaCorrecta: "hang",
      pistaTrampa: "'Hang out' significa pasar el rato o salir con amigos.",
    },
    {
      id: "ad-5-5",
      nivelDificultad: "intermedio",
      temaPrevio: "Etapa 3 · Ubicación",
      enunciado: "The school library is ______ the main courtyard.",
      opciones: ["next to", "since", "ago", "during"],
      respuestaCorrecta: "next to",
      pistaTrampa: "'Next to' indica proximidad ('al lado de').",
    },
    {
      id: "ad-5-6",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 4 · Frecuencia y posición del adverbio",
      enunciado: "Where does the frequency adverb go with 'to be'?",
      opciones: ["He is often late for the first period.", "He often is late for the first period.", "Often he is late for the first period in.", "He is late oftenly."],
      respuestaCorrecta: "He is often late for the first period.",
      pistaTrampa: "Con el verbo 'to be', el adverbio de frecuencia va después ('is often').",
    },
    {
      id: "ad-5-7",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 4 · Negación en presente simple",
      enunciado: "Select the correct negative sentence:",
      opciones: ["They don't skip their study sessions.", "They doesn't skip their study sessions.", "They no skip their study sessions.", "They aren't skip their study sessions."],
      respuestaCorrecta: "They don't skip their study sessions.",
      pistaTrampa: "Con 'They' y verbo de acción se usa 'don't + verbo base'.",
    },
    {
      id: "ad-5-8",
      nivelDificultad: "dificil",
      temaPrevio: "Etapas 2–4 · Comprensión integral",
      enunciado: "'I rarely miss practice unless I'm sick.' What does 'rarely' convey?",
      opciones: ["Que ocurre con muy poca frecuencia.", "Que ocurre cada cinco minutos.", "Que nunca ocurrió en la historia.", "Que es obligatorio cada hora."],
      respuestaCorrecta: "Que ocurre con muy poca frecuencia.",
      pistaTrampa: "'Rarely' significa rara vez / casi nunca.",
    },
  ],
  6: [
    {
      id: "ad-6-1",
      nivelDificultad: "facil",
      temaPrevio: "Etapa 5 · Cambios en tienda",
      enunciado: "This shirt is too small. Can I ______ it for a larger size?",
      opciones: ["exchange", "cook", "fly", "paint"],
      respuestaCorrecta: "exchange",
      pistaTrampa: "'Exchange' se usa para cambiar un producto por otro.",
    },
    {
      id: "ad-6-2",
      nivelDificultad: "intermedio",
      temaPrevio: "Etapa 5 · Comprobante de compra",
      enunciado: "Make sure you keep the ______ in case you need a refund.",
      opciones: ["receipt", "recipe", "corner", "ladder"],
      respuestaCorrecta: "receipt",
      pistaTrampa: "'Receipt' es el recibo de compra ('recipe' es receta).",
    },
    {
      id: "ad-6-3",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 5 · Resolver un problema de pedido",
      enunciado: "You received the wrong item online. Which sentence is clear and polite?",
      opciones: ["I think there's been a mix-up with my order.", "My order is a mix-up doing.", "I am mix-upping the order.", "Where mix-up is?"],
      respuestaCorrecta: "I think there's been a mix-up with my order.",
      pistaTrampa: "'A mix-up' significa confusión o error en un pedido/organización.",
    },
    {
      id: "ad-6-4",
      nivelDificultad: "facil",
      temaPrevio: "Etapa 4 · Hábitos",
      enunciado: "She ______ every morning before school.",
      opciones: ["runs", "run", "running", "is run"],
      respuestaCorrecta: "runs",
      pistaTrampa: "'She' en presente simple lleva '-s' ('runs').",
    },
    {
      id: "ad-6-5",
      nivelDificultad: "intermedio",
      temaPrevio: "Etapa 5 · Reembolso",
      enunciado: "The product doesn't work at all, so you request a full ______.",
      opciones: ["refund", "ticket", "seat", "menu"],
      respuestaCorrecta: "refund",
      pistaTrampa: "'Refund' es reembolso de dinero.",
    },
    {
      id: "ad-6-6",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 5 · Matiz al reclamar",
      enunciado: "'It stopped working after two days.' What tense/meaning is expressed?",
      opciones: ["Un hecho pasado con resultado actual en la queja.", "Una promesa futura segura.", "Una pregunta sobre el clima.", "Una orden para abrir la puerta."],
      respuestaCorrecta: "Un hecho pasado con resultado actual en la queja.",
      pistaTrampa: "Describe un fallo ocurrido en el pasado reciente.",
    },
    {
      id: "ad-6-7",
      nivelDificultad: "dificil",
      temaPrevio: "Etapas 3–5 · Precisión gramatical",
      enunciado: "Choose the accurate sentence:",
      opciones: ["Could you help me find a replacement?", "Could you helping me find a replacement?", "Could you to help me find replacement?", "Could you helps me find replacement?"],
      respuestaCorrecta: "Could you help me find a replacement?",
      pistaTrampa: "Después de 'Could you' va el verbo en forma base ('help').",
    },
    {
      id: "ad-6-8",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 5 · Situación de servicio",
      enunciado: "'We can either issue store credit or swap it today.' 'Swap' means:",
      opciones: ["Intercambiar / cambiar por otro.", "Borrar el historial.", "Aumentar el precio al doble.", "Cancelar la cuenta."],
      respuestaCorrecta: "Intercambiar / cambiar por otro.",
      pistaTrampa: "'Swap' en este contexto significa intercambiar.",
    },
  ],
  7: [
    {
      id: "ad-7-1",
      nivelDificultad: "facil",
      temaPrevio: "Etapa 6 · Preferencias",
      enunciado: "I'd rather walk ______ wait in traffic.",
      opciones: ["than", "then", "that", "who"],
      respuestaCorrecta: "than",
      pistaTrampa: "Estructura comparativa de preferencia: 'rather ... than ...'.",
    },
    {
      id: "ad-7-2",
      nivelDificultad: "intermedio",
      temaPrevio: "Etapa 6 · Contraste",
      enunciado: "______ it was raining, we still went to the rehearsal.",
      opciones: ["Although", "Because", "Unless", "Until"],
      respuestaCorrecta: "Although",
      pistaTrampa: "'Although' introduce un contraste ('aunque').",
    },
    {
      id: "ad-7-3",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 6 · Argumentar postura con matiz",
      enunciado: "Which sentence expresses a balanced opinion with contrast?",
      opciones: ["While the plan is ambitious, it's realistic with good pacing.", "While the plan is ambitious, but it's realistic.", "Although the plan is ambitious, but we do it.", "Despite of it is ambitious, we do it."],
      respuestaCorrecta: "While the plan is ambitious, it's realistic with good pacing.",
      pistaTrampa: "No combines 'Although/While' con 'but' en la misma oración.",
    },
    {
      id: "ad-7-4",
      nivelDificultad: "facil",
      temaPrevio: "Etapa 5 · Cambios",
      enunciado: "I need a ______ because this size is too tight.",
      opciones: ["refund or exchange", "bus stop", "weather forecast", "recipe book"],
      respuestaCorrecta: "refund or exchange",
      pistaTrampa: "En compras, se pide reembolso ('refund') o cambio ('exchange').",
    },
    {
      id: "ad-7-5",
      nivelDificultad: "intermedio",
      temaPrevio: "Etapa 6 · Dar opinión",
      enunciado: "From my point of ______, starting earlier helps everyone.",
      opciones: ["view", "sight", "look", "eye"],
      respuestaCorrecta: "view",
      pistaTrampa: "Expresión fija: 'From my point of view'.",
    },
    {
      id: "ad-7-6",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 6 · Conector concesivo avanzado",
      enunciado: "Complete accurately: '______ the tight deadline, the team delivered on time.'",
      opciones: ["Despite", "Although", "Because", "Unless"],
      respuestaCorrecta: "Despite",
      pistaTrampa: "'Despite' va seguido de frase nominal ('the tight deadline'), sin 'of'.",
    },
    {
      id: "ad-7-7",
      nivelDificultad: "dificil",
      temaPrevio: "Etapas 4–6 · Evitar errores de transferencia",
      enunciado: "Which sentence avoids Spanish transfer in expressing agreement?",
      opciones: ["I completely agree with what you said.", "I am completely agree with you.", "I have agreement with you.", "I'm agreeing with you completely since."],
      respuestaCorrecta: "I completely agree with what you said.",
      pistaTrampa: "'Agree' es un verbo ('I agree'), no un adjetivo tras 'am'.",
    },
    {
      id: "ad-7-8",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 6 · Comparación de experiencias",
      enunciado: "'That workshop was far more practical than I expected.' 'Far more' indicates:",
      opciones: ["Una diferencia notable o sustancial.", "Una diferencia mínima o dudosa.", "Que no hubo comparación.", "Que el taller fue cancelado."],
      respuestaCorrecta: "Una diferencia notable o sustancial.",
      pistaTrampa: "'Far more' intensifica la comparación ('mucho más').",
    },
    {
      id: "ad-7-9",
      nivelDificultad: "dificil",
      temaPrevio: "Etapas 1–6 · Precisión integral",
      enunciado: "Choose the sentence with natural collocation:",
      opciones: ["We need to reach a compromise before Friday.", "We need to do a compromise before Friday.", "We need to make compromise to Friday.", "We need to get compromise for Friday."],
      respuestaCorrecta: "We need to reach a compromise before Friday.",
      pistaTrampa: "Colocación natural: 'reach a compromise' (llegar a un acuerdo/punto medio).",
    },
  ],
  8: [
    {
      id: "ad-8-1",
      nivelDificultad: "facil",
      temaPrevio: "Etapa 7 · Condición",
      enunciado: "We'll finish on time ______ we stay focused.",
      opciones: ["provided that", "unless to", "despite of", "since when"],
      respuestaCorrecta: "provided that",
      pistaTrampa: "'Provided that' significa 'siempre que' / 'con tal de que'.",
    },
    {
      id: "ad-8-2",
      nivelDificultad: "intermedio",
      temaPrevio: "Etapa 7 · Falso amigo",
      enunciado: "If someone feels 'embarrassed' after slipping, they feel:",
      opciones: ["Avergonzados / con pena", "Embarazados", "Aburridos", "Enfadados por el clima"],
      respuestaCorrecta: "Avergonzados / con pena",
      pistaTrampa: "'Embarrassed' significa avergonzado/a.",
    },
    {
      id: "ad-8-3",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 7 · Condicional y matiz",
      enunciado: "'Had we known earlier, we would have adjusted the schedule.' Implied meaning:",
      opciones: ["No lo supimos a tiempo y no se ajustó antes.", "Lo supimos temprano y cambiamos todo ayer.", "Es una regla permanente cada mañana.", "Es una orden en presente."],
      respuestaCorrecta: "No lo supimos a tiempo y no se ajustó antes.",
      pistaTrampa: "Inversión condicional hipotética sobre el pasado ('Had we known...').",
    },
    {
      id: "ad-8-4",
      nivelDificultad: "facil",
      temaPrevio: "Etapa 6 · Contraste",
      enunciado: "______ it was late, we kept practicing.",
      opciones: ["Although", "Because", "Therefore", "Until"],
      respuestaCorrecta: "Although",
      pistaTrampa: "'Although' expresa contraste ('aunque').",
    },
    {
      id: "ad-8-5",
      nivelDificultad: "intermedio",
      temaPrevio: "Etapa 7 · Excepción condicional",
      enunciado: "We won't cancel the session ______ there's a power outage.",
      opciones: ["unless", "provided", "although", "because"],
      respuestaCorrecta: "unless",
      pistaTrampa: "'Unless' significa 'a menos que'.",
    },
    {
      id: "ad-8-6",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 7 · Matiz pragmático",
      enunciado: "'That's easier said than done.' What does the speaker point out?",
      opciones: ["Que en la práctica es más difícil de lo que suena.", "Que decirlo toma más tiempo que hacerlo.", "Que nadie debería hablar del tema.", "Que ya está totalmente terminado."],
      respuestaCorrecta: "Que en la práctica es más difícil de lo que suena.",
      pistaTrampa: "'Easier said than done' señala que ejecutarlo cuesta más que decirlo.",
    },
    {
      id: "ad-8-7",
      nivelDificultad: "dificil",
      temaPrevio: "Etapas 5–7 · Precisión léxica",
      enunciado: "Select the option where 'actually' is used with its true English meaning:",
      opciones: ["Actually, the session starts ten minutes earlier.", "I have twenty years actually.", "Please bring me a receipt actually.", "It's raining actually in the street."],
      respuestaCorrecta: "Actually, the session starts ten minutes earlier.",
      pistaTrampa: "'Actually' significa 'en realidad / de hecho' (no 'actualmente').",
    },
    {
      id: "ad-8-8",
      nivelDificultad: "dificil",
      temaPrevio: "Etapa 7 · Hipótesis y duda",
      enunciado: "Which phrasing best conveys cautious speculation?",
      opciones: ["It seems likely that the delay was temporary.", "It seems likely that delay is temporary on.", "Likely it seems that delay temporary.", "Seem likely the delay temporary."],
      respuestaCorrecta: "It seems likely that the delay was temporary.",
      pistaTrampa: "'It seems likely that...' expresa probabilidad cautelosa de forma natural.",
    },
    {
      id: "ad-8-9",
      nivelDificultad: "dificil",
      temaPrevio: "Etapas 6–7 · Colocación avanzada",
      enunciado: "Choose the natural verb collocation:",
      opciones: ["She took the feedback on board and improved.", "She made the feedback on board and improved.", "She did the feedback on board.", "She put feedback at board."],
      respuestaCorrecta: "She took the feedback on board and improved.",
      pistaTrampa: "'Take something on board' es aceptar y aplicar una idea o crítica.",
    },
    {
      id: "ad-8-10",
      nivelDificultad: "dificil",
      temaPrevio: "Etapas 1–7 · Dominio previo a C1",
      enunciado: "If a speaker says 'I'm tied up until five', what do they mean?",
      opciones: ["Que están ocupados / sin disponibilidad hasta las cinco.", "Que están atados físicamente a una silla.", "Que olvidaron su contraseña.", "Que terminaron todo antes de mediodía."],
      respuestaCorrecta: "Que están ocupados / sin disponibilidad hasta las cinco.",
      pistaTrampa: "'Tied up' en contexto cotidiano significa ocupado o comprometido.",
    },
  ],
};

export const RUTAS_DUOLINGO_CLARET: EstacionRuta[] = [
  {
    id: "a1-saludos-presentaciones",
    etapaNumero: 1,
    etapaTitulo: "Etapa 1 · Saludos y entorno inmediato",
    nivelIngles: "A1",
    etiquetaNivel: "A1 · Básico inicial",
    titulo: "Saludos y presentaciones",
    situacionCotidiana: "Conocer gente nueva en el colegio o en la calle",
    resumenGuia: "Saludar, presentarte, decir tu edad y origen con naturalidad.",
    vocabulario: [
      { ingles: "Nice to meet you", espanol: "Mucho gusto en conocerte", ejemplo: "Hi! I'm Juan. Nice to meet you." },
      { ingles: "Where are you from?", espanol: "¿De dónde eres?", ejemplo: "Where are you from? I'm from Cali." },
      { ingles: "How's it going?", espanol: "¿Cómo va todo?", ejemplo: "Hey! How's it going today?" },
      { ingles: "I'm ... years old", espanol: "Tengo ... años", ejemplo: "I'm sixteen years old." },
    ],
    ejercicios: [
      {
        id: "ej-101",
        tipo: "opcion_multiple",
        situacion: "Primer día de clase",
        instruccion: "Elige la respuesta correcta para decir tu edad.",
        prompt: "Someone asks: 'How old are you?'",
        opciones: ["I am sixteen years old.", "I have sixteen years.", "She is sixteen.", "At eight o'clock."],
        respuestaCorrecta: "I am sixteen years old.",
        explicacion: "En inglés se usa 'I am' para la edad.",
      },
      {
        id: "ej-102",
        tipo: "completar",
        situacion: "Conversación casual",
        instruccion: "Completa la pregunta sobre el origen.",
        prompt: "______ are you from? — I'm from Colombia.",
        opciones: ["Where", "What", "Who", "When"],
        respuestaCorrecta: "Where",
        explicacion: "'Where are you from?' pregunta de dónde eres.",
      },
      {
        id: "ej-103",
        tipo: "ordenar_frase",
        situacion: "Saludo inicial",
        instruccion: "Ordena las palabras para decir mucho gusto.",
        prompt: "Forma la frase 'Nice to meet you'.",
        palabrasDesordenadas: ["you", "meet", "to", "Nice"],
        respuestaCorrecta: "Nice to meet you",
        explicacion: "Orden fijo: 'Nice to meet you'.",
      },
    ],
  },
  {
    id: "a1-cafe-precios",
    etapaNumero: 2,
    etapaTitulo: "Etapa 2 · Cafetería, precios y compras simples",
    nivelIngles: "A1",
    etiquetaNivel: "A1 · Básico consolidado",
    titulo: "Café, snacks y precios",
    situacionCotidiana: "Pedir algo en la cafetería y preguntar cuánto cuesta",
    resumenGuia: "Pedir con 'Can I have...?', preguntar 'How much...?' y responder 'Here you are'.",
    vocabulario: [
      { ingles: "Can I have...?", espanol: "¿Me puedes dar...?", ejemplo: "Can I have a coffee, please?" },
      { ingles: "How much is it?", espanol: "¿Cuánto cuesta?", ejemplo: "Excuse me, how much is it?" },
      { ingles: "Here you are", espanol: "Aquí tienes", ejemplo: "Here you are. — Thank you!" },
    ],
    ejercicios: [
      {
        id: "ej-201",
        tipo: "opcion_multiple",
        situacion: "En la cafetería",
        instruccion: "Elige cómo pedir algo educadamente.",
        prompt: "You want a sandwich. What do you say?",
        opciones: ["Can I have a sandwich, please?", "Give me sandwich.", "Where is sandwich?", "I am sandwich."],
        respuestaCorrecta: "Can I have a sandwich, please?",
        explicacion: "'Can I have..., please?' es la forma educada de pedir.",
      },
      {
        id: "ej-202",
        tipo: "completar",
        situacion: "Preguntando el precio",
        instruccion: "Completa la pregunta de precio.",
        prompt: "How ______ is this juice?",
        opciones: ["much", "many", "old", "tall"],
        respuestaCorrecta: "much",
        explicacion: "Para precios se usa 'How much'.",
      },
    ],
  },
  {
    id: "a2-ciudad-direcciones",
    etapaNumero: 3,
    etapaTitulo: "Etapa 3 · Ciudad, direcciones y transporte",
    nivelIngles: "A2",
    etiquetaNivel: "A2 · Elemental activo",
    titulo: "Direcciones y lugares",
    situacionCotidiana: "Orientarte en la ciudad y dar indicaciones claras",
    resumenGuia: "Usa 'go straight', 'turn left/right' y 'next to' para moverte en la ciudad.",
    vocabulario: [
      { ingles: "Go straight ahead", espanol: "Sigue derecho", ejemplo: "Go straight ahead for two blocks." },
      { ingles: "Turn left / right", espanol: "Gira a la izquierda / derecha", ejemplo: "Turn left at the corner." },
      { ingles: "Next to", espanol: "Al lado de", ejemplo: "The bank is next to the school." },
    ],
    ejercicios: [
      {
        id: "ej-301",
        tipo: "opcion_multiple",
        situacion: "En la calle",
        instruccion: "Indica girar a la izquierda.",
        prompt: "How do you say 'Gira a la izquierda en la esquina'?",
        opciones: ["Turn left at the corner.", "Go left at the corner.", "Turn to left corner.", "Make left corner."],
        respuestaCorrecta: "Turn left at the corner.",
        explicacion: "'Turn left' significa girar a la izquierda.",
      },
      {
        id: "ej-302",
        tipo: "completar",
        situacion: "Ubicación",
        instruccion: "Completa con la preposición adecuada.",
        prompt: "The pharmacy is ______ the library.",
        opciones: ["next to", "ago", "yesterday", "always"],
        respuestaCorrecta: "next to",
        explicacion: "'Next to' significa al lado de.",
      },
    ],
  },
  {
    id: "a2-rutinas-planes",
    etapaNumero: 4,
    etapaTitulo: "Etapa 4 · Rutinas, hábitos y planes semanales",
    nivelIngles: "A2",
    etiquetaNivel: "A2 · Pre-intermedio",
    titulo: "Rutinas y planes",
    situacionCotidiana: "Hablar de horarios, hábitos de estudio y planes con amigos",
    resumenGuia: "Presente simple y planes cotidianos ('hang out', 'usually', 'every day').",
    vocabulario: [
      { ingles: "Usually", espanol: "Usualmente", ejemplo: "I usually study after school." },
      { ingles: "Hang out", espanol: "Pasar el rato / Salir", ejemplo: "Let's hang out on Friday." },
    ],
    ejercicios: [
      {
        id: "ej-401",
        tipo: "completar",
        situacion: "Hábito diario",
        instruccion: "Elige el verbo correcto para 'she'.",
        prompt: "She ______ her notes every evening.",
        opciones: ["reviews", "review", "reviewing", "are review"],
        respuestaCorrecta: "reviews",
        explicacion: "Tercera persona singular en presente simple lleva '-s'.",
      },
    ],
  },
  {
    id: "b1-compras-cambios",
    etapaNumero: 5,
    etapaTitulo: "Etapa 5 · Compras, cambios y resolver imprevistos",
    nivelIngles: "B1",
    etiquetaNivel: "B1 · Intermedio umbral",
    titulo: "Cambios, recibos y soluciones",
    situacionCotidiana: "Resolver problemas de talla, recibos y pedidos",
    resumenGuia: "Usa 'exchange', 'refund' y 'receipt' en situaciones reales.",
    vocabulario: [
      { ingles: "Exchange / Refund", espanol: "Cambio / Reembolso", ejemplo: "Can I get a refund or an exchange?" },
      { ingles: "Receipt", espanol: "Recibo", ejemplo: "Here is your receipt." },
    ],
    ejercicios: [
      {
        id: "ej-501",
        tipo: "opcion_multiple",
        situacion: "En una tienda",
        instruccion: "Pide cambiar un producto por otra talla.",
        prompt: "The jacket is too small. You say:",
        opciones: ["Can I exchange this for a bigger size?", "Where is the bus stop?", "I have sixteen years.", "Turn right now."],
        respuestaCorrecta: "Can I exchange this for a bigger size?",
        explicacion: "'Exchange' se usa para cambiar un artículo por otro.",
      },
    ],
  },
  {
    id: "b1-opiniones-preferencias",
    etapaNumero: 6,
    etapaTitulo: "Etapa 6 · Opiniones, acuerdos y experiencias pasadas",
    nivelIngles: "B1",
    etiquetaNivel: "B1 · Intermedio sólido",
    titulo: "Preferencias y opiniones",
    situacionCotidiana: "Comparar opciones y dar tu postura con seguridad",
    resumenGuia: "Usa 'I'd rather ... than ...' y contrastes con 'although'.",
    vocabulario: [
      { ingles: "I'd rather ... than ...", espanol: "Preferiría ... que ...", ejemplo: "I'd rather walk than wait." },
      { ingles: "Although", espanol: "Aunque", ejemplo: "Although it rained, we practiced." },
    ],
    ejercicios: [
      {
        id: "ej-601",
        tipo: "completar",
        situacion: "Comparando opciones",
        instruccion: "Completa la comparación de preferencia.",
        prompt: "I'd rather stay home ______ go out in the storm.",
        opciones: ["than", "what", "who", "when"],
        respuestaCorrecta: "than",
        explicacion: "'Rather ... than ...' compara preferencias.",
      },
    ],
  },
  {
    id: "b2-matices-condiciones",
    etapaNumero: 7,
    etapaTitulo: "Etapa 7 · Matices, hipótesis y comunicación persuasiva",
    nivelIngles: "B2",
    etiquetaNivel: "B2 · Intermedio alto",
    titulo: "Condiciones y matices B2",
    situacionCotidiana: "Establecer condiciones y evitar falsos amigos",
    resumenGuia: "Domina 'provided that', 'unless' y falsos amigos como 'embarrassed'.",
    vocabulario: [
      { ingles: "Provided that", espanol: "Siempre que / Con tal de que", ejemplo: "We go provided that it's safe." },
      { ingles: "Unless", espanol: "A menos que", ejemplo: "We won't start unless everyone is ready." },
    ],
    ejercicios: [
      {
        id: "ej-701",
        tipo: "opcion_multiple",
        situacion: "Falso amigo",
        instruccion: "¿Qué significa 'embarrassed'?",
        prompt: "He felt embarrassed when he forgot the line.",
        opciones: ["Avergonzado / con pena", "Embarazada", "Aburrido", "Dormido"],
        respuestaCorrecta: "Avergonzado / con pena",
        explicacion: "'Embarrassed' significa avergonzado.",
      },
    ],
  },
  {
    id: "c1-precision-idiomatica",
    etapaNumero: 8,
    etapaTitulo: "Etapa 8 · Precisión idiomática y dominio avanzado (C1)",
    nivelIngles: "C1",
    etiquetaNivel: "C1 · Dominio avanzado",
    titulo: "Precisión idiomática C1",
    situacionCotidiana: "Expresiones idiomáticas, sobreentendidos y precisión C1",
    resumenGuia: "Nivel C1: 'dawn on someone', 'cut a long story short' y precisión pragmática.",
    vocabulario: [
      { ingles: "Dawn on someone", espanol: "Caer en la cuenta / Darse cuenta", ejemplo: "It finally dawned on me." },
      { ingles: "Cut a long story short", espanol: "Ir al grano / Resumir", ejemplo: "To cut a long story short, we won." },
    ],
    ejercicios: [
      {
        id: "ej-801",
        tipo: "opcion_multiple",
        situacion: "Expresión C1",
        instruccion: "¿Qué significa 'To cut a long story short'?",
        prompt: "To cut a long story short, we solved the problem.",
        opciones: ["Para resumir / ir al grano", "Para alargar la historia", "Para pedir perdón", "Para leer en voz alta"],
        respuestaCorrecta: "Para resumir / ir al grano",
        explicacion: "Sirve para resumir y llegar directo al punto clave.",
      },
    ],
  },
];

export function buscarEstacion(id: string): EstacionRuta | undefined {
  return RUTAS_DUOLINGO_CLARET.find((estacion) => estacion.id === id);
}

export function buscarEstacionPorTitulo(titulo: string): EstacionRuta | undefined {
  return RUTAS_DUOLINGO_CLARET.find((estacion) => estacion.titulo === titulo);
}