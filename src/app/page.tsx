import Link from "next/link";
import { EnlaceJuegos } from "@/components/Juegos";
import { Aguila } from "@/components/Aguila";
import { EnlaceBoton } from "@/components/Boton";
import { Icono, type NombreIcono } from "@/components/Icono";
import { EjercicioVivo } from "@/components/portada/EjercicioVivo";
import { VueloPortada } from "@/components/portada/VueloPortada";

type Detalle = { icono: NombreIcono; titulo: string; texto: string; tono: string };

const HITOS: Detalle[] = [
  { icono: "corazon", titulo: "Responde con cinco vidas", texto: "Cada sección te da cinco oportunidades de equivocarte. Si fallas, ves la opción correcta y una explicación para entender el error.", tono: "bg-rosa-claro text-rosa-hondo" },
  { icono: "libro", titulo: "Refuerza lo que ya viste", texto: "Cada cinco secciones aparece un repaso. Así vuelves a las expresiones anteriores antes de pasar a contenido nuevo.", tono: "bg-menta-claro text-menta-hondo" },
  { icono: "corona", titulo: "Cierra la unidad con una evaluación", texto: "Las etapas se organizan en cinco unidades de diez secciones. Al finalizar cada unidad, compruebas qué aprendiste.", tono: "bg-sol-claro text-sol-hondo" },
  { icono: "saltar", titulo: "Avanza si ya dominas el tema", texto: "Desde la etapa 2 puedes presentar una prueba de salto adaptativa y desbloquear la siguiente etapa si la apruebas.", tono: "bg-cobalto-claro text-cobalto-hondo" },
];

const PRACTICA: Detalle[] = [
  { icono: "reloj", titulo: "Retoma donde lo dejaste", texto: "Si sales en mitad de una sección, puedes regresar a la misma pregunta desde otro dispositivo.", tono: "bg-cobalto-claro text-cobalto-hondo" },
  { icono: "volumen", titulo: "Escucha a tu ritmo", texto: "Puedes repetir las frases de audio cuantas veces necesites o escucharlas más despacio.", tono: "bg-menta-claro text-menta-hondo" },
  { icono: "pluma", titulo: "Concéntrate en el idioma", texto: "En las respuestas escritas, las mayúsculas y los signos de puntuación no cuentan como errores.", tono: "bg-sol-claro text-sol-hondo" },
  { icono: "microfono", titulo: "Practica también en silencio", texto: "Si no tienes micrófono o no puedes hablar en ese momento, puedes saltar la pregunta de voz.", tono: "bg-uva-claro text-uva-hondo" },
];

