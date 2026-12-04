import type { Metadata } from "next";
import { Suspense } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { VistaAcceso } from "@/components/acceso/VistaAcceso";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Entra a EduClaret o crea tu cuenta de estudiante con el código de tu salón.",
};

export default function PaginaAcceso() {
  return (
    <Suspense fallback={<PantallaCarga texto="Abriendo el acceso" />}>
      <VistaAcceso />
    </Suspense>
  );
}
