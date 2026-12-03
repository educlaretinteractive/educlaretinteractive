import { Suspense } from "react";
import PerfilContenido from "./PerfilContenido";

type BuscarParametros = { pestana?: string | string[] };

async function PerfilSegunQuery({
  searchParams,
}: {
  searchParams: Promise<BuscarParametros>;
}) {
  const params = await searchParams;
  const pestana = Array.isArray(params.pestana) ? params.pestana[0] : params.pestana;
  return <PerfilContenido key={pestana ?? "resumen"} pestanaInicial={pestana} />;
}

export default function PerfilPage({
  searchParams,
}: {
  searchParams: Promise<BuscarParametros>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-duo-panel dark:bg-[#08090D]">
          <p className="text-sm font-bold text-duo-muted">
            Cargando perfil…
          </p>
        </div>
      }
    >
      <PerfilSegunQuery searchParams={searchParams} />
    </Suspense>
  );
}
