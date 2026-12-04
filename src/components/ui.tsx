import type { ButtonHTMLAttributes, ReactNode } from "react";
import Image from "next/image";

type VarianteBoton = "verde" | "azul" | "rojo" | "amarillo" | "morado" | "fantasma";

const ESTILOS_VARIANTE: Record<VarianteBoton, string> = {
  // Todas las variantes llevan base gruesa (border-b-4) que se aplana al pulsar.
  verde: "border-[#7A1026] bg-[#B81D38] text-white hover:bg-[#C8243F]",
  azul: "border-[#7E3D1C] bg-[#B25C36] text-white hover:bg-[#9E4E2C]",
  rojo: "border-[#8C0F26] bg-[#C81E3C] text-white hover:bg-[#B01833]",
  amarillo: "border-[#C98E12] bg-[#F5B82E] text-[#181214] hover:bg-[#FFC63F]",
  morado: "border-[#2E0510] bg-[#5C0A1B] text-white hover:bg-[#7A1026]",
  fantasma:
    "border-x-2 border-t-2 border-[#E3D8CC] bg-white text-[#7A1026] hover:bg-[#FAF7F2] dark:border-white/15 dark:bg-[#141824] dark:text-[#EFE7EA] dark:hover:bg-[#1A1F2B]",
};

export function Boton({
  variante = "verde",
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: VarianteBoton }) {
  return (
    <button
      {...props}
      suppressHydrationWarning
      className={`boton-amigable boton-3d inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border-b-4 px-5 py-2.5 text-sm font-extrabold active:translate-y-[2px] active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#181214] disabled:cursor-not-allowed disabled:opacity-50 ${ESTILOS_VARIANTE[variante]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Tarjeta({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      suppressHydrationWarning
      className={`tarjeta-amigable tarjeta-premium rounded-[1.25rem] p-5 sm:p-6 ${className}`}
    >
      {children}
    </section>
  );
}

export function BarraProgreso({
  valor,
  color = "bg-duo-green",
  className = "",
  etiqueta,
}: {
  valor: number;
  color?: string;
  className?: string;
  etiqueta?: string;
}) {
  const porcentaje = Math.min(100, Math.max(0, Math.round(valor)));
  return (
    <div className={className} suppressHydrationWarning>
      {etiqueta && (
        <div
          className="mb-1.5 flex justify-between text-xs font-semibold text-duo-muted dark:text-[#A28E96]"
          suppressHydrationWarning
        >
          <span>{etiqueta}</span>
          <span className="tabular-nums">{porcentaje}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={porcentaje}
        aria-valuemin={0}
        aria-valuemax={100}
        suppressHydrationWarning
        className="h-3.5 w-full overflow-hidden rounded-full border-2 border-duo-line bg-white dark:border-white/10 dark:bg-white/10"
      >
        <div
          suppressHydrationWarning
          className={`barra-progreso-relleno h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${porcentaje}%` }}
        />
      </div>
    </div>
  );
}

export function Etiqueta({
  children,
  color = "bg-claret-50 text-claret-700 dark:bg-[#141824] dark:text-[#EFE7EA]",
}: {
  children: ReactNode;
  color?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium ${color}`}
    >
      {children}
    </span>
  );
}

export type NombreIcono =
  | "casa"
  | "libro"
  | "ruta"
  | "trofeo"
  | "usuario"
  | "corazon"
  | "fuego"
  | "rayo"
  | "luna"
  | "sol"
  | "salir"
  | "check"
  | "x"
  | "flecha"
  | "diamante"
  | "nieve"
  | "tienda"
  | "medalla"
  | "marco"
  | "corona"
  | "ajustes"
  | "volumen"
  | "volumenOff";

