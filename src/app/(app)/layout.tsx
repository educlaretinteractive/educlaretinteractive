import { Suspense, type ReactNode } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { Estructura } from "@/components/Estructura";

export default function LayoutApp({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<PantallaCarga />}>
      <Estructura>{children}</Estructura>
    </Suspense>
  );
}
