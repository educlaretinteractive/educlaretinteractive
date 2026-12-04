"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LogoClaret } from "@/components/ui";
import { reproducirAcierto, reproducirError } from "@/lib/sonido";
import { BTN_CLARET, BTN_CREMA, BTN_ORO, Explicacion, IC, Opcion, Sacudir, Trazo, type EstadoOpcion } from "./compartido";

type Props = { sesion: boolean; destino: string; onAcierto: () => void };

export function Navbar({ sesion, destino }: Pick<Props, "sesion" | "destino">) {
  return (
    <header className="sticky top-3 z-40 mx-auto w-[calc(100%-1.5rem)] max-w-6xl">
      <nav className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#E3D8CC] bg-white/90 px-3 py-2 backdrop-blur" aria-label="Principal">
        <Link href="/" className="flex items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#181214]">
          <LogoClaret className="h-9 w-9" />
          <span className="titulo-editorial text-xl font-bold text-[#7A1026]">EduClaret</span>
        </Link>
        <div className="flex items-center gap-3">
          {sesion && (
            <span className="hidden items-center gap-1.5 rounded-full bg-[#FFF1D0] px-3 py-1.5 text-sm font-extrabold text-[#7A1026] sm:inline-flex">
              <Trazo className="h-4 w-4 text-[#B81D38]">{IC.flame}</Trazo> Tu racha te espera
            </span>
          )}
          <Link href={destino} className={`${BTN_ORO} !px-5 !py-2 !text-sm`}>
            {sesion ? "Continuar" : "Entrar"}
          </Link>
        </div>
      </nav>
    </header>
  );
}

const OPCIONES = ["play", "plays", "playing"];

function RetoHero({ onAcierto }: { onAcierto: () => void }) {
  const [elegida, setElegida] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const [contado, setContado] = useState(false);
  const ok = elegida === "plays";

  const responder = (o: string) => {
    setElegida(o);
    setIntento((n) => n + 1);
    if (o === "plays") {
      reproducirAcierto();
      if (!contado) {
        setContado(true);
        onAcierto();
      }
    } else reproducirError();
  };
  const estado = (o: string): EstadoOpcion => (elegida === o ? (ok ? "ok" : "mal") : ok ? "off" : "idle");

  return (
    <div className="relative rounded-3xl border-2 border-[#E3D8CC] bg-white p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#EFE6DC]" role="progressbar" aria-valuenow={ok ? 100 : 60} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso de la lección">
          <motion.div className="h-full rounded-full bg-[#F5B82E]" initial={false} animate={{ width: ok ? "100%" : "60%" }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
        </div>
        <span className="text-xs font-extrabold text-[#6B5A55]">Present simple</span>
      </div>
      <p className="text-sm font-bold text-[#6B5A55]">Completa la frase</p>
      <p className="titulo-editorial mt-1 text-2xl font-semibold leading-snug text-[#181214] sm:text-[1.7rem]">
        My brother{" "}
        <span className={`inline-block min-w-20 rounded-lg border-b-4 px-2 text-center ${ok ? "border-[#16A34A] bg-[#E3F6E9] text-[#0B5A27]" : "border-[#C9BBAE] bg-[#FAF7F2] text-[#8A7A74]"}`}>
          {ok ? "plays" : "___"}
        </span>{" "}
        football every Saturday.
      </p>
      <Sacudir intento={intento} activo={!!elegida && !ok} className="mt-5 grid gap-2.5">
        {OPCIONES.map((o) => (
          <Opcion key={o} texto={o} estado={estado(o)} onClick={() => responder(o)} />
        ))}
      </Sacudir>
      <Explicacion visible={!!elegida} ok={ok}>
        {ok
          ? "¡Correcto! “My brother” equivale a he, y con he/she/it el verbo en presente lleva -s: plays."
          : "Casi. “My brother” equivale a he, y con he/she/it el verbo en presente lleva -s. Prueba otra."}
      </Explicacion>
      {ok && (
        <button type="button" onClick={() => { setElegida(null); }} className="mt-3 text-sm font-extrabold text-[#B81D38] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#181214]">
          Repetir el reto
        </button>
      )}
    </div>
  );
}

export function Hero({ sesion, destino, onAcierto }: Props) {
  const reducir = useReducedMotion();
  return (
    <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14 lg:pb-24 lg:pt-16">
      <div>
        <p className="inline-flex items-center gap-2 rounded-full bg-[#7A1026] px-3 py-1.5 text-sm font-extrabold text-[#FFF1D0]">
          <Trazo className="h-4 w-4 text-[#F5B82E]">{IC.pin}</Trazo> Colegio Claret · Cali
        </p>
        <h1 className="titulo-editorial mt-5 text-[2.6rem] font-bold leading-[1.05] text-[#5C0A1B] sm:text-6xl lg:text-[4.2rem]">
          ¡Aprende inglés{" "}
          <span className="inline-block -rotate-1 rounded-xl bg-[#F5B82E] px-3 text-[#181214]">jugando</span>, a tu ritmo!
        </h1>
        <p className="mt-5 max-w-xl text-lg font-semibold leading-relaxed text-[#3A2E2C]">
          Gramática, vocabulario y audio para los grados 1° a 11°. Cada día un reto corto, y tu profe ve tu avance.
        </p>
        <ul className="mt-5 flex flex-wrap gap-2.5">
          {[
            [IC.book, "Grados 1° a 11°"],
            [IC.clock, "5 minutos al día"],
            [IC.users, "Compite con tu salón"],
          ].map(([ic, t], i) => (
            <li key={i} className="inline-flex items-center gap-2 rounded-full border-2 border-[#E3D8CC] bg-white px-3.5 py-1.5 text-sm font-extrabold text-[#3A2E2C]">
              <Trazo className="h-4 w-4 text-[#B81D38]">{ic as React.ReactNode}</Trazo> {t as string}
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href={destino} className={`${BTN_CLARET} !px-7 !py-3.5 !text-lg`}>
            {sesion ? "Continuar mi ruta" : "Crear cuenta"}
          </Link>
          <a href="#laboratorio" className={`${BTN_CREMA} !px-7 !py-3.5 !text-lg`}>
            Probar un reto
          </a>
        </div>
        {!sesion && (
          <p className="mt-4 text-sm font-semibold text-[#6B5A55]">
            ¿Ya tienes cuenta?{" "}
            <Link href="/login" className="font-extrabold text-[#B81D38] underline underline-offset-4">Ingresa aquí</Link>. Para registrarte necesitas el código que te da tu docente.
          </p>
        )}
      </div>

      <div className="relative mx-auto w-full max-w-md lg:max-w-none">
        <div aria-hidden className="absolute -inset-x-3 -bottom-4 top-10 rounded-[2rem] bg-[#7A1026] lg:-right-6 lg:left-8" />
        <motion.div
          aria-hidden
          className="absolute -top-2 left-0 z-10 rounded-2xl border-2 border-[#E3D8CC] bg-white p-1.5 sm:-left-4"
          animate={reducir ? undefined : { y: [0, -8, 0], rotate: [-4, -2, -4] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        >
          <Image src="/colegio-escudo.jpg" alt="" width={930} height={1040} className="h-16 w-auto rounded-xl sm:h-20" />
        </motion.div>
        <div className="relative pt-8">
          <RetoHero onAcierto={onAcierto} />
        </div>
      </div>
    </section>
  );
}
