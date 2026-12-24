import { construirBancoNuevo } from "./bancoRankedNuevo";

export type RangoPreguntaRanked =
  | "Bronce"
  | "Plata"
  | "Oro"
  | "Platino"
  | "Diamante";

export interface PreguntaRanked {
  id: string;
  rango: RangoPreguntaRanked;
  categoria: string;
  enunciado: string;
  opciones: readonly [string, string, string, string];
  respuesta: string;
  explicacion: string;
  dificultad: 1 | 2 | 3 | 4 | 5;
}

type OpcionesPregunta = PreguntaRanked["opciones"];

function p(
  rango: RangoPreguntaRanked,
  numero: number,
  categoria: string,
  enunciado: string,
  opciones: OpcionesPregunta,
  respuesta: string,
  explicacion: string,
  dificultad: 1 | 2 | 3 | 4 | 5
): PreguntaRanked {
  return {
    id: `rk-${rango.toLowerCase()}-${String(numero).padStart(2, "0")}`,
    rango,
    categoria,
    enunciado,
    opciones,
    respuesta,
    explicacion,
    dificultad,
  };
}

const BRONCE: PreguntaRanked[] = [
  p("Bronce", 1, "Verbo to be", "I ___ from Colombia.", ["am", "is", "are", "be"], "am", "Con I se usa am: I am from Colombia.", 1),
  p("Bronce", 2, "Presente simple", "She ___ to school by bus every day.", ["go", "goes", "going", "gone"], "goes", "En tercera persona singular del presente se añade -es: she goes.", 1),
  p("Bronce", 3, "There be", "There ___ some milk in the fridge.", ["is", "are", "have", "has"], "is", "Milk es incontable, por eso se usa there is.", 1),
  p("Bronce", 4, "Ofertas", "___ you like a cup of tea?", ["Would", "Do", "Are", "Have"], "Would", "Would you like…? es la forma cortés de ofrecer algo.", 1),
  p("Bronce", 5, "Comparativos", "My brother is two years ___ than me.", ["older", "oldest", "more old", "elder"], "older", "Para comparar edades se usa older than.", 2),
  p("Bronce", 6, "Pasado simple", "We ___ football yesterday.", ["play", "played", "are playing", "plays"], "played", "Yesterday indica pasado simple: played.", 1),
  p("Bronce", 7, "Cuantificadores", "How ___ books do you have?", ["many", "much", "long", "often"], "many", "Books es plural contable: how many books.", 1),
  p("Bronce", 8, "Posesivos", "That pencil is ___, not yours.", ["mine", "me", "my", "I"], "mine", "Después del sustantivo se usa el posesivo independiente mine.", 2),
  p("Bronce", 9, "Modal", "He can ___ very fast.", ["runs", "run", "running", "to run"], "run", "Después de can va el verbo en forma base: can run.", 1),
  p("Bronce", 10, "Rutinas", "I ___ up at six every morning.", ["get", "gets", "getting", "got"], "get", "Con I en presente simple se usa get.", 1),
  p("Bronce", 11, "Some / any", "There isn't ___ sugar left.", ["some", "any", "a", "many"], "any", "En frases negativas se usa any con incontable.", 1),
  p("Bronce", 12, "Preguntas", "___ is your favourite colour?", ["What", "Which", "Who", "Where"], "What", "What se usa para preguntar información general: What is your favourite colour?", 1),
  p("Bronce", 13, "Preposiciones", "They live ___ Madrid.", ["in", "on", "at", "by"], "in", "Para ciudades se usa in: live in Madrid.", 1),
  p("Bronce", 14, "Números", "I have ___ brothers.", ["two", "two of", "second", "twice"], "two", "Para contar hermanos se usa el número cardinal two.", 1),
  p("Bronce", 15, "Progresivo", "Look! The dog ___ after the cat.", ["runs", "is running", "ran", "run"], "is running", "Look! indica una acción en curso: is running.", 2),
  p("Bronce", 16, "Días", "We are going to the cinema ___ Friday.", ["in", "on", "at", "for"], "on", "Los días de la semana llevan on: on Friday.", 1),
  p("Bronce", 17, "Cómo", "___ do you go to school? By bus.", ["How", "What", "When", "Where"], "How", "La respuesta By bus indica el modo: How do you go…?", 1),
  p("Bronce", 18, "Comparativos", "This bag is heavier ___ mine.", ["as", "than", "then", "from"], "than", "Los comparativos van seguidos de than: heavier than.", 2),
  p("Bronce", 19, "Pedir algo", "I'd like ___ water, please.", ["a", "an", "some", "any"], "some", "En peticiones corteses se usa some: I'd like some water.", 1),
  p("Bronce", 20, "Gerundio", "He doesn't like ___ early.", ["get up", "getting up", "gets up", "to getting"], "getting up", "Like va seguido de gerundio para hábitos: like getting up.", 2),
  p("Bronce", 21, "Superlativos", "Martha is ___ girl in the class.", ["more happy", "happier", "the happiest", "happyiest"], "the happiest", "El superlativo de happy es the happiest.", 2),
  p("Bronce", 22, "There be", "___ there any students in the classroom?", ["Is", "Are", "Do", "Have"], "Are", "Students es plural: Are there any students…?", 1),
  p("Bronce", 23, "Pasado simple", "I ___ my homework before dinner yesterday.", ["finish", "finished", "am finishing", "finishes"], "finished", "Yesterday exige pasado simple: finished.", 1),
  p("Bronce", 24, "Let's", "Let's ___ to the park.", ["go", "goes", "going", "went"], "go", "Después de Let's se usa el infinitivo sin to: Let's go.", 1),
];

