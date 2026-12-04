import type { Metadata } from "next";
import { Suspense } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { VistaConfirmar } from "@/components/acceso/VistaConfirmar";

export const metadata: Metadata = { title: "Confirmar correo" };

export default function PaginaConfirmar() {
  return (
    <Suspense fallback={<PantallaCarga texto="Confirmando tu correo" />}>
      <VistaConfirmar />
    </Suspense>
  );
}
