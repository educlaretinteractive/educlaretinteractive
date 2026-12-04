import type { Metadata } from "next";
import { Suspense } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { VistaPractica } from "@/components/practica/VistaPractica";

export const metadata: Metadata = { title: "Practicar" };

export default function PaginaPractica() {
  return (
    <Suspense fallback={<PantallaCarga texto="Preparando la práctica" />}>
      <VistaPractica />
    </Suspense>
  );
}
