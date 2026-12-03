"use client";

import { useCallback, useEffect, useState } from "react";
import { Boton, Etiqueta, Icono, Tarjeta } from "@/components/ui";
import {
  FORMATO_CODIGO,
  activarCodigo,
  enmascararCodigo,
  historialCambios,
  miSalonActual,
  normalizarCodigo,
  validarCodigo,
  validarFormatoCodigo,
  type CambioSalon,
  type ResultadoValidacionCodigo,
  type SalonActual,
} from "@/lib/codigosAcceso";
import { usePerfil } from "@/lib/usePerfil";

type Aviso = { ok: boolean; texto: string };

export default function MiSalonConfiguracion() {
  const { refrescar } = usePerfil();
  const [salon, setSalon] = useState<SalonActual | null>(null);
  const [historial, setHistorial] = useState<CambioSalon[]>([]);
  const [codigo, setCodigo] = useState("");
  const [infoCodigo, setInfoCodigo] = useState<ResultadoValidacionCodigo | null>(null);
  const [validando, setValidando] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [verCodigo, setVerCodigo] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);

  const codigoNormalizado = normalizarCodigo(codigo);
  const info = infoCodigo?.codigo === codigoNormalizado ? infoCodigo : null;

  const cargar = useCallback(async () => {
    try {
      const [datosSalon, datosHistorial] = await Promise.all([
        miSalonActual(),
        historialCambios(),
      ]);
      setSalon(datosSalon);
      setHistorial(datosHistorial);
    } catch (err) {
      setAviso({
        ok: false,
        texto:
          err instanceof Error
            ? err.message
            : "No se pudo cargar la información de tu salón.",
      });
    }
  }, []);

  useEffect(() => {
    (async () => {
      await cargar();
    })();
  }, [cargar]);

  useEffect(() => {
    if (!validarFormatoCodigo(codigoNormalizado)) return;

    let cancelado = false;
    const temporizador = setTimeout(() => {
      setValidando(true);
      void validarCodigo(codigoNormalizado).then((resultado) => {
        if (cancelado) return;
        setInfoCodigo(resultado);
        setValidando(false);
      });
    }, 350);

    return () => {
      cancelado = true;
      clearTimeout(temporizador);
    };
  }, [codigoNormalizado]);

  async function pegarCodigo() {
    setAviso(null);
    setValidando(false);
    try {
      if (!navigator.clipboard?.readText) {
        throw new Error("Portapapeles no disponible");
      }
      setCodigo(normalizarCodigo(await navigator.clipboard.readText()));
    } catch {
      setAviso({
        ok: false,
        texto: "No pudimos leer el portapapeles. Pega el código con Ctrl+V.",
      });
    }
  }

  async function cambiarSalon(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAviso(null);
    if (!validarFormatoCodigo(codigoNormalizado)) {
      setAviso({
        ok: false,
        texto: `Escribe un código válido, por ejemplo ${FORMATO_CODIGO}.`,
      });
      return;
    }

    setProcesando(true);
    try {
      const comprobacion =
        info?.codigo === codigoNormalizado
          ? info
          : await validarCodigo(codigoNormalizado);
      if (!comprobacion?.valido) {
        throw new Error(comprobacion?.mensaje ?? "Ese código no está disponible.");
      }

      const resultado = await activarCodigo(codigoNormalizado);
      await refrescar();
      await cargar();
      setCodigo("");
      setVerCodigo(false);
      setAviso({
        ok: true,
        texto: resultado.cambio
          ? `Cambio guardado: ahora perteneces al salón ${resultado.salon}. El código anterior quedó revocado.`
          : `Salón ${resultado.salon} vinculado correctamente a tu cuenta.`,
      });
    } catch (err) {
      setAviso({
        ok: false,
        texto:
          err instanceof Error
            ? err.message
            : "No se pudo vincular el código. Inténtalo de nuevo.",
      });
    } finally {
      setProcesando(false);
    }
  }

  async function copiarCodigo() {
    if (!salon?.codigo) return;
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Portapapeles no disponible");
      }
      await navigator.clipboard.writeText(salon.codigo);
      setAviso({ ok: true, texto: "Código copiado al portapapeles." });
    } catch {
      setAviso({
        ok: false,
        texto: "No se pudo copiar. Selecciona el texto y cópialo manualmente.",
      });
    }
  }

  return (
    <Tarjeta className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-duo-blue-dark bg-duo-blue/15 text-duo-blue-dark dark:text-duo-blue">
            <Icono nombre="libro" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
              Mi salón y clase
            </p>
            <h2 className="text-lg font-bold uppercase tracking-tight text-duo-ink dark:text-white">
              {salon ? `Grado ${salon.grado} · Salón ${salon.salon}` : "Sin salón vinculado"}
            </h2>
          </div>
        </div>
        {salon && (
          <Etiqueta
            color={
              salon.acceso_activo
                ? "bg-[#F6E1E5] text-[#7C1428] dark:bg-[#B42B43]/15 dark:text-[#E38A98]"
                : "bg-[#F6E1E5] text-[#7C1428] dark:bg-[#C81E3C]/15 dark:text-[#E38A98]"
            }
          >
            {salon.acceso_activo ? "Acceso activo" : "Acceso restringido"}
          </Etiqueta>
        )}
      </div>

      {salon ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="min-w-0 rounded-xl border border-duo-line bg-duo-panel/60 p-3 dark:border-white/10 dark:bg-[#141824]/40">
            <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
              Tu código único
            </p>
            <p className="mt-1 break-all font-mono text-xs font-bold text-duo-ink dark:text-white">
              {verCodigo ? salon.codigo : enmascararCodigo(salon.codigo)}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Boton
                variante="fantasma"
                type="button"
                onClick={() => setVerCodigo((previo) => !previo)}
                className="px-2.5 py-1.5 text-[10px]"
              >
                {verCodigo ? "Ocultar" : "Ver código"}
              </Boton>
              <Boton
                variante="fantasma"
                type="button"
                onClick={() => void copiarCodigo()}
                className="px-2.5 py-1.5 text-[10px]"
              >
                Copiar
              </Boton>
            </div>
          </div>
          <div className="min-w-0 rounded-xl border border-duo-line bg-duo-panel/60 p-3 dark:border-white/10 dark:bg-[#141824]/40">
            <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
              Docente asignado
            </p>
            <p className="mt-1 text-xs font-bold text-duo-ink dark:text-white">
              {salon.profesores}
            </p>
            <p className="mt-2 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
              Sección {salon.letra} · Grado {salon.grado}
            </p>
          </div>
        </div>
      ) : (
        <p className="rounded-xl border border-duo-blue/30 bg-[#F6E4D6] px-4 py-3 text-xs font-bold leading-relaxed text-duo-ink dark:bg-[#B25C36]/12 dark:text-[#EFE7EA]">
          Tu cuenta aún no tiene un salón vinculado. Escribe el código que te entregó tu docente para activar el acceso completo.
        </p>
      )}

      <form onSubmit={cambiarSalon} className="space-y-3" noValidate>
        <div className="min-w-0">
          <label
            htmlFor="codigo-salon-config"
            className="mb-1.5 block text-xs font-semibold text-duo-muted dark:text-[#A28E96]"
          >
            {salon ? "Vincular o cambiar de salón" : "Vincular mi salón"}
          </label>
          <input
            id="codigo-salon-config"
            value={codigo}
            onChange={(e) => {
              setCodigo(normalizarCodigo(e.target.value));
              setAviso(null);
              setValidando(false);
            }}
            placeholder={FORMATO_CODIGO}
            maxLength={13}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-xl border border-duo-line bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-duo-ink outline-none focus:border-duo-blue dark:border-white/10 dark:bg-[#141824] dark:text-[#F4EEF0]"
            required
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <Boton
              variante="fantasma"
              type="button"
              onClick={() => void pegarCodigo()}
              className="px-3 py-1.5 text-[10px]"
            >
              Pegar código
            </Boton>
            <Boton
              variante="fantasma"
              type="button"
              onClick={() => {
                setCodigo("");
                setAviso(null);
                setValidando(false);
              }}
              disabled={!codigo}
              className="px-3 py-1.5 text-[10px]"
            >
              Limpiar
            </Boton>
          </div>

          {validando && (
            <p role="status" className="mt-2 text-xs font-semibold text-duo-muted">
              Comprobando código…
            </p>
          )}
          {info && (
            <p
              role={info.valido ? "status" : "alert"}
              className={`mt-2 rounded-xl border px-3 py-2 text-xs font-semibold leading-relaxed ${
                info.valido
                  ? "border-[#DE98A4] bg-[#F6E1E5] text-[#7C1428] dark:border-[#B42B43]/40 dark:bg-[#B42B43]/10 dark:text-[#E38A98]"
                  : "border-duo-red bg-[#FDF2F4] text-duo-red-dark dark:border-[#C81E3C]/40 dark:bg-[#C81E3C]/10 dark:text-[#E38A98]"
              }`}
            >
              {info.valido && info.grado && info.letra
                ? `Salón detectado: Grado ${info.grado} · Sección ${info.letra}.`
                : info.mensaje}
            </p>
          )}
          <p className="mt-2 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
            Si cambias de salón, el código anterior quedará revocado y el cambio quedará registrado.
          </p>
        </div>

        <Boton variante="verde" type="submit" disabled={procesando || validando} className="w-full">
          {procesando ? "Guardando…" : salon ? "Cambiar mi salón" : "Activar mi salón"}
        </Boton>
      </form>

      {historial.length > 0 && (
        <div className="border-t border-duo-line pt-4 dark:border-white/10">
          <p className="mb-2 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
            Cambios recientes
          </p>
          <ul className="space-y-2">
            {historial.map((cambio, indice) => (
              <li
                key={`${cambio.codigo_nuevo}-${indice}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-duo-panel/60 px-3 py-2 text-xs font-semibold dark:bg-[#141824]/40"
              >
                <span>
                  {cambio.salon_anterior ?? "Sin salón"} → {cambio.salon_nuevo}
                </span>
                <span className="text-duo-muted dark:text-[#A28E96]">
                  {new Date(cambio.cambiado_en).toLocaleDateString("es-CO")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {aviso && (
        <p
          role={aviso.ok ? "status" : "alert"}
          className={`rounded-xl border px-4 py-3 text-xs font-bold leading-relaxed ${
            aviso.ok
              ? "border-duo-green bg-[#F6E1E5] text-[#7C1428] dark:bg-[#B42B43]/10 dark:text-[#E38A98]"
              : "border-duo-red bg-[#FDF2F4] text-duo-red-dark dark:bg-[#C81E3C]/10 dark:text-[#E38A98]"
          }`}
        >
          {aviso.texto}
        </p>
      )}
    </Tarjeta>
  );
}
