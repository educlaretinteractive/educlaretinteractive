import { enriquecerIntento } from "./misionesCamino";
import { letraDuplicada } from "./calidadLeccion";
import { CONTEXTOS, CONTEXTOS_EXTRA, IMAGENES_VOCABULARIO } from "./contextosLeccion";
import type { VocabularioItem } from "./rutaDuolingoClaret";

export const TOTAL_SECCIONES_POR_ETAPA = 50;
export const EJERCICIOS_POR_SECCION = 16;

export type TipoEjercicioExtendido = "opcion_multiple" | "escribir" | "escuchar" | "hablar";

export interface EjercicioExtendido {
  id: string;
  tipo: TipoEjercicioExtendido;
  enunciado: string;
  contexto?: string;
  audioTexto?: string;
  respuestaCorrecta: string;
  /** Otras respuestas igual de válidas (p. ej. la frase completa en un hueco). */
  alternativas?: string[];
  opciones?: string[];
  explicacion: string;
  saltable: boolean;
  idiomaOpciones?: "en" | "es";
  formato?: "traduccion" | "completar_traduccion" | "ordenar" | "ordenar_traduccion" | "leer_contexto" | "elegir_hueco" | "significado" | "pronunciar" | "dictado" | "transcripcion" | "significado_audio" | "traduccion_oral" | "pares" | "imagen";
  fichas?: string[];
  pares?: { ingles: string; espanol: string }[];
  imagenes?: Record<string, string>;
  destacado?: string;
}

export interface SeccionExtendida {
  id: string;
  etapaNumero: number;
  numero: number;
  titulo: string;
  tema: string;
  habilidad: string;
  nivelIngles: "A1" | "A2" | "B1" | "B2" | "C1";
  xp: number;
  vocabulario: VocabularioItem[];
  ejercicios: EjercicioExtendido[];
}

const HABILIDADES_POR_TEMA: Record<string, string> = {
  // Etapa 1
  Saludos: "Saying hello",
  Presentaciones: "Introducing yourself",
  "Edad y origen": "Age and origin",
  "Objetos del aula": "Classroom objects",
  "Cortesía básica": "Basic politeness",
  "Números y colores": "Numbers and colors",
  "Verbo to be": "Using to be",
  "Rutinas de saludo": "Daily greetings",
  "Datos personales": "Personal details",
  "Expresiones útiles": "Useful expressions",
  // Etapa 2
  "En la cafetería": "Ordering at a café",
  "Precios y dinero": "Prices and money",
  "Comidas y bebidas": "Food and drinks",
  "Números y cantidades": "Numbers and amounts",
  "Compras simples": "Simple shopping",
  "Cortesía en la tienda": "Shopping politely",
  "How much": "Asking how much",
  "Pedidos y opciones": "Making an order",
  "Sustantivos y artículos": "Nouns and articles",
  "Situaciones cotidianas": "Everyday situations",
  // Etapa 3
  "Lugares de la ciudad": "City places",
  "Dar indicaciones": "Giving directions",
  "Transporte urbano": "Public transport",
  "Preposiciones de lugar": "Prepositions of place",
  "Pedir ayuda": "Asking for help",
  "Distancias y tiempo": "Distance and time",
  "En la estación": "At the station",
  "Verbos de movimiento": "Movement verbs",
  "Preguntas con where y how": "Where and how questions",
  "Situaciones en la calle": "Street situations",
  // Etapa 4
  "Rutinas diarias": "Daily routines",
  Frecuencia: "Frequency adverbs",
  "Horario escolar": "School schedule",
  "Planes con amigos": "Making plans",
  "Tercera persona singular": "Third person singular",
  "Presente simple": "Present simple",
  "Días y horas": "Days and times",
  "Actividades de estudio": "Study activities",
  "Hábitos saludables": "Healthy habits",
  "Organizar la semana": "Planning your week",
  // Etapa 5
  "Cambios y devoluciones": "Returns and exchanges",
  "Recibos y garantía": "Receipts and warranties",
  "Quejas educadas": "Polite complaints",
  "Disculpas y explicaciones": "Apologies and explanations",
  "Resolver problemas": "Solving problems",
  "Compras online": "Shopping online",
  "Tallas y medidas": "Sizes and measurements",
  "Servicio al cliente": "Customer service",
  "Lenguaje de reclamación": "Making a claim",
  "Cortesía y firmeza": "Polite but firm",
  // Etapa 6
  "Opiniones personales": "Sharing opinions",
  Preferencias: "Expressing preferences",
  Contrastes: "Contrasting ideas",
  "Experiencias pasadas": "Past experiences",
  Comparaciones: "Making comparisons",
  "Acuerdos y desacuerdos": "Agreeing and disagreeing",
  Argumentos: "Giving arguments",
  "Experiencias compartidas": "Shared experiences",
  "Comparativas cotidianas": "Everyday comparisons",
  "Registro y tono": "Register and tone",
  // Etapa 7
  Condiciones: "Conditionals",
  Hipótesis: "Hypothetical situations",
  Persuasión: "Persuading someone",
  "Matices de cortesía": "Polite nuance",
  "Falsos amigos": "False friends",
  "Conectores avanzados": "Advanced connectors",
  Concesiones: "Concessions",
  "Crítica constructiva": "Constructive criticism",
  Negociación: "Negotiating",
  "Precisión léxica": "Lexical precision",
  // Etapa 8
  "Expresiones idiomáticas": "Idioms",
  "Colocaciones avanzadas": "Advanced collocations",
  "Ironía y doble sentido": "Irony and nuance",
  Subestimación: "Understatement",
  "Matices pragmáticos": "Pragmatic nuance",
  "Registro formal": "Formal register",
  "Matizar la crítica": "Softening criticism",
  "Cambio y resiliencia": "Change and resilience",
  "Dominio conversacional": "Conversation mastery",
};

export type NivelIngles = "A1" | "A2" | "B1" | "B2" | "C1";

interface FamiliaBanco {
  tema: string;
  titulos: readonly string[];
  vocabulario: readonly VocabularioItem[];
}

export interface PatronGramatica {
  enunciado: string;
  opciones: readonly string[];
  respuestaCorrecta: string;
  explicacion: string;
}

interface BancoEtapa {
  nivelIngles: NivelIngles;
  familias: readonly FamiliaBanco[];
  patrones: readonly PatronGramatica[];
}

