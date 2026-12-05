import type { Metadata } from "next";
import { Instrument_Serif } from "next/font/google";
import { LabShell } from "@/components/lab/Shell";
import "./lab.css";

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--fuente-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: { absolute: "Laboratorio de diseño" },
  description: "Propuesta de diseño en prototipo. No es la versión en producción.",
  robots: { index: false, follow: false },
};

export default function LayoutLab({ children }: { children: React.ReactNode }) {
  return (
    <div className={`lab ${serif.variable}`}>
      <LabShell>{children}</LabShell>
    </div>
  );
}
