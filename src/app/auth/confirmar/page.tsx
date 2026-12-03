import { Suspense } from "react";
import ConfirmarContenido from "./ConfirmarContenido";

export default function ConfirmarPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-duo-panel dark:bg-[#08090D]">
          <p className="text-sm font-bold text-duo-muted">
            Verificando correo…
          </p>
        </div>
      }
    >
      <ConfirmarContenido />
    </Suspense>
  );
}