const RUTAS_ICONOS: Record<NombreIcono, string> = {
  casa: "M12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5L12 3z",
  libro: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15zM6.5 20H20v2H6.5A2.5 2.5 0 0 1 4 19.5v-2A2.5 2.5 0 0 0 6.5 20z",
  ruta: "M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z",
  trofeo: "M18 4V2H6v2H2v3a4 4 0 0 0 4 4h.35A6 6 0 0 0 11 14.92V18H8v2h8v-2h-3v-3.08A6 6 0 0 0 17.65 11H18a4 4 0 0 0 4-4V4h-4zM6 9a2 2 0 0 1-2-2V6h2v3zm14 0V6h2v1a2 2 0 0 1-2 2z",
  usuario: "M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5z",
  corazon:
    "M12.9 2.2c.3-.3.8-.1.8.3.2 2.4-.7 4.4-2.2 6 .9-.2 1.8-.7 2.4-1.5.2-.3.7-.2.8.1.9 2.3.5 5.4-1.3 7.7-.8 1-1.9 1.7-3.1 2.1.7.2 1.5.2 2.3.1 2.8-.5 4.8-3 4.8-6 0-1.2-.3-2.3-.9-3.3-.2-.4.3-.8.6-.5C18.8 9.2 20 11.7 20 14.5 20 18.6 16.4 22 12 22s-8-3.4-8-7.5c0-3.4 2.1-6.5 5.1-8.4.4-.2.8.2.6.6-.5 1-.7 2.1-.6 3.2 1.3-1.9 2.4-4.5 3.2-7.7z",
  fuego:
    "M12.9 2.2c.3-.3.8-.1.8.3.2 2.4-.7 4.4-2.2 6 .9-.2 1.8-.7 2.4-1.5.2-.3.7-.2.8.1.9 2.3.5 5.4-1.3 7.7-.8 1-1.9 1.7-3.1 2.1.7.2 1.5.2 2.3.1 2.8-.5 4.8-3 4.8-6 0-1.2-.3-2.3-.9-3.3-.2-.4.3-.8.6-.5C18.8 9.2 20 11.7 20 14.5 20 18.6 16.4 22 12 22s-8-3.4-8-7.5c0-3.4 2.1-6.5 5.1-8.4.4-.2.8.2.6.6-.5 1-.7 2.1-.6 3.2 1.3-1.9 2.4-4.5 3.2-7.7z",
  rayo: "M13 2L3 14h7l-1 8 10-12h-7l1-8z",
  luna: "M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z",
  sol: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0-5h0v3h0V2zm0 17v3h0v-3zM2 12h3v0H2zm17 0h3v0h-3zM4.9 4.9 7 7l-2.1 2.1L2.8 7 4.9 4.9zM17 17l2.1 2.1L17 21.2l-2.1-2.1L17 17zM4.9 19.1 7 17l-2.1-2.1L2.8 17l2.1 2.1zM17 7l2.1-2.1L21.2 7l-2.1 2.1L17 7z",
  salir: "M10 4H4v16h6v-2H6V6h4V4zm5.5 3.5L14 9l3 3H8v2h9l-3 3 1.5 1.5L21 12l-5.5-4.5z",
  check: "M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z",
  x: "M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4l5.6 5.6L5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4z",
  flecha: "M12 4l-1.4 1.4L16.2 11H4v2h12.2l-5.6 5.6L12 20l8-8-8-8z",
  diamante:
    "M12 2 3 9l9 13 9-13-9-7zm0 2.3 5.5 4.2L12 19.2 6.5 8.5 12 4.3z",
  nieve:
    "M12 1.8l1.9 5.1 5.1-1.9-3.3 4.3 3.3 4.3-5.1-1.9L12 22.2l-1.9-5.1-5.1 1.9 3.3-4.3L5 9.3l5.1 1.9L12 1.8z",
  tienda:
    "M3 9l2-6h14l2 6v2a3 3 0 0 1-5 2 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-3-2V9zm2 4v8h6v-5h2v5h6v-8",
  medalla:
    "M12 2a7 7 0 0 0-4 12.75V22h8v-7.25A7 7 0 0 0 12 2zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8z",
  marco: "M3 3h18v18H3V3zm2 2v14h14V5H5zm2 2h10v10H7V7z",
  corona: "M2 7l4 4 6-8 6 8 4-4-2 13H4L2 7zm4 15h12v2H6v-2z",
  ajustes:
    "M19.14 12.94a7.43 7.43 0 0 0 .05-.94 7.43 7.43 0 0 0-.05-.94l2.03-1.58a.49.49 0 0 0 .12-.62l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.23 7.23 0 0 0-1.62-.94l-.36-2.54A.48.48 0 0 0 13.93 2h-3.86a.48.48 0 0 0-.48.4l-.36 2.54c-.59.24-1.13.56-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.71 8.46a.48.48 0 0 0 .12.62l2.03 1.58c-.03.31-.05.63-.05.94s.02.63.05.94l-2.03 1.58a.49.49 0 0 0-.12.62l1.92 3.32c.12.22.37.3.59.22l2.39-.96c.49.38 1.03.7 1.62.94l.36 2.54c.05.24.24.4.48.4h3.86c.24 0 .44-.16.48-.4l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 0 0-.12-.62l-2.03-1.58ZM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7Z",
  volumen:
    "M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8.97v6.02c1.48-.73 2.5-2.25 2.5-4.02ZM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77Z",
  volumenOff:
    "M16.5 12A4.5 4.5 0 0 0 14 8.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63Zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71ZM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3ZM12 4 9.91 6.09 12 8.18V4Z",
};

