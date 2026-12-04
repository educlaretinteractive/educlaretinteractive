import type { Metadata } from "next";
import { Suspense } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { VistaCamino } from "@/components/camino/VistaCamino";

export const metadata: Metadata = { title: "Tu camino" };

export default function PaginaCamino() {
  return (
    <Suspense fallback={<PantallaCarga />}>
      <VistaCamino />
    </Suspense>
  );
}
