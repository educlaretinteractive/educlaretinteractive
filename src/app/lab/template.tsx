"use client";

import { motion } from "framer-motion";
import { useReducirSeguro } from "@/components/lab/reducir";

/** Entrada común de cada vista: sube 8 px y aparece; con movimiento reducido solo aparece. */
export default function PlantillaLab({ children }: { children: React.ReactNode }) {
  const reducir = useReducirSeguro();
  return (
    <motion.div
      initial={reducir ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
