// Ilustraciones originales agrupadas en tres atlas WebP transparentes.
// Cada atlas tiene cuatro filas y cuatro columnas de celdas de 128 px.
const ICONOS = {
  saludo: 0, mundo: 1, cortesia: 2, gramatica: 3,
  identidad: 4, cafe: 5, comida: 6, compras: 7,
  precio: 8, libro: 9, ciudad: 10, autobus: 11,
  ayuda: 12, tren: 13, mapa: 14, amanecer: 15,
  mochila: 16, persona: 17, calendario: 18, manzana: 19,
  devolucion: 20, aviso: 21, resolver: 22, regla: 23,
  recibo: 24, ideas: 25, contraste: 26, balanza: 27,
  argumento: 28, comparacion: 29, direcciones: 30, megafono: 31,
  tarjetas: 32, puente: 33, acuerdo: 34, bombilla: 35,
  teatro: 36, charla: 37, carta: 38, brote: 39,
  clima: 40, estudiantes: 41, corazon: 42, salida: 43,
  microfono: 44, escritura: 45, audio: 46, trofeo: 47,
} as const;
export type MotivoCamino = keyof typeof ICONOS;

const POR_TEMA: Record<string, MotivoCamino> = {
  "Saludos": "saludo", "Presentaciones": "persona", "Edad y origen": "mundo",
  "Objetos del aula": "mochila", "Cortesía básica": "cortesia", "Números y colores": "tarjetas",
  "Verbo to be": "gramatica", "Rutinas de saludo": "amanecer", "Datos personales": "identidad",
  "Expresiones útiles": "charla",
  "En la cafetería": "cafe", "Precios y dinero": "precio", "Comidas y bebidas": "comida",
  "Números y cantidades": "comparacion", "Compras simples": "compras", "Cortesía en la tienda": "cortesia",
  "How much": "precio", "Pedidos y opciones": "recibo", "Sustantivos y artículos": "libro",
  "Situaciones cotidianas": "estudiantes",
  "Lugares de la ciudad": "ciudad", "Dar indicaciones": "direcciones", "Transporte urbano": "autobus",
  "Preposiciones de lugar": "mapa", "Pedir ayuda": "ayuda", "Distancias y tiempo": "regla",
  "En la estación": "tren", "Verbos de movimiento": "salida", "Preguntas con where y how": "mapa",
  "Situaciones en la calle": "ciudad",
  "Rutinas diarias": "amanecer", "Frecuencia": "calendario", "Horario escolar": "mochila",
  "Planes con amigos": "estudiantes", "Tercera persona singular": "persona", "Presente simple": "gramatica",
  "Días y horas": "calendario", "Actividades de estudio": "libro", "Hábitos saludables": "manzana",
  "Organizar la semana": "calendario",
  "Cambios y devoluciones": "devolucion", "Recibos y garantía": "recibo", "Quejas educadas": "aviso",
  "Disculpas y explicaciones": "cortesia", "Resolver problemas": "resolver", "Compras online": "compras",
  "Tallas y medidas": "regla", "Servicio al cliente": "charla", "Lenguaje de reclamación": "carta",
  "Cortesía y firmeza": "acuerdo",
  "Opiniones personales": "ideas", "Preferencias": "corazon", "Contrastes": "contraste",
  "Experiencias pasadas": "tarjetas", "Comparaciones": "balanza", "Acuerdos y desacuerdos": "acuerdo",
  "Argumentos": "argumento", "Experiencias compartidas": "estudiantes", "Comparativas cotidianas": "comparacion",
  "Registro y tono": "microfono",
  "Condiciones": "direcciones", "Hipótesis": "ideas", "Persuasión": "megafono",
  "Matices de cortesía": "cortesia", "Falsos amigos": "tarjetas", "Conectores avanzados": "puente",
  "Concesiones": "balanza", "Crítica constructiva": "bombilla", "Negociación": "acuerdo",
  "Precisión léxica": "libro",
  "Expresiones idiomáticas": "tarjetas", "Colocaciones avanzadas": "gramatica", "Ironía y doble sentido": "teatro",
  "Subestimación": "comparacion", "Matices pragmáticos": "charla", "Registro formal": "carta",
  "Matizar la crítica": "bombilla", "Cambio y resiliencia": "brote", "Dominio conversacional": "microfono",
};

export function motivoDeTema(tema: string): MotivoCamino {
  return POR_TEMA[tema] ?? "libro";
}

export function IconoIlustrado({ motivo, className, tamano }: { motivo: MotivoCamino; className?: string; tamano?: number }) {
  const indice = ICONOS[motivo];
  return <span aria-hidden="true" data-icono-camino={motivo} className={className}
    style={{
      display: "inline-block", flexShrink: 0,
      ...(tamano === undefined ? {} : { width: tamano, height: tamano }),
      backgroundImage: `url('/camino/iconos/coleccion-${Math.floor(indice / 16) + 1}.webp')`,
      backgroundSize: "400% 400%",
      backgroundPosition: `${(indice % 4) * 100 / 3}% ${Math.floor((indice % 16) / 4) * 100 / 3}%`,
      backgroundRepeat: "no-repeat",
    }}/>;
}