const PLATA: PreguntaRanked[] = [
  p("Plata", 1, "Primer condicional", "If it ___ tomorrow, we'll stay at home.", ["rains", "rain", "will rain", "rained"], "rains", "En el primer condicional, la cláusula if va en presente: if it rains.", 2),
  p("Plata", 2, "Presente perfecto", "I have never ___ to Peru.", ["go", "gone", "been", "went"], "been", "have been to significa haber visitado un lugar.", 2),
  p("Plata", 3, "Pasado perfecto", "By the time we arrived, the film ___.", ["started", "has started", "had started", "starts"], "had started", "La acción anterior al pasado lleva pasado perfecto: had started.", 3),
  p("Plata", 4, "Estilo indirecto", "She asked me ___ I could help her.", ["if", "that", "what", "which"], "if", "En preguntas cerradas de estilo indirecto se usa if.", 2),
  p("Plata", 5, "Relative clauses", "This is the man ___ car was stolen.", ["who", "which", "whose", "that"], "whose", "Whose indica posesión en oraciones relativas.", 3),
  p("Plata", 6, "Look forward to", "I'm looking forward to ___ you again.", ["see", "seeing", "saw", "to see"], "seeing", "En look forward to, to es preposición: va seguido de gerundio.", 3),
  p("Plata", 7, "Used to", "He used to ___ in a small village.", ["live", "lives", "living", "lived"], "live", "Después de used to va el infinitivo sin to: used to live.", 2),
  p("Plata", 8, "Pasiva", "The book was ___ by a famous author.", ["wrote", "written", "writing", "write"], "written", "La pasiva con was exige participio: was written.", 2),
  p("Plata", 9, "Segundo condicional", "If I ___ you, I would study more.", ["am", "was", "were", "be"], "were", "En el segundo condicional se usa were para todos los sujetos en estilo formal.", 3),
  p("Plata", 10, "For / since", "She has been working here ___ 2019.", ["for", "since", "from", "during"], "since", "Since señala el punto de partida en el tiempo: since 2019.", 2),
  p("Plata", 11, "Whether", "I can't decide ___ to buy this one or the other.", ["if", "whether", "that", "what"], "whether", "Delante de infinitivo con or se usa whether: whether to buy…", 3),
  p("Plata", 12, "Suggest", "He suggested ___ a taxi.", ["to take", "take", "taking", "took"], "taking", "Suggest va seguido de gerundio: suggest taking.", 2),
  p("Plata", 13, "Causa", "The meeting was cancelled ___ the rain.", ["because", "because of", "due", "although"], "because of", "Delante de un sustantivo se usa because of.", 2),
  p("Plata", 14, "Pasado continuo", "They ___ for the bus when I saw them.", ["wait", "are waiting", "were waiting", "have waited"], "were waiting", "Una acción en curso interrumpida por otra va en pasado continuo.", 2),
  p("Plata", 15, "Prohibición", "You ___ smoke here. It's forbidden.", ["mustn't", "don't have to", "needn't", "can"], "mustn't", "Mustn't expresa prohibición; don't have to significa no ser necesario.", 3),
  p("Plata", 16, "Wish", "I wish I ___ more time.", ["have", "had", "will have", "am having"], "had", "Con wish sobre el presente se usa pasado: I wish I had.", 3),
  p("Plata", 17, "Interested in", "She is interested ___ learning Japanese.", ["in", "on", "at", "for"], "in", "El adjetivo interested va seguido de la preposición in.", 2),
  p("Plata", 18, "Taste", "The soup tastes ___.", ["well", "good", "goodly", "nicely"], "good", "Después de verbos de sentido como taste se usa adjetivo: tastes good.", 3),
  p("Plata", 19, "Resultado presente", "He ___ his keys. He can't get in.", ["has lost", "lost", "had lost", "loses"], "has lost", "El presente perfecto conecta una acción pasada con el presente: has lost.", 2),
  p("Plata", 20, "Inversión", "Hardly ___ home when it began to rain.", ["had I got", "I got", "did I get", "I have got"], "had I got", "Hardly va seguido de inversión y pasado perfecto: Hardly had I got…", 4),
  p("Plata", 21, "Would rather", "I'd rather ___ at home tonight.", ["stay", "staying", "to stay", "stayed"], "stay", "Would rather va seguido de infinitivo sin to.", 2),
  p("Plata", 22, "Comparativas", "This exercise is ___ difficult than the previous one.", ["more", "most", "very", "too"], "more", "Con adjetivos largos el comparativo es more difficult.", 1),
  p("Plata", 23, "Adverbios", "She speaks English ___.", ["fluent", "fluently", "fluency", "fluentness"], "fluently", "Se necesita un adverbio para modificar speaks: fluently.", 2),
  p("Plata", 24, "Manage", "We managed ___ the problem.", ["solve", "to solve", "solving", "solved"], "to solve", "Manage va seguido de infinitivo con to: managed to solve.", 2),
];

