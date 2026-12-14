import type { Metadata } from "next";
import { Suspense } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { VistaSoporte } from "@/components/soporte/VistaSoporte";

export const metadata: Metadata = { title: "Soporte" };

export default function PaginaSoporte() {
  return (
    <Suspense fallback={<PantallaCarga texto="Abriendo soporte" />}>
      <VistaSoporte />
    </Suspense>
  );
}
