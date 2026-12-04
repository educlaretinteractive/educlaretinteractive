import type { Metadata } from "next";
import { Suspense } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { VistaConfiguracion } from "@/components/configuracion/VistaConfiguracion";

export const metadata: Metadata = { title: "Configuración" };

export default function PaginaConfiguracion() {
  return (
    <Suspense fallback={<PantallaCarga texto="Abriendo tu configuración" />}>
      <VistaConfiguracion />
    </Suspense>
  );
}
