import { Suspense } from "react";
import ExamenSaltoClient from "./ExamenSaltoClient";

async function ResolverEtapaExamen({
  params,
}: {
  params: Promise<{ etapa: string }>;
}) {
  const { etapa } = await params;
  return <ExamenSaltoClient etapaParam={etapa} />;
}

export default function ExamenSaltoPage({
  params,
}: {
  params: Promise<{ etapa: string }>;
}) {
  return (
    <Suspense fallback={<p className="p-8 text-[#EFE7EA]">Cargando sala de examen…</p>}>
      <ResolverEtapaExamen params={params} />
    </Suspense>
  );
}