import type { Metadata } from "next";
import Link from "next/link";
import { EnlaceJuegos } from "@/components/Juegos";
import { Aguila } from "@/components/Aguila";
import { EnlaceBoton } from "@/components/Boton";
import { EnlaceRally } from "@/components/EnlaceRally";
import { RallyEnScroll } from "@/components/portada/RallyEnScroll";
import { MiniProducto, type EscenaProducto } from "@/components/GraficosProducto";
import { EjercicioVivo } from "@/components/portada/EjercicioVivo";
import { VueloPortada } from "@/components/portada/VueloPortada";

export const metadata: Metadata = {
  title: "Inglés para el colegio y Rattle Box Rally",
  description: "Practica inglés con EduClaret y juega Rattle Box Rally para responder los retos de los Power Cubes.",
};

type Detalle = { escena: EscenaProducto; titulo: string; texto: string };

const HITOS: Detalle[] = [
  { escena: "vidas", titulo: "Responde con cinco vidas", texto: "Cada sección te da cinco oportunidades de equivocarte. Si fallas, ves la opción correcta y una explicación para entender el error." },
  { escena: "repaso", titulo: "Refuerza lo que ya viste", texto: "Cada cinco secciones aparece un repaso. Así vuelves a las expresiones anteriores antes de pasar a contenido nuevo." },
  { escena: "evaluacion", titulo: "Cierra la unidad con una evaluación", texto: "Las etapas se organizan en cinco unidades de diez secciones. Al finalizar cada unidad, compruebas qué aprendiste." },
  { escena: "salto", titulo: "Avanza si ya dominas el tema", texto: "Desde la etapa 2 puedes presentar una prueba de salto adaptativa y desbloquear la siguiente etapa si la apruebas." },
];

const PRACTICA: Detalle[] = [
  { escena: "retomar", titulo: "Retoma donde lo dejaste", texto: "Si sales en mitad de una sección, puedes regresar a la misma pregunta desde otro dispositivo." },
  { escena: "escuchar", titulo: "Escucha a tu ritmo", texto: "Puedes repetir las frases de audio cuantas veces necesites o escucharlas más despacio." },
  { escena: "escribir", titulo: "Concéntrate en el idioma", texto: "En las respuestas escritas, las mayúsculas y los signos de puntuación no cuentan como errores." },
  { escena: "hablar", titulo: "Practica también en silencio", texto: "Si no tienes micrófono o no puedes hablar en ese momento, puedes saltar la pregunta de voz." },
];

