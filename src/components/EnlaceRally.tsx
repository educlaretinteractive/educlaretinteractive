import type { ComponentProps } from "react";

const URL_RALLY = "https://educlaretjuegos.vercel.app/rattlebox/index.html";

export function EnlaceRally({ etapa, ...props }: Omit<ComponentProps<"a">, "href"> & { etapa?: number }) {
  return <a {...props} href={etapa ? `${URL_RALLY}#etapa=${etapa}` : URL_RALLY} />;
}
