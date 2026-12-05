/** Datos de ejemplo del laboratorio: ninguna vista de /lab lee ni escribe en Supabase. */

export type EstadoNodo = "hecha" | "actual" | "cerrada";

export interface NodoLab {
  titulo: string;
  estado: EstadoNodo;
  estrellas: number;
  jefe?: boolean;
}
export interface UnidadLab {
  titulo: string;
  nodos: NodoLab[];
}
export interface EtapaLab {
  numero: number;
  titulo: string;
  momento: string;
  nivel: string;
  frase: string;
  unidades: UnidadLab[];
}

const n = (titulo: string, estado: EstadoNodo, estrellas = 0, jefe = false): NodoLab => ({
  titulo,
  estado,
  estrellas,
  jefe,
});

export const ETAPAS_LAB: EtapaLab[] = [
  {
    numero: 1,
    titulo: "Primeros pasos",
    momento: "Amanecer",
    nivel: "A1",
    frase: "Saludar, presentarte y pedir lo básico sin quedarte en blanco.",
    unidades: [
      {
        titulo: "Saludos",
        nodos: [
          n("Hola y adiós", "hecha", 3),
          n("Me llamo…", "hecha", 3),
          n("¿Cómo estás?", "hecha", 2),
          n("Formal e informal", "hecha", 3),
          n("Repaso de saludos", "hecha", 3, true),
          n("Mi edad", "hecha", 2),
        ],
      },
      {
        titulo: "Origen y verbo to be",
        nodos: [
          n("I am, you are", "hecha", 3),
          n("De dónde soy", "actual"),
          n("Países y gentilicios", "cerrada"),
          n("Preguntas con to be", "cerrada"),
          n("Mini conversación", "cerrada"),
          n("Repaso de la unidad", "cerrada", 0, true),
        ],
      },
    ],
  },
  {
    numero: 2,
    titulo: "Rutinas",
    momento: "Mañana",
    nivel: "A1+",
    frase: "Contar tu día, la hora y lo que haces cada semana.",
    unidades: [
      {
        titulo: "La hora y el día",
        nodos: [
          n("What time is it?", "cerrada"),
          n("Días de la semana", "cerrada"),
          n("Mi rutina", "cerrada"),
          n("Presente simple", "cerrada"),
          n("Frecuencia", "cerrada"),
          n("Repaso", "cerrada", 0, true),
        ],
      },
      {
        titulo: "En casa",
        nodos: [
          n("Partes de la casa", "cerrada"),
          n("There is, there are", "cerrada"),
          n("Cocinar algo simple", "cerrada"),
          n("Pedir ayuda", "cerrada"),
          n("Mini conversación", "cerrada"),
          n("Repaso", "cerrada", 0, true),
        ],
      },
    ],
  },
  {
    numero: 3,
    titulo: "Ciudad y compras",
    momento: "Mediodía",
    nivel: "A2",
    frase: "Moverte por la ciudad, comprar y entender precios.",
    unidades: [
      {
        titulo: "Direcciones",
        nodos: [
          n("Lugares de la ciudad", "cerrada"),
          n("Turn left, turn right", "cerrada"),
          n("Transporte", "cerrada"),
          n("Pedir indicaciones", "cerrada"),
          n("Repaso", "cerrada", 0, true),
        ],
      },
    ],
  },
];

export const HABILIDADES_LAB = [
  { id: "voc", nombre: "Vocabulario básico", area: "Vocabulario", dominio: 82, pendientes: 0 },
  { id: "sal", nombre: "Saludos y cortesía", area: "Conversación", dominio: 74, pendientes: 2 },
  { id: "tob", nombre: "Verbo to be", area: "Gramática", dominio: 58, pendientes: 4 },
  { id: "num", nombre: "Números y edad", area: "Vocabulario", dominio: 66, pendientes: 1 },
  { id: "esc", nombre: "Escucha: presentaciones", area: "Escucha", dominio: 41, pendientes: 5 },
  { id: "art", nombre: "Artículos a, an, the", area: "Gramática", dominio: 35, pendientes: 6 },
  { id: "pro", nombre: "Pronunciación de la th", area: "Escucha", dominio: 22, pendientes: 3 },
] as const;

export const TAREAS_LAB = [
  { id: 1, titulo: "Preséntate en cinco frases", salon: "7B · Inglés", vence: "Mañana", estado: "pendiente", avance: 40, nota: "Usa to be y tu edad. Puedes grabarte antes de escribir." },
  { id: 2, titulo: "Vocabulario: la familia", salon: "7B · Inglés", vence: "Vie 12", estado: "pendiente", avance: 0, nota: "Diez palabras nuevas con su ejemplo." },
  { id: 3, titulo: "Escucha: en la cafetería", salon: "7B · Inglés", vence: "Lun 8", estado: "entregada", avance: 100, nota: "Entregada el lunes. Falta la revisión de tu docente." },
  { id: 4, titulo: "Saludos formales", salon: "7B · Inglés", vence: "Vie 5", estado: "revisada", avance: 100, nota: "Resultado: 9 de 10. Repasa good evening y good night." },
] as const;

export const RANKING_LAB = [
  { nombre: "Valentina R.", rp: 1840 },
  { nombre: "Santiago M.", rp: 1715 },
  { nombre: "Camila P.", rp: 1690 },
  { nombre: "Daniel O.", rp: 1522 },
  { nombre: "Tú", rp: 1480, yo: true },
  { nombre: "Isabela G.", rp: 1405 },
  { nombre: "Mateo L.", rp: 1360 },
  { nombre: "Sofía A.", rp: 1290 },
] as const;

export const TIENDA_LAB = [
  { id: "m1", tipo: "marcos", nombre: "Marco aurora", precio: 120, color: "#ffc21a" },
  { id: "m2", tipo: "marcos", nombre: "Marco brisa", precio: 90, color: "#14afc0" },
  { id: "m3", tipo: "marcos", nombre: "Marco ciruela", precio: 150, color: "#7550ee" },
  { id: "f1", tipo: "fondos", nombre: "Fondo amanecer", precio: 200, color: "#ffe3b3" },
  { id: "f2", tipo: "fondos", nombre: "Fondo menta", precio: 200, color: "#c8f0df" },
  { id: "f3", tipo: "fondos", nombre: "Fondo noche", precio: 260, color: "#cfd3ff" },
  { id: "t1", tipo: "titulos", nombre: "Madrugador", precio: 80, color: "#ff6b45" },
  { id: "t2", tipo: "titulos", nombre: "Constante", precio: 110, color: "#17b883" },
  { id: "a1", tipo: "aguilas", nombre: "Águila celeste", precio: 400, color: "#3450f2" },
  { id: "a2", tipo: "aguilas", nombre: "Águila coral", precio: 400, color: "#ff6b45" },
] as const;
