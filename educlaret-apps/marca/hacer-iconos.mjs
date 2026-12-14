// Genera los PNG del icono a partir del SVG de la marca.
import sharp from "sharp";
import { mkdirSync } from "node:fs";
const [, , salida, ...tamanos] = process.argv;
mkdirSync(salida, { recursive: true });
for (const t of tamanos) {
  const lado = Number(t);
  await sharp(process.env.ICONO_SVG, { density: 1200 })
    .resize(lado, lado)
    .png()
    .toFile(`${salida}/icono-${lado}.png`);
}
console.log("iconos", tamanos.join(","));
