import type { Metadata } from "next";
import Link from "next/link";
import { LogoClaret } from "@/components/ui";

export const metadata: Metadata = { title: "Términos y condiciones | EduClaret" };

const SECCIONES: { t: string; p: string[] }[] = [
  {
    t: "1. Qué es EduClaret",
    p: ["EduClaret Interactive es una plataforma educativa del Colegio Claret (Cali) para practicar inglés con retos cortos, rutas por grado y un ranking entre compañeros. Su uso es gratuito para estudiantes y docentes del colegio."],
  },
  {
    t: "2. Quién puede usarla",
    p: [
      "Pueden crear cuenta los estudiantes del colegio con el código de acceso que entrega su docente, y los docentes autorizados por el colegio.",
      "Si eres menor de edad, usa la plataforma con el conocimiento de tu acudiente. El colegio es responsable de entregar los códigos solo a sus estudiantes.",
    ],
  },
  {
    t: "3. Tu cuenta",
    p: [
      "Da datos verdaderos y guarda tu contraseña. No la compartas ni uses la cuenta de otra persona.",
      "El código de acceso es personal. Si lo pierdes o crees que alguien más lo usó, avisa a tu docente.",
    ],
  },
  {
    t: "4. Uso adecuado",
    p: [
      "No intentes hacer trampa en el ranking, acceder a cuentas ajenas, dañar la plataforma ni subir contenido ofensivo.",
      "El colegio puede suspender cuentas que incumplan estas normas o el manual de convivencia.",
    ],
  },
  {
    t: "5. Datos personales",
    p: [
      "Guardamos tu nombre, correo, grado, salón, progreso y puntaje de ranking, solo para que la plataforma funcione y para que tus docentes sigan tu avance.",
      "No vendemos tus datos ni los usamos para publicidad. Solo los ven tú, tus docentes y los administradores del colegio. Puedes pedir que corrijan o borren tu información escribiendo a tu docente o al colegio, según la Ley 1581 de 2012 de Colombia.",
    ],
  },
  {
    t: "6. Contenido y propiedad",
    p: ["Los ejercicios, textos y diseño de EduClaret pertenecen al Colegio Claret y a sus creadores. El nombre y el escudo del colegio son del colegio. Puedes usar el contenido para aprender, no para copiarlo o venderlo."],
  },
  {
    t: "7. Disponibilidad",
    p: ["Hacemos lo posible para que la plataforma funcione siempre, pero puede haber fallas o mantenimiento. Los puntajes y el progreso pueden cambiar si se corrige un error."],
  },
  {
    t: "8. Cambios",
    p: ["Podemos actualizar estos términos. Si el cambio es importante, lo avisaremos en la plataforma. Seguir usándola después del aviso significa que lo aceptas."],
  },
  {
    t: "9. Contacto",
    p: ["Para dudas, correcciones o para borrar tu cuenta, habla con tu docente o con la coordinación del Colegio Claret."],
  },
];

export default function Terminos() {
  return (
    <div className="landing min-h-screen bg-[#FAF7F2] text-[#181214]">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5 sm:px-6">
        <Link href="/" className="flex items-center gap-3" aria-label="Volver al inicio">
          <LogoClaret className="h-10 w-10" />
          <span className="titulo-editorial text-xl font-bold text-[#5C0A1B]">EduClaret</span>
        </Link>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-xl border-x-2 border-t-2 border-b-4 border-[#E3D8CC] bg-white px-5 text-sm font-extrabold text-[#7A1026] transition-transform active:translate-y-[2px] active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#181214]"
        >
          Volver
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-20 pt-6 sm:px-6">
        <h1 className="titulo-editorial text-4xl font-bold leading-tight text-[#5C0A1B] sm:text-5xl">Términos y condiciones</h1>
        <p className="mt-3 text-lg font-semibold text-[#6B5A55]">Última actualización: diciembre de 2026. Léelos con calma: son cortos.</p>
        <div className="mt-10 space-y-4">
          {SECCIONES.map((s) => (
            <section key={s.t} className="rounded-3xl border-2 border-[#181214] bg-white p-5 sm:p-7">
              <h2 className="titulo-editorial text-xl font-bold text-[#5C0A1B] sm:text-2xl">{s.t}</h2>
              {s.p.map((x) => (
                <p key={x} className="mt-3 max-w-[65ch] text-base font-semibold leading-relaxed text-[#3A2E2C]">{x}</p>
              ))}
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