export default function Portada() {
  return (
    <main>
      <VueloPortada>
      <header className="pointer-events-none mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 sm:px-10 sm:py-4">
        <Link href="/" className="pointer-events-auto flex shrink-0 items-center gap-2 rounded-full bg-white/85 py-1 pl-1 pr-3 shadow-sm backdrop-blur-md" aria-label="EduClaret, inicio">
          <span className="grid size-9 place-items-center rounded-full bg-sol sm:size-10">
            <Aguila tamano={31} decorativa />
          </span>
          <span className="font-display text-[1.06rem] font-semibold tracking-tight sm:text-xl">EduClaret</span>
        </Link>
        <nav className="pointer-events-auto flex items-center gap-0.5 rounded-full bg-white/85 p-1 shadow-sm backdrop-blur-md sm:gap-1.5" aria-label="Cuenta">
          <EnlaceJuegos className="rounded-full px-2 py-2 font-display text-xs font-bold hover:bg-tinta/5 sm:px-4 sm:text-sm">Juegos</EnlaceJuegos>
          <Link href="/login" className="rounded-full px-2 py-2 font-display text-xs font-bold hover:bg-tinta/5 sm:px-4 sm:text-sm">Entrar</Link>
          <EnlaceBoton href="/login?modo=registro" tono="tinta" tamano="sm" className="max-sm:hidden">Crear cuenta</EnlaceBoton>
        </nav>
      </header>
      </VueloPortada>

        <section id="inicio-aprender" tabIndex={-1} aria-labelledby="titulo-prueba"
          className="mx-auto grid max-w-7xl gap-12 px-5 pb-20 pt-14 outline-none sm:px-10 sm:pb-24 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] lg:items-center lg:gap-16">
          <div>
            <p className="font-display text-sm font-bold text-cobalto-hondo">Prueba sin registrarte</p>
            <h2 id="titulo-prueba" className="mt-3 max-w-[15ch] font-display text-[clamp(2.6rem,5.2vw,4.8rem)] font-semibold leading-[1.02] tracking-tight">
              Tu primera actividad está a un clic.
            </h2>
            <p className="mt-5 max-w-[33rem] text-[1.13rem] leading-relaxed text-tinta-suave">
              ¿Sabrías pedir un vaso de agua en inglés? Resuelve esta pregunta de ejemplo y descubre cómo recibes retroalimentación al responder.
              No necesitas una cuenta para probarla.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <EnlaceBoton href="/login?modo=registro" tono="tinta" tamano="lg" icono="play">Crear mi cuenta</EnlaceBoton>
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
              {HITOS.map(({ icono, titulo, texto, tono }) => (
                <li key={titulo} className="relative flex min-w-0 flex-col rounded-[1.4rem] border border-linea bg-papel p-5 sm:p-6">
                  <span className={"grid size-12 place-items-center rounded-2xl " + tono}>
                    <Icono nombre={icono} tamano={25} />
                  </span>
                  <h3 className="mt-5 font-display text-[1.35rem] font-semibold leading-tight">{titulo}</h3>
                  <p className="mt-3 text-[0.98rem] leading-relaxed text-tinta-suave">{texto}</p>
                </li>
              ))}
            </ol>
            <div className="mt-7 flex flex-wrap items-center gap-3 rounded-2xl bg-sol-claro px-5 py-4 text-[0.98rem] text-tinta">
              <Icono nombre="diana" tamano={22} />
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
            {PRACTICA.map(({ icono, titulo, texto, tono }) => (
              <article key={titulo} className="min-w-0 rounded-[1.3rem] bg-tarjeta p-5 shadow-plana sm:p-6">
                <span className={"grid size-10 place-items-center rounded-xl " + tono}><Icono nombre={icono} tamano={22} /></span>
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
            <div className="flex items-center gap-4 rounded-2xl bg-menta-claro p-5 sm:gap-6 sm:p-8">
              <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-menta text-tinta sm:size-20">
                <Icono nombre="grupo" tamano={35} />
              </div>
              <div>
                <h3 className="font-display text-xl font-semibold">Tu docente comparte el código.</h3>
                <p className="mt-2 text-[1.02rem] text-tinta-suave">Úsalo al registrarte para vincular tu aprendizaje con tu grupo.</p>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="titulo-docentes" className="rounded-t-[2rem] bg-tinta text-white sm:rounded-t-[3rem]">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-10 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
            <div>
              <p className="font-display text-sm font-bold text-sol">Para docentes</p>
              <h2 id="titulo-docentes" className="mt-3 max-w-[16ch] font-display text-[clamp(2rem,4vw,3.4rem)] font-semibold leading-tight">
                Acompaña a tu grupo dentro y fuera del aula.
              </h2>
              <p className="mt-5 max-w-md text-[1.08rem] text-white/75">
                El panel de EduClaret reúne las herramientas para organizar la práctica, gestionar el acceso y consultar el avance de tus estudiantes.
              </p>
              <EnlaceBoton href="/login" tono="sol" tamano="lg" className="mt-7">Entrar como docente</EnlaceBoton>
            </div>
            <ul className="space-y-3">
              {([
                ["marco", "Gestiona el acceso", "Genera los códigos de cada salón y revócalos cuando haga falta."],
                ["calendario", "Organiza las actividades", "Publica tareas semanales y ejercicios de práctica libre."],
                ["grupo", "Sigue el progreso", "Consulta quién practicó, los aciertos y cómo va su racha."],
              ] as const).map(([icono, titulo, texto]) => (
                <li key={titulo} className="flex gap-4 rounded-2xl bg-white/7 p-5 ring-1 ring-white/10">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/10 text-sol">
                    <Icono nombre={icono} tamano={24} />
                  </span>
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
              <Link href="/terminos" className="hover:text-white">Términos y datos personales</Link>
              <Link href="/login" className="hover:text-white">Entrar</Link>
              <Link href="#presentacion" className="hover:text-white">Ver presentación</Link>
            </nav>
          </footer>
        </section>
    </main>
  );
}
