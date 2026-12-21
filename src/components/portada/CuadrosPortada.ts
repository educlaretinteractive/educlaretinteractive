const TOTAL = 300;
const LOTE = 30;
const RAIZ = "/portada/cuadros-v1";
export type FormatoPortada = "desktop" | "mobile";
type Paquete = { datos: ArrayBuffer; offsets: number[] };

async function decodificar(blob: Blob): Promise<{ imagen: CanvasImageSource; cerrar: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const imagen = await createImageBitmap(blob);
      return { imagen, cerrar: () => imagen.close() };
    } catch { /* Safari y otras implementaciones pueden necesitar un HTMLImageElement. */ }
  }
  const url = URL.createObjectURL(blob);
  try {
    const imagen = new Image();
    await new Promise<void>((resolve, reject) => {
      imagen.onload = () => resolve();
      imagen.onerror = () => reject(new Error("No se pudo leer el cuadro."));
      imagen.src = url;
    });
    return { imagen, cerrar: () => URL.revokeObjectURL(url) };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

/** Visor de fotogramas: funciona sin permisos multimedia ni búsqueda de un MP4. */
export function crearVisor(
  canvas: HTMLCanvasElement, formato: FormatoPortada,
  mostrar: () => void,
) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const vertical = formato === "mobile";
  canvas.width = vertical ? 1080 : 1920;
  canvas.height = vertical ? 1920 : 1080;
  const resumen = new Image();
  const paquetes = new Map<number, Paquete>();
  const pendientes = new Set<number>();
  const errores = new Map<number, number>();
  const controlador = new AbortController();
  let cerrado = false;
  let listo = false;
  let ocupado = false;
  let buscado = 16;
  let capitulo = 0;
  let capituloPintado = -1;
  let cuadroPintado = -1;
  let ultimoIntento = -1;
  let grupoAnterior = -1;
  let precarga = 0;

  function visible() {
    if (!listo) {
      listo = true;
      mostrar();
    }
  }

  function pintarResumen() {
    if (cerrado || !ctx || !resumen.complete || resumen.naturalWidth === 0 || capituloPintado === capitulo) return;
    const w = resumen.naturalWidth / 2;
    const h = resumen.naturalHeight / 4;
    ctx.drawImage(resumen, (capitulo % 2) * w, Math.floor(capitulo / 2) * h, w, h, 0, 0, canvas.width, canvas.height);
    capituloPintado = capitulo;
    cuadroPintado = -1;
    canvas.dataset.capitulo = String(capitulo);
    canvas.dataset.cuadro = "resumen";
    visible();
  }

  function cargar(grupo: number) {
    if (cerrado || grupo < 0 || grupo >= TOTAL / LOTE || paquetes.has(grupo) || pendientes.has(grupo)) return;
    if ((errores.get(grupo) ?? 0) > Date.now()) return;
    pendientes.add(grupo);
    void fetch(`${RAIZ}/${formato}-${grupo}.bin`, { signal: controlador.signal, cache: "force-cache" })
      .then(async respuesta => {
        if (!respuesta.ok) throw new Error("Paquete no disponible");
        const datos = await respuesta.arrayBuffer();
        if (datos.byteLength < LOTE * 4) throw new Error("Paquete incompleto");
        const vista = new DataView(datos);
        const offsets = [LOTE * 4];
        for (let i = 0; i < LOTE; i++) offsets.push(offsets[i] + vista.getUint32(i * 4, true));
        if (offsets[LOTE] !== datos.byteLength) throw new Error("Tamaño incorrecto");
        if (cerrado) return;
        paquetes.set(grupo, { datos, offsets });
        // Mantiene unos segundos de imágenes comprimidas, no cientos de bitmaps.
        while (paquetes.size > 6) {
          const actual = Math.floor(buscado / LOTE);
          const lejano = [...paquetes.keys()].sort((a, b) => Math.abs(b - actual) - Math.abs(a - actual))[0];
          paquetes.delete(lejano);
        }
        if (Math.floor(buscado / LOTE) === grupo) dibujar();
      })
      .catch(() => { errores.set(grupo, Date.now() + 1500); if (Math.floor(buscado / LOTE) === grupo) pintarResumen(); })
      .finally(() => pendientes.delete(grupo));
  }

  async function dibujar() {
    if (cerrado || ocupado || !ctx) return;
    const indice = buscado;
    if (indice === cuadroPintado || indice === ultimoIntento) return;
    const grupo = Math.floor(indice / LOTE);
    const paquete = paquetes.get(grupo);
    if (!paquete) {
      pintarResumen();
      cargar(grupo);
      return;
    }
    ocupado = true;
    ultimoIntento = indice;
    const parte = indice % LOTE;
    try {
      const blob = new Blob([paquete.datos.slice(paquete.offsets[parte], paquete.offsets[parte + 1])], { type: "image/webp" });
      const { imagen, cerrar } = await decodificar(blob);
      // Mientras la rueda se mueve, permitimos una diferencia pequeña para que no se congele.
      if (!cerrado && Math.abs(buscado - indice) <= 9) {
        ctx.drawImage(imagen, 0, 0, canvas.width, canvas.height);
        cuadroPintado = indice;
        capituloPintado = capitulo;
        canvas.dataset.cuadro = String(indice);
        canvas.dataset.capitulo = String(capitulo);
        visible();
      }
      cerrar();
    } catch {
      pintarResumen();
    } finally {
      ocupado = false;
      if (!cerrado && buscado !== indice) void dibujar();
    }
  }

  resumen.onload = () => { if (cuadroPintado === -1) pintarResumen(); };
  resumen.src = `${RAIZ}/${formato}-overview.webp`;

  return {
    avanzar(tiempo: number, escena: number) {
      buscado = Math.max(0, Math.min(TOTAL - 1, Math.round(tiempo * 12)));
      capitulo = escena;
      const grupo = Math.floor(buscado / LOTE);
      if (!paquetes.has(grupo)) {
        pintarResumen();
        cargar(grupo);
      }
      if (grupo !== grupoAnterior) {
        grupoAnterior = grupo;
        window.clearTimeout(precarga);
        precarga = window.setTimeout(() => {
          cargar(grupo + 1);
          cargar(grupo - 1);
        }, 100);
      }
      void dibujar();
    },
    cerrar() {
      cerrado = true;
      resumen.onload = null;
      controlador.abort();
      window.clearTimeout(precarga);
      paquetes.clear();
    },
  };
}
