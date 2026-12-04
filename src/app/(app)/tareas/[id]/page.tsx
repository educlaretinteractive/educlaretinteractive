import type { Metadata } from "next";
import { Suspense } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { VistaTareaEstudiante } from "@/components/tareas/VistaTareaEstudiante";

export const metadata: Metadata = { title: "Tarea" };

export default function PaginaTarea() {
  return (
    <Suspense fallback={<PantallaCarga texto="Abriendo la tarea" />}>
      <VistaTareaEstudiante />
    </Suspense>
  );
}
