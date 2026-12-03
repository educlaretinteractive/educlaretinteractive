const MENSAJES = [
  "¡Vas muy bien! Cada lección te acerca a tu meta.",
  "Un paso pequeño hoy, una gran ventaja mañana.",
  "Tu racha te está esperando. ¡No la dejes escapar!",
  "Aprender inglés es como entrenar: constancia y corazón.",
  "¡Ánimo, campeón! Ya dominaste parte del camino.",
  "Hoy puedes superar tu récord personal.",
  "Respira, piensa y responde: tú puedes con esta lección.",
  "El esfuerzo de hoy se nota en tus próximas clases.",
  "¡Excelente ritmo! Sigue así, Claret te acompaña.",
  "Cada respuesta correcta suma. ¡Vamos por más!",
];

/** Mensaje estable para el día y el progreso del alumno. */
export function mensajeMotivacional(semilla: number) {
  const indice = Math.abs(Math.trunc(semilla)) % MENSAJES.length;
  return MENSAJES[indice];
}
