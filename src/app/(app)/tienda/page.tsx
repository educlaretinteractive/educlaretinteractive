import type { Metadata } from "next";
import { Suspense } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { VistaTienda } from "@/components/tienda/VistaTienda";

export const metadata: Metadata = { title: "Tienda" };

export default function PaginaTienda() {
  return (
    <Suspense fallback={<PantallaCarga texto="Abriendo la tienda" />}>
      <VistaTienda />
    </Suspense>
  );
}
