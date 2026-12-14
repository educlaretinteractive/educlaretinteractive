/** Texto de los términos y del tratamiento de datos (contenido, sin presentación). */
export interface ApartadoTerminos {
  titulo: string;
  parrafos: string[];
}

export const ACTUALIZACION_TERMINOS = "diciembre de 2026";

export const TERMINOS: ApartadoTerminos[] = [
  {
    titulo: "Qué es EduClaret",
    parrafos: [
      "EduClaret Interactive es una plataforma educativa del Colegio Claret (Cali) para practicar inglés con retos cortos, rutas por grado y un ranking entre compañeros. Su uso es gratuito para estudiantes y docentes del colegio.",
    ],
  },
  {
    titulo: "Quién puede usarla",
    parrafos: [
      "Pueden crear cuenta los estudiantes del colegio con el código de acceso que entrega su docente, y los docentes autorizados por el colegio.",
      "Si eres menor de edad, usa la plataforma con el conocimiento de tu acudiente. El colegio es responsable de entregar los códigos solo a sus estudiantes.",
    ],
  },
  {
    titulo: "Tu cuenta",
    parrafos: [
      "Da datos verdaderos y guarda tu contraseña. No la compartas ni uses la cuenta de otra persona.",
      "El código de acceso es personal. Si lo pierdes o crees que alguien más lo usó, avisa a tu docente.",
    ],
  },
  {
    titulo: "Uso adecuado",
    parrafos: [
      "No intentes hacer trampa en el ranking, acceder a cuentas ajenas, dañar la plataforma ni subir contenido ofensivo.",
      "El colegio puede suspender cuentas que incumplan estas normas o el manual de convivencia.",
    ],
  },
  {
    titulo: "Datos personales",
    parrafos: [
      "Guardamos tu nombre, correo, grado, salón, progreso y puntaje de ranking, solo para que la plataforma funcione y para que tus docentes sigan tu avance.",
      "No vendemos tus datos ni los usamos para publicidad. Solo los ven tú, tus docentes y los administradores del colegio. Puedes pedir que corrijan o borren tu información escribiendo a tu docente o al colegio, según la Ley 1581 de 2012 de Colombia.",
    ],
  },
  {
    titulo: "Contenido y propiedad",
    parrafos: [
      "Los ejercicios, textos y diseño de EduClaret pertenecen al Colegio Claret y a sus creadores. El nombre y el escudo del colegio son del colegio. Puedes usar el contenido para aprender, no para copiarlo o venderlo.",
    ],
  },
  {
    titulo: "Disponibilidad",
    parrafos: [
      "Hacemos lo posible para que la plataforma funcione siempre, pero puede haber fallas o mantenimiento. Los puntajes y el progreso pueden cambiar si se corrige un error.",
    ],
  },
  {
    titulo: "Cambios",
    parrafos: [
      "Podemos actualizar estos términos. Si el cambio es importante, lo avisaremos en la plataforma. Seguir usándola después del aviso significa que lo aceptas.",
    ],
  },
  {
    titulo: "Contacto",
    parrafos: [
      "Para dudas, correcciones o para borrar tu cuenta, habla con tu docente o con la coordinación del Colegio Claret.",
    ],
  },
];
