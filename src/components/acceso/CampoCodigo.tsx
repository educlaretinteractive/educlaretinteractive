"use client";

import { useEffect, useState } from "react";
import { Icono } from "../Icono";
import {
  FORMATO_CODIGO,
  normalizarCodigo,
  validarCodigo,
  validarFormatoCodigo,
  type ResultadoValidacionCodigo,
} from "@/lib/codigosAcceso";
import { unir } from "@/lib/tema";

/** Comprueba el código contra Supabase 350 ms después de que deja de escribirse. */
export function useValidacionCodigo(codigo: string, activo = true) {
  const normalizado = normalizarCodigo(codigo);
  const [resultado, setResultado] = useState<ResultadoValidacionCodigo | null>(null);
  const [validando, setValidando] = useState(false);

  useEffect(() => {
    if (!activo || !validarFormatoCodigo(normalizado)) return;
    let cancelado = false;
    const temporizador = window.setTimeout(() => {
      setValidando(true);
      void validarCodigo(normalizado).then((r) => {
        if (cancelado) return;
        setResultado(r);
        setValidando(false);
      });
    }, 350);
    return () => {
      cancelado = true;
      window.clearTimeout(temporizador);
    };
  }, [activo, normalizado]);

  // Solo vale el resultado del código que está escrito ahora.
  const info = resultado?.codigo === normalizado ? resultado : null;
  return { normalizado, info, validando: validando && !info, formatoValido: validarFormatoCodigo(normalizado) };
}

interface PropsCampoCodigo {
  valor: string;
  alCambiar: (valor: string) => void;
  info: ResultadoValidacionCodigo | null;
  validando: boolean;
  formatoValido: boolean;
  alFallarPegado: (mensaje: string) => void;
}

export function CampoCodigo({ valor, alCambiar, info, validando, formatoValido, alFallarPegado }: PropsCampoCodigo) {
  async function pegar() {
    try {
      if (!navigator.clipboard?.readText) throw new Error("sin portapapeles");
      alCambiar(normalizarCodigo(await navigator.clipboard.readText()));
    } catch {
      alFallarPegado("No pudimos leer el portapapeles. Pega el código con Ctrl+V.");
    }
  }

  const estado = info ? (info.valido ? "valido" : "invalido") : validando ? "validando" : "vacio";

  return (
    <div>
      <label htmlFor="codigo" className="mb-2 block font-display font-bold">
        Código de tu salón
      </label>
      <div
        className={unir(
          "flex items-center gap-2 rounded-2xl bg-tarjeta pr-2 shadow-plana ring-[3px] transition-shadow",
          estado === "valido" ? "ring-menta" : estado === "invalido" ? "ring-error" : "ring-transparent focus-within:ring-cobalto"
        )}
      >
        <input
          id="codigo"
          name="codigo"
          value={valor}
          onChange={(e) => alCambiar(normalizarCodigo(e.target.value))}
          placeholder={FORMATO_CODIGO}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          required
          aria-describedby="ayuda-codigo"
          aria-invalid={estado === "invalido"}
          className="numeros min-w-0 flex-1 bg-transparent px-4 py-3.5 font-display text-[1.35rem] font-bold tracking-[0.08em] outline-none placeholder:text-tinta-tenue/60"
        />
        <button
          type="button"
          onClick={() => void pegar()}
          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 font-display text-[0.95rem] font-bold text-tinta-suave hover:bg-papel"
        >
          <Icono nombre="copiar" tamano={18} />
          Pegar
        </button>
      </div>
      <p id="ayuda-codigo" aria-live="polite" className="mt-2 min-h-[1.5rem] text-[0.95rem]">
        {estado === "valido" && info ? (
          <span className="inline-flex items-center gap-2 font-bold">
            <span className="numeros rounded-full bg-menta px-2.5 py-0.5">Salón {info.salon}</span>
            Código disponible.
          </span>
        ) : estado === "invalido" && info ? (
          <span className="font-bold text-error-hondo">{info.mensaje}</span>
        ) : estado === "validando" ? (
          <span className="text-tinta-suave">Comprobando el código…</span>
        ) : valor && !formatoValido ? (
          <span className="text-tinta-suave">Tiene la forma {FORMATO_CODIGO}: grado, sección y cinco caracteres.</span>
        ) : (
          <span className="text-tinta-suave">Te lo entrega tu docente. Es personal.</span>
        )}
      </p>
    </div>
  );
}
