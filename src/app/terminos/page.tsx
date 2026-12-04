import type { Metadata } from "next";
import Link from "next/link";
import { Aguila } from "@/components/Aguila";
import { Icono } from "@/components/Icono";
import { ACTUALIZACION_TERMINOS, TERMINOS } from "@/lib/terminos";

export const metadata: Metadata = {
  title: "Términos y datos personales",
  description: "Cómo funciona EduClaret, quién puede usarla y qué datos guarda.",
};

export default function PaginaTerminos() {
  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-6 sm:px-10">
      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-full py-2 pr-3 font-display font-bold text-tinta-suave hover:text-tinta"
      >
        <Icono nombre="flecha-izq" tamano={22} />
        Volver a EduClaret
      </Link>

      <div className="mt-8 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <header className="lg:sticky lg:top-10 lg:self-start">
          <div className="grano relative -rotate-1 rounded-[2rem] bg-turquesa p-7 shadow-alta">
            <h1 className="ancho-80 relative z-[2] text-[clamp(2.6rem,5.4vw,4rem)] font-extrabold">
              Términos y datos personales
            </h1>
            <p className="relative z-[2] mt-3 text-lg">
              Última actualización: {ACTUALIZACION_TERMINOS}. Son cortos: léelos con calma.
            </p>
          </div>
          <Aguila tamano={110} animo="tranquila" decorativa className="-mt-8 ml-auto mr-6" />
          <nav aria-label="Apartados" className="mt-2 hidden lg:block">
            <ol className="space-y-1.5">
              {TERMINOS.map((t, i) => (
                <li key={t.titulo}>
                  <a href={`#apartado-${i + 1}`} className="numeros font-bold text-tinta-suave hover:text-tinta">
                    {i + 1}. {t.titulo}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </header>

        <ol className="space-y-12">
          {TERMINOS.map((t, i) => (
            <li key={t.titulo} id={`apartado-${i + 1}`} className="scroll-mt-10">
              <h2 className="flex items-baseline gap-3 text-[1.9rem] font-extrabold">
                <span className="numeros font-display text-turquesa-hondo">{i + 1}.</span>
                {t.titulo}
              </h2>
              <div className="mt-3 max-w-[62ch] space-y-3 text-[1.1rem] text-tinta-suave">
                {t.parrafos.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
