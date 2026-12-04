import Image from "next/image";
import Link from "next/link";

const FRASES = ["Present simple", "Past perfect", "If I were you", "Used to", "Reported speech", "Have you ever", "Going to", "Passive voice"];

export function Cierre() {
  return (
    <>
      <div className="overflow-hidden border-y-2 border-[#181214] bg-[#F5B82E] py-3" aria-hidden>
        <div className="landing-marquesina flex w-max gap-10">
          {[...FRASES, ...FRASES].map((f, i) => (
            <span key={i} className="titulo-editorial whitespace-nowrap text-2xl font-bold text-[#181214]">
              {f} <span className="text-[#7A1026]">/</span>
            </span>
          ))}
        </div>
      </div>

      <section className="bg-[#5C0A1B] text-[#FAF7F2]" aria-labelledby="t-cierre">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-14 lg:py-24">
          <div className="relative">
            <Image src="/colegio-entrada.jpg" alt="Entrada del Colegio Claret en Cali" width={1168} height={440} className="w-full rounded-3xl border-2 border-[#F5B82E] object-cover" />
            <div className="absolute -bottom-6 right-4 rounded-2xl border-2 border-[#E3D8CC] bg-white p-1.5">
              <Image src="/colegio-escudo.jpg" alt="Escudo del Colegio Claret" width={930} height={1040} className="h-20 w-auto rounded-xl" />
            </div>
          </div>
          <div>
            <h2 id="t-cierre" className="titulo-editorial text-4xl font-bold leading-tight sm:text-5xl">Ciencia y virtud, ahora también en inglés.</h2>
            <p className="mt-4 max-w-md text-lg font-semibold leading-relaxed text-[#F1D9DE]">
              EduClaret es la plataforma de práctica de inglés del Colegio Claret. Cra 122 #15-21, vía Pance, Cali.
            </p>
          </div>
        </div>
      </section>

      <footer className="bg-[#FAF7F2] px-4 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 text-sm font-bold text-[#3A2E2C]">
          <p>© Colegio Claret · Cali</p>
          <nav className="flex gap-5" aria-label="Pie de página">
            <Link href="/terminos" className="underline underline-offset-4 hover:text-[#B81D38]">Términos y condiciones</Link>
            <Link href="/login" className="underline underline-offset-4 hover:text-[#B81D38]">Panel docente</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