const BANCOS_ETAPA: readonly BancoEtapa[] = [
  {
    nivelIngles: "A1",
    familias: [
      {
        tema: "Saludos",
        titulos: [
          "Saludos por la mañana, tarde y noche",
          "Saludar a un compañero nuevo",
          "Saludos informales con amigos",
          "Preguntar cómo está alguien",
          "Despedirse al final del día",
        ],
        vocabulario: [
          { ingles: "Good morning", espanol: "Buenos días", ejemplo: "Good morning, teacher!" },
          { ingles: "Good afternoon", espanol: "Buenas tardes", ejemplo: "Good afternoon, everyone." },
          { ingles: "Good evening", espanol: "Buenas noches (como saludo)", ejemplo: "Good evening, Mr. Smith." },
          { ingles: "Hello", espanol: "Hola", ejemplo: "Hello, my name is Ana." },
          { ingles: "Hi there", espanol: "Hola, ¿qué tal?", ejemplo: "Hi there, welcome to class!" },
          { ingles: "Good day", espanol: "Buen día", ejemplo: "Good day, sir." },
          { ingles: "Welcome", espanol: "Bienvenido/a", ejemplo: "Welcome to our school." },
          { ingles: "How are you?", espanol: "¿Cómo estás?", ejemplo: "How are you? Fine, thanks." },
        ],
      },
      {
        tema: "Presentaciones",
        titulos: [
          "Decir tu nombre en inglés",
          "Presentar a un amigo",
          "Preguntar el nombre de alguien",
          "Presentarte en la primera clase",
          "Responder a una presentación",
        ],
        vocabulario: [
          { ingles: "Nice to meet you", espanol: "Mucho gusto en conocerte", ejemplo: "Hi, I'm Ana. Nice to meet you." },
          { ingles: "My name is", espanol: "Mi nombre es", ejemplo: "My name is Juan and I'm a student." },
          { ingles: "This is my friend", espanol: "Este es mi amigo", ejemplo: "This is my friend Luis." },
          { ingles: "What's your name?", espanol: "¿Cómo te llamas?", ejemplo: "What's your name? — My name is Sara." },
          { ingles: "I'm from", espanol: "Soy de", ejemplo: "I'm from Peru." },
          { ingles: "He is my classmate", espanol: "Él es mi compañero de clase", ejemplo: "He is my classmate, Tomás." },
          { ingles: "She is my teacher", espanol: "Ella es mi profesora", ejemplo: "She is my teacher, Mrs. Ruiz." },
          { ingles: "Pleased to meet you", espanol: "Encantado de conocerte", ejemplo: "Pleased to meet you, Ana." },
        ],
      },
      {
        tema: "Edad y origen",
        titulos: [
          "Preguntar la edad con to be",
          "Decir cuántos años tienes",
          "Preguntar de dónde eres",
          "Decir tu nacionalidad",
          "Hablar de tu ciudad de origen",
        ],
        vocabulario: [
          { ingles: "How old are you?", espanol: "¿Cuántos años tienes?", ejemplo: "How old are you? — I'm fifteen." },
          { ingles: "I'm fifteen years old", espanol: "Tengo quince años", ejemplo: "I'm fifteen years old." },
          { ingles: "Where are you from?", espanol: "¿De dónde eres?", ejemplo: "Where are you from? — I'm from Bogotá." },
          { ingles: "I'm from Colombia", espanol: "Soy de Colombia", ejemplo: "I'm from Colombia." },
          { ingles: "How old is he?", espanol: "¿Cuántos años tiene él?", ejemplo: "How old is he?" },
          { ingles: "I'm twelve years old", espanol: "Tengo doce años", ejemplo: "I'm twelve years old." },
          { ingles: "Where is she from?", espanol: "¿De dónde es ella?", ejemplo: "Where is she from?" },
          { ingles: "nationality", espanol: "nacionalidad", ejemplo: "My nationality is Colombian." },
        ],
      },
      {
        tema: "Objetos del aula",
        titulos: [
          "Nombrar objetos de la clase",
          "Pedir un lápiz o un libro",
          "Preguntar qué es algo",
          "Usar a y an con objetos",
          "Contar objetos del aula",
        ],
        vocabulario: [
          { ingles: "pencil", espanol: "lápiz", ejemplo: "This is my pencil." },
          { ingles: "book", espanol: "libro", ejemplo: "The book is on the desk." },
          { ingles: "desk", espanol: "pupitre", ejemplo: "My desk is near the window." },
          { ingles: "ruler", espanol: "regla", ejemplo: "I need a ruler for maths." },
          { ingles: "pen", espanol: "esfero / bolígrafo", ejemplo: "I need a pen." },
          { ingles: "notebook", espanol: "cuaderno", ejemplo: "This notebook is new." },
          { ingles: "eraser", espanol: "borrador", ejemplo: "The eraser is small." },
          { ingles: "chair", espanol: "silla", ejemplo: "My chair is blue." },
        ],
      },
      {
        tema: "Cortesía básica",
        titulos: [
          "Pedir cosas con please",
          "Dar las gracias y responder",
          "Pedir permiso en clase",
          "Disculparse por llegar tarde",
          "Ofrecer ayuda con un favor",
        ],
        vocabulario: [
          { ingles: "please", espanol: "por favor", ejemplo: "Can I have a pencil, please?" },
          { ingles: "Thank you", espanol: "Gracias", ejemplo: "Thank you for your help." },
          { ingles: "You're welcome", espanol: "De nada", ejemplo: "You're welcome, have a nice day." },
          { ingles: "Excuse me", espanol: "Perdón / Disculpe", ejemplo: "Excuse me, is this seat free?" },
          { ingles: "Sorry", espanol: "Perdón", ejemplo: "Sorry, I don't understand." },
          { ingles: "Of course", espanol: "Claro / por supuesto", ejemplo: "Of course, here you are." },
          { ingles: "No problem", espanol: "No hay problema", ejemplo: "No problem, don't worry." },
          { ingles: "Could you repeat that?", espanol: "¿Podría repetir eso?", ejemplo: "Could you repeat that, please?" },
        ],
      },
      {
        tema: "Números y colores",
        titulos: [
          "Números del uno al diez",
          "Números hasta el cien",
          "Identificar colores",
          "Decir la hora en horas enteras",
          "Contar lápices y libros",
        ],
        vocabulario: [
          { ingles: "seven", espanol: "siete", ejemplo: "There are seven books on the desk." },
          { ingles: "twenty", espanol: "veinte", ejemplo: "My class has twenty students." },
          { ingles: "blue", espanol: "azul", ejemplo: "My pencil case is blue." },
          { ingles: "red", espanol: "rojo", ejemplo: "The red book is mine." },
          { ingles: "three", espanol: "tres", ejemplo: "I have three books." },
          { ingles: "fifty", espanol: "cincuenta", ejemplo: "Fifty students are in the hall." },
          { ingles: "green", espanol: "verde", ejemplo: "The board is green." },
          { ingles: "yellow", espanol: "amarillo", ejemplo: "My ruler is yellow." },
        ],
      },
      {
        tema: "Verbo to be",
        titulos: [
          "I am, you are, he is",
          "Negar con am not",
          "Preguntas con are you",
          "Contracciones de to be",
          "To be con sentimientos",
        ],
        vocabulario: [
          { ingles: "I am", espanol: "yo soy / estoy", ejemplo: "I am a student at Claret." },
          { ingles: "She is", espanol: "ella es / está", ejemplo: "She is my English teacher." },
          { ingles: "They are", espanol: "ellos son / están", ejemplo: "They are in the classroom." },
          { ingles: "Are you", espanol: "¿eres / estás?", ejemplo: "Are you ready for class?" },
          { ingles: "You are", espanol: "tú eres / estás", ejemplo: "You are my friend." },
          { ingles: "He is", espanol: "él es / está", ejemplo: "He is thirteen years old." },
          { ingles: "We are", espanol: "nosotros somos / estamos", ejemplo: "We are in class." },
          { ingles: "It is", espanol: "eso es / está", ejemplo: "It is a red book." },
        ],
      },
      {
        tema: "Rutinas de saludo",
        titulos: [
          "Saludar al llegar al colegio",
          "Preguntar cómo va el día",
          "Saludar por teléfono",
          "Usar hello y hi",
          "Repetir un saludo con naturalidad",
        ],
        vocabulario: [
          { ingles: "How's it going?", espanol: "¿Cómo va todo?", ejemplo: "Hi, how's it going today?" },
          { ingles: "Not bad, thanks", espanol: "No está mal, gracias", ejemplo: "Not bad, thanks! And you?" },
          { ingles: "See you later", espanol: "Hasta luego", ejemplo: "See you later, after lunch." },
          { ingles: "Take care", espanol: "Cuídate", ejemplo: "Take care on your way home." },
          { ingles: "Good night", espanol: "Buenas noches al despedirse", ejemplo: "Good night, see you tomorrow." },
          { ingles: "How about you?", espanol: "¿Y tú?", ejemplo: "I'm fine. How about you?" },
          { ingles: "See you tomorrow", espanol: "Nos vemos mañana", ejemplo: "See you tomorrow at school." },
          { ingles: "Have a nice day", espanol: "Que tengas un día agradable", ejemplo: "Have a nice day at school." },
        ],
      },
      {
        tema: "Datos personales",
        titulos: [
          "Deletrear tu nombre",
          "Dar tu apellido",
          "Decir dónde vives",
          "Preguntar por un número de teléfono",
          "Completar un formulario simple",
        ],
        vocabulario: [
          { ingles: "Spell your name", espanol: "Deletrea tu nombre", ejemplo: "Spell your name, please." },
          { ingles: "phone number", espanol: "número de teléfono", ejemplo: "My phone number is 555-0134." },
          { ingles: "address", espanol: "dirección", ejemplo: "Write your address on the form." },
          { ingles: "last name", espanol: "apellido", ejemplo: "What is your last name?" },
          { ingles: "first name", espanol: "nombre (de pila)", ejemplo: "My first name is Ana." },
          { ingles: "age", espanol: "edad", ejemplo: "Write your age here." },
          { ingles: "city", espanol: "ciudad", ejemplo: "My city is Bogotá." },
          { ingles: "email", espanol: "correo electrónico", ejemplo: "Write your email on the form." },
        ],
      },
      {
        tema: "Expresiones útiles",
        titulos: [
          "Nice to meet you en contextos reales",
          "How's it going? en la rutina diaria",
          "Take care al despedirte",
          "Excuse me para llamar la atención",
          "See you later con amigos",
        ],
        vocabulario: [
          { ingles: "Nice to meet you too", espanol: "Igualmente, mucho gusto", ejemplo: "Nice to meet you too, Juan." },
          { ingles: "Let's go", espanol: "Vamos", ejemplo: "Let's go to class now." },
          { ingles: "I'm sorry", espanol: "Lo siento", ejemplo: "I'm sorry, I'm late." },
          { ingles: "Have a good day", espanol: "Que tengas un buen día", ejemplo: "Have a good day, everyone." },
          { ingles: "See you soon", espanol: "Nos vemos pronto", ejemplo: "See you soon, my friend." },
          { ingles: "Good luck", espanol: "¡Buena suerte!", ejemplo: "Good luck on your test!" },
          { ingles: "Well done", espanol: "¡Bien hecho!", ejemplo: "Well done, Ana!" },
          { ingles: "Don't worry", espanol: "No te preocupes", ejemplo: "Don't worry, I can help." },
        ],
      },
    ],
    patrones: [
      {
        enunciado: "Elige la forma correcta: 'I ___ a student.'",
        opciones: ["am", "is", "are", "have"],
        respuestaCorrecta: "am",
        explicacion: "Con el pronombre I se usa am en el presente del verbo to be.",
      },
      {
        enunciado: "Completa la pregunta de origen: 'Where ___ you from?'",
        opciones: ["are", "is", "do", "have"],
        respuestaCorrecta: "are",
        explicacion: "La pregunta estándar es 'Where are you from?' con you + are.",
      },
      {
        enunciado: "How old ___ your sister?",
        opciones: ["is", "are", "am", "do"],
        respuestaCorrecta: "is",
        explicacion: "Your sister es tercera persona singular, por eso se usa is.",
      },
      {
        enunciado: "Elige la frase gramaticalmente correcta:",
        opciones: ["This is a pencil.", "This is pencil.", "This are a pencil.", "This pencil is a."],
        respuestaCorrecta: "This is a pencil.",
        explicacion: "This va con is y el sustantivo singular lleva el artículo a.",
      },
      {
        enunciado: "Completa la expresión: 'Nice ___ meet you.'",
        opciones: ["to", "for", "at", "of"],
        respuestaCorrecta: "to",
        explicacion: "La expresión fija es 'Nice to meet you'.",
      },
      {
        enunciado: "Elige la forma educada de pedir un libro:",
        opciones: ["Can I have a book, please?", "Give me book.", "I want book now.", "Book, please me."],
        respuestaCorrecta: "Can I have a book, please?",
        explicacion: "Can I have ..., please? es la forma natural y cortés de pedir algo.",
      },
      {
        enunciado: "He ___ my friend.",
        opciones: ["is", "are", "am", "have"],
        respuestaCorrecta: "is",
        explicacion: "Con he/she se usa is en presente de to be.",
      },
      {
        enunciado: "They ___ in class today.",
        opciones: ["are", "is", "am", "do"],
        respuestaCorrecta: "are",
        explicacion: "Con they se usa are.",
      },
      {
        enunciado: "___ you ready for the lesson?",
        opciones: ["Are", "Is", "Am", "Do"],
        respuestaCorrecta: "Are",
        explicacion: "La pregunta con you usa Are.",
      },
      {
        enunciado: "What is ___ name?",
        opciones: ["your", "you", "yours", "my"],
        respuestaCorrecta: "your",
        explicacion: "Antes de un sustantivo va el posesivo your.",
      },
      {
        enunciado: "I am ___ student at Claret.",
        opciones: ["a", "an", "some", "any"],
        respuestaCorrecta: "a",
        explicacion: "Singular contable con a antes de student.",
      },
      {
        enunciado: "This is ___ eraser.",
        opciones: ["an", "a", "are", "is"],
        respuestaCorrecta: "an",
        explicacion: "Eraser empieza por vocal: an eraser.",
      },
      {
        enunciado: "Elige la frase correcta:",
        opciones: ["She is ten years old.", "She have ten years.", "She is ten year old.", "She ten years old."],
        respuestaCorrecta: "She is ten years old.",
        explicacion: "La edad usa is + número + years old.",
      },
      {
        enunciado: "'How are you?' ¿Qué significa?",
        opciones: ["¿Cómo estás?", "¿Cuántos años tienes?", "¿De dónde eres?", "¿Cómo te llamas?"],
        respuestaCorrecta: "¿Cómo estás?",
        explicacion: "How are you? es el saludo habitual.",
      },
      {
        enunciado: "I'm ___ Colombia.",
        opciones: ["from", "of", "at", "by"],
        respuestaCorrecta: "from",
        explicacion: "I'm from indica origen.",
      },
      {
        enunciado: "___ are you? — Fine, thanks.",
        opciones: ["How", "Where", "When", "Who"],
        respuestaCorrecta: "How",
        explicacion: "How are you? pregunta por el estado.",
      },
      {
        enunciado: "Elige el saludo para llegar a las 8 a. m.:",
        opciones: ["Good afternoon.", "Good morning.", "Good night.", "See you later."],
        respuestaCorrecta: "Good morning.",
        explicacion: "Por la mañana se dice Good morning.",
      },
      {
        enunciado: "We ___ ready.",
        opciones: ["are", "is", "am", "has"],
        respuestaCorrecta: "are",
        explicacion: "Con we se usa are.",
      },
    ],
  },
  {
    nivelIngles: "A1",
    familias: [
      {
        tema: "En la cafetería",
        titulos: [
          "Pedir un café con leche",
          "Pedir un té o un zumo",
          "Pedir algo para comer",
          "Repetir un pedido en la cafetería",
          "Preguntar por el menú del día",
        ],
        vocabulario: [
          { ingles: "Can I have a coffee?", espanol: "¿Me da un café?", ejemplo: "Can I have a coffee, please?" },
          { ingles: "a cup of tea", espanol: "una taza de té", ejemplo: "I'd like a cup of tea." },
          { ingles: "some water", espanol: "un poco de agua", ejemplo: "Can I have some water?" },
          { ingles: "the menu", espanol: "el menú", ejemplo: "Could I see the menu, please?" },
          { ingles: "a glass of milk", espanol: "un vaso de leche", ejemplo: "I would like a glass of milk." },
          { ingles: "hot chocolate", espanol: "chocolate caliente", ejemplo: "A hot chocolate, please." },
          { ingles: "without sugar", espanol: "sin azúcar", ejemplo: "Tea without sugar, please." },
          { ingles: "a fruit juice", espanol: "un zumo de frutas", ejemplo: "Can I have a fruit juice?" },
        ],
      },
      {
        tema: "Precios y dinero",
        titulos: [
          "Preguntar cuánto cuesta",
          "Preguntar el precio de dos cosas",
          "Pagar en efectivo",
          "Pagar con tarjeta",
          "Recibir el cambio",
        ],
        vocabulario: [
          { ingles: "How much is it?", espanol: "¿Cuánto cuesta?", ejemplo: "Excuse me, how much is it?" },
          { ingles: "How much are they?", espanol: "¿Cuánto cuestan?", ejemplo: "How much are they altogether?" },
          { ingles: "Here's your change", espanol: "Aquí tiene su cambio", ejemplo: "Here's your change, thank you." },
          { ingles: "I'll pay by card", espanol: "Pagaré con tarjeta", ejemplo: "I'll pay by card, please." },
          { ingles: "cheap", espanol: "barato", ejemplo: "This notebook is cheap." },
          { ingles: "expensive", espanol: "caro", ejemplo: "That bag is expensive." },
          { ingles: "in cash", espanol: "en efectivo", ejemplo: "I will pay in cash." },
          { ingles: "one euro", espanol: "un euro", ejemplo: "It costs one euro." },
        ],
      },
      {
        tema: "Comidas y bebidas",
        titulos: [
          "Nombrar desayunos comunes",
          "Pedir un sándwich",
          "Elegir una bebida fría",
          "Pedir agua sin gas",
          "Hablar de comida favorita",
        ],
        vocabulario: [
          { ingles: "a sandwich", espanol: "un sándwich", ejemplo: "I'd like a sandwich, please." },
          { ingles: "orange juice", espanol: "zumo de naranja", ejemplo: "Orange juice is my favourite drink." },
          { ingles: "a cup of coffee", espanol: "una taza de café", ejemplo: "A cup of coffee costs two euros." },
          { ingles: "a piece of cake", espanol: "un trozo de pastel", ejemplo: "Can I have a piece of cake?" },
          { ingles: "an apple", espanol: "una manzana", ejemplo: "I eat an apple at break." },
          { ingles: "a banana", espanol: "una banana", ejemplo: "She has a banana." },
          { ingles: "some cheese", espanol: "un poco de queso", ejemplo: "I want some cheese." },
          { ingles: "cold water", espanol: "agua fría", ejemplo: "I need cold water." },
        ],
      },
      {
        tema: "Números y cantidades",
        titulos: [
          "Números del uno al veinte",
          "Los números del veinte al cien",
          "Contar monedas",
          "Decir la hora de un pedido",
          "Cantidades: one, two, three",
        ],
        vocabulario: [
          { ingles: "twelve", espanol: "doce", ejemplo: "Twelve euros, please." },
          { ingles: "thirty", espanol: "treinta", ejemplo: "There are thirty chairs in the café." },
          { ingles: "two euros", espanol: "dos euros", ejemplo: "It costs two euros." },
          { ingles: "a hundred", espanol: "cien", ejemplo: "A hundred cents make one euro." },
          { ingles: "fifteen", espanol: "quince", ejemplo: "Fifteen students are here." },
          { ingles: "forty", espanol: "cuarenta", ejemplo: "Forty euros, please." },
          { ingles: "three euros", espanol: "tres euros", ejemplo: "The juice costs three euros." },
          { ingles: "half", espanol: "la mitad", ejemplo: "Half a sandwich, please." },
        ],
      },
      {
        tema: "Compras simples",
        titulos: [
          "Comprar una libreta",
          "Pedir ayuda a un dependiente",
          "Elegir entre dos productos",
          "Decir que no quieres algo",
          "Llevarse la compra",
        ],
        vocabulario: [
          { ingles: "Can I have this one?", espanol: "¿Me da este?", ejemplo: "Can I have this one, please?" },
          { ingles: "How much is this notebook?", espanol: "¿Cuánto cuesta esta libreta?", ejemplo: "How much is this notebook?" },
          { ingles: "I'll take it", espanol: "Me lo llevo", ejemplo: "I'll take it, thank you." },
          { ingles: "Do you have another colour?", espanol: "¿Tiene otro color?", ejemplo: "Do you have another colour?" },
          { ingles: "another one", espanol: "otro", ejemplo: "Can I have another one, please?" },
          { ingles: "this bag", espanol: "esta bolsa", ejemplo: "How much is this bag?" },
          { ingles: "That's fine", espanol: "Está bien así", ejemplo: "That's fine, thank you." },
          { ingles: "just looking", espanol: "solo estoy mirando", ejemplo: "Thanks, I'm just looking." },
        ],
      },
      {
        tema: "Cortesía en la tienda",
        titulos: [
          "Saludar al dependiente",
          "Decir please al pedir",
          "Dar las gracias por el cambio",
          "Responder a here you are",
          "Despedirse de la cajera",
        ],
        vocabulario: [
          { ingles: "Good morning", espanol: "Buenos días", ejemplo: "Good morning, how can I help?" },
          { ingles: "Thank you very much", espanol: "Muchas gracias", ejemplo: "Thank you very much for the change." },
          { ingles: "You're welcome", espanol: "De nada", ejemplo: "You're welcome, come again." },
          { ingles: "Here you are", espanol: "Aquí tienes", ejemplo: "Here you are, your coffee." },
          { ingles: "How can I help you?", espanol: "¿En qué puedo ayudarle?", ejemplo: "How can I help you?" },
          { ingles: "come again", espanol: "vuelva pronto", ejemplo: "Thank you, come again." },
          { ingles: "Thanks very much", espanol: "Muchas gracias (amable)", ejemplo: "Thanks very much for your help." },
          { ingles: "please come in", espanol: "pase, por favor", ejemplo: "Please come in, the shop is open." },
        ],
      },
      {
        tema: "How much",
        titulos: [
          "How much is it?",
          "How much are these?",
          "How much for the juice?",
          "Preguntar el total",
          "Comparar dos precios",
        ],
        vocabulario: [
          { ingles: "How much is the coffee?", espanol: "¿Cuánto cuesta el café?", ejemplo: "How much is the coffee?" },
          { ingles: "How much are these apples?", espanol: "¿Cuánto cuestan estas manzanas?", ejemplo: "How much are these apples?" },
          { ingles: "That's all together", espanol: "Eso es todo en total", ejemplo: "That's all together, eight euros." },
          { ingles: "It costs three euros", espanol: "Cuesta tres euros", ejemplo: "It costs three euros." },
          { ingles: "What's the price?", espanol: "¿Cuál es el precio?", ejemplo: "What's the price of the juice?" },
          { ingles: "two euros each", espanol: "dos euros cada uno", ejemplo: "They are two euros each." },
          { ingles: "altogether", espanol: "en total", ejemplo: "That is ten euros altogether." },
          { ingles: "more expensive", espanol: "más caro", ejemplo: "The cake is more expensive." },
        ],
      },
      {
        tema: "Pedidos y opciones",
        titulos: [
          "Would you like...?",
          "Sí, please / No, thanks",
          "Pedir con y sin azúcar",
          "Elegir tamaño pequeño o grande",
          "Añadir algo al pedido",
        ],
        vocabulario: [
          { ingles: "Would you like a drink?", espanol: "¿Quieres una bebida?", ejemplo: "Would you like a drink with your meal?" },
          { ingles: "Yes, please", espanol: "Sí, por favor", ejemplo: "Yes, please, I'd like some water." },
          { ingles: "No, thanks", espanol: "No, gracias", ejemplo: "No, thanks, I'm fine." },
          { ingles: "with sugar", espanol: "con azúcar", ejemplo: "I'd like a coffee with sugar." },
          { ingles: "I'd like", espanol: "Quisiera", ejemplo: "I'd like a sandwich, please." },
          { ingles: "something to drink", espanol: "algo para beber", ejemplo: "Can I have something to drink?" },
          { ingles: "without ice", espanol: "sin hielo", ejemplo: "Water without ice, please." },
          { ingles: "a big one", espanol: "uno grande", ejemplo: "I want a big one, please." },
        ],
      },
      {
        tema: "Sustantivos y artículos",
        titulos: [
          "a y an antes de sustantivos",
          "Plurales regulares: books, coffees",
          "some y any en pedidos",
          "This y these en la tienda",
          "Contar con there is y there are",
        ],
        vocabulario: [
          { ingles: "a bottle of water", espanol: "una botella de agua", ejemplo: "A bottle of water is on the table." },
          { ingles: "some bread", espanol: "algo de pan", ejemplo: "Can I have some bread, please?" },
          { ingles: "these cups", espanol: "estas tazas", ejemplo: "These cups are clean." },
          { ingles: "There is a café", espanol: "Hay una cafetería", ejemplo: "There is a café next to the school." },
          { ingles: "an egg", espanol: "un huevo", ejemplo: "I eat an egg for breakfast." },
          { ingles: "some apples", espanol: "unas manzanas", ejemplo: "Can I have some apples?" },
          { ingles: "these bottles", espanol: "estas botellas", ejemplo: "These bottles are cold." },
          { ingles: "There are two cups", espanol: "Hay dos tazas", ejemplo: "There are two cups on the table." },
        ],
      },
      {
        tema: "Situaciones cotidianas",
        titulos: [
          "Comprar en el quiosco",
          "Pedir en un puesto de comida",
          "Preguntar si hay mesa libre",
          "Pedir la cuenta",
          "Volver a pedir lo mismo",
        ],
        vocabulario: [
          { ingles: "Can I sit here?", espanol: "¿Puedo sentarme aquí?", ejemplo: "Can I sit here, please?" },
          { ingles: "The bill, please", espanol: "La cuenta, por favor", ejemplo: "The bill, please." },
          { ingles: "I'd like the same again", espanol: "Quiero lo mismo otra vez", ejemplo: "I'd like the same again, please." },
          { ingles: "Is this seat free?", espanol: "¿Está libre este asiento?", ejemplo: "Is this seat free?" },
          { ingles: "a free table", espanol: "una mesa libre", ejemplo: "Is there a free table?" },
          { ingles: "the same, please", espanol: "lo mismo, por favor", ejemplo: "I want the same, please." },
          { ingles: "at the counter", espanol: "en el mostrador", ejemplo: "Please pay at the counter." },
          { ingles: "two coffees", espanol: "dos cafés", ejemplo: "Two coffees, please." },
        ],
      },
    ],
    patrones: [
      {
        enunciado: "How ___ is this juice?",
        opciones: ["much", "many", "old", "long"],
        respuestaCorrecta: "much",
        explicacion: "Para preguntar un precio se usa 'How much'.",
      },
      {
        enunciado: "Completa el pedido: 'Can I ___ a coffee, please?'",
        opciones: ["have", "has", "having", "had"],
        respuestaCorrecta: "have",
        explicacion: "Tras Can I va el verbo en forma base: 'Can I have...?'.",
      },
      {
        enunciado: "How much ___ these two sandwiches?",
        opciones: ["are", "is", "do", "does"],
        respuestaCorrecta: "are",
        explicacion: "These two sandwiches es plural, por eso se usa are.",
      },
      {
        enunciado: "Elige la frase correcta:",
        opciones: ["I'd like some water, please.", "I like some water please me.", "I'd like water some.", "Please some water I want."],
        respuestaCorrecta: "I'd like some water, please.",
        explicacion: "I'd like es la forma cortés de pedir y some va antes del sustantivo.",
      },
      {
        enunciado: "'Here you are.' ¿Qué significa al entregar algo?",
        opciones: ["Aquí tienes.", "Aquí estoy.", "Hazlo aquí.", "Es tuyo para siempre."],
        respuestaCorrecta: "Aquí tienes.",
        explicacion: "Here you are se usa al entregar algo a otra persona.",
      },
      {
        enunciado: "Completa: 'I'll pay ___ card.'",
        opciones: ["by", "with", "in", "on"],
        respuestaCorrecta: "by",
        explicacion: "La colocación estándar es 'pay by card'.",
      },
      {
        enunciado: "How ___ are these bananas?",
        opciones: ["many", "much", "old", "long"],
        respuestaCorrecta: "many",
        explicacion: "Many va con contables plurales como bananas.",
      },
      {
        enunciado: "I'd like ___ sandwich, please.",
        opciones: ["a", "an", "some", "any"],
        respuestaCorrecta: "a",
        explicacion: "Un sándwich: a + singular contable.",
      },
      {
        enunciado: "___ much is the tea?",
        opciones: ["How", "What", "When", "Who"],
        respuestaCorrecta: "How",
        explicacion: "How much pregunta el precio.",
      },
      {
        enunciado: "The coffees ___ two euros.",
        opciones: ["are", "is", "do", "have"],
        respuestaCorrecta: "are",
        explicacion: "Coffees es plural: are.",
      },
      {
        enunciado: "I'll pay ___ cash.",
        opciones: ["in", "by", "on", "at"],
        respuestaCorrecta: "in",
        explicacion: "La expresión es pay in cash.",
      },
      {
        enunciado: "Elige la frase correcta:",
        opciones: ["Can I have a coffee, please?", "I have a coffee, please.", "Give me a coffee.", "Coffee, I have please."],
        respuestaCorrecta: "Can I have a coffee, please?",
        explicacion: "Can I have...? es la petición cortés natural.",
      },
      {
        enunciado: "Would you like ___ cup of tea?",
        opciones: ["a", "an", "the of", "one of"],
        respuestaCorrecta: "a",
        explicacion: "A cup of tea es la forma fija.",
      },
      {
        enunciado: "'Here you are' se usa para:",
        opciones: ["Al entregar algo a alguien.", "Al decir hola.", "Al pedir la cuenta.", "Al despedirse."],
        respuestaCorrecta: "Al entregar algo a alguien.",
        explicacion: "Here you are acompaña la entrega de algo.",
      },
      {
        enunciado: "How much ___ a ticket?",
        opciones: ["is", "are", "do", "have"],
        respuestaCorrecta: "is",
        explicacion: "A ticket es singular: is.",
      },
      {
        enunciado: "That ___ eight euros altogether.",
        opciones: ["is", "are", "do", "has"],
        respuestaCorrecta: "is",
        explicacion: "That es singular: is.",
      },
      {
        enunciado: "Do you have ___ colour?",
        opciones: ["another", "a another", "anothers", "others one"],
        respuestaCorrecta: "another",
        explicacion: "Another va directo antes del sustantivo singular.",
      },
      {
        enunciado: "Would ___ like a drink?",
        opciones: ["you", "yours", "me", "they"],
        respuestaCorrecta: "you",
        explicacion: "Would you like...? es la fórmula estándar.",
      },
    ],
  },
  {
    nivelIngles: "A2",
    familias: [
      {
        tema: "Lugares de la ciudad",
        titulos: [
          "Encontrar la biblioteca",
          "Buscar la farmacia",
          "Ir al mercado municipal",
          "Visitar el museo",
          "Cerca del parque central",
        ],
        vocabulario: [
          { ingles: "library", espanol: "biblioteca", ejemplo: "The library is open until eight." },
          { ingles: "pharmacy", espanol: "farmacia", ejemplo: "The pharmacy is on Main Street." },
          { ingles: "market", espanol: "mercado", ejemplo: "We buy fruit at the market." },
          { ingles: "museum", espanol: "museo", ejemplo: "The museum is near the park." },
          { ingles: "bank", espanol: "banco", ejemplo: "The bank is on this street." },
          { ingles: "park", espanol: "parque", ejemplo: "The park is near the school." },
          { ingles: "hospital", espanol: "hospital", ejemplo: "The hospital is two blocks away." },
          { ingles: "school", espanol: "escuela/colegio", ejemplo: "My school is across from the park." },
        ],
      },
      {
        tema: "Dar indicaciones",
        titulos: [
          "Seguir derecho dos manzanas",
          "Girar a la izquierda en la esquina",
          "Girar a la derecha tras el semáforo",
          "Cruzar la calle",
          "Preguntar si está lejos",
        ],
        vocabulario: [
          { ingles: "Go straight ahead", espanol: "Sigue derecho", ejemplo: "Go straight ahead for two blocks." },
          { ingles: "Turn left", espanol: "Gira a la izquierda", ejemplo: "Turn left at the corner." },
          { ingles: "Turn right", espanol: "Gira a la derecha", ejemplo: "Turn right after the traffic light." },
          { ingles: "Cross the street", espanol: "Cruza la calle", ejemplo: "Cross the street carefully." },
          { ingles: "at the corner", espanol: "en la esquina", ejemplo: "Turn left at the corner." },
          { ingles: "traffic light", espanol: "semáforo", ejemplo: "Stop at the traffic light." },
          { ingles: "on your right", espanol: "a tu derecha", ejemplo: "The bank is on your right." },
          { ingles: "on your left", espanol: "a tu izquierda", ejemplo: "The park is on your left." },
        ],
      },
      {
        tema: "Transporte urbano",
        titulos: [
          "Tomar el autobús",
          "Comprar un billete de metro",
          "Bajarse en la próxima parada",
          "Cambiar de línea",
          "Preguntar cada cuánto pasa",
        ],
        vocabulario: [
          { ingles: "bus stop", espanol: "parada de autobús", ejemplo: "The bus stop is outside the school." },
          { ingles: "ticket", espanol: "billete", ejemplo: "I need a ticket for the metro." },
          { ingles: "get off", espanol: "bajarse de un transporte", ejemplo: "I get off at the next stop." },
          { ingles: "line", espanol: "línea de metro", ejemplo: "Take line two to the centre." },
          { ingles: "bus", espanol: "autobús", ejemplo: "The bus arrives at eight." },
          { ingles: "metro station", espanol: "estación de metro", ejemplo: "The metro station is near here." },
          { ingles: "get on the bus", espanol: "subirse al autobús", ejemplo: "Get on the bus at the corner." },
          { ingles: "next stop", espanol: "próxima parada", ejemplo: "I get off at the next stop." },
        ],
      },
      {
        tema: "Preposiciones de lugar",
        titulos: [
          "Next to la panadería",
          "Across from el parque",
          "Between dos tiendas",
          "In front of la estación",
          "Behind el edificio",
        ],
        vocabulario: [
          { ingles: "next to", espanol: "al lado de", ejemplo: "The bakery is next to the bank." },
          { ingles: "across from", espanol: "frente a", ejemplo: "The park is across from the station." },
          { ingles: "between", espanol: "entre", ejemplo: "The shop is between two houses." },
          { ingles: "in front of", espanol: "delante de", ejemplo: "The car is in front of the hotel." },
          { ingles: "behind", espanol: "detrás de", ejemplo: "The park is behind the school." },
          { ingles: "near", espanol: "cerca de", ejemplo: "Is there a café near here?" },
          { ingles: "at the end", espanol: "al final", ejemplo: "The shop is at the end of the street." },
          { ingles: "around the corner", espanol: "a la vuelta de la esquina", ejemplo: "The pharmacy is around the corner." },
        ],
      },
      {
        tema: "Pedir ayuda",
        titulos: [
          "Preguntar por una dirección",
          "Pedir ayuda a un policía",
          "No entender una indicación",
          "Repetir más despacio",
          "Dar las gracias por la ayuda",
        ],
        vocabulario: [
          { ingles: "Could you help me?", espanol: "¿Podría ayudarme?", ejemplo: "Excuse me, could you help me?" },
          { ingles: "I'm lost", espanol: "Estoy perdido", ejemplo: "I'm lost, can you help me?" },
          { ingles: "Say that again, please", espanol: "Diga eso otra vez, por favor", ejemplo: "Say that again, please." },
          { ingles: "Thanks for your help", espanol: "Gracias por tu ayuda", ejemplo: "Thanks for your help, goodbye." },
          { ingles: "Excuse me, where is...?", espanol: "Perdone, ¿dónde está...?", ejemplo: "Excuse me, where is the library?" },
          { ingles: "Can you show me on the map?", espanol: "¿Puede mostrarme en el mapa?", ejemplo: "Can you show me on the map?" },
          { ingles: "I don't understand", espanol: "No entiendo", ejemplo: "I don't understand, sorry." },
          { ingles: "more slowly, please", espanol: "más despacio, por favor", ejemplo: "Say it more slowly, please." },
        ],
      },
      {
        tema: "Distancias y tiempo",
        titulos: [
          "A cinco minutos a pie",
          "A dos manzanas de aquí",
          "Al final de la calle",
          "¿Cuánto se tarda?",
          "Muy cerca de aquí",
        ],
        vocabulario: [
          { ingles: "five minutes on foot", espanol: "cinco minutos a pie", ejemplo: "It's five minutes on foot from here." },
          { ingles: "two blocks away", espanol: "a dos manzanas", ejemplo: "The station is two blocks away." },
          { ingles: "at the end of the street", espanol: "al final de la calle", ejemplo: "The shop is at the end of the street." },
          { ingles: "near here", espanol: "cerca de aquí", ejemplo: "Is there a café near here?" },
          { ingles: "far from here", espanol: "lejos de aquí", ejemplo: "Is the station far from here?" },
          { ingles: "a long way", espanol: "muy lejos", ejemplo: "It is a long way from school." },
          { ingles: "five minutes away", espanol: "a cinco minutos", ejemplo: "The market is five minutes away." },
          { ingles: "right here", espanol: "justo aquí", ejemplo: "The bus stop is right here." },
        ],
      },
      {
        tema: "En la estación",
        titulos: [
          "Comprar un billete sencillo",
          "Preguntar el andén",
          "Esperar el tren",
          "Preguntar la hora del próximo tren",
          "Perder el autobús",
        ],
        vocabulario: [
          { ingles: "single ticket", espanol: "billete sencillo", ejemplo: "I'd like a single ticket, please." },
          { ingles: "platform", espanol: "andén", ejemplo: "The train leaves from platform three." },
          { ingles: "wait for the train", espanol: "esperar el tren", ejemplo: "We wait for the train every morning." },
          { ingles: "next train", espanol: "próximo tren", ejemplo: "When is the next train to the centre?" },
          { ingles: "train station", espanol: "estación de tren", ejemplo: "The train station is downtown." },
          { ingles: "arrive", espanol: "llegar", ejemplo: "The train arrives at nine." },
          { ingles: "departure", espanol: "salida", ejemplo: "Check the departure time, please." },
          { ingles: "a return ticket", espanol: "un billete de ida y vuelta", ejemplo: "I'd like a return ticket." },
        ],
      },
      {
        tema: "Verbos de movimiento",
        titulos: [
          "Go straight ahead",
          "Turn left y turn right",
          "Walk past the bank",
          "Get on the bus",
          "Get off at the stop",
        ],
        vocabulario: [
          { ingles: "get on", espanol: "subirse a un transporte", ejemplo: "Get on the bus at the corner." },
          { ingles: "walk past", espanol: "pasar caminando por", ejemplo: "Walk past the bank and turn left." },
          { ingles: "go straight", espanol: "seguir derecho", ejemplo: "Go straight until the traffic light." },
          { ingles: "take the bus", espanol: "tomar el autobús", ejemplo: "I take the bus to school." },
          { ingles: "walk", espanol: "caminar", ejemplo: "We walk to school every day." },
          { ingles: "cross", espanol: "cruzar", ejemplo: "Cross the street carefully." },
          { ingles: "arrive at", espanol: "llegar a", ejemplo: "We arrive at school at eight." },
          { ingles: "leave", espanol: "salir / irse", ejemplo: "The bus leaves in five minutes." },
        ],
      },
      {
        tema: "Preguntas con where y how",
        titulos: [
          "Where is the station?",
          "How do I get to the museum?",
          "Is there a bank near here?",
          "Which bus goes downtown?",
          "How far is it?",
        ],
        vocabulario: [
          { ingles: "Where is the station?", espanol: "¿Dónde está la estación?", ejemplo: "Excuse me, where is the station?" },
          { ingles: "How do I get there?", espanol: "¿Cómo llego allí?", ejemplo: "How do I get there from here?" },
          { ingles: "Is there a bank near here?", espanol: "¿Hay un banco cerca de aquí?", ejemplo: "Is there a bank near here?" },
          { ingles: "How far is it?", espanol: "¿Qué tan lejos está?", ejemplo: "How far is it to the museum?" },
          { ingles: "Where is the pharmacy?", espanol: "¿Dónde está la farmacia?", ejemplo: "Where is the pharmacy?" },
          { ingles: "How do I get to school?", espanol: "¿Cómo llego al colegio?", ejemplo: "How do I get to school?" },
          { ingles: "Which street is it on?", espanol: "¿En qué calle está?", ejemplo: "Which street is it on?" },
          { ingles: "Is it far?", espanol: "¿Está lejos?", ejemplo: "Is it far? No, it is near." },
        ],
      },
      {
        tema: "Situaciones en la calle",
        titulos: [
          "Preguntar por un baño público",
          "Buscar una parada de taxi",
          "Cruzar con cuidado",
          "Preguntar por una calle concreta",
          "Perderse en el centro",
        ],
        vocabulario: [
          { ingles: "public restroom", espanol: "baño público", ejemplo: "Where is the public restroom?" },
          { ingles: "taxi stand", espanol: "parada de taxis", ejemplo: "The taxi stand is outside the hotel." },
          { ingles: "cross carefully", espanol: "cruzar con cuidado", ejemplo: "Cross carefully at the traffic light." },
          { ingles: "I can't find it", espanol: "No lo encuentro", ejemplo: "I can't find the street on this map." },
          { ingles: "on foot", espanol: "a pie", ejemplo: "We go on foot to the park." },
          { ingles: "a map", espanol: "un mapa", ejemplo: "I can't read this map." },
          { ingles: "a taxi", espanol: "un taxi", ejemplo: "We take a taxi downtown." },
          { ingles: "this way", espanol: "por aquí", ejemplo: "The library is this way." },
        ],
      },
    ],
    patrones: [
      {
        enunciado: "The bakery is ___ the bookstore.",
        opciones: ["next to", "since", "ago", "during"],
        respuestaCorrecta: "next to",
        explicacion: "Next to indica que un lugar está al lado de otro.",
      },
      {
        enunciado: "Go ___ ahead and turn left at the corner.",
        opciones: ["straight", "street", "strong", "sleep"],
        respuestaCorrecta: "straight",
        explicacion: "Go straight ahead significa seguir derecho.",
      },
      {
        enunciado: "The bus reaches the centre. Please ___ at the third stop.",
        opciones: ["get off", "get up", "get in", "take off"],
        respuestaCorrecta: "get off",
        explicacion: "Get off se usa para bajarse de un bus o tren.",
      },
      {
        enunciado: "Elige la pregunta correcta:",
        opciones: ["How do I get to the museum?", "How I get to the museum?", "How do get to museum?", "How to getting the museum?"],
        respuestaCorrecta: "How do I get to the museum?",
        explicacion: "En preguntas con do se mantiene el orden do + sujeto + verbo base.",
      },
      {
        enunciado: "There ___ a pharmacy near here.",
        opciones: ["is", "are", "have", "has"],
        respuestaCorrecta: "is",
        explicacion: "A pharmacy es singular, por eso se usa there is.",
      },
      {
        enunciado: "'It's across from the park.' ¿Qué significa?",
        opciones: ["Está frente al parque.", "Está al lado del parque.", "Está detrás del parque.", "Está dentro del parque."],
        respuestaCorrecta: "Está frente al parque.",
        explicacion: "Across from indica que algo está al otro lado, frente a otra cosa.",
      },
      {
        enunciado: "Go straight ___ until the corner.",
        opciones: ["ahead", "across", "behind", "since"],
        respuestaCorrecta: "ahead",
        explicacion: "Go straight ahead es seguir derecho.",
      },
      {
        enunciado: "The pharmacy is ___ the bank.",
        opciones: ["next to", "since", "ago", "during"],
        respuestaCorrecta: "next to",
        explicacion: "Next to indica justo al lado.",
      },
      {
        enunciado: "There is a taxi stand ___ here.",
        opciones: ["near", "between two", "across hours", "since"],
        respuestaCorrecta: "near",
        explicacion: "Near here es cerca de aquí.",
      },
      {
        enunciado: "The bus stop is ___ the school.",
        opciones: ["in front of", "since", "during", "ago"],
        respuestaCorrecta: "in front of",
        explicacion: "In front of indica delante de.",
      },
      {
        enunciado: "Please get ___ at the next stop.",
        opciones: ["off", "on", "in", "up yesterday"],
        respuestaCorrecta: "off",
        explicacion: "Get off es bajarse del transporte.",
      },
      {
        enunciado: "How ___ is it to the museum?",
        opciones: ["far", "many", "much old", "long time ago"],
        respuestaCorrecta: "far",
        explicacion: "How far pregunta la distancia.",
      },
      {
        enunciado: "___ is the library?",
        opciones: ["Where", "When", "Who", "What time"],
        respuestaCorrecta: "Where",
        explicacion: "Where pregunta el lugar.",
      },
      {
        enunciado: "Elige la pregunta correcta:",
        opciones: ["Where is the station?", "Where the station is?", "Is where the station?", "Station where is?"],
        respuestaCorrecta: "Where is the station?",
        explicacion: "Where va seguido del verbo is.",
      },
      {
        enunciado: "'Two blocks away' significa:",
        opciones: ["A dos manzanas de distancia.", "A dos horas en tren.", "Entre dos calles oscuras.", "Cerca del parque."],
        respuestaCorrecta: "A dos manzanas de distancia.",
        explicacion: "Blocks son manzanas de la ciudad.",
      },
      {
        enunciado: "Walk ___ the bank and turn left.",
        opciones: ["past", "since", "ago", "during"],
        respuestaCorrecta: "past",
        explicacion: "Walk past es pasar caminando por un lugar.",
      },
      {
        enunciado: "The train leaves ___ platform three.",
        opciones: ["from", "since", "during", "ago"],
        respuestaCorrecta: "from",
        explicacion: "From indica el punto de salida.",
      },
      {
        enunciado: "We take the bus ___ school.",
        opciones: ["to", "at clock", "since yesterday", "during"],
        respuestaCorrecta: "to",
        explicacion: "Take the bus to school es ir al colegio en autobús.",
      },
    ],
  },
  {
    nivelIngles: "A2",
    familias: [
      {
        tema: "Rutinas diarias",
        titulos: [
          "Despertarse temprano",
          "Desayunar antes de clase",
          "Ir al colegio en autobús",
          "Estudiar por la tarde",
          "Acostarse a las diez",
        ],
        vocabulario: [
          { ingles: "wake up", espanol: "despertarse", ejemplo: "I wake up at six every day." },
          { ingles: "have breakfast", espanol: "desayunar", ejemplo: "I have breakfast before school." },
          { ingles: "go to school", espanol: "ir al colegio", ejemplo: "We go to school by bus." },
          { ingles: "go to bed", espanol: "acostarse", ejemplo: "I go to bed at ten." },
          { ingles: "get up", espanol: "levantarse", ejemplo: "I get up at six." },
          { ingles: "have lunch", espanol: "almorzar", ejemplo: "We have lunch at school." },
          { ingles: "do homework", espanol: "hacer los deberes", ejemplo: "I do homework in the afternoon." },
          { ingles: "watch TV", espanol: "ver la televisión", ejemplo: "She watches TV at night." },
        ],
      },
      {
        tema: "Frecuencia",
        titulos: [
          "Siempre y normalmente",
          "A veces y rara vez",
          "Nunca hacer algo",
          "Adverbios con el verbo to be",
          "Preguntas sobre frecuencia",
        ],
        vocabulario: [
          { ingles: "usually", espanol: "normalmente", ejemplo: "I usually study after school." },
          { ingles: "sometimes", espanol: "a veces", ejemplo: "Sometimes I walk to school." },
          { ingles: "never", espanol: "nunca", ejemplo: "He never misses class." },
          { ingles: "hardly ever", espanol: "casi nunca", ejemplo: "She hardly ever watches TV." },
          { ingles: "always", espanol: "siempre", ejemplo: "I always arrive early." },
          { ingles: "often", espanol: "a menudo", ejemplo: "He often plays football." },
          { ingles: "every day", espanol: "todos los días", ejemplo: "We study English every day." },
          { ingles: "rarely", espanol: "rara vez", ejemplo: "I rarely watch TV." },
        ],
      },
      {
        tema: "Horario escolar",
        titulos: [
          "La primera clase a las ocho",
          "Recreo entre clases",
          "Clase de inglés los lunes",
          "Terminar la jornada a las tres",
          "Tareas para el fin de semana",
        ],
        vocabulario: [
          { ingles: "first period", espanol: "primera clase", ejemplo: "The first period starts at eight." },
          { ingles: "break time", espanol: "recreo", ejemplo: "We talk during break time." },
          { ingles: "timetable", espanol: "horario", ejemplo: "My timetable changes every term." },
          { ingles: "homework", espanol: "tarea", ejemplo: "We do our homework at home." },
          { ingles: "class starts", espanol: "la clase empieza", ejemplo: "Class starts at eight." },
          { ingles: "lunch break", espanol: "pausa para almorzar", ejemplo: "Lunch break is at one." },
          { ingles: "after school", espanol: "después del colegio", ejemplo: "We play after school." },
          { ingles: "the timetable", espanol: "el horario", ejemplo: "Check the timetable, please." },
        ],
      },
      {
        tema: "Planes con amigos",
        titulos: [
          "Quedar después de clase",
          "Ir al parque el sábado",
          "Ver una película juntos",
          "Cancelar un plan",
          "Confirmar la hora de encuentro",
        ],
        vocabulario: [
          { ingles: "hang out", espanol: "pasar el rato", ejemplo: "Let's hang out after class." },
          { ingles: "meet at the gate", espanol: "quedar en la puerta", ejemplo: "We meet at the gate at four." },
          { ingles: "catch a movie", espanol: "ver una película", ejemplo: "Let's catch a movie on Saturday." },
          { ingles: "call off", espanol: "cancelar", ejemplo: "Let's call off the plan because of rain." },
          { ingles: "this afternoon", espanol: "esta tarde", ejemplo: "Let's meet this afternoon." },
          { ingles: "at the park", espanol: "en el parque", ejemplo: "We meet at the park." },
          { ingles: "a film", espanol: "una película", ejemplo: "Shall we watch a film?" },
          { ingles: "on Saturday", espanol: "el sábado", ejemplo: "We hang out on Saturday." },
        ],
      },
      {
        tema: "Tercera persona singular",
        titulos: [
          "She works every day",
          "He studies English",
          "My brother plays football",
          "Does she like maths?",
          "Verbos que terminan en -es",
        ],
        vocabulario: [
          { ingles: "She studies", espanol: "Ella estudia", ejemplo: "She studies English every evening." },
          { ingles: "He plays", espanol: "Él juega", ejemplo: "He plays football on Fridays." },
          { ingles: "Does she work?", espanol: "¿Ella trabaja?", ejemplo: "Does she work on Saturdays?" },
          { ingles: "goes", espanol: "va", ejemplo: "My sister goes to dance class." },
          { ingles: "He studies", espanol: "Él estudia", ejemplo: "He studies every day." },
          { ingles: "She plays", espanol: "Ella juega", ejemplo: "She plays basketball." },
          { ingles: "It works", espanol: "Funciona", ejemplo: "It works well." },
          { ingles: "Does he like...?", espanol: "¿Le gusta...?", ejemplo: "Does he like sport?" },
        ],
      },
      {
        tema: "Presente simple",
        titulos: [
          "I live near the school",
          "We study together",
          "They walk to class",
          "Negativas con don't",
          "Preguntas con do y does",
        ],
        vocabulario: [
          { ingles: "I live", espanol: "Yo vivo", ejemplo: "I live near the school." },
          { ingles: "We study", espanol: "Estudiamos", ejemplo: "We study together in the library." },
          { ingles: "They don't walk", espanol: "Ellos no caminan", ejemplo: "They don't walk to school." },
          { ingles: "Do you like", espanol: "¿Te gusta?", ejemplo: "Do you like maths?" },
          { ingles: "I get up", espanol: "Me levanto", ejemplo: "I get up early." },
          { ingles: "She reads", espanol: "Ella lee", ejemplo: "She reads a book." },
          { ingles: "You don't like", espanol: "No te gusta (a ti)", ejemplo: "You don't like tea." },
          { ingles: "We don't watch", espanol: "No vemos", ejemplo: "We don't watch TV." },
        ],
      },
      {
        tema: "Días y horas",
        titulos: [
          "Los días de la semana",
          "La hora en punto",
          "Y cuarto y media hora",
          "Por la mañana y por la tarde",
          "El fin de semana",
        ],
        vocabulario: [
          { ingles: "Monday", espanol: "lunes", ejemplo: "We have English on Monday." },
          { ingles: "half past eight", espanol: "las ocho y media", ejemplo: "The bus arrives at half past eight." },
          { ingles: "a quarter past five", espanol: "las cinco y cuarto", ejemplo: "I get home at a quarter past five." },
          { ingles: "on Sunday", espanol: "el domingo", ejemplo: "We visit my grandparents on Sunday." },
          { ingles: "Tuesday", espanol: "martes", ejemplo: "We have English on Tuesday." },
          { ingles: "Wednesday", espanol: "miércoles", ejemplo: "Wednesday is maths day." },
          { ingles: "at half past seven", espanol: "a las siete y media", ejemplo: "We leave at half past seven." },
          { ingles: "at night", espanol: "por la noche", ejemplo: "I study at night." },
        ],
      },
      {
        tema: "Actividades de estudio",
        titulos: [
          "Tomar apuntes",
          "Leer un capítulo",
          "Hacer ejercicios de inglés",
          "Repasar vocabulario",
          "Entregar la tarea",
        ],
        vocabulario: [
          { ingles: "take notes", espanol: "tomar apuntes", ejemplo: "I take notes in every class." },
          { ingles: "read a chapter", espanol: "leer un capítulo", ejemplo: "We read a chapter of the book." },
          { ingles: "review vocabulary", espanol: "repasar vocabulario", ejemplo: "I review vocabulary before the quiz." },
          { ingles: "hand in", espanol: "entregar una tarea", ejemplo: "Please hand in your homework on Friday." },
          { ingles: "listen to the teacher", espanol: "escuchar al profesor", ejemplo: "Listen to the teacher, please." },
          { ingles: "answer questions", espanol: "responder preguntas", ejemplo: "Answer the questions in class." },
          { ingles: "work in pairs", espanol: "trabajar en parejas", ejemplo: "Work in pairs, please." },
          { ingles: "understand", espanol: "entender", ejemplo: "I understand the lesson." },
        ],
      },
      {
        tema: "Hábitos saludables",
        titulos: [
          "Hacer ejercicio por la mañana",
          "Comer fruta a media mañana",
          "Dormir ocho horas",
          "Caminar después de comer",
          "Beber agua durante el día",
        ],
        vocabulario: [
          { ingles: "do exercise", espanol: "hacer ejercicio", ejemplo: "I do exercise before breakfast." },
          { ingles: "eat fruit", espanol: "comer fruta", ejemplo: "I eat fruit at break time." },
          { ingles: "sleep eight hours", espanol: "dormir ocho horas", ejemplo: "I sleep eight hours every night." },
          { ingles: "drink water", espanol: "beber agua", ejemplo: "We drink water during the day." },
          { ingles: "run", espanol: "correr", ejemplo: "I run in the park." },
          { ingles: "drink milk", espanol: "tomar leche", ejemplo: "She drinks milk for breakfast." },
          { ingles: "read before bed", espanol: "leer antes de dormir", ejemplo: "I read before bed." },
          { ingles: "take a walk", espanol: "dar un paseo", ejemplo: "We take a walk after lunch." },
        ],
      },
      {
        tema: "Organizar la semana",
        titulos: [
          "Planear el lunes",
          "Preparar la mochila la noche antes",
          "Anotar las tareas",
          "Elegir un club escolar",
          "Repasar antes del examen",
        ],
        vocabulario: [
          { ingles: "get the bag ready", espanol: "preparar la mochila", ejemplo: "I get the bag ready at night." },
          { ingles: "write down", espanol: "anotar", ejemplo: "Write down the homework in your notebook." },
          { ingles: "join a club", espanol: "unirse a un club", ejemplo: "I want to join the art club." },
          { ingles: "revise before the test", espanol: "repasar antes del examen", ejemplo: "Revise before the test tomorrow." },
          { ingles: "make a list", espanol: "hacer una lista", ejemplo: "Make a list of your tasks." },
          { ingles: "on Monday", espanol: "el lunes", ejemplo: "We start on Monday." },
          { ingles: "after class", espanol: "después de clase", ejemplo: "Study after class." },
          { ingles: "this week", espanol: "esta semana", ejemplo: "This week is busy." },
        ],
      },
    ],
    patrones: [
      {
        enunciado: "She ___ her English vocabulary every day.",
        opciones: ["practices", "practice", "practicing", "are practice"],
        respuestaCorrecta: "practices",
        explicacion: "En presente simple, la tercera persona singular lleva -s: practices.",
      },
      {
        enunciado: "I ___ study in the afternoon.",
        opciones: ["usually", "yesterday", "tomorrow", "now"],
        respuestaCorrecta: "usually",
        explicacion: "Usually es un adverbio de frecuencia compatible con el presente simple.",
      },
      {
        enunciado: "___ your brother play football on Fridays?",
        opciones: ["Does", "Do", "Is", "Has"],
        respuestaCorrecta: "Does",
        explicacion: "Con tercera persona singular en preguntas se usa Does + verbo base.",
      },
      {
        enunciado: "He is ___ late for the first period.",
        opciones: ["often", "oftenly", "much often", "more oftenly"],
        respuestaCorrecta: "often",
        explicacion: "El adverbio de frecuencia correcto es often; no existe oftenly.",
      },
      {
        enunciado: "They ___ skip their study sessions.",
        opciones: ["don't", "doesn't", "aren't", "isn't"],
        respuestaCorrecta: "don't",
        explicacion: "Con they y un verbo de acción se usa don't + forma base.",
      },
      {
        enunciado: "Let's ___ out after class on Friday.",
        opciones: ["hang", "hangs", "hanging", "hanged"],
        respuestaCorrecta: "hang",
        explicacion: "Tras Let's va el infinitivo sin to: let's hang out.",
      },
      {
        enunciado: "He ___ up at six every day.",
        opciones: ["gets", "get", "getting", "get up yesterday"],
        respuestaCorrecta: "gets",
        explicacion: "Tercera persona: he gets up.",
      },
      {
        enunciado: "She ___ her homework in the afternoon.",
        opciones: ["does", "do", "doing", "do yesterday"],
        respuestaCorrecta: "does",
        explicacion: "She does homework es la forma correcta.",
      },
      {
        enunciado: "They ___ football on Fridays.",
        opciones: ["play", "plays", "playing", "played yesterday"],
        respuestaCorrecta: "play",
        explicacion: "Con they el verbo va sin -s.",
      },
      {
        enunciado: "___ she speak English?",
        opciones: ["Does", "Do", "Is does", "Has"],
        respuestaCorrecta: "Does",
        explicacion: "Pregunta en presente con she: Does.",
      },
      {
        enunciado: "I ___ never late for class.",
        opciones: ["am", "is", "are", "has"],
        respuestaCorrecta: "am",
        explicacion: "Con I se usa am.",
      },
      {
        enunciado: "He doesn't ___ TV at night.",
        opciones: ["watch", "watches", "watching", "watched yesterday"],
        respuestaCorrecta: "watch",
        explicacion: "Tras doesn't va el verbo base: watch.",
      },
      {
        enunciado: "We study ___ Monday.",
        opciones: ["on", "in", "at", "since day"],
        respuestaCorrecta: "on",
        explicacion: "Los días de la semana llevan on.",
      },
      {
        enunciado: "She goes to school ___ bus.",
        opciones: ["by", "with car of", "at bus", "on yesterday"],
        respuestaCorrecta: "by",
        explicacion: "By bus es en autobús.",
      },
      {
        enunciado: "My brother ___ in Bogotá.",
        opciones: ["lives", "live", "living", "lived yesterday"],
        respuestaCorrecta: "lives",
        explicacion: "My brother es tercera persona: lives.",
      },
      {
        enunciado: "Do you ___ breakfast every morning?",
        opciones: ["have", "has", "having", "haves"],
        respuestaCorrecta: "have",
        explicacion: "Tras Do va la forma base: have.",
      },
      {
        enunciado: "Usually, I ___ English after lunch.",
        opciones: ["study", "studies", "studying", "studied"],
        respuestaCorrecta: "study",
        explicacion: "Con I el presente no lleva -s.",
      },
      {
        enunciado: "Elige la frase correcta:",
        opciones: ["He plays tennis well.", "He play tennis well.", "He plays tennis good.", "He playing tennis well."],
        respuestaCorrecta: "He plays tennis well.",
        explicacion: "He + verbo con -s y well como adverbio.",
      },
    ],
  },
  {
    nivelIngles: "B1",
    familias: [
      {
        tema: "Cambios y devoluciones",
        titulos: [
          "Cambiar una talla",
          "Pedir un reembolso",
          "Devolver un artículo defectuoso",
          "Elegir entre cambio y crédito",
          "Explicar el motivo del cambio",
        ],
        vocabulario: [
          { ingles: "exchange", espanol: "cambiar por otro", ejemplo: "Can I exchange this for a larger size?" },
          { ingles: "refund", espanol: "reembolso", ejemplo: "I'd like a refund, please." },
          { ingles: "return", espanol: "devolver", ejemplo: "I want to return this jacket." },
          { ingles: "store credit", espanol: "crédito de la tienda", ejemplo: "Would you accept store credit instead?" },
          { ingles: "exchange it", espanol: "cambiarlo", ejemplo: "Can I exchange it for another?" },
          { ingles: "return it", espanol: "devolverlo", ejemplo: "I'd like to return it." },
          { ingles: "a full refund", espanol: "un reembolso completo", ejemplo: "I want a full refund." },
          { ingles: "broken", espanol: "roto / averiado", ejemplo: "The phone arrived broken." },
        ],
      },
      {
        tema: "Recibos y garantía",
        titulos: [
          "Guardar el recibo",
          "Mostrar el comprobante de compra",
          "Preguntar por la garantía",
          "Reclamar con el recibo perdido",
          "Revisar la fecha de caducidad",
        ],
        vocabulario: [
          { ingles: "receipt", espanol: "recibo", ejemplo: "Here is the receipt for the purchase." },
          { ingles: "proof of purchase", espanol: "comprobante de compra", ejemplo: "I have proof of purchase in my bag." },
          { ingles: "warranty", espanol: "garantía", ejemplo: "The warranty covers this fault." },
          { ingles: "expiry date", espanol: "fecha de caducidad", ejemplo: "Check the expiry date on the box." },
          { ingles: "keep the receipt", espanol: "guardar el recibo", ejemplo: "Keep the receipt, please." },
          { ingles: "under warranty", espanol: "en garantía", ejemplo: "It is still under warranty." },
          { ingles: "the invoice", espanol: "la factura", ejemplo: "Send me the invoice." },
          { ingles: "two years", espanol: "dos años", ejemplo: "The warranty lasts two years." },
        ],
      },
      {
        tema: "Quejas educadas",
        titulos: [
          "Quejarse por un servicio lento",
          "Informar de un producto roto",
          "Quejarse de un error en el pedido",
          "Mantener la calma al reclamar",
          "Escalar el problema al encargado",
        ],
        vocabulario: [
          { ingles: "complaint", espanol: "queja", ejemplo: "I'd like to make a complaint." },
          { ingles: "faulty", espanol: "defectuoso", ejemplo: "The faulty lamp stopped working." },
          { ingles: "mix-up", espanol: "confusión / error", ejemplo: "There's been a mix-up with my order." },
          { ingles: "manager", espanol: "encargado", ejemplo: "Could I speak to the manager, please?" },
          { ingles: "there's a problem", espanol: "hay un problema", ejemplo: "There's a problem with my order." },
          { ingles: "not working", espanol: "no funciona", ejemplo: "The clock is not working." },
          { ingles: "damaged", espanol: "dañado", ejemplo: "The box arrived damaged." },
          { ingles: "the person in charge", espanol: "la persona responsable", ejemplo: "Can I speak to the person in charge?" },
        ],
      },
      {
        tema: "Disculpas y explicaciones",
        titulos: [
          "Pedir disculpas por un error",
          "Explicar un malentendido",
          "Aceptar una disculpa",
          "Asumir la responsabilidad",
          "Ofrecer una solución",
        ],
        vocabulario: [
          { ingles: "I'm sorry", espanol: "Lo siento", ejemplo: "I'm sorry for the confusion." },
          { ingles: "apologise", espanol: "disculparse", ejemplo: "I apologise for the delay." },
          { ingles: "misunderstanding", espanol: "malentendido", ejemplo: "It was just a misunderstanding." },
          { ingles: "my fault", espanol: "culpa mía", ejemplo: "I think it's my fault." },
          { ingles: "please accept my apologies", espanol: "acepte mis disculpas", ejemplo: "Please accept my apologies for the delay." },
          { ingles: "a misunderstanding", espanol: "un malentendido", ejemplo: "It was just a misunderstanding." },
          { ingles: "apologise for", espanol: "pedir perdón por", ejemplo: "I apologise for the delay." },
          { ingles: "explain what happened", espanol: "explicar qué pasó", ejemplo: "Let me explain what happened." },
        ],
      },
      {
        tema: "Resolver problemas",
        titulos: [
          "Encontrar una solución justa",
          "Negociar un descuento",
          "Proponer un reemplazo",
          "Acordar una fecha de entrega",
          "Seguir el estado de un pedido",
        ],
        vocabulario: [
          { ingles: "sort out", espanol: "resolver un problema", ejemplo: "We'll sort out the problem today." },
          { ingles: "look into", espanol: "investigar / revisar", ejemplo: "Could you look into this order?" },
          { ingles: "replacement", espanol: "reemplazo", ejemplo: "They sent a replacement yesterday." },
          { ingles: "deadline", espanol: "fecha límite", ejemplo: "The new deadline is Friday." },
          { ingles: "solve the problem", espanol: "resolver el problema", ejemplo: "We need to solve the problem." },
          { ingles: "check the details", espanol: "revisar los detalles", ejemplo: "Check the details, please." },
          { ingles: "a solution", espanol: "una solución", ejemplo: "Is there a solution?" },
          { ingles: "as soon as possible", espanol: "lo antes posible", ejemplo: "Please reply as soon as possible." },
        ],
      },
      {
        tema: "Compras online",
        titulos: [
          "Recibir un artículo equivocado",
          "Pedir la devolución del dinero",
          "Contactar con atención al cliente",
          "Rastrear un paquete",
          "Cancelar una compra",
        ],
        vocabulario: [
          { ingles: "wrong item", espanol: "artículo equivocado", ejemplo: "They sent the wrong item again." },
          { ingles: "track the parcel", espanol: "rastrear el paquete", ejemplo: "I can't track the parcel online." },
          { ingles: "customer service", espanol: "atención al cliente", ejemplo: "Customer service answered quickly." },
          { ingles: "cancel the order", espanol: "cancelar el pedido", ejemplo: "I need to cancel the order." },
          { ingles: "online order", espanol: "pedido en línea", ejemplo: "My online order is late." },
          { ingles: "delivery address", espanol: "dirección de envío", ejemplo: "Write your delivery address." },
          { ingles: "the parcel", espanol: "el paquete", ejemplo: "The parcel arrives tomorrow." },
          { ingles: "wrong size", espanol: "talla incorrecta", ejemplo: "They sent the wrong size." },
        ],
      },
      {
        tema: "Tallas y medidas",
        titulos: [
          "Probarse una prenda",
          "Pedir una talla más grande",
          "Explicar que algo aprieta",
          "Cambiar de color",
          "Medir antes de comprar",
        ],
        vocabulario: [
          { ingles: "try on", espanol: "probarse ropa", ejemplo: "Can I try on this shirt?" },
          { ingles: "a larger size", espanol: "una talla más grande", ejemplo: "Do you have a larger size?" },
          { ingles: "too tight", espanol: "demasiado ajustado", ejemplo: "These shoes are too tight." },
          { ingles: "a different colour", espanol: "otro color", ejemplo: "I'd prefer a different colour." },
          { ingles: "too big", espanol: "demasiado grande", ejemplo: "These shoes are too big." },
          { ingles: "too small", espanol: "demasiado pequeño", ejemplo: "The shirt is too small." },
          { ingles: "the right size", espanol: "la talla correcta", ejemplo: "Is this the right size?" },
          { ingles: "try it on", espanol: "probarlo", ejemplo: "Can I try it on, please?" },
        ],
      },
      {
        tema: "Servicio al cliente",
        titulos: [
          "Explicar el problema con claridad",
          "Preguntar quién puede ayudar",
          "Esperar a un encargado",
          "Agradecer la ayuda recibida",
          "Dejar una queja por escrito",
        ],
        vocabulario: [
          { ingles: "Could you help me?", espanol: "¿Podría ayudarme?", ejemplo: "Excuse me, could you help me with this?" },
          { ingles: "wait for the assistant", espanol: "esperar al dependiente", ejemplo: "I'll wait for the assistant here." },
          { ingles: "thank you for your help", espanol: "gracias por su ayuda", ejemplo: "Thank you for your help today." },
          { ingles: "put it in writing", espanol: "ponerlo por escrito", ejemplo: "Could you put it in writing, please?" },
          { ingles: "at your service", espanol: "a su servicio", ejemplo: "We are at your service." },
          { ingles: "in writing", espanol: "por escrito", ejemplo: "Please put it in writing." },
          { ingles: "contact us", espanol: "contáctenos", ejemplo: "Contact us if you need help." },
          { ingles: "we are here to help", espanol: "estamos para ayudarle", ejemplo: "We are here to help you." },
        ],
      },
      {
        tema: "Lenguaje de reclamación",
        titulos: [
          "I'm afraid there's a problem",
          "There's been a mix-up",
          "It doesn't work",
          "Quisiera hablar con el encargado",
          "¿Podría revisarlo?",
        ],
        vocabulario: [
          { ingles: "I'm afraid there's a problem", espanol: "Me temo que hay un problema", ejemplo: "I'm afraid there's a problem with the bill." },
          { ingles: "It doesn't work", espanol: "No funciona", ejemplo: "It doesn't work after two days." },
          { ingles: "I'd like to speak to a manager", espanol: "Quisiera hablar con el encargado", ejemplo: "I'd like to speak to a manager, please." },
          { ingles: "Could you look into it?", espanol: "¿Podría revisarlo?", ejemplo: "Could you look into it before Monday?" },
          { ingles: "I'm afraid", espanol: "Me temo que", ejemplo: "I'm afraid the item is broken." },
          { ingles: "I'd like to complain", espanol: "Quisiera reclamar", ejemplo: "I'd like to complain about the delay." },
          { ingles: "sort this out", espanol: "resolver esto", ejemplo: "Can you sort this out?" },
          { ingles: "let me check", espanol: "déjeme comprobar", ejemplo: "Let me check your order." },
        ],
      },
      {
        tema: "Cortesía y firmeza",
        titulos: [
          "Ser claro sin sonar rudo",
          "Usar could y would",
          "Insistir con respeto",
          "Confirmar lo acordado",
          "Cerrar la conversación",
        ],
        vocabulario: [
          { ingles: "Could you check", espanol: "¿Podría comprobar?", ejemplo: "Could you check the price again?" },
          { ingles: "Would you mind", espanol: "¿Le importaría...?", ejemplo: "Would you mind waiting a moment?" },
          { ingles: "to be fair", espanol: "para ser justos", ejemplo: "To be fair, the service was slow." },
          { ingles: "that's settled", espanol: "quedo claro / arreglado", ejemplo: "That's settled, thank you." },
          { ingles: "if you don't mind", espanol: "si no le importa", ejemplo: "If you don't mind, I'd like a refund." },
          { ingles: "to be honest", espanol: "siendo honestos", ejemplo: "To be honest, I'm not happy." },
          { ingles: "with all due respect", espanol: "con todo respeto", ejemplo: "With all due respect, that's not fair." },
          { ingles: "let's agree", espanol: "pongámonos de acuerdo", ejemplo: "Let's agree on a solution." },
        ],
      },
    ],
    patrones: [
      {
        enunciado: "This shirt is too small. Can I ___ it for a larger size?",
        opciones: ["exchange", "cook", "fly", "paint"],
        respuestaCorrecta: "exchange",
        explicacion: "Exchange se usa para cambiar un producto por otro.",
      },
      {
        enunciado: "Keep the ___ in case you need a refund.",
        opciones: ["receipt", "recipe", "corner", "ladder"],
        respuestaCorrecta: "receipt",
        explicacion: "Receipt es el recibo de compra; recipe es una receta de cocina.",
      },
      {
        enunciado: "'We can either issue store credit or swap it today.' 'Swap' means:",
        opciones: ["Intercambiar por otro.", "Borrar el historial.", "Subir el precio.", "Cancelar la cuenta."],
        respuestaCorrecta: "Intercambiar por otro.",
        explicacion: "Swap significa intercambiar o cambiar algo por otra cosa.",
      },
      {
        enunciado: "Could you help me ___ a replacement?",
        opciones: ["find", "to find", "finding", "finds"],
        respuestaCorrecta: "find",
        explicacion: "Después de Could you va el verbo en forma base: help me find.",
      },
      {
        enunciado: "I think there's been a mix-up ___ my order.",
        opciones: ["with", "in", "at", "for"],
        respuestaCorrecta: "with",
        explicacion: "La colocación natural es 'a mix-up with my order'.",
      },
      {
        enunciado: "I'm sorry ___ the delay.",
        opciones: ["for", "of", "with", "by"],
        respuestaCorrecta: "for",
        explicacion: "Se pide disculpas 'for' algo: I'm sorry for the delay.",
      },
      {
        enunciado: "Can I change this ___ a smaller size?",
        opciones: ["for", "to size", "with yesterday", "in of"],
        respuestaCorrecta: "for",
        explicacion: "Change something for another indica el destino del cambio.",
      },
      {
        enunciado: "The warranty ___ two years.",
        opciones: ["lasts", "last is", "lasting two", "lasted yesterday ago"],
        respuestaCorrecta: "lasts",
        explicacion: "La garantía dura (lasts) dos años.",
      },
      {
        enunciado: "I'm sorry ___ the mistake.",
        opciones: ["for", "to", "of yesterday", "with"],
        respuestaCorrecta: "for",
        explicacion: "Sorry for + nombre del error.",
      },
      {
        enunciado: "We can ___ a replacement today.",
        opciones: ["send", "sends", "sending", "to sending"],
        respuestaCorrecta: "send",
        explicacion: "Tras can va el verbo base: send.",
      },
      {
        enunciado: "'Faulty' describe algo que:",
        opciones: ["no funciona bien", "cuesta mucho", "llegó tarde", "es de otra talla"],
        respuestaCorrecta: "no funciona bien",
        explicacion: "Faulty es defectuoso o averiado.",
      },
      {
        enunciado: "Keep your ___ to claim a refund.",
        opciones: ["receipt", "recipient", "recipe", "reception"],
        respuestaCorrecta: "receipt",
        explicacion: "El recibo prueba la compra para un reembolso.",
      },
      {
        enunciado: "The parcel arrived ___.",
        opciones: ["damaged", "damage", "damages", "damaging"],
        respuestaCorrecta: "damaged",
        explicacion: "Arrived damaged es el participio correcto.",
      },
      {
        enunciado: "I'd like to ___ an exchange.",
        opciones: ["make", "make to", "making yesterday", "do to"],
        respuestaCorrecta: "make",
        explicacion: "Make an exchange es realizar un cambio.",
      },
      {
        enunciado: "Could you look ___ my order, please?",
        opciones: ["into", "inside yesterday", "after clock", "at to"],
        respuestaCorrecta: "into",
        explicacion: "Look into es investigar o revisar un caso.",
      },
      {
        enunciado: "It is still ___ warranty.",
        opciones: ["under", "below yesterday", "underneath of", "in of"],
        respuestaCorrecta: "under",
        explicacion: "Under warranty significa en garantía.",
      },
      {
        enunciado: "___ sorry for the delay.",
        opciones: ["I'm", "I", "Me", "My"],
        respuestaCorrecta: "I'm",
        explicacion: "I'm sorry es la forma estándar de disculparse.",
      },
      {
        enunciado: "Elige la forma cortés de pedir un reembolso:",
        opciones: ["I demand a refund now.", "I'd like a refund, please.", "Refund. Give it.", "You owe me money."],
        respuestaCorrecta: "I'd like a refund, please.",
        explicacion: "I'd like... please es cortés y claro.",
      },
    ],
  },
  {
    nivelIngles: "B1",
    familias: [
      {
        tema: "Opiniones personales",
        titulos: [
          "Dar tu punto de vista",
          "Opinar sobre un libro",
          "Decir que estás de acuerdo",
          "Discrepar con respeto",
          "Matizar una opinión",
        ],
        vocabulario: [
          { ingles: "in my opinion", espanol: "en mi opinión", ejemplo: "In my opinion, the plan works." },
          { ingles: "I agree", espanol: "estoy de acuerdo", ejemplo: "I agree with your idea." },
          { ingles: "I disagree", espanol: "no estoy de acuerdo", ejemplo: "I disagree for two reasons." },
          { ingles: "point of view", espanol: "punto de vista", ejemplo: "From my point of view, it's fair." },
          { ingles: "I think that", espanol: "Creo que", ejemplo: "I think that is fair." },
          { ingles: "in my view", espanol: "a mi parecer", ejemplo: "In my view, it works." },
          { ingles: "as far as I'm concerned", espanol: "por lo que a mí respecta", ejemplo: "As far as I'm concerned, it's fine." },
          { ingles: "personally", espanol: "personalmente", ejemplo: "Personally, I prefer it." },
        ],
      },
      {
        tema: "Preferencias",
        titulos: [
          "Preferir caminar a esperar",
          "Elegir entre dos opciones",
          "I'd rather stay in",
          "Preferir antes que salir",
          "Explicar una preferencia",
        ],
        vocabulario: [
          { ingles: "I'd rather walk", espanol: "prefiero caminar", ejemplo: "I'd rather walk than wait in traffic." },
          { ingles: "would prefer", espanol: "preferiría", ejemplo: "I would prefer the morning class." },
          { ingles: "than", espanol: "que (en comparaciones)", ejemplo: "I'd rather stay in than go out." },
          { ingles: "either", espanol: "cualquiera de los dos", ejemplo: "Either option is fine with me." },
          { ingles: "would rather", espanol: "preferiría (elección)", ejemplo: "I would rather stay." },
          { ingles: "prefer... to...", espanol: "preferir... a...", ejemplo: "I prefer tea to coffee." },
          { ingles: "neither", espanol: "ninguno de los dos", ejemplo: "I want neither option." },
          { ingles: "both", espanol: "ambos", ejemplo: "Both ideas are good." },
        ],
      },
      {
        tema: "Contrastes",
        titulos: [
          "Aunque llovía, salimos",
          "However en una respuesta",
          "Despite the rain",
          "While en comparaciones",
          "Contrastar dos ideas",
        ],
        vocabulario: [
          { ingles: "although", espanol: "aunque", ejemplo: "Although it rained, we practiced." },
          { ingles: "however", espanol: "sin embargo", ejemplo: "The plan is bold; however, it's realistic." },
          { ingles: "despite", espanol: "a pesar de", ejemplo: "Despite the delay, we finished." },
          { ingles: "while", espanol: "mientras que / aunque", ejemplo: "While the price is high, the quality is great." },
          { ingles: "but", espanol: "pero", ejemplo: "It is cheap, but useful." },
          { ingles: "yet", espanol: "aun así / sin embargo", ejemplo: "It was hard, yet enjoyable." },
          { ingles: "in contrast", espanol: "en contraste", ejemplo: "In contrast, the other plan failed." },
          { ingles: "on the other hand", espanol: "por otro lado", ejemplo: "On the other hand, it saves time." },
        ],
      },
      {
        tema: "Experiencias pasadas",
        titulos: [
          "Contar un viaje pasado",
          "Hablar de un curso anterior",
          "Recordar una clase especial",
          "Narrar un error divertido",
          "Usar used to",
        ],
        vocabulario: [
          { ingles: "I went", espanol: "fui", ejemplo: "I went to London last summer." },
          { ingles: "I saw", espanol: "vi", ejemplo: "I saw a great exhibition there." },
          { ingles: "we visited", espanol: "visitamos", ejemplo: "We visited the museum in the morning." },
          { ingles: "used to", espanol: "solía", ejemplo: "I used to live near the park." },
          { ingles: "I travelled", espanol: "Viajé", ejemplo: "I travelled by train last year." },
          { ingles: "we lived", espanol: "vivíamos", ejemplo: "We lived near the coast." },
          { ingles: "when I was young", espanol: "cuando era joven", ejemplo: "When I was young, I drew daily." },
          { ingles: "last summer", espanol: "el verano pasado", ejemplo: "Last summer we visited Medellín." },
        ],
      },
      {
        tema: "Comparaciones",
        titulos: [
          "Más práctico que",
          "Tan interesante como",
          "El mejor de los tres",
          "Comparar dos ciudades",
          "Far more useful",
        ],
        vocabulario: [
          { ingles: "more practical than", espanol: "más práctico que", ejemplo: "This route is more practical than that one." },
          { ingles: "as interesting as", espanol: "tan interesante como", ejemplo: "The book is as interesting as the film." },
          { ingles: "the best", espanol: "el mejor", ejemplo: "This is the best answer of the three." },
          { ingles: "far more useful", espanol: "mucho más útil", ejemplo: "The workshop was far more useful than I expected." },
          { ingles: "more interesting than", espanol: "más interesante que", ejemplo: "This book is more interesting than that one." },
          { ingles: "the most popular", espanol: "el más popular", ejemplo: "It is the most popular route." },
          { ingles: "easier than", espanol: "más fácil que", ejemplo: "Walking is easier than driving." },
          { ingles: "not as good as", espanol: "no tan bueno como", ejemplo: "This one is not as good as the other." },
        ],
      },
      {
        tema: "Acuerdos y desacuerdos",
        titulos: [
          "Mostrarte de acuerdo",
          "Discrepar con un compañero",
          "Expresar duda",
          "Aceptar un punto de vista",
          "Llegar a un acuerdo",
        ],
        vocabulario: [
          { ingles: "I'm not sure", espanol: "no estoy seguro", ejemplo: "I'm not sure about that idea." },
          { ingles: "you may be right", espanol: "puede que tengas razón", ejemplo: "You may be right, let's check." },
          { ingles: "reach an agreement", espanol: "llegar a un acuerdo", ejemplo: "We need to reach an agreement today." },
          { ingles: "fair enough", espanol: "me parece justo", ejemplo: "Fair enough, let's try your way." },
          { ingles: "I completely agree", espanol: "Estoy totalmente de acuerdo", ejemplo: "I completely agree with you." },
          { ingles: "not necessarily", espanol: "no necesariamente", ejemplo: "Not necessarily, it depends." },
          { ingles: "that makes sense", espanol: "eso tiene sentido", ejemplo: "That makes sense to me." },
          { ingles: "we agree", espanol: "estamos de acuerdo", ejemplo: "We agree on the plan." },
        ],
      },
      {
        tema: "Argumentos",
        titulos: [
          "Dar una razón clara",
          "Usar ejemplos concretos",
          "Conectar ideas con because",
          "Resumir tu postura",
          "Defender una opinión",
        ],
        vocabulario: [
          { ingles: "because", espanol: "porque", ejemplo: "I chose it because it's cheaper." },
          { ingles: "for example", espanol: "por ejemplo", ejemplo: "For example, trains are cheaper." },
          { ingles: "in short", espanol: "en resumen", ejemplo: "In short, the plan is useful." },
          { ingles: "the main reason", espanol: "la razón principal", ejemplo: "The main reason is the cost." },
          { ingles: "the reason is", espanol: "la razón es", ejemplo: "The reason is simple." },
          { ingles: "that is to say", espanol: "es decir", ejemplo: "That is to say, start now." },
          { ingles: "in conclusion", espanol: "en conclusión", ejemplo: "In conclusion, we should act." },
          { ingles: "above all", espanol: "sobre todo", ejemplo: "Above all, be clear." },
        ],
      },
      {
        tema: "Experiencias compartidas",
        titulos: [
          "Preguntar si alguien ha ido",
          "Contar lo que hiciste ayer",
          "Comparar recuerdos",
          "Hablar de una primera vez",
          "Escuchar la experiencia de otro",
        ],
        vocabulario: [
          { ingles: "Have you ever", espanol: "¿Alguna vez has...?", ejemplo: "Have you ever tried sushi?" },
          { ingles: "I've never", espanol: "nunca he", ejemplo: "I've never been to that city." },
          { ingles: "yesterday", espanol: "ayer", ejemplo: "I watched a film yesterday." },
          { ingles: "the first time", espanol: "la primera vez", ejemplo: "The first time I tried it was fun." },
          { ingles: "Have you ever tried...?", espanol: "¿Has probado alguna vez...?", ejemplo: "Have you ever tried sancocho?" },
          { ingles: "I have tried", espanol: "He probado", ejemplo: "I have tried that course." },
          { ingles: "the first time I", espanol: "la primera vez que yo", ejemplo: "The first time I sang, I was nervous." },
          { ingles: "years ago", espanol: "hace años", ejemplo: "Years ago we moved here." },
        ],
      },
      {
        tema: "Comparativas cotidianas",
        titulos: [
          "Este libro es más corto",
          "La última clase fue mejor",
          "Menos tiempo que ayer",
          "Tan rápido como",
          "La opción más barata",
        ],
        vocabulario: [
          { ingles: "shorter than", espanol: "más corto que", ejemplo: "This book is shorter than the other one." },
          { ingles: "better than", espanol: "mejor que", ejemplo: "The last class was better than this one." },
          { ingles: "less time than", espanol: "menos tiempo que", ejemplo: "We had less time than yesterday." },
          { ingles: "the cheapest", espanol: "el más barato", ejemplo: "This ticket is the cheapest option." },
          { ingles: "cheaper than", espanol: "más barato que", ejemplo: "The bus is cheaper than a taxi." },
          { ingles: "faster than", espanol: "más rápido que", ejemplo: "The metro is faster than the bus." },
          { ingles: "worse than", espanol: "peor que", ejemplo: "Today is worse than yesterday." },
          { ingles: "the nearest", espanol: "el más cercano", ejemplo: "The nearest shop is closed." },
        ],
      },
      {
        tema: "Registro y tono",
        titulos: [
          "Opinar con cortesía",
          "Suavizar una crítica",
          "Usar I think y I believe",
          "Enfatizar sin imponer",
          "Cerrar una discusión",
        ],
        vocabulario: [
          { ingles: "I think", espanol: "creo que", ejemplo: "I think we should start earlier." },
          { ingles: "soften the criticism", espanol: "suavizar la crítica", ejemplo: "I'd soften the criticism a little." },
          { ingles: "to be honest", espanol: "para ser honesto", ejemplo: "To be honest, I'm not convinced." },
          { ingles: "on balance", espanol: "en conjunto", ejemplo: "On balance, I'd choose the first option." },
          { ingles: "frankly", espanol: "francamente", ejemplo: "Frankly, I disagree." },
          { ingles: "in other words", espanol: "dicho de otro modo", ejemplo: "In other words, try again." },
          { ingles: "to put it simply", espanol: "dicho simplemente", ejemplo: "To put it simply, start now." },
          { ingles: "all in all", espanol: "en resumen", ejemplo: "All in all, it was useful." },
        ],
      },
    ],
    patrones: [
      {
        enunciado: "I'd rather walk ___ wait in traffic.",
        opciones: ["than", "then", "that", "who"],
        respuestaCorrecta: "than",
        explicacion: "La estructura es would rather ... than ... para comparar preferencias.",
      },
      {
        enunciado: "___ it was raining, we still went to the rehearsal.",
        opciones: ["Although", "Because", "Unless", "Until"],
        respuestaCorrecta: "Although",
        explicacion: "Although introduce una idea de contraste: aunque llovía.",
      },
      {
        enunciado: "From my point of ___, starting earlier helps.",
        opciones: ["view", "sight", "look", "eye"],
        respuestaCorrecta: "view",
        explicacion: "La expresión fija es 'from my point of view'.",
      },
      {
        enunciado: "She ___ to live here when she was young.",
        opciones: ["used", "use", "uses", "is use"],
        respuestaCorrecta: "used",
        explicacion: "Used to + verbo base describe una costumbre pasada.",
      },
      {
        enunciado: "___ the tight deadline, the team delivered on time.",
        opciones: ["Despite", "Although", "Because", "Unless"],
        respuestaCorrecta: "Despite",
        explicacion: "Despite va seguido de un sustantivo: despite the deadline.",
      },
      {
        enunciado: "This route is ___ than the other one.",
        opciones: ["more practical", "practicaler", "more practically", "most practical"],
        respuestaCorrecta: "more practical",
        explicacion: "Los adjetivos largos forman el comparativo con more ... than.",
      },
      {
        enunciado: "___ it's raining, we went out anyway.",
        opciones: ["Although", "Because", "So tomorrow", "If yesterday"],
        respuestaCorrecta: "Although",
        explicacion: "Although introduce un contraste.",
      },
      {
        enunciado: "This bag is ___ than that one.",
        opciones: ["heavier", "more heavy", "heaviest", "heavy yesterday"],
        respuestaCorrecta: "heavier",
        explicacion: "Comparativo de heavy: heavier than.",
      },
      {
        enunciado: "I ___ to live here when I was young.",
        opciones: ["used", "use yesterday", "using", "uses"],
        respuestaCorrecta: "used",
        explicacion: "Used to indica un pasado habitual.",
      },
      {
        enunciado: "She is ___ than her brother.",
        opciones: ["taller", "more tall", "tallest", "tall yesterday"],
        respuestaCorrecta: "taller",
        explicacion: "Comparativo de tall: taller than.",
      },
      {
        enunciado: "In my ___, the plan is fair.",
        opciones: ["opinion", "opine", "opinionated", "yesterday opinion"],
        respuestaCorrecta: "opinion",
        explicacion: "In my opinion introduce una opinión.",
      },
      {
        enunciado: "___ example, buses are cheaper.",
        opciones: ["For", "By yesterday", "With example of", "As example yesterday"],
        respuestaCorrecta: "For",
        explicacion: "For example introduce un ejemplo.",
      },
      {
        enunciado: "Have you ___ tried sushi?",
        opciones: ["ever", "never yesterday", "each", "any times yesterday"],
        respuestaCorrecta: "ever",
        explicacion: "Have you ever...? pregunta por experiencia.",
      },
      {
        enunciado: "I'd rather stay ___ go out.",
        opciones: ["than", "that yesterday", "to go", "as"],
        respuestaCorrecta: "than",
        explicacion: "Would rather... than... contrapone opciones.",
      },
      {
        enunciado: "It was ___ first time abroad.",
        opciones: ["my", "me", "mine yesterday", "I"],
        respuestaCorrecta: "my",
        explicacion: "Antes de first time va el posesivo my.",
      },
      {
        enunciado: "He speaks English ___ than me.",
        opciones: ["better", "more good", "best yesterday", "goodest"],
        respuestaCorrecta: "better",
        explicacion: "Better es el comparativo de good/well.",
      },
      {
        enunciado: "'However' se usa para:",
        opciones: ["contrastar ideas", "pedir permiso", "dar la hora", "saludar"],
        respuestaCorrecta: "contrastar ideas",
        explicacion: "However marca contraste entre ideas.",
      },
      {
        enunciado: "Elige la frase correcta:",
        opciones: ["Although it rained, we enjoyed the trip.", "Although it rained, but we enjoyed.", "Despite it rained, we enjoyed.", "We enjoyed the trip although it rain."],
        respuestaCorrecta: "Although it rained, we enjoyed the trip.",
        explicacion: "Although + cláusula completa, sin repetir but.",
      },
    ],
  },
  {
    nivelIngles: "B2",
    familias: [
      {
        tema: "Condiciones",
        titulos: [
          "Provided that everyone agrees",
          "Unless it rains",
          "As long as we are ready",
          "If only we had time",
          "In case of delay",
        ],
        vocabulario: [
          { ingles: "provided that", espanol: "siempre que / con tal de que", ejemplo: "We can go provided that it's safe." },
          { ingles: "unless", espanol: "a menos que", ejemplo: "We won't start unless everyone is ready." },
          { ingles: "as long as", espanol: "siempre que", ejemplo: "You can stay as long as you're quiet." },
          { ingles: "in case", espanol: "por si acaso", ejemplo: "Take an umbrella in case it rains." },
          { ingles: "as soon as", espanol: "tan pronto como", ejemplo: "As soon as you arrive, call me." },
          { ingles: "in the event that", espanol: "en el caso de que", ejemplo: "In the event that it rains, we stay." },
          { ingles: "on condition that", espanol: "con la condición de que", ejemplo: "You can go on condition that you call." },
          { ingles: "otherwise", espanol: "de lo contrario", ejemplo: "Leave now; otherwise, we'll be late." },
        ],
      },
      {
        tema: "Hipótesis",
        titulos: [
          "What would you do if...",
          "If I had known",
          "Were I in your position",
          "Had we left earlier",
          "Suppose we try again",
        ],
        vocabulario: [
          { ingles: "If I had known", espanol: "Si lo hubiera sabido", ejemplo: "If I had known, I would have called." },
          { ingles: "Had we known", espanol: "Si lo hubiéramos sabido", ejemplo: "Had we known earlier, we would have adjusted." },
          { ingles: "would have", espanol: "habría", ejemplo: "We would have finished on time." },
          { ingles: "suppose", espanol: "supongamos", ejemplo: "Suppose we try a different approach." },
          { ingles: "If I were you", espanol: "Si yo fuera tú", ejemplo: "If I were you, I'd ask first." },
          { ingles: "what if", espanol: "¿y si...?", ejemplo: "What if we leave earlier?" },
          { ingles: "would have been", espanol: "habría sido", ejemplo: "It would have been easier." },
          { ingles: "hypothetically", espanol: "hipotéticamente", ejemplo: "Hypothetically, prices could fall." },
        ],
      },
      {
        tema: "Persuasión",
        titulos: [
          "Presentar un argumento",
          "Destacar los beneficios",
          "Responder a una objeción",
          "Usar un ejemplo convincente",
          "Cerrar con una recomendación",
        ],
        vocabulario: [
          { ingles: "persuade", espanol: "persuadir", ejemplo: "I tried to persuade the team." },
          { ingles: "benefit", espanol: "beneficio", ejemplo: "The main benefit is the lower cost." },
          { ingles: "objection", espanol: "objeción", ejemplo: "That's a fair objection." },
          { ingles: "recommend", espanol: "recomendar", ejemplo: "I recommend starting early." },
          { ingles: "convince", espanol: "convencer", ejemplo: "We need to convince the team." },
          { ingles: "a strong case", espanol: "un argumento sólido", ejemplo: "You make a strong case." },
          { ingles: "benefits", espanol: "beneficios", ejemplo: "The benefits outweigh the costs." },
          { ingles: "it is worth", espanol: "vale la pena", ejemplo: "It is worth trying again." },
        ],
      },
      {
        tema: "Matices de cortesía",
        titulos: [
          "Suavizar una crítica",
          "Hedging con might y seem",
          "I'm afraid to say",
          "It could be argued",
          "Expresar una duda razonable",
        ],
        vocabulario: [
          { ingles: "It seems likely", espanol: "Parece probable", ejemplo: "It seems likely that the delay was temporary." },
          { ingles: "might", espanol: "podría", ejemplo: "This might work better." },
          { ingles: "I'm afraid", espanol: "me temo", ejemplo: "I'm afraid there's a small problem." },
          { ingles: "arguably", espanol: "discutiblemente", ejemplo: "Arguably, this is the best option." },
          { ingles: "possibly", espanol: "posiblemente", ejemplo: "It will possibly work." },
          { ingles: "tend to", espanol: "tender a", ejemplo: "Prices tend to rise." },
          { ingles: "I would suggest", espanol: "sugeriría", ejemplo: "I would suggest waiting." },
          { ingles: "rather than", espanol: "en lugar de", ejemplo: "Cautious rather than fast." },
        ],
      },
      {
        tema: "Falsos amigos",
        titulos: [
          "Actually no es actualmente",
          "Embarrassed no es embarazada",
          "Eventually no es eventualmente",
          "Sensible no es sensible emocional",
          "Assist no es asistir a un evento",
        ],
        vocabulario: [
          { ingles: "actually", espanol: "en realidad / de hecho", ejemplo: "Actually, the session starts earlier." },
          { ingles: "embarrassed", espanol: "avergonzado", ejemplo: "He felt embarrassed after the mistake." },
          { ingles: "eventually", espanol: "finalmente", ejemplo: "Eventually, we found a solution." },
          { ingles: "sensible", espanol: "sensato", ejemplo: "That's a sensible decision." },
          { ingles: "currently", espanol: "actualmente", ejemplo: "She currently works remotely." },
          { ingles: "to realise", espanol: "darse cuenta", ejemplo: "I realised the error." },
          { ingles: "in due course", espanol: "a su debido tiempo", ejemplo: "In due course, results arrive." },
          { ingles: "presumably", espanol: "presumiblemente", ejemplo: "Presumably, she knows." },
        ],
      },
      {
        tema: "Conectores avanzados",
        titulos: [
          "Nevertheless en un argumento",
          "Even so para matizar",
          "Provided that en condiciones",
          "Bearing in mind el contexto",
          "In the long run",
        ],
        vocabulario: [
          { ingles: "nevertheless", espanol: "sin embargo", ejemplo: "It was difficult; nevertheless, we finished." },
          { ingles: "even so", espanol: "aun así", ejemplo: "Even so, I'd keep the original plan." },
          { ingles: "bearing in mind", espanol: "teniendo en cuenta", ejemplo: "Bearing in mind the cost, it's fair." },
          { ingles: "in the long run", espanol: "a la larga", ejemplo: "In the long run, it saves time." },
          { ingles: "in spite of", espanol: "a pesar de", ejemplo: "In spite of the rain, we went." },
          { ingles: "consequently", espanol: "en consecuencia", ejemplo: "Consequently, we changed plans." },
          { ingles: "furthermore", espanol: "además", ejemplo: "Furthermore, it saves money." },
          { ingles: "in the meantime", espanol: "mientras tanto", ejemplo: "In the meantime, keep waiting." },
        ],
      },
      {
        tema: "Concesiones",
        titulos: [
          "Granted that...",
          "Admittedly...",
          "While it is true that...",
          "Even though...",
          "That said,...",
        ],
        vocabulario: [
          { ingles: "admittedly", espanol: "lo cierto es que", ejemplo: "Admittedly, the idea is risky." },
          { ingles: "granted that", espanol: "suponiendo que", ejemplo: "Granted that it works, it's still expensive." },
          { ingles: "that said", espanol: "dicho eso", ejemplo: "That said, I'd still try it." },
          { ingles: "even though", espanol: "a pesar de que", ejemplo: "Even though it's late, let's continue." },
          { ingles: "even if", espanol: "incluso si", ejemplo: "Even if it fails, we learn." },
          { ingles: "granted", espanol: "cierto es / concediendo", ejemplo: "Granted, time is short." },
          { ingles: "true enough", espanol: "es cierto que", ejemplo: "True enough, it is expensive." },
          { ingles: "all the same", espanol: "aun así / de todas formas", ejemplo: "All the same, I'll go." },
        ],
      },
      {
        tema: "Crítica constructiva",
        titulos: [
          "Point out gently",
          "A fair criticism",
          "Room for improvement",
          "Worth considering",
          "Could be tightened up",
        ],
        vocabulario: [
          { ingles: "room for improvement", espanol: "margen de mejora", ejemplo: "There's room for improvement in the draft." },
          { ingles: "worth considering", espanol: "vale la pena considerar", ejemplo: "Your point is worth considering." },
          { ingles: "fair criticism", espanol: "crítica justa", ejemplo: "That's a fair criticism of the plan." },
          { ingles: "tighten up", espanol: "ajustar / pulir", ejemplo: "We should tighten up the last paragraph." },
          { ingles: "constructive feedback", espanol: "retroalimentación constructiva", ejemplo: "Thanks for the constructive feedback." },
          { ingles: "could be clearer", espanol: "podría ser más claro", ejemplo: "The message could be clearer." },
          { ingles: "a minor flaw", espanol: "un fallo menor", ejemplo: "It's a minor flaw." },
          { ingles: "well argued", espanol: "bien argumentado", ejemplo: "That point was well argued." },
        ],
      },
      {
        tema: "Negociación",
        titulos: [
          "Meet halfway",
          "A reasonable compromise",
          "I'm open to suggestions",
          "Could we revisit...?",
          "That's a fair point",
        ],
        vocabulario: [
          { ingles: "meet halfway", espanol: "llegar a un punto medio", ejemplo: "Let's meet halfway on the price." },
          { ingles: "compromise", espanol: "acuerdo / compromiso", ejemplo: "We need to reach a compromise." },
          { ingles: "open to suggestions", espanol: "abierto a sugerencias", ejemplo: "I'm open to suggestions." },
          { ingles: "revisit", espanol: "revisar de nuevo", ejemplo: "Could we revisit the deadline?" },
          { ingles: "a fair deal", espanol: "un trato justo", ejemplo: "We need a fair deal." },
          { ingles: "to negotiate", espanol: "negociar", ejemplo: "Let's negotiate the terms." },
          { ingles: "common ground", espanol: "puntos en común", ejemplo: "Find common ground first." },
          { ingles: "a deadline", espanol: "un plazo", ejemplo: "Set a clear deadline." },
        ],
      },
      {
        tema: "Precisión léxica",
        titulos: [
          "Reach a compromise",
          "Take feedback on board",
          "Nail down the details",
          "A mixed blessing",
          "It turns out",
        ],
        vocabulario: [
          { ingles: "take on board", espanol: "aceptar y aplicar una idea", ejemplo: "She took the feedback on board." },
          { ingles: "nail down", espanol: "fijar / concretar", ejemplo: "Let's nail down the details." },
          { ingles: "mixed blessing", espanol: "bendición a medias", ejemplo: "The extra time is a mixed blessing." },
          { ingles: "it turns out", espanol: "resulta que", ejemplo: "It turns out the train was cancelled." },
          { ingles: "put it bluntly", espanol: "dicho sin rodeos", ejemplo: "Put it bluntly, it failed." },
          { ingles: "in a nutshell", espanol: "en pocas palabras", ejemplo: "In a nutshell, we agree." },
          { ingles: "as a rule of thumb", espanol: "como regla general", ejemplo: "As a rule of thumb, plan ahead." },
          { ingles: "broadly speaking", espanol: "en términos generales", ejemplo: "Broadly speaking, it works." },
        ],
      },
    ],
    patrones: [
      {
        enunciado: "We'll finish on time ___ we stay focused.",
        opciones: ["provided that", "unless to", "despite of", "since when"],
        respuestaCorrecta: "provided that",
        explicacion: "Provided that introduce una condición: siempre que nos mantengamos concentrados.",
      },
      {
        enunciado: "We won't cancel the session ___ there's a power outage.",
        opciones: ["unless", "provided", "although", "because"],
        respuestaCorrecta: "unless",
        explicacion: "Unless equivale a 'a menos que' y ya incluye la negación.",
      },
      {
        enunciado: "'Had we known earlier, we would have adjusted the schedule.' Implied meaning:",
        opciones: ["No lo supimos a tiempo.", "Lo supimos temprano.", "Es una regla diaria.", "Es una orden en presente."],
        respuestaCorrecta: "No lo supimos a tiempo.",
        explicacion: "La inversión condicional Had we known expresa una hipótesis no cumplida en el pasado.",
      },
      {
        enunciado: "Which phrasing conveys cautious speculation?",
        opciones: ["It seems likely that the delay was temporary.", "It seems likely that delay is temporary on.", "Likely it seems that delay temporary.", "Seem likely the delay temporary."],
        respuestaCorrecta: "It seems likely that the delay was temporary.",
        explicacion: "It seems likely that es una forma natural y cautelosa de especular.",
      },
      {
        enunciado: "'Actually' in English means:",
        opciones: ["En realidad / de hecho", "Actualmente", "Ahora mismo", "Siempre"],
        respuestaCorrecta: "En realidad / de hecho",
        explicacion: "Actually significa 'en realidad', no 'actualmente' (que sería currently).",
      },
      {
        enunciado: "We need to ___ a compromise before Friday.",
        opciones: ["reach", "do", "make to", "get for"],
        respuestaCorrecta: "reach",
        explicacion: "La colocación natural es 'reach a compromise'.",
      },
      {
        enunciado: "If it rains, we ___ stay home.",
        opciones: ["will", "would yesterday", "are staying yesterday", "stay yesterday"],
        respuestaCorrecta: "will",
        explicacion: "Condición real en presente: will.",
      },
      {
        enunciado: "Unless you hurry, you ___ late.",
        opciones: ["will be", "were be", "are being yesterday", "is been"],
        respuestaCorrecta: "will be",
        explicacion: "Unless equivale a if not: will be late.",
      },
      {
        enunciado: "We finished early ___ the traffic.",
        opciones: ["despite", "because of yesterday", "so", "since ago"],
        respuestaCorrecta: "despite",
        explicacion: "Despite + sustantivo, sin of.",
      },
      {
        enunciado: "___ it was expensive, we bought it.",
        opciones: ["Although", "Because of", "So then", "If tomorrow"],
        respuestaCorrecta: "Although",
        explicacion: "Although introduce una concesión.",
      },
      {
        enunciado: "Had I known, I ___ earlier.",
        opciones: ["would have left", "will leave", "leave yesterday", "leaving now"],
        respuestaCorrecta: "would have left",
        explicacion: "Inversión condicional pasada: would have + participio.",
      },
      {
        enunciado: "You can borrow my notes ___ you return them.",
        opciones: ["provided that", "despite of", "unless yesterday", "since ago morning"],
        respuestaCorrecta: "provided that",
        explicacion: "Provided that pone una condición.",
      },
      {
        enunciado: "In spite ___ the delay, we arrived.",
        opciones: ["of", "to yesterday", "for clock", "with ago"],
        respuestaCorrecta: "of",
        explicacion: "In spite of es la forma fija.",
      },
      {
        enunciado: "'Nevertheless' significa:",
        opciones: ["sin embargo", "además", "por ejemplo", "en primer lugar"],
        respuestaCorrecta: "sin embargo",
        explicacion: "Nevertheless marca contraste pese a lo anterior.",
      },
      {
        enunciado: "If she ___ hard, she will pass.",
        opciones: ["studies", "study yesterday", "studying fast", "studied tomorrow"],
        respuestaCorrecta: "studies",
        explicacion: "Condición real: presente en la cláusula if.",
      },
      {
        enunciado: "He talks as ___ he knew everything.",
        opciones: ["if", "like yesterday of", "than ago", "because clock"],
        respuestaCorrecta: "if",
        explicacion: "As if introduce una apariencia hipotética.",
      },
      {
        enunciado: "___ raining, the match continued.",
        opciones: ["Despite", "Because", "So much", "If tomorrow"],
        respuestaCorrecta: "Despite",
        explicacion: "Despite + gerundio (raining).",
      },
      {
        enunciado: "Elige la frase correcta:",
        opciones: ["Were we to leave now, we'd arrive on time.", "Were we leave now, we'd arrive.", "If we leaving now, we'd arrive.", "We leave now if we were."],
        respuestaCorrecta: "Were we to leave now, we'd arrive on time.",
        explicacion: "Inversión formal: Were we to leave...",
      },
    ],
  },
  {
    nivelIngles: "C1",
    familias: [
      {
        tema: "Expresiones idiomáticas",
        titulos: [
          "Cut a long story short",
          "It dawned on me",
          "Bite the bullet",
          "A blessing in disguise",
          "Hit the nail on the head",
        ],
        vocabulario: [
          { ingles: "cut a long story short", espanol: "ir al grano / resumir", ejemplo: "To cut a long story short, we won." },
          { ingles: "it dawned on me", espanol: "caer en la cuenta", ejemplo: "It dawned on me that I was wrong." },
          { ingles: "bite the bullet", espanol: "afrontar una situación difícil", ejemplo: "We had to bite the bullet and pay." },
          { ingles: "a blessing in disguise", espanol: "un mal que resulta un bien", ejemplo: "Losing that job was a blessing in disguise." },
          { ingles: "once in a blue moon", espanol: "muy de vez en cuando", ejemplo: "We eat out once in a blue moon." },
          { ingles: "the ball is in your court", espanol: "la decisión es tuya", ejemplo: "The ball is in your court now." },
          { ingles: "break the ice", espanol: "romper el hielo", ejemplo: "A joke breaks the ice." },
          { ingles: "a piece of cake", espanol: "pan comido", ejemplo: "The exam was a piece of cake." },
        ],
      },
      {
        tema: "Colocaciones avanzadas",
        titulos: [
          "Take the lead",
          "Reach a consensus",
          "Make a compelling case",
          "Strike a balance",
          "Bear the brunt",
        ],
        vocabulario: [
          { ingles: "take the lead", espanol: "tomar la iniciativa", ejemplo: "She took the lead in the project." },
          { ingles: "reach a consensus", espanol: "llegar a un consenso", ejemplo: "The group reached a consensus." },
          { ingles: "make a compelling case", espanol: "presentar un argumento convincente", ejemplo: "He made a compelling case for change." },
          { ingles: "strike a balance", espanol: "equilibrar", ejemplo: "We need to strike a balance." },
          { ingles: "raise awareness", espanol: "generar conciencia", ejemplo: "We must raise awareness today." },
          { ingles: "draw a conclusion", espanol: "llegar a una conclusión", ejemplo: "We can draw a conclusion now." },
          { ingles: "pose a challenge", espanol: "plantear un reto", ejemplo: "The data pose a challenge." },
          { ingles: "meet a deadline", espanol: "cumplir un plazo", ejemplo: "We must meet the deadline." },
        ],
      },
      {
        tema: "Ironía y doble sentido",
        titulos: [
          "That went well con ironía",
          "Nice job, genius",
          "Just what I needed",
          "Oh, brilliant",
          "A fine time to tell me",
        ],
        vocabulario: [
          { ingles: "That went well", espanol: "Eso salió bien (irónico)", ejemplo: "That went well, said no one ever." },
          { ingles: "Just what I needed", espanol: "Justo lo que necesitaba (irónico)", ejemplo: "Another meeting? Just what I needed." },
          { ingles: "Oh, brilliant", espanol: "Ah, estupendo (irónico)", ejemplo: "Oh, brilliant, it's raining again." },
          { ingles: "A fine time to tell me", espanol: "Qué momento tan oportuno", ejemplo: "A fine time to tell me the deadline was today." },
          { ingles: "great timing", espanol: "qué momento tan oportuno (irónico)", ejemplo: "Great timing, the rain just started." },
          { ingles: "what a surprise", espanol: "qué sorpresa (irónico)", ejemplo: "What a surprise, more homework." },
          { ingles: "how thoughtful", espanol: "qué detalle (irónico)", ejemplo: "How thoughtful, another meeting." },
          { ingles: "sure, because that always works", espanol: "claro, porque eso siempre funciona (irónico)", ejemplo: "Sure, because that always works." },
        ],
      },
      {
        tema: "Subestimación",
        titulos: [
          "Not bad at all",
          "It's not ideal",
          "I wouldn't say no",
          "A bit of a challenge",
          "Understatement en la práctica",
        ],
        vocabulario: [
          { ingles: "Not bad at all", espanol: "Nada mal", ejemplo: "The result is not bad at all." },
          { ingles: "It's not ideal", espanol: "No es lo ideal", ejemplo: "It's not ideal, but it works." },
          { ingles: "I wouldn't say no", espanol: "No diría que no", ejemplo: "I wouldn't say no to a coffee." },
          { ingles: "a bit of a challenge", espanol: "todo un reto", ejemplo: "It was a bit of a challenge." },
          { ingles: "not exactly ideal", espanol: "no exactamente lo ideal", ejemplo: "The Wi-Fi is not exactly ideal." },
          { ingles: "a slight problem", espanol: "un pequeño problema", ejemplo: "We have a slight problem." },
          { ingles: "not the worst", espanol: "no es lo peor", ejemplo: "The result is not the worst." },
          { ingles: "quite good, actually", espanol: "bastante bueno, en realidad", ejemplo: "It was quite good, actually." },
        ],
      },
      {
        tema: "Matices pragmáticos",
        titulos: [
          "I'm tied up until five",
          "Let's take it offline",
          "With the greatest respect",
          "No offence, but...",
          "I hear where you're coming from",
        ],
        vocabulario: [
          { ingles: "I'm tied up", espanol: "estoy ocupado", ejemplo: "I'm tied up until five." },
          { ingles: "take it offline", espanol: "seguirlo fuera de la reunión", ejemplo: "Let's take it offline after the call." },
          { ingles: "with the greatest respect", espanol: "con el mayor respeto", ejemplo: "With the greatest respect, I disagree." },
          { ingles: "no offence", espanol: "sin ánimo de ofender", ejemplo: "No offence, but that's risky." },
          { ingles: "off the record", espanol: "sin constancia oficial", ejemplo: "Off the record, prices will rise." },
          { ingles: "to be fair", espanol: "siendo justos", ejemplo: "To be fair, he tried hard." },
          { ingles: "frankly speaking", espanol: "hablando con franqueza", ejemplo: "Frankly speaking, it failed." },
          { ingles: "with respect", espanol: "con respeto", ejemplo: "With respect, I disagree." },
        ],
      },
      {
        tema: "Precisión léxica",
        titulos: [
          "Avoid ambiguity",
          "Convey the nuance",
          "Pinpoint the issue",
          "A subtle distinction",
          "Phrase it carefully",
        ],
        vocabulario: [
          { ingles: "avoid ambiguity", espanol: "evitar la ambigüedad", ejemplo: "We should avoid ambiguity in the report." },
          { ingles: "pinpoint the issue", espanol: "identificar con precisión el problema", ejemplo: "Can you pinpoint the issue?" },
          { ingles: "a subtle distinction", espanol: "una distinción sutil", ejemplo: "There's a subtle distinction here." },
          { ingles: "phrase it carefully", espanol: "redactarlo con cuidado", ejemplo: "Phrase it carefully in the email." },
          { ingles: "state the facts", espanol: "exponer los hechos", ejemplo: "State the facts clearly." },
          { ingles: "make a distinction", espanol: "hacer una distinción", ejemplo: "Make a distinction between the two." },
          { ingles: "in precise terms", espanol: "en términos precisos", ejemplo: "In precise terms, it starts Monday." },
          { ingles: "word it carefully", espanol: "expresarlo con cuidado", ejemplo: "Word it carefully in the memo." },
        ],
      },
      {
        tema: "Registro formal",
        titulos: [
          "I should be grateful if...",
          "Would you be so kind as to...",
          "Much obliged",
          "I beg to differ",
          "For your consideration",
        ],
        vocabulario: [
          { ingles: "I should be grateful", espanol: "le agradecería", ejemplo: "I should be grateful for your feedback." },
          { ingles: "Would you be so kind as to", espanol: "¿Tendría la bondad de...?", ejemplo: "Would you be so kind as to check this?" },
          { ingles: "much obliged", espanol: "muy agradecido", ejemplo: "Much obliged for your help." },
          { ingles: "I beg to differ", espanol: "disiento respetuosamente", ejemplo: "I beg to differ on that point." },
          { ingles: "I look forward to", espanol: "Espero con interés", ejemplo: "I look forward to your reply." },
          { ingles: "please do not hesitate to", espanol: "no dude en", ejemplo: "Please do not hesitate to ask." },
          { ingles: "kind regards", espanol: "saludos cordiales", ejemplo: "Kind regards, Ana." },
          { ingles: "I remain yours faithfully", espanol: "le saluda atentamente", ejemplo: "I remain yours faithfully." },
        ],
      },
      {
        tema: "Matizar la crítica",
        titulos: [
          "Discrepar con elegancia",
          "I'm not entirely convinced",
          "There may be a flaw",
          "Take it with a pinch of salt",
          "Be that as it may",
        ],
        vocabulario: [
          { ingles: "I'm not entirely convinced", espanol: "no estoy del todo convencido", ejemplo: "I'm not entirely convinced by that claim." },
          { ingles: "there may be a flaw", espanol: "puede haber un fallo", ejemplo: "There may be a flaw in the argument." },
          { ingles: "take it with a pinch of salt", espanol: "tomarlo con reservas", ejemplo: "I'd take that with a pinch of salt." },
          { ingles: "be that as it may", espanol: "sea como fuere", ejemplo: "Be that as it may, we must decide." },
          { ingles: "a point worth noting", espanol: "un punto digno de mención", ejemplo: "That is a point worth noting." },
          { ingles: "with reservations", espanol: "con reservas", ejemplo: "I accept it with reservations." },
          { ingles: "on balance", espanol: "en conjunto", ejemplo: "On balance, it helped." },
          { ingles: "taken as a whole", espanol: "en conjunto", ejemplo: "Taken as a whole, the plan works." },
        ],
      },
      {
        tema: "Cambio y resiliencia",
        titulos: [
          "Cambiar el rumbo",
          "Volver al punto de partida",
          "Estar en un punto de inflexión",
          "Superar la tormenta",
          "Salir adelante",
        ],
        vocabulario: [
          { ingles: "turn the tide", espanol: "cambiar el rumbo", ejemplo: "The new strategy turned the tide." },
          { ingles: "come full circle", espanol: "volver al punto de partida", ejemplo: "The debate has come full circle." },
          { ingles: "a turning point", espanol: "un punto de inflexión", ejemplo: "That meeting was a turning point." },
          { ingles: "weather the storm", espanol: "superar la tormenta", ejemplo: "The team will weather the storm." },
          { ingles: "bounce back", espanol: "recuperarse", ejemplo: "Teams bounce back after a crisis." },
          { ingles: "a fresh start", espanol: "un nuevo comienzo", ejemplo: "The merger was a fresh start." },
          { ingles: "turn over a new leaf", espanol: "empezar de cero", ejemplo: "He turned over a new leaf." },
          { ingles: "in the long run", espanol: "a largo plazo", ejemplo: "In the long run, it pays off." },
        ],
      },
      {
        tema: "Dominio conversacional",
        titulos: [
          "Steer the conversation",
          "Read between the lines",
          "Play it by ear",
          "Keep something in perspective",
          "Call it a day",
        ],
        vocabulario: [
          { ingles: "steer the conversation", espanol: "dirigir la conversación", ejemplo: "She steered the conversation back to work." },
          { ingles: "read between the lines", espanol: "leer entre líneas", ejemplo: "You have to read between the lines." },
          { ingles: "play it by ear", espanol: "improvisar según surja", ejemplo: "Let's play it by ear." },
          { ingles: "call it a day", espanol: "dar por terminado el día", ejemplo: "Let's call it a day at six." },
          { ingles: "keep the conversation going", espanol: "mantener la conversación", ejemplo: "Ask questions to keep the conversation going." },
          { ingles: "steer clear of", espanol: "evitar", ejemplo: "Steer clear of that topic." },
          { ingles: "on the same wavelength", espanol: "en sintonía", ejemplo: "We are on the same wavelength." },
          { ingles: "wrap up", espanol: "concluir", ejemplo: "Let's wrap up now." },
        ],
      },
    ],
    patrones: [
      {
        enunciado: "'That's easier said than done.' Implied meaning:",
        opciones: ["En la práctica cuesta más.", "Decirlo lleva más tiempo.", "Nadie debe hablar del tema.", "Ya está totalmente terminado."],
        respuestaCorrecta: "En la práctica cuesta más.",
        explicacion: "Easier said than done señala que ejecutar algo cuesta más que decirlo.",
      },
      {
        enunciado: "Choose the natural verb collocation:",
        opciones: ["She took the feedback on board.", "She made the feedback on board.", "She did the feedback on board.", "She put feedback at board."],
        respuestaCorrecta: "She took the feedback on board.",
        explicacion: "Take something on board significa aceptar y aplicar una crítica o idea.",
      },
      {
        enunciado: "'I'm tied up until five' means:",
        opciones: ["Estoy ocupado hasta las cinco.", "Estoy atado físicamente.", "Olvidé la contraseña.", "Terminé antes del mediodía."],
        respuestaCorrecta: "Estoy ocupado hasta las cinco.",
        explicacion: "Tied up en contexto laboral significa ocupado o sin disponibilidad.",
      },
      {
        enunciado: "Which is an example of understatement?",
        opciones: ["It's not ideal, but it works.", "It's a complete disaster.", "This is the best day ever.", "I'm absolutely furious."],
        respuestaCorrecta: "It's not ideal, but it works.",
        explicacion: "Understatement presenta algo de forma deliberadamente atenuada.",
      },
      {
        enunciado: "'I beg to differ' is used to:",
        opciones: ["Discrepar con respeto.", "Pedir perdón.", "Aceptar una idea.", "Despedirse."],
        respuestaCorrecta: "Discrepar con respeto.",
        explicacion: "I beg to differ es una forma formal y cortés de expresar desacuerdo.",
      },
      {
        enunciado: "Select the precise phrasing:",
        opciones: ["Could you pinpoint the source of the error?", "Could you point the source of error?", "Could you pinpoint to the source?", "Could you pinpointing the source?"],
        respuestaCorrecta: "Could you pinpoint the source of the error?",
        explicacion: "Pinpoint es transitivo y no lleva preposición: pinpoint the source.",
      },
      {
        enunciado: "'To bite the bullet' means:",
        opciones: ["Afrontar una dificultad con valentía.", "Morder algo duro.", "Hacer una pausa.", "Rendirse ante un problema."],
        respuestaCorrecta: "Afrontar una dificultad con valentía.",
        explicacion: "Bite the bullet es afrontar algo desagradable.",
      },
      {
        enunciado: "She took the feedback ___.",
        opciones: ["on board", "in board", "at board", "to board yesterday"],
        respuestaCorrecta: "on board",
        explicacion: "Take something on board es aceptarlo.",
      },
      {
        enunciado: "We need to ___ a conclusion.",
        opciones: ["draw", "draws to", "drawing yesterday", "drew tomorrow"],
        respuestaCorrecta: "draw",
        explicacion: "Draw a conclusion es llegar a una conclusión.",
      },
      {
        enunciado: "'It dawned on me' means:",
        opciones: ["Caí en la cuenta.", "Amaneció para mí.", "Se me hizo tarde.", "Recordé un sueño."],
        respuestaCorrecta: "Caí en la cuenta.",
        explicacion: "Dawn on someone es darse cuenta de algo.",
      },
      {
        enunciado: "He made a ___ case for reform.",
        opciones: ["compelling", "compel", "compelled to", "compulsion"],
        respuestaCorrecta: "compelling",
        explicacion: "A compelling case es un argumento convincente.",
      },
      {
        enunciado: "Understatement is:",
        opciones: ["Decir menos de lo que se piensa.", "Exagerar mucho.", "Hablar en voz baja.", "Repetir una idea."],
        respuestaCorrecta: "Decir menos de lo que se piensa.",
        explicacion: "Understatement atenúa deliberadamente.",
      },
      {
        enunciado: "Let's ___ it offline.",
        opciones: ["take", "make", "do yesterday", "put at"],
        respuestaCorrecta: "take",
        explicacion: "Take it offline es seguirlo fuera de la reunión.",
      },
      {
        enunciado: "'Read between the lines' implies:",
        opciones: ["Entender lo que no se dice.", "Leer un libro rápido.", "Hablar entre líneas.", "Escribir con letra pequeña."],
        respuestaCorrecta: "Entender lo que no se dice.",
        explicacion: "Read between the lines es inferir el sentido oculto.",
      },
      {
        enunciado: "We must ___ the issue precisely.",
        opciones: ["pinpoint", "pinpoints to", "pinpointing", "at pinpoint"],
        respuestaCorrecta: "pinpoint",
        explicacion: "Pinpoint es transitivo: pinpoint the issue.",
      },
      {
        enunciado: "'Much obliged' means:",
        opciones: ["Muy agradecido.", "Muy ocupado.", "Con mucha prisa.", "Muy cansado."],
        respuestaCorrecta: "Muy agradecido.",
        explicacion: "Much obliged es una fórmula formal de agradecimiento.",
      },
      {
        enunciado: "Elige el registro formal correcto:",
        opciones: ["I would be grateful if you could reply.", "Reply me quick.", "Answer now, please.", "You must write back today."],
        respuestaCorrecta: "I would be grateful if you could reply.",
        explicacion: "La petición formal usa condicional de cortesía.",
      },
      {
        enunciado: "'Weather the storm' means:",
        opciones: ["Superar un momento difícil.", "Predecir el clima.", "Cancelar por lluvia.", "Empezar un viaje."],
        respuestaCorrecta: "Superar un momento difícil.",
        explicacion: "Weather the storm es resistir una crisis.",
      },
    ],
  },
];

