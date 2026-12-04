import type { Metadata } from "next";
import { Suspense } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { VistaHabilidad } from "@/components/practica/VistaHabilidad";

export const metadata: Metadata = { title: "Practicar" };

export default function PaginaHabilidad() {
  return (
    <Suspense fallback={<PantallaCarga texto="Preparando la práctica" />}>
      <VistaHabilidad />
    </Suspense>
  );
}
