import type { Metadata } from "next";
import { Suspense } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { VistaPerfil } from "@/components/perfil/VistaPerfil";

export const metadata: Metadata = { title: "Perfil" };

export default function PaginaPerfil() {
  return (
    <Suspense fallback={<PantallaCarga texto="Abriendo tu perfil" />}>
      <VistaPerfil />
    </Suspense>
  );
}