const XP_BASE: Record<NivelIngles, number> = { A1: 10, A2: 12, B1: 14, B2: 16, C1: 18 };

function crearPrng(semilla: number): () => number {
  let estado = semilla >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let valor = estado;
    valor = Math.imul(valor ^ (valor >>> 15), valor | 1);
    valor ^= valor + Math.imul(valor ^ (valor >>> 7), valor | 61);
    return ((valor ^ (valor >>> 14)) >>> 0) / 4294967296;
  };
}

function mezclar<T>(elementos: readonly T[], prng: () => number): T[] {
  const copia = [...elementos];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(prng() * (i + 1));
    const temporal = copia[i];
    copia[i] = copia[j];
    copia[j] = temporal;
  }
  return copia;
}

function claveComparacion(texto: string): string {
  return texto.toLowerCase().replace(/[^a-z0-9'\s]/g, " ").replace(/\s+/g, " ").trim();
}

function distractores(
  correcto: string,
  reserva: readonly string[],
  cantidad: number,
  prng: () => number
): string[] {
  const clave = claveComparacion(correcto);
  const candidatos = reserva.filter((valor) => claveComparacion(valor) !== clave);
  return mezclar([...new Set(candidatos)], prng).slice(0, cantidad);
}

function fraseConHueco(item: VocabularioItem): { frase: string; respuesta: string } | null {
  if (!item.ingles) return null;
  const inicio = item.ejemplo.toLowerCase().indexOf(item.ingles.toLowerCase());
  if (inicio < 0) return null;
  return {
    frase: `${item.ejemplo.slice(0, inicio)}______${item.ejemplo.slice(inicio + item.ingles.length)}`,
    respuesta: item.ejemplo.slice(inicio, inicio + item.ingles.length),
  };
}

interface ArgumentosEjercicio {
  alternativas?: string[];
  id: string;
  tipo: TipoEjercicioExtendido;
  enunciado: string;
  respuestaCorrecta: string;
  explicacion: string;
  contexto?: string;
  audioTexto?: string;
  opciones?: string[];
}

function crearEjercicio(args: ArgumentosEjercicio): EjercicioExtendido {
  const ejercicio: EjercicioExtendido = {
    id: args.id,
    tipo: args.tipo,
    enunciado: args.enunciado,
    respuestaCorrecta: args.respuestaCorrecta,
    explicacion: args.explicacion,
    saltable: args.tipo === "escuchar" || args.tipo === "hablar",
  };
  if (args.contexto !== undefined) ejercicio.contexto = args.contexto;
  if (args.audioTexto !== undefined) ejercicio.audioTexto = args.audioTexto;
  if (args.alternativas !== undefined) ejercicio.alternativas = args.alternativas;
  if (args.opciones !== undefined) ejercicio.opciones = args.opciones;
  return ejercicio;
}

function seleccionarVocabulario(
  propios: readonly VocabularioItem[],
  vecinos: readonly VocabularioItem[],
  numero: number,
  prng: () => number
): VocabularioItem[] {
  // Ventana rotativa de 6 ítems propios + 2 vecinos = 8 por sección.
  // El paso de 3 hace que sesiones consecutivas del mismo tema no
  // compartan siempre el mismo subconjunto (antes eran los mismos 4).
  const cantidadPropios = Math.min(propios.length, 6);
  const rotacion = (numero * 3) % propios.length;
  const seleccionados: VocabularioItem[] = [];
  const claves = new Set<string>();
  const agregar = (item: VocabularioItem) => {
    const clave = claveComparacion(item.ingles);
    const claveEspanol = claveComparacion(item.espanol);
    if (!claves.has(clave) && !claves.has(claveEspanol)) {
      claves.add(clave);
      claves.add(claveEspanol);
      seleccionados.push(item);
    }
  };
  for (let i = 0; i < cantidadPropios; i += 1) {
    agregar(propios[(i + rotacion) % propios.length]);
  }
  for (const item of mezclar(vecinos, prng)) {
    if (seleccionados.length >= 8) break;
    agregar(item);
  }
  return seleccionados;
}

function construirEjercicios(
  etapaNumero: number,
  numero: number,
  titulo: string,
  tema: string,
  banco: BancoEtapa,
  vocabulario: readonly VocabularioItem[],
  prng: () => number
): EjercicioExtendido[] {
  const ejercicios: EjercicioExtendido[] = [];
  let contador = 1;
  const siguienteId = () =>
    `e${etapaNumero}-s${String(numero).padStart(2, "0")}-ej${String(contador++).padStart(2, "0")}`;
  const contexto = `${tema} · ${titulo}`;
  // Bolsa sin reemplazo: cada ítem sale una vez antes de repetirse,
  // y al rehacer la bolsa se evita que el último ítem salga primero.
  // Con bolsa de 8 y 13 ejercicios de vocabulario, ningún ítem supera
  // 2 apariciones por sesión.
  let bolsa = mezclar(vocabulario, prng);
  let ultimaClave = "";
  const siguienteItem = (): VocabularioItem => {
    if (bolsa.length === 0) bolsa = mezclar(vocabulario, prng);
    if (bolsa.length > 1 && claveComparacion(bolsa[0].ingles) === ultimaClave) {
      const temporal = bolsa[0];
      bolsa[0] = bolsa[1];
      bolsa[1] = temporal;
    }
    const item = bolsa.shift() as VocabularioItem;
    ultimaClave = claveComparacion(item.ingles);
    return item;
  };
  const significados = banco.familias.reduce<string[]>((acumulado, familia) => {
    familia.vocabulario.forEach((item) => acumulado.push(item.espanol));
    return acumulado;
  }, []);
  const ejemplos = banco.familias.reduce<string[]>((acumulado, familia) => {
    familia.vocabulario.forEach((item) => acumulado.push(item.ejemplo));
    return acumulado;
  }, []);

  for (let i = 0; i < 3; i += 1) {
    const item = siguienteItem();
    ejercicios.push(
      crearEjercicio({
        id: siguienteId(),
        tipo: "escribir",
        enunciado: `Escribe en inglés: "${item.espanol}"`,
        contexto,
        respuestaCorrecta: item.ingles,
        explicacion: `"${item.ingles}" es la forma inglesa de decir "${item.espanol}" en este contexto.`,
      })
    );
  }

  let huecosCreados = 0;
  let intentosHueco = 0;
  while (huecosCreados < 2 && intentosHueco < vocabulario.length * 2) {
    intentosHueco += 1;
    const item = siguienteItem();
    const hueco = fraseConHueco(item);
    if (!hueco) continue;
    ejercicios.push(
      crearEjercicio({
        id: siguienteId(),
        tipo: "escribir",
        enunciado: `Completa el espacio: "${hueco.frase}" (${item.espanol})`,
        contexto,
        alternativas: [item.ejemplo],
        respuestaCorrecta: hueco.respuesta,
        explicacion: `La expresión "${hueco.respuesta}" completa la frase de forma natural.`,
      })
    );
    huecosCreados += 1;
  }
  while (huecosCreados < 2) {
    const item = siguienteItem();
    ejercicios.push(
      crearEjercicio({
        id: siguienteId(),
        tipo: "escribir",
        enunciado: `Escribe en inglés: "${item.espanol}"`,
        contexto,
        respuestaCorrecta: item.ingles,
        explicacion: `"${item.ingles}" significa "${item.espanol}".`,
      })
    );
    huecosCreados += 1;
  }

  // Se saltan los patrones cuya respuesta ya es respuesta de vocabulario
  // en esta sesión (p. ej. "next to" o "although"): si coincidieran,
  // esa respuesta aparecería 3 veces en la misma sesión.
  const inicioPatrones = (numero * 3) % banco.patrones.length;
  const respuestasVocabulario = new Set(
    vocabulario.flatMap((item) => [claveComparacion(item.ingles), claveComparacion(item.espanol)])
  );
  const clavesPatronUsadas = new Set<string>();
  let patronesElegidos = 0;
  let desplazamientoPatron = 0;
  while (patronesElegidos < 3 && desplazamientoPatron < banco.patrones.length) {
    const patron =
      banco.patrones[(inicioPatrones + desplazamientoPatron) % banco.patrones.length];
    desplazamientoPatron += 1;
    const clavePatron = claveComparacion(patron.respuestaCorrecta);
    if (respuestasVocabulario.has(clavePatron) || clavesPatronUsadas.has(clavePatron)) continue;
    clavesPatronUsadas.add(clavePatron);
    patronesElegidos += 1;
    ejercicios.push(
      crearEjercicio({
        id: siguienteId(),
        tipo: "opcion_multiple",
        enunciado: patron.enunciado,
        contexto,
        respuestaCorrecta: patron.respuestaCorrecta,
        opciones: mezclar(patron.opciones, prng),
        explicacion: patron.explicacion,
      })
    );
  }

  const itemSignificado = siguienteItem();
  ejercicios.push(
    crearEjercicio({
      id: siguienteId(),
      tipo: "opcion_multiple",
      enunciado: `¿Qué significa "${itemSignificado.ingles}" en este contexto?`,
      contexto,
      respuestaCorrecta: itemSignificado.espanol,
      opciones: mezclar(
        [
          itemSignificado.espanol,
          ...distractores(itemSignificado.espanol, significados, 3, prng),
        ],
        prng
      ),
      explicacion: `"${itemSignificado.ingles}" significa "${itemSignificado.espanol}".`,
    })
  );

  const escuchaSignificado = siguienteItem();
  ejercicios.push(
    crearEjercicio({
      id: siguienteId(),
      tipo: "escuchar",
      enunciado: "Escucha el audio y elige su significado en español.",
      contexto,
      audioTexto: escuchaSignificado.ingles,
      respuestaCorrecta: escuchaSignificado.espanol,
      opciones: mezclar(
        [
          escuchaSignificado.espanol,
          ...distractores(escuchaSignificado.espanol, significados, 3, prng),
        ],
        prng
      ),
      explicacion: `El audio dice "${escuchaSignificado.ingles}", que significa "${escuchaSignificado.espanol}".`,
    })
  );

  const escuchaEscritura = siguienteItem();
  ejercicios.push(
    crearEjercicio({
      id: siguienteId(),
      tipo: "escuchar",
      enunciado: "Escucha y escribe exactamente lo que oyes en inglés.",
      contexto,
      audioTexto: escuchaEscritura.ingles,
      respuestaCorrecta: escuchaEscritura.ingles,
      explicacion: `La frase escuchada es "${escuchaEscritura.ingles}" (${escuchaEscritura.espanol}).`,
    })
  );

  const escuchaFrase = siguienteItem();
  ejercicios.push(
    crearEjercicio({
      id: siguienteId(),
      tipo: "escuchar",
      enunciado: "Escucha y elige la frase que has oído.",
      contexto,
      audioTexto: escuchaFrase.ejemplo,
      respuestaCorrecta: escuchaFrase.ejemplo,
      opciones: mezclar(
        [escuchaFrase.ejemplo, ...distractores(escuchaFrase.ejemplo, ejemplos, 3, prng)],
        prng
      ),
      explicacion: `Has oído: "${escuchaFrase.ejemplo}".`,
    })
  );

  for (let i = 0; i < 4; i += 1) {
    const item = siguienteItem();
    ejercicios.push(
      crearEjercicio({
        id: siguienteId(),
        tipo: "hablar",
        enunciado: `Di en voz alta: "${item.ingles}"`,
        contexto,
        respuestaCorrecta: item.ingles,
        explicacion: `Pronuncia "${item.ingles}" con entonación natural. Significa "${item.espanol}".`,
      })
    );
  }

  return ejercicios;
}

/** New versions intentionally vary the activity, not just the order of options. */
export const SEMILLA_LECCION_V2 = 2147483648;
export const SEMILLA_LECCION_V3 = 4294967296;
export const SEMILLA_LECCION_V4 = 6442450944;
export const SEMILLA_LECCION_V5 = 10000000000;

// Contextos originales: comprensión de intención y producción de una frase completa.
const RETOS_CONTEXTO: Record<string, [string,string,string,string[],string,string,string[]]> = {
  "Cambios y devoluciones": ["Maya ordered a jacket in her usual size. It arrived on Monday, but the sleeves were too short. The shop offered an exchange at no extra cost.", "¿Qué solución ofrece la tienda?", "Cambiar la chaqueta sin pagar más", ["Reparar las mangas", "Cobrar un nuevo envío"], "Me gustaría cambiar esta chaqueta porque no me queda bien.", "I would like to exchange this jacket because it does not fit me.", ["I'd like to exchange this jacket because it doesn't fit me."]],
  "Compras online": ["Leo paid for express delivery, but his package arrived a week late. The seller apologised and refunded the delivery fee, not the price of the item.", "¿Qué dinero devolvió el vendedor?", "El costo del envío", ["El precio del producto", "El precio y el envío"], "El paquete llegó tarde, aunque pagué por envío rápido.", "The package arrived late even though I paid for express delivery.", ["The parcel arrived late although I paid for express delivery."]],
  "Quejas educadas": ["The customer said, ‘I appreciate your help, but this is the third time the machine has stopped working.’ She asked whether a replacement could be arranged.", "¿Qué solicita la cliente?", "Un reemplazo", ["Una explicación de uso", "Una disculpa únicamente"], "Agradezco su ayuda, pero el problema aún no se ha resuelto.", "I appreciate your help, but the problem has not been resolved yet.", ["I appreciate your help, but the problem hasn't been solved yet."]],
  "Opiniones personales": ["Nora enjoys studying at home because it is quiet. However, she thinks group discussions help her understand difficult ideas. She prefers a mix of both.", "¿Qué método prefiere Nora?", "Combinar estudio individual y grupal", ["Estudiar solamente sola", "Evitar las discusiones"], "En mi opinión, estudiar en grupo puede ser útil si todos participan.", "In my opinion, studying in a group can be useful if everyone participates.", ["I think studying in a group can be helpful if everyone takes part."]],
  "Argumentos": ["The school wants to reduce food waste. One student suggests smaller portions with free second helpings. Another argues that students should be allowed to choose their portions.", "¿Cuál es el objetivo compartido?", "Reducir el desperdicio de comida", ["Eliminar las segundas porciones", "Cambiar el horario del almuerzo"], "Aunque las porciones pequeñas ayudan, los estudiantes deberían poder elegir.", "Although smaller portions help, students should be able to choose.", ["Even though smaller portions help, students should be able to choose."]],
  "Experiencias pasadas": ["Ravi had never spoken in front of an audience before. He rehearsed with classmates, and by the day of the presentation he felt more confident. He still made a mistake, but finished successfully.", "¿Qué le ayudó a ganar confianza?", "Ensayar con sus compañeros", ["Cambiar de tema", "Evitar la presentación"], "Nunca había hablado frente a un público antes de ese día.", "I had never spoken in front of an audience before that day.", ["I had never spoken before an audience until that day."]],
  "Condiciones": ["The community centre will lend the room free of charge, provided that the organisers leave it clean. If they fail to do so, they will have to pay a cleaning fee.", "¿En qué condición es gratuito?", "Si los organizadores dejan limpio el salón", ["Si pagan la limpieza por adelantado", "Si cancelan la actividad"], "Podemos usar el salón siempre que lo dejemos limpio.", "We can use the room as long as we leave it clean.", ["We can use the room provided that we leave it clean.","We can use the room on condition that we leave it clean."]],
  "Negociación": ["A student group asked for a later deadline. Their teacher agreed to move it by two days, on the condition that each member submit an outline today. Both sides accepted.", "¿Cuál fue el acuerdo?", "Dos días extra a cambio de un esquema hoy", ["Una semana extra sin condiciones", "Entregar todo hoy"], "Estaríamos dispuestos a aceptar si el plazo fuera más flexible.", "We would be willing to accept if the deadline were more flexible.", ["We'd be willing to accept if the deadline was more flexible."]],
  "Concesiones": ["Although the new library is smaller than the old one, it offers longer opening hours and more digital resources. Some students miss the extra space, nevertheless they welcome the change.", "¿Cómo reaccionan algunos estudiantes?", "Valoran el cambio pese a una desventaja", ["Rechazan todos los cambios", "Prefieren un horario más corto"], "A pesar de sus limitaciones, el proyecto merece nuestro apoyo.", "Despite its limitations, the project deserves our support.", ["In spite of its limitations, the project deserves our support."]],
  "Ironía y doble sentido": ["After waiting forty minutes for a bus that never arrived, Ella looked at the empty road and said, ‘Well, that was efficient.’ Her friend immediately suggested taking a different route.", "¿Qué expresa Ella realmente?", "Frustración por la demora", ["Satisfacción con el servicio", "Sorpresa por la puntualidad"], "No fue precisamente el resultado que esperábamos.", "It was not exactly the outcome we had hoped for.", ["It wasn't exactly the result we had hoped for."]],
  "Registro formal": ["The committee received several proposals. While the chair acknowledged their merits, she requested further evidence before endorsing any of them. A decision was deferred until the next meeting.", "¿Por qué aplazan la decisión?", "Necesitan más evidencia", ["Ya aprobaron una propuesta", "No recibieron propuestas"], "Agradeceríamos información adicional antes de tomar una decisión.", "We would appreciate further information before making a decision.", ["We would appreciate additional information before making a decision."]],
  "Matizar la crítica": ["The reviewer praised the report's clear structure but noted that its conclusions relied on a limited sample. Rather than rejecting the findings, she recommended collecting more data.", "¿Qué propone la revisora?", "Ampliar la evidencia antes de concluir", ["Descartar por completo el informe", "Cambiar únicamente el formato"], "Aunque el informe está bien estructurado, sus conclusiones requieren más evidencia.", "Although the report is well structured, its conclusions require more evidence.", ["While the report is well structured, its conclusions need further evidence."]],
};

const GRUPOS_SIGNIFICADO = [
  ["siempre que", "con tal de que", "con la condición de que", "siempre que / con tal de que"],
  ["as long as", "provided that", "on condition that"],
  ["hello", "hi"], ["thank you", "thanks"], ["goodbye", "bye"],
];
function mismoSignificado(a:string,b:string) {
  const x=normalizarRespuesta(a), y=normalizarRespuesta(b);
  return x===y||GRUPOS_SIGNIFICADO.some(g=>g.includes(x)&&g.includes(y));
}
function mejorarIntento(ejercicios:EjercicioExtendido[], seccion:SeccionExtendida) {
  const reto=RETOS_CONTEXTO[seccion.tema];
  const candidatos=ejercicios.map((e,i)=>e.formato==="significado"?i:-1).filter(i=>i>=0);
  if(reto && candidatos.length>=2) {
    const [texto,pregunta,correcta,otras,produccion,modelo,alternativas]=reto;
    const a=candidatos[0], b=candidatos[candidatos.length-1];
    ejercicios[a]={...ejercicios[a],enunciado:texto+"\n\n"+pregunta,respuestaCorrecta:correcta,opciones:[correcta,...otras],explicacion:"La pista está en el texto: "+texto};
    ejercicios[b]={id:ejercicios[b].id,contexto:ejercicios[b].contexto,tipo:"escribir",formato:"traduccion",enunciado:"Traduce la oración completa: "+produccion,respuestaCorrecta:modelo,alternativas,explicacion:"Una forma natural es: "+modelo,saltable:false};
  }
  return ejercicios.map(e=>{
    if(e.opciones && ["significado","leer_contexto","significado_audio","elegir_hueco"].includes(e.formato??"")){
      const filtradas=e.opciones.filter(o=>o===e.respuestaCorrecta||!mismoSignificado(o,e.respuestaCorrecta));
      if(filtradas.length>=2)return {...e,opciones:filtradas};
    }
    return e;
  });
}

function construirEjerciciosVariados(
  seccion: Pick<SeccionExtendida, "id" | "numero" | "tema" | "titulo" | "etapaNumero" | "vocabulario">,
  prng: () => number,
  nuevaVersion = false
): EjercicioExtendido[] {
  const banco = BANCOS_ETAPA[seccion.etapaNumero - 1];
  const familia = banco.familias[Math.floor((seccion.numero - 1) / 5)];
  // Keep the objective of the current section; neighboring vocabulary is for review only.
  const propios = familia.vocabulario;
  const items = mezclar(propios, prng);
  const contexto = `${seccion.tema} · ${seccion.titulo}`;
  const salida: EjercicioExtendido[] = [];
  const usados = new Set<string>();
  const id = () => `${seccion.id}-ej${String(salida.length + 1).padStart(2, "0")}`;
  const agregar = (e: Omit<EjercicioExtendido, "id" | "contexto" | "saltable">) => {
    const clave = normalizarRespuesta(e.enunciado + " " + (e.audioTexto ?? "") + " " + e.respuestaCorrecta);
    if (usados.has(clave)) return false;
    usados.add(clave);
    salida.push({ ...e, id: id(), contexto, saltable: e.tipo === "escuchar" || e.tipo === "hablar" });
    return true;
  };
  const significado = (v: VocabularioItem) => `«${v.ingles}» significa «${v.espanol}». Ejemplo: ${v.ejemplo}`;
  const opciones = (correcta: string, otras: readonly string[]) =>
    mezclar([correcta, ...distractores(correcta, otras, 3, prng)], prng);
  const ingles = propios.map(v => v.ingles);
  const espanol = propios.map(v => v.espanol);
  const oraciones = propios.filter(v => v.ejemplo.trim().split(/\s+/).length >= 3 && !v.ejemplo.includes("—"));
  const frases = oraciones.length ? mezclar(oraciones, prng) : items;
  const huecos = items.map(item => ({ item, hueco: fraseConHueco(item) }))
    .filter((x): x is { item: VocabularioItem; hueco: { frase: string; respuesta: string } } =>
      Boolean(x.hueco && x.hueco.frase.replace(/_+/g, "").trim().length > 2));
  const corpus = CONTEXTOS[seccion.tema] ?? [];
  const contextos = nuevaVersion ? mezclar([...corpus, ...(CONTEXTOS_EXTRA[seccion.tema] ?? [])], prng) : corpus;
  const c = nuevaVersion ? contextos[0] : corpus[(seccion.numero - 1) % Math.max(1, corpus.length)];
  const cOrden = nuevaVersion ? contextos[1] : c;
  const cSignificado = nuevaVersion ? contextos[2] : c;
  const cOral = nuevaVersion ? contextos[3] : c;
  const orden = seccion.numero % 5;
  const fichas = (texto: string, extras = false) => {
    const palabras = texto.trim().split(/\s+/);
    const trozos = [...palabras];
    if (extras) {
      const reserva = ["yesterday", "never", "under", "beautiful", "slowly", "tomorrow", "where", "because"]
        .filter(w => !palabras.some(p => claveComparacion(p) === w));
      trozos.push(...mezclar(reserva, prng).slice(0, 4));
    }
    let mezcla = mezclar(trozos, prng);
    if (mezcla.join(" ") === texto) mezcla = [...mezcla.slice(1), mezcla[0]];
    return mezcla;
  };
  const traduccion = items[0];
  agregar({ tipo: "escribir", formato: "traduccion", enunciado: `¿Cómo se dice «${traduccion.espanol}» en inglés?`, respuestaCorrecta: traduccion.ingles, explicacion: significado(traduccion) });
  if (c) {
    const inicio = c[1].toLowerCase().indexOf(c[2].toLowerCase());
    const frase = c[1].slice(0, inicio) + "______" + c[1].slice(inicio + c[2].length);
    agregar({ tipo: "escribir", formato: "completar_traduccion", enunciado: `${frase}\n${c[0]}`, respuestaCorrecta: c[2], alternativas: [c[1]], explicacion: `La frase completa es «${c[1]}».` });
  }
  if (cOrden) {
    agregar({ tipo: "escribir", formato: "ordenar_traduccion", enunciado: cOrden[0], fichas: fichas(cOrden[1], orden !== 0), respuestaCorrecta: cOrden[1], explicacion: `«${cOrden[1]}» significa «${cOrden[0]}».` });
  } else if (nuevaVersion && items.length > 1) {
    const v = items[1];
    if (v.ingles.includes(" ")) agregar({ tipo: "escribir", formato: "ordenar_traduccion", enunciado: v.espanol, fichas: fichas(v.ingles, true), respuestaCorrecta: v.ingles, explicacion: significado(v) });
  }
  const ordenar = frases[0];
  agregar({ tipo: "escribir", formato: "ordenar", enunciado: "Organiza las palabras para formar una oración.", fichas: fichas(ordenar.ejemplo), respuestaCorrecta: ordenar.ejemplo, explicacion: `El orden correcto es «${ordenar.ejemplo}».` });
  const leer = items[1 % items.length];
  agregar({ tipo: "opcion_multiple", formato: "leer_contexto", enunciado: leer.ejemplo.toLowerCase().includes(leer.ingles.toLowerCase()) ? leer.ejemplo : `${leer.ejemplo}\n¿Qué significa «${leer.ingles}»?`, destacado: leer.ingles,
    respuestaCorrecta: leer.espanol, opciones: opciones(leer.espanol, espanol), explicacion: significado(leer) });
  const h = huecos.find(x => x.item !== leer) ?? huecos[0];
  if (h) agregar({ tipo: "opcion_multiple", formato: "elegir_hueco", enunciado: `${h.hueco.frase}\nBusca la expresión que significa «${h.item.espanol}».`, respuestaCorrecta: h.hueco.respuesta, opciones: opciones(h.hueco.respuesta, ingles), explicacion: `La frase completa es «${h.item.ejemplo}».` });
  const significadoItem = items[2 % items.length];
  agregar({ tipo: "opcion_multiple", formato: "significado", enunciado: `¿Cuál es el significado de «${significadoItem.ingles}»?`, respuestaCorrecta: significadoItem.espanol, opciones: opciones(significadoItem.espanol, espanol), explicacion: significado(significadoItem) });
  const oral = frases[1 % frases.length];
  agregar({ tipo: "hablar", formato: "pronunciar", enunciado: oral.ejemplo, respuestaCorrecta: oral.ejemplo, explicacion: significado(oral) });
  const dictado = frases[2 % frases.length];
  agregar({ tipo: "escuchar", formato: "dictado", enunciado: "Escribe toda la oración que escuches.", audioTexto: dictado.ejemplo, respuestaCorrecta: dictado.ejemplo, explicacion: `Has oído «${dictado.ejemplo}».` });
  const oir = frases[3 % frases.length];
  agregar({ tipo: "escuchar", formato: "transcripcion", enunciado: "¿Qué oración escuchaste?", audioTexto: oir.ejemplo, respuestaCorrecta: oir.ejemplo, opciones: opciones(oir.ejemplo, frases.map(i => i.ejemplo)), explicacion: `Has oído «${oir.ejemplo}».` });
  const oirSignificado = items[3 % items.length];
  agregar({ tipo: "escuchar", formato: "significado_audio", enunciado: "Escucha y selecciona la traducción.", audioTexto: oirSignificado.ingles, respuestaCorrecta: oirSignificado.espanol, opciones: opciones(oirSignificado.espanol, espanol), explicacion: significado(oirSignificado) });
  const oralTraduccion = items[4 % items.length];
  agregar({ tipo: "hablar", formato: "traduccion_oral", enunciado: `Di en inglés: «${oralTraduccion.espanol}»`, respuestaCorrecta: oralTraduccion.ingles, explicacion: significado(oralTraduccion) });
  const pares = items.filter((v,i,a) => a.findIndex(x => normalizarRespuesta(x.espanol) === normalizarRespuesta(v.espanol)) === i).slice(0,4)
    .map(v => ({ ingles: v.ingles, espanol: v.espanol }));
  if (pares.length >= 3) {
    agregar({ tipo: "opcion_multiple", formato: "pares", enunciado: "Relaciona cada expresión con su significado.", pares,
      respuestaCorrecta: pares.map(p => `${p.ingles} — ${p.espanol}`).join("; "), explicacion: "Cada pareja relaciona una expresión en inglés con su significado en español." });
  }
  const visuales = items.filter(v => IMAGENES_VOCABULARIO[claveComparacion(v.ingles)]);
  if (visuales.length >= 3) {
    const v = visuales[0];
    const op = opciones(v.ingles, visuales.filter(x => IMAGENES_VOCABULARIO[claveComparacion(x.ingles)] !== IMAGENES_VOCABULARIO[claveComparacion(v.ingles)]).map(x=>x.ingles));
    if (op.length >= 3) {
      if (orden % 2 === 0) agregar({ tipo: "opcion_multiple", formato: "imagen", enunciado: `¿Qué imagen y palabra corresponden a «${v.espanol}»?`, respuestaCorrecta:v.ingles, opciones:op,
        imagenes: Object.fromEntries(op.map(o=>[o,IMAGENES_VOCABULARIO[claveComparacion(o)]])), explicacion:significado(v) });
      else agregar({ tipo: "opcion_multiple", formato: "significado", enunciado: `${IMAGENES_VOCABULARIO[claveComparacion(v.ingles)]}  ${v.ingles}\nElige su significado en español.`, respuestaCorrecta:v.espanol,
        opciones:opciones(v.espanol, visuales.map(x=>x.espanol)), explicacion:significado(v) });
    }
  }
  if (cSignificado && salida.length < EJERCICIOS_POR_SECCION) {
    const otras = [...corpus, ...banco.familias.flatMap(f => CONTEXTOS[f.tema] ?? [])]
      .map(x => x[0]).filter(x => normalizarRespuesta(x) !== normalizarRespuesta(cSignificado[0]));
    agregar({ tipo: "opcion_multiple", formato: "significado", enunciado: `¿Cuál es la traducción de «${cSignificado[1]}»?`,
      respuestaCorrecta: cSignificado[0], opciones: opciones(cSignificado[0], otras), explicacion: `«${cSignificado[1]}» significa «${cSignificado[0]}».` });
  }
  if (cOral) agregar({ tipo: "hablar", formato: "traduccion_oral", enunciado: `Di en inglés: «${cOral[0]}»`, respuestaCorrecta: cOral[1], explicacion: `Una forma natural es «${cOral[1]}».` });
  // Fill to exactly 16, using different examples and different demands.
  for (const v of items) {
    if (salida.length >= EJERCICIOS_POR_SECCION) break;
    agregar({ tipo: "opcion_multiple", formato: "significado", enunciado: `Lee «${v.ejemplo}». ¿Qué quiere decir «${v.ingles}»?`, respuestaCorrecta: v.espanol, opciones: opciones(v.espanol, espanol), explicacion: significado(v) });
  }
  for (const v of frases) {
    if (salida.length >= EJERCICIOS_POR_SECCION) break;
    agregar({ tipo: "escuchar", formato: "dictado", enunciado: "Escucha y escribe la frase completa.", audioTexto: v.ejemplo, respuestaCorrecta: v.ejemplo, explicacion: significado(v) });
  }
  if (nuevaVersion) for (const v of items) {
    if (salida.length >= EJERCICIOS_POR_SECCION) break;
    agregar({ tipo: "escribir", formato: "traduccion", enunciado: `Traduce: «${v.espanol}»`, respuestaCorrecta: v.ingles, explicacion: significado(v) });
  }
  return salida.slice(0, EJERCICIOS_POR_SECCION);
}

export function ejerciciosDeIntento(seccion: SeccionExtendida, semilla: number): EjercicioExtendido[] {
  if (semilla < SEMILLA_LECCION_V2 && esIdSeccionValido(seccion.id)) {
    // Saved lessons keep precisely the original list and shuffle.
    return construirSeccion(seccion.etapaNumero, seccion.numero, true).ejercicios;
  }
  const ejercicios=construirEjerciciosVariados(seccion, crearPrng((semilla ^ (seccion.etapaNumero * 100003 + seccion.numero * 7919)) >>> 0), semilla >= SEMILLA_LECCION_V3);
  if (semilla >= SEMILLA_LECCION_V5 && semilla < SEMILLA_LECCION_V5 + 2147483648) return enriquecerIntento(seccion, mejorarIntento(ejercicios,seccion),semilla,crearPrng((semilla ^ seccion.numero * 127 ^ seccion.etapaNumero * 3011) >>> 0));
  return semilla>=SEMILLA_LECCION_V4&&semilla<10000000000?mejorarIntento(ejercicios,seccion):ejercicios;
}

function construirSeccion(etapaNumero: number, numero: number, anteriorVersion = false): SeccionExtendida {
  const banco = BANCOS_ETAPA[etapaNumero - 1];
  const prng = crearPrng(etapaNumero * 100003 + numero * 7919);
  const familiaIndice = Math.floor((numero - 1) / 5);
  const familia = banco.familias[familiaIndice];
  const vecina = banco.familias[(familiaIndice + 1) % banco.familias.length];
  const anterior = banco.familias[(familiaIndice - 1 + banco.familias.length) % banco.familias.length];
  const vocabulario = seleccionarVocabulario(
    familia.vocabulario,
    [...anterior.vocabulario, ...vecina.vocabulario],
    numero,
    prng
  );
  const titulo = familia.titulos[(numero - 1) % 5];
  const seccion: SeccionExtendida = {
    id: `e${etapaNumero}-s${String(numero).padStart(2, "0")}`,
    etapaNumero,
    numero,
    titulo,
    tema: familia.tema,
    habilidad: HABILIDADES_POR_TEMA[familia.tema] ?? familia.tema,
    nivelIngles: banco.nivelIngles,
    xp: XP_BASE[banco.nivelIngles] + ((numero - 1) % 5) * 2,
    vocabulario,
    ejercicios: anteriorVersion ? construirEjercicios(
      etapaNumero,
      numero,
      titulo,
      familia.tema,
      banco,
      vocabulario,
      prng
    ) : [],
  };
  if (!anteriorVersion) seccion.ejercicios = construirEjerciciosVariados(seccion, prng, true);
  return seccion;
}

export interface VocabularioPractica extends VocabularioItem {
  tema: string;
}

export interface BancoPractica {
  etapa: number;
  nivelIngles: NivelIngles;
  vocabulario: readonly VocabularioPractica[];
  patrones: readonly PatronGramatica[];
}

/** Los bancos de cada etapa, de solo lectura, para la práctica por habilidades. */
export function bancosPractica(): BancoPractica[] {
  return BANCOS_ETAPA.map((banco, indice) => ({
    etapa: indice + 1,
    nivelIngles: banco.nivelIngles,
    vocabulario: banco.familias.flatMap((familia) =>
      familia.vocabulario.map((item) => ({ ...item, tema: familia.tema }))
    ),
    patrones: banco.patrones,
  }));
}

const MEMORIA_ETAPAS = new Map<number, SeccionExtendida[]>();
const MEMORIA_SECCIONES = new Map<string, SeccionExtendida>();

export function obtenerSecciones(etapaNumero: number): SeccionExtendida[] {
  if (!Number.isInteger(etapaNumero) || etapaNumero < 1 || etapaNumero > BANCOS_ETAPA.length) {
    return [];
  }
  const memorizadas = MEMORIA_ETAPAS.get(etapaNumero);
  if (memorizadas) return memorizadas;

  const secciones: SeccionExtendida[] = [];
  for (let numero = 1; numero <= TOTAL_SECCIONES_POR_ETAPA; numero += 1) {
    const seccion = construirSeccion(etapaNumero, numero);
    secciones.push(seccion);
    MEMORIA_SECCIONES.set(seccion.id, seccion);
  }
  MEMORIA_ETAPAS.set(etapaNumero, secciones);
  return secciones;
}

export function esIdSeccionValido(id: string): boolean {
  return /^e[1-8]-s(0[1-9]|[1-4][0-9]|50)$/.test(id);
}

export function obtenerSeccion(id: string): SeccionExtendida | undefined {
  if (!esIdSeccionValido(id)) return undefined;
  const memorizada = MEMORIA_SECCIONES.get(id);
  if (memorizada) return memorizada;

  const coincidencia = /^e([1-8])-s(\d{2})$/.exec(id);
  if (!coincidencia) return undefined;
  const etapaNumero = Number(coincidencia[1]);
  const numero = Number(coincidencia[2]);
  return obtenerSecciones(etapaNumero)[numero - 1];
}

const APOSTROFOS_TIPOGRAFICOS = /[\u2018\u2019\u201A\u201B\u2032\u02BC]/g;
const COMILLAS_TIPOGRAFICAS = /[\u201C\u201D\u201E\u201F\u2033]/g;
const PUNTUACION_INICIAL = /^["'()\[\]{}…]+/;
const PUNTUACION_FINAL = /[.,!?;:"'()\[\]{}…]+$/;

export function normalizarRespuesta(texto: string): string {
  return texto
    .replace(APOSTROFOS_TIPOGRAFICOS, "'")
    .replace(COMILLAS_TIPOGRAFICAS, '"')
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim()
    .replace(PUNTUACION_INICIAL, "")
    .replace(PUNTUACION_FINAL, "")
    .trim();
}

const EXPANSIONES_CONTRACCIONES: Record<string, string> = {
  "i'm": "i am",
  "i'd": "i would",
  "i've": "i have",
  "i'll": "i will",
  "he'll": "he will",
  "she'll": "she will",
  "you're": "you are",
  "you'd": "you would",
  "you've": "you have",
  "you'll": "you will",
  "we're": "we are",
  "we'd": "we would",
  "we've": "we have",
  "we'll": "we will",
  "they're": "they are",
  "they'd": "they would",
  "they've": "they have",
  "they'll": "they will",
  "he's": "he is",
  "she's": "she is",
  "it's": "it is",
  "that's": "that is",
  "there's": "there is",
  "what's": "what is",
  "who's": "who is",
  "isn't": "is not",
  "aren't": "are not",
  "wasn't": "was not",
  "weren't": "were not",
  "don't": "do not",
  "doesn't": "does not",
  "didn't": "did not",
  "can't": "cannot",
  "couldn't": "could not",
  "won't": "will not",
  "wouldn't": "would not",
  "shouldn't": "should not",
  "haven't": "have not",
  "hasn't": "has not",
  "hadn't": "had not",
  "let's": "let us",
};

function textoParaVoz(texto: string): string {
  const limpio = texto
    .replace(APOSTROFOS_TIPOGRAFICOS, "'")
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!limpio) return "";
  return limpio
    .split(" ")
    .map((palabra) => EXPANSIONES_CONTRACCIONES[palabra] ?? palabra)
    .join(" ");
}

function distanciaEdicion(a: string, b: string): number {
  let anterior = Array.from({ length: b.length + 1 }, (_, indice) => indice);
  let actual = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i += 1) {
    actual[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const coste = a[i - 1] === b[j - 1] ? 0 : 1;
      actual[j] = Math.min(actual[j - 1] + 1, anterior[j] + 1, anterior[j - 1] + coste);
    }
    const temporal = anterior;
    anterior = actual;
    actual = temporal;
  }
  return anterior[b.length];
}

function esTranscripcionCercana(respuesta: string, esperada: string): boolean {
  const dicha = textoParaVoz(respuesta);
  const objetivo = textoParaVoz(esperada);
  if (!dicha || !objetivo) return false;
  if (dicha === objetivo) return true;
  const palabras = objetivo.split(" ").length;
  const umbral = palabras <= 4 ? 0 : palabras <= 10 ? 1 : 2;
  return distanciaEdicion(dicha, objetivo) <= umbral;
}

export function esRespuestaCorrecta(ejercicio: EjercicioExtendido, respuesta: string): boolean {
  const esperada = normalizarRespuesta(ejercicio.respuestaCorrecta);
  const dada = normalizarRespuesta(respuesta);
  if (!esperada || !dada) return false;
  if (dada === esperada) return true;
  if (ejercicio.formato === "traduccion" || ejercicio.formato === "completar_traduccion" || ejercicio.formato === "dictado") {
    const expandir = (t: string) => t.replace(/\b(i'm|you're|we're|they're|he's|she's|it's|i've|we've|they've|you've|i'll|you'll|we'll|they'll|he'll|she'll|isn't|aren't|wasn't|weren't|don't|doesn't|didn't|can't|won't|wouldn't|haven't|hasn't|hadn't|couldn't|shouldn't)\b/g, palabra => EXPANSIONES_CONTRACCIONES[palabra] ?? palabra);
    if (expandir(dada) === expandir(esperada)) return true;
  }
  if (ejercicio.alternativas?.some((alt) => normalizarRespuesta(alt) === dada)) return true;
  if (ejercicio.formato === "traduccion" || ejercicio.formato === "traduccion_oral") {
    const forma = (t:string) => normalizarRespuesta(t).replace(/[,]/g,"").replace(/\b(i|you|we|they|he|she)'d (?=(like|prefer|recommend|be)\b)/g,"$1 would ").replace(/\b(i'm|you're|we're|they're|don't|doesn't|didn't|isn't|aren't|wasn't|weren't|can't|won't|wouldn't|hasn't|haven't|couldn't|shouldn't)\b/g,p=>EXPANSIONES_CONTRACCIONES[p]??p).replace(/\s+/g," ");
    const objetivos=[esperada,...(ejercicio.alternativas??[])].map(forma);
    const entrada=forma(dada);
    if(objetivos.includes(entrada))return true;
    const equivalencias = [
      ["hello", "hi"],
      ["thank you", "thanks"],
      ["goodbye", "bye"],
      ["you are welcome", "you're welcome"],
      ["i am fine, thank you", "i'm fine, thanks", "i am fine, thanks"],
      ["can i have some water", "could i have some water"],
      ["i am going to sleep", "i'm going to bed", "i am going to bed"],
      ["see you tomorrow", "see you tomorrow then"],
      ["turn left","take a left"], ["turn right","take a right"],
      ["I would like some water","I would like some water please"],
      ["can I have some water please","could I have some water please"],
      ["I like soccer","I like football"],
      ["as long as","provided that","on condition that"],
    ];
    if (equivalencias.some(grupo => {const formas=grupo.map(forma);return objetivos.some(o=>formas.includes(o))&&formas.includes(entrada);})) return true;
  }
  if (esErrataLeccion(ejercicio, respuesta)) return true;
  return ejercicio.tipo === "hablar" && esTranscripcionCercana(dada, esperada);
}

export function esErrataLeccion(ejercicio: EjercicioExtendido, respuesta: string): boolean {
  return ejercicio.tipo === "escribir" && ejercicio.formato === "traduccion" &&
    letraDuplicada(normalizarRespuesta(respuesta), normalizarRespuesta(ejercicio.respuestaCorrecta));
}