const ORO: PreguntaRanked[] = [
  p("Oro", 1, "Tercer condicional", "I would have told you if I ___.", ["know", "had known", "knew", "would know"], "had known", "En el tercer condicional, la cláusula if usa pasado perfecto: had known.", 3),
  p("Oro", 2, "Inversión", "Not only ___ late, but he also forgot his laptop.", ["he was", "was he", "he is", "is he"], "was he", "Not only al inicio invierte el sujeto y el verbo: was he.", 4),
  p("Oro", 3, "Need", "The report needs ___ before Friday.", ["revise", "to revise", "revising", "revised"], "revising", "Need seguido de gerundio tiene valor pasivo: needs revising.", 3),
  p("Oro", 4, "Make", "She made me ___ the truth.", ["tell", "to tell", "telling", "told"], "tell", "Make en activo va seguido de infinitivo sin to: made me tell.", 3),
  p("Oro", 5, "It's high time", "It's high time you ___ a decision.", ["make", "made", "will make", "have made"], "made", "It's high time va seguido de pasado: you made.", 4),
  p("Oro", 6, "Deny", "He denied ___ the money.", ["take", "to take", "taking", "took"], "taking", "Deny va seguido de gerundio: denied taking.", 3),
  p("Oro", 7, "Phrasal verb", "The company has been ___ by a new owner.", ["took over", "taken over", "taking over", "take over"], "taken over", "La pasiva con has been exige participio: taken over.", 3),
  p("Oro", 8, "Little", "Little ___ that the answer was wrong.", ["he knows", "he knew", "did he know", "does he know"], "did he know", "Little al inicio invierte con auxiliar: Little did he know…", 4),
  p("Oro", 9, "Regret", "I regret ___ you that the flight is cancelled.", ["tell", "to tell", "telling", "told"], "to tell", "Regret to do se usa para dar malas noticias: regret to tell.", 4),
  p("Oro", 10, "Be used to", "She is used to ___ early.", ["get up", "getting up", "got up", "gets up"], "getting up", "En be used to, to es preposición: va seguido de gerundio.", 3),
  p("Oro", 11, "If only", "If only I ___ harder at school!", ["studied", "had studied", "study", "would study"], "had studied", "If only con arrepentimiento sobre el pasado usa pasado perfecto.", 4),
  p("Oro", 12, "Subjuntivo", "The teacher suggested that we ___ more carefully.", ["work", "worked", "will work", "working"], "work", "Tras suggest that se usa el subjuntivo: that we work.", 4),
  p("Oro", 13, "Relative clauses", "He is the sort of person ___ always helps others.", ["which", "who", "whose", "whom"], "who", "El antecedente es persona y hace de sujeto: who helps.", 2),
  p("Oro", 14, "Had better", "We had better ___ now.", ["leave", "to leave", "leaving", "left"], "leave", "Had better va seguido de infinitivo sin to.", 3),
  p("Oro", 15, "Worth", "The book is worth ___.", ["read", "to read", "reading", "to be read"], "reading", "Worth va seguido de gerundio con sentido pasivo: worth reading.", 4),
  p("Oro", 16, "Scarcely", "Scarcely ___ the door when the phone rang.", ["had I opened", "I opened", "did I open", "I have opened"], "had I opened", "Scarcely exige inversión con pasado perfecto: Scarcely had I opened…", 4),
  p("Oro", 17, "Get used to", "I can't get used to ___ in such a big city.", ["live", "living", "lived", "to live"], "living", "En get used to, to es preposición: get used to living.", 3),
  p("Oro", 18, "Derivación", "She gave a detailed ___ of what happened.", ["describe", "description", "descriptive", "describing"], "description", "Tras el adjetivo detailed se necesita el sustantivo description.", 2),
  p("Oro", 19, "Phrasal verb", "The proposal was turned ___.", ["down", "off", "on", "up"], "down", "Turn down significa rechazar una propuesta.", 3),
  p("Oro", 20, "Inversión condicional", "Had I known, I ___ differently.", ["would act", "would have acted", "acted", "act"], "would have acted", "Sin if, la inversión Had I known exige would have acted.", 4),
  p("Oro", 21, "As if", "He spoke as if he ___ the answer.", ["knows", "knew", "will know", "has known"], "knew", "As if con situación irreal usa pasado: as if he knew.", 3),
  p("Oro", 22, "Relative clauses", "This is the most interesting film ___ I have ever seen.", ["that", "which", "who", "what"], "that", "Tras un superlativo se prefiere that en oraciones relativas.", 4),
  p("Oro", 23, "Make pasiva", "The children were made ___ their vegetables.", ["eat", "to eat", "eating", "ate"], "to eat", "En pasiva, make recupera el to: were made to eat.", 4),
  p("Oro", 24, "Intention", "I have no intention ___ apologising.", ["of", "for", "to", "with"], "of", "Intention va seguida de la preposición of.", 3),
];

