<<<<<<< Updated upstream
import { RecibirJuegos } from "@/components/Juegos";
import { SonidosGlobales } from "@/components/SonidosGlobales";
import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Geist, Geist_Mono } from "next/font/google";
=======
import type { Metadata } from "next";
import { Fredoka, Inter, Nunito, Plus_Jakarta_Sans } from "next/font/google";
import { Suspense } from "react";
import { SonidoGlobal } from "@/components/SonidoGlobal";
import { RecibirJuegos } from "@/components/Juegos";
import { ConfiguracionMovimiento } from "@/components/motion";
import { TransicionRutas } from "@/components/TransicionRutas";
>>>>>>> Stashed changes
import "./globals.css";

// Titulares e interfaz: Geist, con tracking cerrado y pesos contenidos.
const display = Geist({
  subsets: ["latin", "latin-ext"],
  variable: "--fuente-display",
  display: "swap",
});

// Rótulos y cifras pequeñas en monoespaciada.
const mono = Geist_Mono({
  subsets: ["latin", "latin-ext"],
  variable: "--fuente-mono",
  display: "swap",
});

const texto = Atkinson_Hyperlegible_Next({
  subsets: ["latin", "latin-ext"],
  variable: "--fuente-texto",
  display: "swap",
  // Next no trae métricas de esta familia para calcular un respaldo ajustado; usamos uno explícito.
  adjustFontFallback: false,
  fallback: ["Verdana", "Segoe UI", "system-ui", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://educlaret.vercel.app"),
  title: {
    default: "EduClaret: inglés paso a paso para el colegio",
    template: "%s | EduClaret",
  },
  description:
    "Un camino de ocho etapas para practicar inglés todos los días: lecciones cortas, metas diarias, rachas y ranking con tu salón.",
  applicationName: "EduClaret",
};

export const viewport: Viewport = {
  themeColor: "#f6f6f8",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
<<<<<<< Updated upstream
    <html lang="es" className={`overflow-x-clip ${display.variable} ${texto.variable} ${mono.variable}`}>
      <body className="min-h-dvh overflow-x-clip">
        {children}
        <RecibirJuegos />
        <SonidosGlobales />
=======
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
        <RecibirJuegos />
        <ConfiguracionMovimiento>
          <Suspense fallback={null}>
            <TransicionRutas>{children}</TransicionRutas>
          </Suspense>
        </ConfiguracionMovimiento>
>>>>>>> Stashed changes
      </body>
    </html>
  );
}
