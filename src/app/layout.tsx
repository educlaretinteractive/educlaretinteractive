import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({
  subsets: ["latin", "latin-ext"],
  axes: ["opsz", "wdth"],
  variable: "--fuente-display",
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
  themeColor: "#f4f3fb",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${display.variable} ${texto.variable}`}>
      <body className="min-h-dvh overflow-x-clip">{children}</body>
    </html>
  );
}