const PLATINO: PreguntaRanked[] = [
  p("Platino", 1, "Adverbios", "The committee's decision was ___ challenged.", ["fierce", "fiercely", "fierceness", "fiercer"], "fiercely", "Se necesita un adverbio para modificar challenged: fiercely.", 3),
  p("Platino", 2, "Inversión condicional", "Were it not for your help, we ___.", ["would fail", "would have failed", "fail", "failed"], "would have failed", "Were it not for equivale a if it were not for; aquí habla del pasado: would have failed.", 5),
  p("Platino", 3, "Tendency", "He has a tendency ___ exaggerate.", ["for", "to", "of", "with"], "to", "Tendency va seguida de infinitivo con to.", 4),
  p("Platino", 4, "Basado en", "The theory is based ___ several assumptions.", ["in", "on", "at", "with"], "on", "El participio based va seguido de on: based on.", 3),
  p("Platino", 5, "No sooner", "No sooner ___ the meeting started than the power went off.", ["had", "did", "was", "has"], "had", "No sooner va seguido de had + sujeto + participio: No sooner had the meeting started…", 5),
  p("Platino", 6, "Prefer", "I would prefer you ___ smoke here.", ["don't", "not to", "to not", "didn't"], "not to", "La forma correcta es would prefer you not to smoke.", 4),
  p("Platino", 7, "Capable", "She is capable ___ solving the issue alone.", ["of", "to", "for", "with"], "of", "Capable va seguido de of + gerundio.", 3),
  p("Platino", 8, "Open to", "The evidence is open ___ interpretation.", ["to", "for", "of", "with"], "to", "Open to interpretation es la colocación estándar.", 4),
  p("Platino", 9, "As though", "He behaved as though nothing ___.", ["happen", "happened", "has happened", "would happen"], "happened", "En una situación irreal del pasado, as though va seguido de pasado.", 4),
  p("Platino", 10, "Come into effect", "The new policy will come into ___ next month.", ["effect", "affect", "effective", "affection"], "effect", "Come into effect significa entrar en vigor.", 4),
  p("Platino", 11, "Put up with", "I can't put up ___ his attitude much longer.", ["with", "up", "against", "off"], "with", "Put up with significa tolerar.", 4),
  p("Platino", 12, "Derivación", "The book provides an ___ analysis of the period.", ["insight", "insightful", "insightfully", "insights"], "insightful", "Se necesita el adjetivo insightful antes de analysis.", 4),
  p("Platino", 13, "Inversión condicional", "Had she followed the advice, she ___ the exam.", ["would pass", "would have passed", "passes", "passed"], "would have passed", "Had she followed equivale a if she had followed; el resultado es would have passed.", 5),
  p("Platino", 14, "Far from", "He is far ___ satisfied with the result.", ["from", "of", "than", "to"], "from", "Far from significa lejos de / nada de: far from satisfied.", 4),
  p("Platino", 15, "Derivación", "The proposal met with ___ opposition.", ["considerable", "considerably", "consider", "considering"], "considerable", "Antes del sustantivo opposition se usa el adjetivo considerable.", 3),
  p("Platino", 16, "Subjuntivo", "She looked at me as if I ___ mad.", ["am", "was", "were", "be"], "were", "En estilo formal, as if con irrealidad usa were.", 5),
  p("Platino", 17, "Vocabulario", "The scheme aims to ___ the gap between rich and poor.", ["bridge", "build", "break", "bind"], "bridge", "Bridge the gap es la colocación correcta: reducir la distancia.", 4),
  p("Platino", 18, "Accused of", "He was ___ of any wrongdoing.", ["accused", "charged", "convicted", "sentenced"], "accused", "Solo accused va seguido de of: accused of.", 4),
  p("Platino", 19, "Shed light on", "The article sheds light ___ the causes.", ["on", "in", "at", "with"], "on", "La expresión fija es shed light on.", 4),
  p("Platino", 20, "Imperative", "It is imperative that every applicant ___ the form.", ["submit", "submits", "submitted", "will submit"], "submit", "Tras it is imperative that se usa el subjuntivo: that he submit.", 5),
  p("Platino", 21, "Derivación", "She has a ___ memory for names.", ["photographic", "photo", "photographically", "photograph"], "photographic", "Photographic memory es la expresión habitual.", 3),
  p("Platino", 22, "Doomed", "The plan is ___ to failure.", ["doomed", "doom", "dooming", "doomfully"], "doomed", "Be doomed to failure es la forma correcta.", 4),
  p("Platino", 23, "Guard against", "We must guard ___ complacency.", ["for", "with", "against", "to"], "against", "Guard against significa protegerse contra algo.", 4),
  p("Platino", 24, "Derivación", "The comments were highly ___.", ["offend", "offensive", "offensively", "offence"], "offensive", "Tras were highly se necesita el adjetivo offensive.", 3),
];

