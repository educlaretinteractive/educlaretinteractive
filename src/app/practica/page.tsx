import { redirect } from "next/navigation";

/**
 * "Practicar" entra directamente en la aventura de 6.400 ejercicios.
 * Los módulos libres del docente siguen disponibles en /practica/libres.
 */
export default function PracticaPage() {
  redirect("/practica/aventura");
}
