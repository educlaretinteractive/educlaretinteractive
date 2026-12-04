/** Dictados cortos de la práctica de oído: escuchar y elegir la traducción. */
export type EjercicioAudio = {
  frase: string;
  opciones: string[];
  correcta: number;
};

export const DICTADOS: EjercicioAudio[] = [
  {
    frase: "Good morning, teacher.",
    opciones: ["Buenas noches, profesor.", "Buenos días, profesora.", "Hasta luego, profesora."],
    correcta: 1,
  },
  {
    frase: "I live in Bogotá.",
    opciones: ["Estudio en Bogotá.", "Trabajo en Medellín.", "Vivo en Bogotá."],
    correcta: 2,
  },
  {
    frase: "She is reading a book.",
    opciones: ["Ella está leyendo un libro.", "Ella escribió una carta.", "Ellos leen el periódico."],
    correcta: 0,
  },
  {
    frase: "We have got three brothers.",
    opciones: ["Somos tres hermanos.", "Tenemos tres hermanos.", "Tenemos tres primos."],
    correcta: 1,
  },
  {
    frase: "Turn off the light, please.",
    opciones: [
      "Enciende la luz, por favor.",
      "Cierra la puerta, por favor.",
      "Apaga la luz, por favor.",
    ],
    correcta: 2,
  },
  {
    frase: "The train arrives at eight.",
    opciones: ["El tren llega a las ocho.", "El tren sale a las ocho.", "El autobús llega a las nueve."],
    correcta: 0,
  },
  {
    frase: "I would like a cup of coffee.",
    opciones: ["Quiero un vaso de agua.", "Quisiera una taza de café.", "Me gusta el té."],
    correcta: 1,
  },
  {
    frase: "They are playing in the park.",
    opciones: [
      "Ellos juegan al fútbol mañana.",
      "Estamos en la casa.",
      "Ellos están jugando en el parque.",
    ],
    correcta: 2,
  },
];
