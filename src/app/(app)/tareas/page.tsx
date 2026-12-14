import type { Metadata } from "next";
import { Suspense } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { VistaTareas } from "@/components/tareas/VistaTareas";

export const metadata: Metadata = { title: "Tareas" };

export default function PaginaTareas() {
  return (
    <Suspense fallback={<PantallaCarga texto="Abriendo tus tareas" />}>
      <VistaTareas />
    </Suspense>
  );
}
