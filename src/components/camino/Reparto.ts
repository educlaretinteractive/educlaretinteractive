import type { Actividad } from "./ActividadesAve";

export type Clasica = "escribiendo" | "cocinando" | "jardin" | "explorando" | "leyendo" | "conversando" | "laboratorio" | "musica" | "saludando" | "celebrando";
export type Accion = "saludar" | "contar" | "dibujar" | "llevar" | "pareja" | "servir" | "bailar" | "apilar" | "despertar" | "cepillar" | "enviar" | "anotar" | "hablar" | "buscar" | "cobrar" | "preparar" | "mezclar" | "malabares" | "cosechar" | "pasear" | "viajar" | "volar" | "montar" | "correr" | "vestir" | "limpiar" | "jugar" | "doblar" | "tocar" | "reparar" | "coser" | "observar" | "filmar" | "rebotar" | "conversar" | "lanzar" | "navegar" | "armar" | "fiesta";
export type EscenaNueva = readonly [Accion, string, string?];
export type TipoEscena = Clasica | Actividad | EscenaNueva;
type Unidad = readonly [TipoEscena, TipoEscena, TipoEscena, TipoEscena];

// Tres posiciones por unidad. La cuarta escena entra al progresar.
export const reparto: readonly (readonly Unidad[])[] = [
  [
    ["bicicleta","computador","paracaidas",["saludar","balloon"]],
    ["escribiendo",["contar","abacus"],["dibujar","straight-ruler","pencil"],["llevar","backpack"]],
    [["pareja","bouquet"],["servir","teapot","hot-beverage"],["bailar","ribbon"],["apilar","blue-book","green-book"]],
    ["desayuno",["despertar","alarm-clock"],["cepillar","toothbrush"],["saludar","sun"]],
    [["enviar","envelope","postbox"],["anotar","clipboard","pen"],["hablar","telephone"],["buscar","old-key","magnifying-glass-tilted-left"]],
  ],
  [
    ["cocinando",["servir","pouring-liquid","cup-with-straw"],["cobrar","coin","purse"],["preparar","croissant","hot-beverage"]],
    ["helado",["mezclar","strawberry","glass-of-milk"],["malabares","green-apple"],["apilar","pancakes","butter"]],
    ["compras",["llevar","shopping-bags"],["servir","honey-pot","waffle"],["pareja","wrapped-gift"]],
    ["pizza",["preparar","bento-box","chopsticks"],["servir","salt","green-salad"],["cobrar","credit-card","receipt"]],
    ["jardin",["cosechar","carrot","herb"],["preparar","baguette-bread","cheese-wedge"],["llevar","basket"]],
  ],
  [
    ["explorando",["buscar","world-map","compass"],["pasear","dog"],["viajar","taxi"]],
    ["autobus",["viajar","bullet-train"],["llevar","luggage"],["viajar","auto-rickshaw"]],
    ["lluvia",["buscar","round-pushpin","magnifying-glass-tilted-right"],["saludar","bus-stop"],["pareja","ticket"]],
    ["velero",["viajar","tram"],["viajar","helicopter"],["volar","small-airplane"]],
    ["patines",["montar","kick-scooter"],["correr","chequered-flag"],["pasear","guide-dog"]],
  ],
  [
    ["dormir",["despertar","rooster"],["vestir","scarf"],["limpiar","soap","bubbles"]],
    ["leyendo",["anotar","spiral-calendar","pencil"],["jugar","badminton"],["bailar","ballet-shoes"]],
    ["lavadora",["limpiar","sponge","bucket"],["doblar","t-shirt","socks"],["pasear","black-cat"]],
    ["piano",["tocar","violin"],["tocar","flute"],["contar","timer-clock"]],
    ["yoga",["correr","stopwatch"],["preparar","avocado","tomato"],["jugar","tennis"]],
  ],
  [
    ["videollamada",["cobrar","receipt","card-file-box"],["llevar","package"],["buscar","label","magnifying-glass-tilted-left"]],
    ["conversando",["hablar","mobile-phone"],["enviar","e-mail","inbox-tray"],["pareja","handbag"]],
    ["laboratorio",["reparar","robot","wrench"],["reparar","printer","screwdriver"],["viajar","delivery-truck"]],
    ["limpieza",["coser","thread","sewing-needle"],["vestir","billed-cap"],["doblar","gloves","coat"]],
    ["patineta",["anotar","scroll","fountain-pen"],["saludar","bell"],["llevar","briefcase"]],
  ],
  [
    ["pintura",["dibujar","artist-palette","paintbrush"],["tocar","guitar"],["malabares","peach"]],
    ["fotografia",["observar","butterfly","sunflower"],["filmar","clapper-board","video-camera"],["pareja","popcorn"]],
    ["futbol",["jugar","ping-pong"],["rebotar","volleyball"],["jugar","baseball"]],
    ["baloncesto",["conversar","microphone"],["lanzar","flying-disc"],["correr","sports-medal"]],
    ["musica",["tocar","saxophone"],["tocar","accordion"],["hablar","radio"]],
  ],
  [
    ["cometa",["volar","rocket"],["volar","flying-saucer"],["observar","comet","ringed-planet"]],
    ["pesas",["lanzar","boomerang"],["jugar","field-hockey"],["rebotar","rugby-football"]],
    ["riego",["observar","honeybee","blossom"],["cosechar","ear-of-corn","seedling"],["cosechar","cherries","deciduous-tree"]],
    ["pesca",["navegar","canoe"],["navegar","speedboat"],["observar","dolphin","water-wave"]],
    ["bateria",["tocar","trumpet"],["tocar","banjo"],["bailar","maracas"]],
  ],
  [
    ["surf",["montar","sled"],["navegar","ring-buoy"],["observar","spouting-whale","water-wave"]],
    ["globo",["volar","airplane"],["observar","rainbow","cloud"],["saludar","snowflake"]],
    ["telescopio",["observar","shooting-star","crescent-moon"],["armar","satellite","gear"],["armar","microscope","petri-dish"]],
    ["saludando",["hablar","studio-microphone"],["conversar","megaphone"],["anotar","page-facing-up","black-nib"]],
    ["celebrando",["fiesta","graduation-cap","scroll"],["fiesta","party-popper","birthday-cake"],["fiesta","crown","trophy"]],
  ],
];

export function escenaDelCamino(etapa: number, unidad: number, puesto: number, hechas: number): TipoEscena {
  const fila = reparto[etapa - 1]?.[unidad - 1];
  const cambio = hechas >= 9 ? 3 : hechas >= 6 ? 2 : hechas >= 3 ? 1 : 0;
  return fila?.[(puesto + cambio) % 4] ?? "leyendo";
}
