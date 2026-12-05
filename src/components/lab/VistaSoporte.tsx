"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Aparece, BotonL, Encabezado } from "./kit";
import { useReducirSeguro } from "./reducir";

export function VistaSoporte() {
  const reducir = useReducirSeguro();
  const [aviso, setAviso] = useState(false);

  return (
    <div>
      <Encabezado
        rotulo="Soporte"
        titulo="Cuéntanos qué pasó."
        texto="Mientras más detalle, más rápido lo arreglamos. Tu reporte llega al equipo de EduClaret."
      />
      <Aparece className="mt-10">
        <form
          className="l-panel space-y-5 p-6"
          onSubmit={(e) => {
            e.preventDefault();
            setAviso(true);
          }}
        >
          <div>
            <label htmlFor="lab-tipo" className="mb-1.5 block text-[0.88rem] font-semibold">
              Tipo de reporte
            </label>
            <select id="lab-tipo" className="l-campo" defaultValue="error">
              <option value="error">Algo falla en la app</option>
              <option value="contenido">Un ejercicio tiene un error</option>
              <option value="cuenta">Problema con mi cuenta</option>
              <option value="idea">Tengo una idea</option>
            </select>
          </div>
          <div>
            <label htmlFor="lab-asunto" className="mb-1.5 block text-[0.88rem] font-semibold">
              Asunto
            </label>
            <input id="lab-asunto" className="l-campo" placeholder="Resume el problema en una línea" maxLength={80} />
          </div>
          <div>
            <label htmlFor="lab-msg" className="mb-1.5 block text-[0.88rem] font-semibold">
              ¿Qué estabas haciendo?
            </label>
            <textarea id="lab-msg" className="l-campo min-h-32 resize-y" placeholder="Cuéntanos paso a paso" maxLength={600} />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <BotonL type="submit" tono="sol" tamano="lg">
              Enviar reporte
            </BotonL>
            <p className="text-[0.85rem] text-(--l-tenue)">En este prototipo el formulario no envía nada.</p>
          </div>
          <AnimatePresence>
            {aviso && (
              <motion.p
                role="status"
                initial={reducir ? { opacity: 0 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-xl px-4 py-3 text-[0.92rem] font-semibold"
                style={{ background: "rgba(23,184,131,.14)", color: "#0b6e4d" }}
              >
                Listo: así se vería la confirmación. No se envió ningún reporte real.
              </motion.p>
            )}
          </AnimatePresence>
        </form>
      </Aparece>
    </div>
  );
}
