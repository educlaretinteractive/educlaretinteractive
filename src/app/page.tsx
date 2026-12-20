import Link from "next/link";
import { EnlaceJuegos } from "@/components/Juegos";
import { Aguila } from "@/components/Aguila";
import { EnlaceBoton } from "@/components/Boton";
import { Icono, type NombreIcono } from "@/components/Icono";
import { CaminoPortada } from "@/components/portada/CaminoPortada";
import { EjercicioVivo } from "@/components/portada/EjercicioVivo";
import { VueloPortada } from "@/components/portada/VueloPortada";
import { unir } from "@/lib/tema";

interface Carta {
  tono: string;
  icono: NombreIcono;
  consigna: string;
  muestra: string;
  detalle: string;
  giro: string;
}

const CARTAS: Carta[] = [
  {
    tono: "bg-cobalto text-white",
    icono: "check",
    consigna: "Elige la respuesta",
    muestra: "Where is the library?",
    detalle: "Lees una situación y eliges la frase que usarías.",
    giro: "sm:-rotate-[7deg] sm:translate-y-6",
  },
  {
    tono: "bg-menta text-tinta",
    icono: "pluma",
    consigna: "Escríbelo en inglés",
    muestra: "I am twelve years old",
    detalle: "Escribes la frase. Las mayúsculas y los signos no cuentan.",
    giro: "sm:-rotate-[2deg]",
  },
  {
    tono: "bg-rosa text-tinta",
    icono: "volumen",
    consigna: "Escucha y responde",
    muestra: "Can I have a juice, please?",
    detalle: "La oyes las veces que quieras, también más despacio.",
    giro: "sm:rotate-[3deg] sm:translate-y-3",
  },
  {
    tono: "bg-uva text-white",
    icono: "microfono",
    consigna: "Dilo en voz alta",
    muestra: "Nice to meet you!",
    detalle: "El navegador te escucha. Si no puedes hablar, la saltas.",
    giro: "sm:rotate-[8deg] sm:translate-y-10",
  },
];

const AGUILAS = [
  { id: "basica-amarilla", fondo: "bg-sol", tamano: 150, clase: "left-[2%] top-[18%]", animo: "feliz" },
  { id: "rango-oro", fondo: "bg-rosa", tamano: 118, clase: "left-[30%] top-0", animo: "tranquila" },
  { id: "tienda-esmeralda", fondo: "bg-menta", tamano: 170, clase: "left-[44%] top-[34%]", animo: "celebra" },
  { id: "rango-diamante", fondo: "bg-cobalto-claro", tamano: 112, clase: "right-[2%] top-[6%]", animo: "atenta" },
  { id: "basica-morada", fondo: "bg-turquesa", tamano: 104, clase: "left-[16%] bottom-0", animo: "tranquila" },
] as const;

