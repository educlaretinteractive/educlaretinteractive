import type { Metadata } from "next";
import { VistaRecuperar } from "@/components/acceso/VistaRecuperar";

export const metadata: Metadata = {
  title: "Recuperar contraseña",
  robots: { index: false, follow: false },
};

export default function PaginaRecuperar() {
  return <VistaRecuperar />;
}
