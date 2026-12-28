import { clasesBoton } from "../Boton";
import { EnlaceRally } from "../EnlaceRally";
import { Icono } from "../Icono";

const VIDEOS = [
  {
    id: "carrera",
    titulo: "A toda velocidad",
    descripcion: "Mira los saltos y las curvas que te esperan al volante.",
    poster: "/rally/canon.webp",
    archivo: "/rally/carreras-hd.mp4",
  },
  {
    id: "cubos",
    titulo: "Un reto antes de la meta",
    descripcion: "¡Pum! Rompe un Power Cube, responde en inglés y gana turbo si aciertas a tiempo.",
    poster: "/rally/pregunta.webp",
    archivo: "/rally/power-cube-hd.mp4",
  },
];

export function RallyEnScroll() {
  return (
    <section id="rally" tabIndex={-1} aria-labelledby="titulo-rally-videos" className="bg-tinta text-white">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-10 sm:py-16 lg:py-20">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-x-10 gap-y-5 sm:mb-9">
          <div>
            <h2 id="titulo-rally-videos" lang="en" className="text-[clamp(2.35rem,6vw,5.1rem)] font-black leading-none tracking-[-0.055em]">
              Rattle Box Rally
            </h2>
            <p className="mt-3 max-w-[42ch] text-lg leading-snug text-white/75">
              Ponte al volante y practica inglés a toda velocidad.
            </p>
          </div>
          <EnlaceRally className={clasesBoton("sol", "lg")} aria-label="Jugar Rattle Box Rally">
            <Icono nombre="play" tamano={20} grosor={2.2} />
            Jugar ahora
          </EnlaceRally>
        </header>

        <div className="grid gap-4 md:grid-cols-2 lg:gap-6">
          {VIDEOS.map(({ id, titulo, descripcion, poster, archivo }) => (
            <article
              key={id}
              id={id}
              aria-labelledby={`titulo-video-rally-${id}`}
              className="min-w-0 overflow-hidden rounded-2xl border border-white/15 bg-white/[0.06] sm:rounded-3xl"
            >
              <video
                controls
                playsInline
                preload="none"
                poster={poster}
                aria-labelledby={`titulo-video-rally-${id}`}
                className="block aspect-video w-full bg-black object-cover"
              >
                <source src={archivo} type="video/mp4" />
              </video>
              <div className="border-t border-white/10 px-4 py-4 sm:px-6 sm:py-5">
                <h3 id={`titulo-video-rally-${id}`} className="text-xl font-bold sm:text-2xl">{titulo}</h3>
                <p className="mt-2 max-w-[44ch] leading-snug text-white/75">{descripcion}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