export function Icono({
  nombre,
  className = "h-5 w-5",
}: {
  nombre: NombreIcono;
  className?: string;
}) {
  return (
    <svg className={`icono-amigable ${className}`} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={RUTAS_ICONOS[nombre]} />
    </svg>
  );
}

export function LogoClaret({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" role="img" aria-label="EduClaret">
      <circle cx="24" cy="24" r="23" fill="#E9B94B" />
      <circle cx="24" cy="24" r="21.600" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth=".8" />
      <g fill="#8E1B25">
        <path d="M12 18.500h6.500v1.500H12zM9.500 22h8v1.500h-8zM8.500 25.500h9v1.500h-9zM10 29h8.500v1.500H10zM13 32.500h7V34h-7z" />
        <path d="M19.500 17.500C22 13.500 28 12 34 13.500l5-.5c1.500 0 2 1.500 1.500 3-.6 1.600-1.500 2.800-2.700 3.300.2-1.300-.4-2.200-1.600-2.500-5.500-1.300-10.500.2-12.800 3.700-2 3-1.200 7 2 9.200 2.500 1.700 6 1.900 9.500.6-2 3.500-7.500 5.200-12 3.700C17 33 14.500 27 16.500 22c.6-1.700 1.700-3.300 3-4.500Z" />
        <path d="M28 21.500c4-1.700 8-1 9.500.8-2 .1-3.500 1.700-5.500 1.900-3 .4-5.300 1.500-5.300 3.700 0 1.500 1.200 2.500 3 2.800-3.800.5-6.200-1.300-6.200-4 0-2.500 1.700-4.200 4.500-5.200Z" />
      </g>
    </svg>
  );
}

export function MascotaClaret({
  className = "h-28 w-28",
  feliz = false,
  animada = false,
  onSaludar,
}: {
  className?: string;
  feliz?: boolean;
  animada?: boolean;
  onSaludar?: () => void;
}) {
  const mascota = (
    <Image
      src="/mascota-claret-owl.png"
      alt=""
      width={180}
      height={180}
      priority
      className={`${className} object-contain transition-transform duration-200 ${
        feliz ? "brightness-110" : ""
      }`}
    />
  );

  if (!onSaludar) {
    return (
      <div
        aria-hidden="true"
        suppressHydrationWarning
        className={`transition-transform duration-300 ${animada ? "scale-105 -rotate-2" : ""}`}
      >
        {mascota}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onSaludar}
      aria-label="Saludar a la mascota Claret"
      suppressHydrationWarning
      className={`rounded-2xl transition-transform duration-300 hover:scale-105 focus:outline-none ${
        animada ? "scale-105 -rotate-2" : ""
      }`}
    >
      {mascota}
    </button>
  );
}