const DIAMANTE: PreguntaRanked[] = [
  p("Diamante", 1, "Adjetivos", "The witness gave a ___ account of the incident.", ["coherent", "coherently", "coherence", "cohere"], "coherent", "Se necesita un adjetivo para modificar account: coherent.", 4),
  p("Diamante", 2, "Adverbios", "The argument is ___ flawed.", ["fundamentally", "fundamental", "fundamentality", "fundament"], "fundamentally", "Un adverbio modifica el participio flawed: fundamentally flawed.", 4),
  p("Diamante", 3, "Vocabulario", "He took it upon himself to ___ the dispute.", ["mediate", "mediation", "mediator", "mediating"], "mediate", "Tras to se usa el infinitivo: to mediate the dispute.", 5),
  p("Diamante", 4, "Pasiva", "The novel is often ___ as a critique of consumerism.", ["hailed", "hailled", "hailing", "hail"], "hailed", "La pasiva con is exige participio: is hailed as.", 5),
  p("Diamante", 5, "Adverbios", "Her remarks were ___ irrelevant to the discussion.", ["utterly", "utter", "utterance", "uttering"], "utterly", "El adverbio utterly refuerza el adjetivo irrelevant.", 4),
  p("Diamante", 6, "Adverbios", "The policy has been ___ criticised.", ["widely", "wide", "widen", "width"], "widely", "Widely criticised es la colocación habitual.", 4),
  p("Diamante", 7, "There is little doubt", "There is little ___ that the figures are accurate.", ["doubt", "doubtful", "doubtless", "doubting"], "doubt", "La estructura fija es there is little doubt that.", 4),
  p("Diamante", 8, "Unlikely", "He is unlikely ___ the offer.", ["accept", "to accept", "accepting", "accepted"], "to accept", "Unlikely va seguido de infinitivo con to.", 4),
  p("Diamante", 9, "Adjetivos", "The agreement was reached after ___ negotiations.", ["protracted", "protract", "protractively", "protraction"], "protracted", "Se necesita el adjetivo protracted antes de negotiations.", 5),
  p("Diamante", 10, "Derivación", "She spoke with a ___ that impressed everyone.", ["candid", "candour", "candidly", "candidness"], "candour", "Tras el artículo a se usa el sustantivo candour.", 5),
  p("Diamante", 11, "Pasiva", "The theory has yet to be ___.", ["validate", "validated", "validating", "validation"], "validated", "Has yet to be exige participio: validated.", 5),
  p("Diamante", 12, "Attempt", "He made no ___ to apologise.", ["attempt", "attempts", "attempting", "attempted"], "attempt", "La expresión es make no attempt to do something.", 4),
  p("Diamante", 13, "Point to", "The evidence points ___ a different conclusion.", ["to", "towards", "at", "on"], "to", "Point to significa indicar una conclusión.", 4),
  p("Diamante", 14, "It would be foolish", "It would be ___ to ignore the warning.", ["folly", "foolish", "foolishly", "fool"], "foolish", "Tras it would be se usa el adjetivo foolish.", 3),
  p("Diamante", 15, "Vocabulario", "The charity aims to ___ hunger.", ["alleviate", "alleviation", "alleviating", "alleviator"], "alleviate", "Tras to va el verbo alleviate hunger.", 5),
  p("Diamante", 16, "Pasiva", "Her argument was ___ by the new data.", ["undermined", "undermine", "undermining", "underminement"], "undermined", "La pasiva con was exige participio: undermined.", 5),
  p("Diamante", 17, "Renowned for", "He is renowned ___ his meticulous research.", ["for", "as", "of", "with"], "for", "Renowned va seguido de for para indicar el motivo.", 4),
  p("Diamante", 18, "Adverbios", "The event was ___ covered by the media.", ["extensively", "extensive", "extent", "extend"], "extensively", "El adverbio extensively modifica covered.", 4),
  p("Diamante", 19, "Decline to", "She declined to ___ on the rumours.", ["comment", "commentary", "commenting", "commented"], "comment", "Decline to va seguido de infinitivo: to comment.", 4),
  p("Diamante", 20, "Adverbios", "The proposal is ___ unworkable.", ["patently", "patent", "patency", "patenting"], "patently", "Patently unworkable es la colocación correcta.", 5),
  p("Diamante", 21, "Defuse", "They sought to ___ the crisis before it escalated.", ["defuse", "diffuse", "confuse", "refuse"], "defuse", "Defuse significa reducir la tensión de una crisis.", 5),
  p("Diamante", 22, "Spare", "No expense was ___ in restoring the painting.", ["spared", "spare", "sparing", "spares"], "spared", "La expresión es no expense was spared.", 5),
  p("Diamante", 23, "Take offence", "His comments were taken ___ offence.", ["in", "with", "at", "on"], "in", "La expresión fija es take offence / be taken in offence.", 5),
  p("Diamante", 24, "Guilty of", "The company was found ___ of fraud.", ["guilty", "guilt", "guiltily", "guiltless"], "guilty", "El adjetivo guilty va seguido de of: guilty of fraud.", 4),
];

