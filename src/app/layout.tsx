import type { Metadata } from "next";
import { Fredoka, Inter, Nunito, Plus_Jakarta_Sans } from "next/font/google";
import { Suspense } from "react";
import { SonidoGlobal } from "@/components/SonidoGlobal";
import { ConfiguracionMovimiento } from "@/components/motion";
import { TransicionRutas } from "@/components/TransicionRutas";
import "./globals.css";

export const metadata: Metadata = {
  title: "EduClaret Interactive · Inglés para el Colegio Claret",
  description: "Práctica de inglés jugando para los grados 1° a 11° del Colegio Claret: ejercicios, aventuras, rutas de aprendizaje y Ranked con tu salón.",
};

// Sistema tipográfico geométrico de dos voces, auto-hospedado por next/font:
// Inter para cuerpo, botones, etiquetas y cifras (tabular-nums); Plus Jakarta
// Sans para encabezados y títulos. Sin serif ni peticiones externas.
const fuenteClaret = Inter({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-claret",
  display: "swap",
});

const fuenteTitulos = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-claret-display",
  display: "swap",
});

// Voces de la landing: Fredoka (titulares) y Nunito (cuerpo), redondeadas y amigables.
const fuenteLandingTitulo = Fredoka({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-landing-titulo", display: "swap" });
const fuenteLandingCuerpo = Nunito({ subsets: ["latin"], weight: "variable", variable: "--font-landing-cuerpo", display: "swap" });

// Se ejecuta de forma sincrónica mientras se parsea el HTML, antes del primer
// pintado, para aplicar el tema guardado sin provocar un flash ni una
// deshidratación. Va dentro de <body>, antes del contenido de la app.
const guionTemaInicial = `try {
  var raw = localStorage.getItem('educlaret_modo_oscuro');
  var activo = raw === 'true' || (!!raw && JSON.parse(raw) === true);
  document.documentElement.classList.toggle('dark', activo);
} catch (_) {}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es"
      className={`${fuenteClaret.variable} ${fuenteTitulos.variable} ${fuenteLandingTitulo.variable} ${fuenteLandingCuerpo.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen antialiased" suppressHydrationWarning>
        <script
          id="tema-oscuro-inicial"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: guionTemaInicial }}
        />
        <SonidoGlobal />
        <ConfiguracionMovimiento>
          <Suspense fallback={null}>
            <TransicionRutas>{children}</TransicionRutas>
          </Suspense>
        </ConfiguracionMovimiento>
      </body>
    </html>
  );
}
