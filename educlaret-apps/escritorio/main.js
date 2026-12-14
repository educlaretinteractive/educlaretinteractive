// EduClaret para escritorio: una ventana nativa que abre la plataforma real,
// con pantalla de bienvenida, aviso sin conexión y enlaces externos al navegador.
const { app, BrowserWindow, shell, session, Menu } = require("electron");
const path = require("path");
const fs = require("fs");

const URL_APP = "https://educlaret.vercel.app";
const ORIGENES_INTERNOS = ["https://educlaret.vercel.app", "https://challenges.cloudflare.com"];
const FONDO = "#f6f6f8";

// Los efectos de sonido usan Web Audio: que suenen sin esperar un primer clic.
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

const archivoVentana = () => path.join(app.getPath("userData"), "ventana.json");
function leerVentana() {
  try {
    return JSON.parse(fs.readFileSync(archivoVentana(), "utf8"));
  } catch {
    return { width: 1280, height: 820 };
  }
}
function guardarVentana(win) {
  try {
    const datos = { ...win.getNormalBounds(), maximizada: win.isMaximized() };
    fs.writeFileSync(archivoVentana(), JSON.stringify(datos));
  } catch {
    /* Sin permiso de escritura: se usa el tamaño por defecto. */
  }
}

const esInterna = (url) => {
  try {
    const u = new URL(url);
    return ORIGENES_INTERNOS.includes(u.origin) || u.hostname.endsWith(".supabase.co");
  } catch {
    return false;
  }
};

let principal = null;
let bienvenida = null;

function crearBienvenida() {
  bienvenida = new BrowserWindow({
    width: 420,
    height: 420,
    frame: false,
    resizable: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    icon: path.join(__dirname, "recursos", "icono.png"),
    webPreferences: { sandbox: true },
  });
  bienvenida.loadFile(path.join(__dirname, "recursos", "bienvenida.html"));
  bienvenida.once("ready-to-show", () => bienvenida.show());
}

function crearPrincipal() {
  const previa = leerVentana();
  principal = new BrowserWindow({
    width: previa.width ?? 1280,
    height: previa.height ?? 820,
    x: previa.x,
    y: previa.y,
    minWidth: 380,
    minHeight: 560,
    show: false,
    backgroundColor: FONDO,
    autoHideMenuBar: true,
    title: "EduClaret",
    icon: path.join(__dirname, "recursos", "icono.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });
  if (previa.maximizada) principal.maximize();

  const wc = principal.webContents;
  wc.setUserAgent(`${wc.getUserAgent()} EduClaretEscritorio/${app.getVersion()}`);

  // Enlaces a otros sitios (correo, términos externos…) se abren en el navegador.
  wc.setWindowOpenHandler(({ url }) => {
    if (esInterna(url)) return { action: "allow" };
    shell.openExternal(url);
    return { action: "deny" };
  });
  wc.on("will-navigate", (evento, url) => {
    if (url.startsWith("file:") || esInterna(url)) return;
    evento.preventDefault();
    shell.openExternal(url);
  });

  let mostrada = false;
  const mostrar = () => {
    if (mostrada) return;
    mostrada = true;
    // La bienvenida se queda un momento para que la transición no sea brusca.
    setTimeout(() => {
      principal.show();
      if (bienvenida && !bienvenida.isDestroyed()) bienvenida.close();
      // Solo para pruebas: EDUCLARET_CAPTURA=archivo.png guarda una captura y cierra.
      const captura = process.env.EDUCLARET_CAPTURA;
      if (captura) {
        setTimeout(async () => {
          const img = await principal.webContents.capturePage();
          fs.writeFileSync(captura, img.toPNG());
          app.quit();
        }, 5000);
      }
    }, 500);
  };
  wc.once("did-finish-load", mostrar);
  setTimeout(mostrar, 9000);

  wc.on("did-fail-load", (_e, codigo, _desc, url, esPrincipal) => {
    if (!esPrincipal || codigo === -3) return; // -3: navegación cancelada, no es error.
    principal.loadFile(path.join(__dirname, "recursos", "sin-conexion.html"), {
      query: { volver: url && url.startsWith("http") ? url : URL_APP },
    });
  });

  // Atajos: recargar y pantalla completa.
  wc.on("before-input-event", (evento, entrada) => {
    if (entrada.type !== "keyDown") return;
    if (entrada.key === "F5" || (entrada.control && entrada.key.toLowerCase() === "r")) {
      wc.reload();
      evento.preventDefault();
    } else if (entrada.key === "F11") {
      principal.setFullScreen(!principal.isFullScreen());
      evento.preventDefault();
    } else if (entrada.alt && entrada.key === "ArrowLeft" && wc.navigationHistory.canGoBack()) {
      wc.navigationHistory.goBack();
      evento.preventDefault();
    }
  });

  principal.on("close", () => guardarVentana(principal));
  principal.loadURL(URL_APP);
}

app.on("second-instance", () => {
  if (!principal) return;
  if (principal.isMinimized()) principal.restore();
  principal.focus();
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  // El micrófono se usa en los ejercicios de hablar; nada más se concede.
  session.defaultSession.setPermissionRequestHandler((wc, permiso, responder) => {
    const desde = wc.getURL();
    responder(esInterna(desde) && ["media", "clipboard-sanitized-write", "notifications"].includes(permiso));
  });
  crearBienvenida();
  crearPrincipal();
});

app.on("window-all-closed", () => app.quit());