const BANCOS_ANTERIORES: Record<RangoPreguntaRanked, PreguntaRanked[]> = {
  Bronce: BRONCE,
  Plata: PLATA,
  Oro: ORO,
  Platino: PLATINO,
  Diamante: DIAMANTE,
};

export const RANGOS_RANKED_PREGUNTAS: RangoPreguntaRanked[] = [
  "Bronce",
  "Plata",
  "Oro",
  "Platino",
  "Diamante",
];

export const SEMILLA_RANKED_V2 = 4294967296;
export const BANCOS_RANKED = Object.fromEntries(RANGOS_RANKED_PREGUNTAS.map(r => [r,[...BANCOS_ANTERIORES[r],...construirBancoNuevo(r)]])) as Record<RangoPreguntaRanked, PreguntaRanked[]>;

export const TOTAL_PREGUNTAS_RANKED = RANGOS_RANKED_PREGUNTAS.reduce(
  (suma, rango) => suma + BANCOS_RANKED[rango].length,
  0
);

function crearPrngRanked(semilla: number): () => number {
  let estado = semilla >>> 0;
  return () => {
    estado += 0x6d2b79f5;
    let valor = estado;
    valor = Math.imul(valor ^ (valor >>> 15), valor | 1);
    valor ^= valor + Math.imul(valor ^ (valor >>> 7), valor | 61);
    return ((valor ^ (valor >>> 14)) >>> 0) / 4294967296;
  };
}