export default function Portada() {
  return (
    <main>
      <VueloPortada>
      <header className="pointer-events-none mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:gap-3 sm:px-10 sm:py-4">
        <Link href="/" className="pointer-events-auto flex min-w-0 shrink-0 items-center gap-1.5 rounded-full bg-white/90 py-1 pl-1 pr-2.5 shadow-sm backdrop-blur-md sm:gap-2 sm:pr-3" aria-label="EduClaret, inicio">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sol sm:size-10">
            <Aguila tamano={28} decorativa />
          </span>
          <span className="font-display text-sm font-semibold tracking-tight sm:text-xl">EduClaret</span>
        </Link>
        <nav className="pointer-events-auto hidden items-center gap-1.5 rounded-full bg-white/85 p-1 shadow-sm backdrop-blur-md sm:flex" aria-label="Cuenta">
          <EnlaceRally aria-label="Jugar Rattle Box Rally" className="rounded-full px-4 py-2 font-display text-sm font-bold text-cobalto-hondo hover:bg-tinta/5">Rally</EnlaceRally>
          <a href="#docentes" className="rounded-full px-4 py-2 font-display text-sm font-semibold hover:bg-tinta/5">Docentes</a>
          <Link href="/login" className="rounded-full px-4 py-2 font-display text-sm font-bold hover:bg-tinta/5">Entrar</Link>
          <EnlaceBoton href="/login?modo=registro" tono="tinta" tamano="sm">Crear cuenta</EnlaceBoton>
        </nav>
        <nav className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:hidden" aria-label="Cuenta móvil">
          <Link href="/login" className="inline-flex min-h-11 items-center rounded-full bg-tinta px-3 font-display text-sm font-bold text-white">Entrar</Link>
          <details className="group relative">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-full bg-white/90 px-3 font-display text-sm font-bold text-tinta shadow-sm [&::-webkit-details-marker]:hidden">
              Menú <span aria-hidden="true" className="text-[0.7rem] group-open:rotate-180">▾</span>
            </summary>
            <div className="absolute right-0 top-full mt-2 grid w-44 gap-1 rounded-2xl border border-linea bg-white p-2 text-sm font-semibold text-tinta shadow-suave">
              <EnlaceRally className="flex min-h-11 items-center rounded-xl px-3 text-cobalto-hondo hover:bg-papel">Rally</EnlaceRally>
              <a href="#docentes" className="flex min-h-11 items-center rounded-xl px-3 hover:bg-papel">Docentes</a>
              <Link href="/login?modo=registro" className="flex min-h-11 items-center rounded-xl px-3 hover:bg-papel">Crear cuenta</Link>
            </div>
          </details>
        </nav>
      </header>
      </VueloPortada>

        <RallyEnScroll />

        <section id="inicio-aprender" tabIndex={-1} aria-labelledby="titulo-prueba"
          className="mx-auto grid grid-cols-1 max-w-7xl gap-6 px-5 pb-12 pt-10 outline-none sm:px-10 sm:pb-24 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] lg:items-center lg:gap-16">
          <div>
            <p className="font-display text-sm font-bold text-cobalto-hondo">Prueba sin registrarte</p>
            <h2 id="titulo-prueba" className="mt-3 max-w-[15ch] font-display text-[clamp(2rem,4vw,3.5rem)] font-semibold leading-[1.02] tracking-tight">
              ¿Cómo pedirías agua en inglés?
            </h2>
            <p className="mt-5 max-w-[33rem] text-[1.13rem] leading-relaxed text-tinta-suave">
              Prueba cuatro ejercicios sin crear una cuenta. Si te equivocas, verás una pista para el siguiente intento.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <EnlaceBoton href="/login?modo=registro" tono="tinta" tamano="lg">Crear mi cuenta</EnlaceBoton>
              <EnlaceBoton href="/login" tono="papel" tamano="lg">Ya tengo cuenta</EnlaceBoton>
            </div>
            <p className="mt-4 max-w-md text-[0.98rem] text-tinta-tenue">
              Regístrate con tu correo. Si tu profesor te ha compartido un código de salón, puedes usarlo; también puedes empezar sin él.
            </p>
          </div>
          <EjercicioVivo />
        </section>

        <section aria-labelledby="titulo-hitos" className="border-y border-linea bg-tarjeta py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-10">
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.75fr)] lg:items-end">
              <h2 id="titulo-hitos" className="max-w-[18ch] font-display text-[clamp(2.1rem,4vw,3.5rem)] font-semibold leading-tight">
                Cada sección es parte de un camino.
              </h2>
              <p className="max-w-lg text-[1.1rem] text-tinta-suave">
                No tienes que aprenderlo todo de una vez. El recorrido combina ejercicios, repasos y evaluaciones para consolidar lo que sabes antes de avanzar.
              </p>
            </div>

            <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {HITOS.map(({ escena, titulo, texto }) => (
                <li key={titulo} className="relative flex min-w-0 flex-col rounded-[1.4rem] border border-linea bg-papel p-5 sm:p-6">
                  <MiniProducto escena={escena} className="h-36" />
                  <h3 className="mt-5 font-display text-[1.35rem] font-semibold leading-tight">{titulo}</h3>
                  <p className="mt-3 text-[0.98rem] leading-relaxed text-tinta-suave">{texto}</p>
                </li>
              ))}
            </ol>
            <div className="mt-7 flex flex-wrap items-center gap-3 rounded-2xl bg-sol-claro px-5 py-4 text-[0.98rem] text-tinta">
              <p><strong>Tu punto de partida:</strong> puedes hacer el camino completo desde el inicio o avanzar con las pruebas de salto cuando estés preparado.</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="titulo-flexible" className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-10 sm:py-24 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center lg:gap-16">
          <div>
            <h2 id="titulo-flexible" className="max-w-[15ch] font-display text-[clamp(2.1rem,4vw,3.5rem)] font-semibold leading-tight">
              Una práctica que encaja en tu día.
            </h2>
            <p className="mt-5 max-w-md text-[1.1rem] leading-relaxed text-tinta-suave">
              En casa, en el colegio o durante un descanso, aprovecha el tiempo que tengas. No necesitas empezar de cero cada vez que abres EduClaret.
            </p>
            <div className="mt-8 flex items-center gap-4 rounded-2xl bg-uva-claro px-5 py-4">
              <Aguila personaje="basica-morada" tamano={76} animo="feliz" decorativa />
              <p className="text-[1.02rem] font-semibold leading-snug">Aprender a tu ritmo también significa poder equivocarte y volver a intentarlo.</p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {PRACTICA.map(({ escena, titulo, texto }) => (
              <article key={titulo} className="min-w-0 rounded-[1.3rem] bg-tarjeta p-5 shadow-plana sm:p-6">
                <MiniProducto escena={escena} className="h-32" />
                <h3 className="mt-4 font-display text-[1.2rem] font-semibold">{titulo}</h3>
                <p className="mt-2 text-[0.99rem] leading-relaxed text-tinta-suave">{texto}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="titulo-salon" className="mx-auto max-w-7xl px-5 pb-20 sm:px-10 sm:pb-24">
          <div className="grid gap-7 overflow-hidden rounded-[2rem] border border-linea bg-tarjeta p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:items-center">
            <div>
              <h2 id="titulo-salon" className="max-w-[20ch] font-display text-[clamp(1.9rem,3.3vw,2.8rem)] font-semibold">
                Conecta el aprendizaje con tu salón.
              </h2>
              <p className="mt-4 max-w-lg text-[1.08rem] leading-relaxed text-tinta-suave">
                Si tu docente te entrega un código de acceso, puedes participar con tu grupo. Si todavía no lo tienes,
                el registro sigue estando disponible: el código es opcional.
              </p>
              <EnlaceBoton href="/login?modo=registro" tono="tinta" tamano="lg" className="mt-6">Empezar con mi cuenta</EnlaceBoton>
            </div>
            <div className="grid gap-4 rounded-2xl bg-menta-claro p-5 sm:p-8">
              <MiniProducto escena="salon" />
              <div>
                <h3 className="font-display text-xl font-semibold">Tu docente comparte el código.</h3>
                <p className="mt-2 text-[1.02rem] text-tinta-suave">Úsalo al registrarte para vincular tu aprendizaje con tu grupo.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="docentes" tabIndex={-1} aria-labelledby="titulo-docentes" className="scroll-mt-[-6rem] rounded-t-[2rem] bg-tinta text-white sm:rounded-t-[3rem]">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-10 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
            <div>
              <p className="font-display text-sm font-bold text-sol">Para docentes</p>
              <h2 id="titulo-docentes" className="mt-3 max-w-[16ch] font-display text-[clamp(2rem,4vw,3.4rem)] font-semibold leading-tight">
                Acompaña a tu grupo dentro y fuera del aula.
              </h2>
              <p className="mt-5 max-w-md text-[1.08rem] text-white/75">
                Consulta los aciertos por tema y prepara actividades de refuerzo. El panel muestra cuántas respuestas sustentan cada resultado y avisa cuando hay pocas.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <EnlaceBoton href="/login" tono="sol" tamano="lg">Entrar como docente</EnlaceBoton>
                <Link href="/terminos" className="py-2 text-sm font-semibold underline underline-offset-4">Uso de datos personales</Link>
              </div>
            </div>
            <ul className="space-y-3">
              {([
                ["acceso", "Gestiona el acceso", "Genera los códigos de cada salón y revócalos cuando haga falta."],
                ["tareas", "Organiza las actividades", "Publica tareas semanales y ejercicios de práctica libre."],
                ["progreso", "Revisa el aprendizaje", "Filtra por salón y consulta los resultados de cada estudiante por código."],
              ] as const).map(([escena, titulo, texto]) => (
                <li key={titulo} className="grid items-center gap-4 rounded-2xl bg-white/7 p-5 ring-1 ring-white/10 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]">
                  <MiniProducto escena={escena} />
                  <div>
                    <h3 className="font-display text-xl font-semibold">{titulo}</h3>
                    <p className="mt-1 leading-relaxed text-white/75">{texto}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-white/10 px-5 py-8 text-[0.95rem] text-white/70 sm:px-10">
            <p>EduClaret Interactive, Colegio Claret de Cali.</p>
            <nav className="flex flex-wrap gap-5" aria-label="Enlaces del pie">
              <EnlaceJuegos className="hover:text-white">Juegos</EnlaceJuegos>
              <Link href="/terminos" className="hover:text-white">Términos y datos personales</Link>
              <Link href="/login" className="hover:text-white">Entrar</Link>
              <Link href="#presentacion" className="hover:text-white">Ver presentación</Link>
            </nav>
          </footer>
        </section>
    </main>
  );
}