export default function Portada() {
  return (
    <>
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-10">
        <Link href="/" className="flex items-center gap-3" aria-label="EduClaret, inicio">
          <span className="grid size-12 place-items-center rounded-2xl bg-sol shadow-plana">
            <Aguila tamano={42} decorativa />
          </span>
          <span className="ancho-75 font-display text-[1.7rem] font-semibold tracking-tight">EduClaret</span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Cuenta">
          <EnlaceJuegos className="rounded-full px-4 py-2 font-display font-bold hover:bg-tinta/5">Juegos</EnlaceJuegos>
          <Link href="/login" className="rounded-full px-4 py-2 font-display font-bold hover:bg-tinta/5">
            Entrar
          </Link>
          <EnlaceBoton href="/login?modo=registro" tono="tinta" tamano="sm" className="max-sm:hidden">
            Crear cuenta
          </EnlaceBoton>
        </nav>
      </header>

      <main>
        <VueloPortada />
        <section id="inicio-aprender" className="mx-auto grid grid-cols-1 max-w-7xl gap-12 overflow-x-clip px-5 pb-24 pt-6 sm:px-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center lg:gap-8 lg:pt-12">
          <div>
            <p className="font-display text-lg font-bold text-tinta-suave">
              Inglés para estudiantes del Colegio Claret de Cali
            </p>
            <h2 className="ancho-75 mt-3 max-w-[12ch] text-[clamp(2.64rem,5.04vw,5.18rem)] font-semibold leading-[1.02]">
              Empiezas saludando. Terminas opinando en inglés.
            </h2>
            <p className="mt-6 max-w-[34rem] text-[1.2rem] text-tinta-suave">
              Secciones cortas de 16 ejercicios para leer, escribir, escuchar y hablar. Ganas XP, cuidas tu racha y
              subes con tu salón en el ranking del grado.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <EnlaceBoton href="/login?modo=registro" tono="tinta" tamano="lg" icono="play">
                Crear mi cuenta
              </EnlaceBoton>
              <EnlaceBoton href="/login" tono="papel" tamano="lg">
                Ya tengo cuenta
              </EnlaceBoton>
            </div>
            <p className="mt-4 max-w-md text-[0.98rem] text-tinta-tenue">
              Con tu correo basta para registrarte. El código de salón es opcional.
            </p>
          </div>
          <EjercicioVivo />
        </section>

        <section aria-labelledby="titulo-camino" className="relative bg-papel-hondo/70 py-24">
          <div className="mx-auto grid grid-cols-1 max-w-7xl gap-12 px-5 sm:px-10 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]">
            <div className="lg:sticky lg:top-16 lg:self-start">
              <h2 id="titulo-camino" className="ancho-80 text-[clamp(2rem,3vw,2.4rem)] font-semibold">
                Ocho etapas, del A1 al C1.
              </h2>
              <p className="mt-4 max-w-md text-[1.1rem] text-tinta-suave">
                Cada etapa tiene 50 secciones en cinco unidades. Avanzas en orden por un camino largo, y si ya dominas
                una etapa, presentas la prueba de salto y pasas a la siguiente.
              </p>
              <ul className="mt-6 space-y-3 text-[1.02rem]">
                <li className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-tarjeta shadow-plana">
                    <Icono nombre="libro" tamano={20} />
                  </span>
                  Un repaso cada cinco secciones
                </li>
                <li className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-tarjeta shadow-plana">
                    <Icono nombre="corona" tamano={20} />
                  </span>
                  Una evaluación al cerrar cada unidad
                </li>
                <li className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-tarjeta shadow-plana">
                    <Icono nombre="saltar" tamano={20} />
                  </span>
                  Prueba de salto adaptativa desde la etapa 2
                </li>
              </ul>
            </div>
            <CaminoPortada />
          </div>
        </section>

        <section aria-labelledby="titulo-seccion" className="mx-auto max-w-7xl px-5 py-24 sm:px-10">
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center">
            <div>
              <h2 id="titulo-seccion" className="ancho-80 text-[clamp(1.92rem,2.88vw,2.4rem)] font-semibold">
                Cuatro maneras de practicar en cada sección.
              </h2>
              <p className="mt-4 max-w-md text-[1.1rem] text-tinta-suave">
                Tienes cinco vidas por sección. Cuando fallas, ves la respuesta correcta y por qué. Si te sales a mitad
                de camino, sigues después en la misma pregunta, desde cualquier dispositivo.
              </p>
            </div>
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:gap-0">
              {CARTAS.map((c, i) => (
                <li
                  key={c.consigna}
                  className={unir(
                    "grano relative flex flex-col rounded-[1.25rem] p-5 shadow-alta sm:min-h-[19rem]",
                    c.tono,
                    c.giro,
                    i > 0 && "sm:-ml-6"
                  )}
                  style={{ zIndex: i + 1 }}
                >
                  <span className="relative z-[2] grid size-12 place-items-center rounded-2xl bg-white/25">
                    <Icono nombre={c.icono} tamano={24} />
                  </span>
                  <p className="relative z-[2] mt-4 font-display text-lg font-semibold leading-tight">{c.consigna}</p>
                  <p lang="en" className="relative z-[2] mt-2 font-display text-[1.02rem] font-bold opacity-90">
                    “{c.muestra}”
                  </p>
                  <p className="relative z-[2] mt-auto pt-4 text-[0.95rem] opacity-90">{c.detalle}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="titulo-aguilas" className="overflow-hidden pb-28 pt-8">
          <div className="mx-auto grid grid-cols-1 max-w-7xl items-center gap-10 px-5 sm:px-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <div className="relative order-last h-[21rem] sm:h-[24rem] lg:order-none">
              {AGUILAS.map((a) => (
                <span
                  key={a.id}
                  className={unir("absolute grid place-items-center rounded-full shadow-suave", a.fondo, a.clase)}
                  style={{ width: a.tamano * 1.15, height: a.tamano * 1.15 }}
                >
                  <Aguila personaje={a.id} tamano={a.tamano} animo={a.animo} decorativa />
                </span>
              ))}
            </div>
            <div>
              <h2 id="titulo-aguilas" className="ancho-80 text-[clamp(1.92rem,2.88vw,2.4rem)] font-semibold">
                Un águila que te acompaña y se viste a tu gusto.
              </h2>
              <p className="mt-4 max-w-md text-[1.1rem] text-tinta-suave">
                Con los diamanticos que ganas compras congelantes para salvar tu racha y águilas nuevas. Otras solo se
                consiguen subiendo de rango en los duelos contra tus compañeros.
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="titulo-docentes" className="rounded-t-[3rem] bg-tinta text-white">
          <div className="mx-auto grid grid-cols-1 max-w-7xl gap-12 px-5 py-20 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <h2 id="titulo-docentes" className="ancho-80 text-[clamp(1.84rem,2.76vw,2.4rem)] font-semibold">
                Para docentes: tu salón en una sola pantalla.
              </h2>
              <EnlaceBoton href="/login" tono="sol" tamano="lg" className="mt-8">
                Entrar como docente
              </EnlaceBoton>
            </div>
            <ul className="space-y-6 text-[1.08rem]">
              {(
                [
                  ["marco", "Generas los códigos de acceso de cada salón y los revocas cuando haga falta."],
                  ["calendario", "Publicas tareas para la semana y ejercicios de práctica libre."],
                  ["grupo", "Ves quién practicó, cuántos aciertos lleva y cómo va su racha."],
                ] as const
              ).map(([icono, texto]) => (
                <li key={icono} className="flex gap-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-sol">
                    <Icono nombre={icono} tamano={24} />
                  </span>
                  <span className="pt-2.5 text-white/85">{texto}</span>
                </li>
              ))}
            </ul>
          </div>
          <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-white/10 px-5 py-8 text-[0.95rem] text-white/70 sm:px-10">
            <p>EduClaret Interactive, Colegio Claret de Cali.</p>
            <nav className="flex gap-5" aria-label="Enlaces del pie">
              <Link href="/terminos" className="hover:text-white">
                Términos y datos personales
              </Link>
              <Link href="/login" className="hover:text-white">
                Entrar
              </Link>
            </nav>
          </footer>
        </section>
      </main>
    </>
  );
}