function mezclarRanked<T>(elementos: readonly T[], prng: () => number): T[] {
  const copia = [...elementos];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(prng() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function indiceRango(rango: string): number {
  const encontrado = RANGOS_RANKED_PREGUNTAS.indexOf(rango as RangoPreguntaRanked);
  return encontrado >= 0 ? encontrado : 0;
}

/**
 * Selecciona preguntas para un duelo. Prioriza el rango del jugador, luego el
 * inmediatamente inferior y después el superior para que el nivel suba con RP.
 */
export function obtenerPreguntasRanked(
  rango: string,
  cantidad = 10,
  semilla = 1
): PreguntaRanked[] {
  const indice = indiceRango(rango);
  const orden = [
    indice,
    Math.max(0, indice - 1),
    Math.min(RANGOS_RANKED_PREGUNTAS.length - 1, indice + 1),
    Math.max(0, indice - 2),
    Math.min(RANGOS_RANKED_PREGUNTAS.length - 1, indice + 2),
  ].filter((valor, pos, lista) => lista.indexOf(valor) === pos);

  const prng = crearPrngRanked(semilla || 1);
  const resultado: PreguntaRanked[] = [];
  const usadas = new Set<string>();

  if (semilla >= SEMILLA_RANKED_V2) {
    for (const nivel of orden) {
      const mezcladas = mezclarRanked(BANCOS_RANKED[RANGOS_RANKED_PREGUNTAS[nivel]], prng);
      const categorias = new Set<string>();
      for (const pregunta of mezcladas) {
        if (resultado.length >= cantidad) return resultado;
        if (categorias.has(pregunta.categoria)) continue;
        categorias.add(pregunta.categoria);
        resultado.push(pregunta);
        usadas.add(pregunta.id);
      }
      for (const pregunta of mezcladas) {
        if (resultado.length >= cantidad) return resultado;
        if (!usadas.has(pregunta.id)) resultado.push(pregunta);
      }
    }
    return resultado;
  }

  const totalAnterior = RANGOS_RANKED_PREGUNTAS.reduce((n,r)=>n+BANCOS_ANTERIORES[r].length,0);
  while (resultado.length < cantidad && usadas.size < totalAnterior) {
    for (const nivel of orden) {
      const banco = BANCOS_ANTERIORES[RANGOS_RANKED_PREGUNTAS[nivel]];
      for (const pregunta of mezclarRanked(banco, prng)) {
        if (usadas.has(pregunta.id)) continue;
        usadas.add(pregunta.id);
        resultado.push(pregunta);
        if (resultado.length >= cantidad) break;
      }
      if (resultado.length >= cantidad) break;
    }
  }

  return resultado;
}
