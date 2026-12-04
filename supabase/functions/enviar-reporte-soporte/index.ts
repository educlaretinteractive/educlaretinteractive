// Edge Function: envía por correo cada reporte nuevo de `reportes_soporte`.
//
// La dispara el trigger `reportes_soporte_correo` (pg_net) en cada INSERT con
// {"record": {"id": "<uuid>"}}. Lee el reporte con la clave de servicio que
// Supabase inyecta, lo reclama de forma atómica (correo_enviado_en) para que
// nunca salga dos veces y lo manda con Resend.
//
// Secretos (Supabase → Edge Functions → Secrets):
//   RESEND_API_KEY    obligatorio
//   REPORTES_DESTINO  opcional; por defecto juanesbrownie02@gmail.com
//   RESEND_FROM       opcional; por defecto "EduClaret Soporte <onboarding@resend.dev>"

import { createClient } from "jsr:@supabase/supabase-js@2";

const DESTINO_POR_DEFECTO = "juanesbrownie02@gmail.com";
const REMITENTE_POR_DEFECTO = "EduClaret Soporte <onboarding@resend.dev>";

const CATEGORIAS: Record<string, string> = {
  inicio_sesion: "Inicio de sesión o registro",
  camino: "Camino / lecciones",
  practica: "Práctica",
  ranked: "Ranking y duelos",
  tienda: "Tienda",
  tareas: "Tareas",
  perfil: "Perfil",
  configuracion: "Configuración",
  docente: "Panel docente",
  otro: "Otro",
};

function esc(valor: unknown): string {
  return String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fechaColombia(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    dateStyle: "full",
    timeStyle: "medium",
  }).format(new Date(iso)) + " (hora de Colombia)";
}

function json(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  let id: string | undefined;
  try {
    const cuerpo = await req.json();
    id = cuerpo?.record?.id ?? cuerpo?.id;
  } catch {
    return json({ error: "Cuerpo inválido" }, 400);
  }
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Falta el id" }, 400);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  // Reclamar: solo un envío por reporte, aunque el webhook se repita.
  const { data: reporte, error: errReclamo } = await supabase
    .from("reportes_soporte")
    .update({ correo_enviado_en: new Date().toISOString(), correo_error: null })
    .eq("id", id)
    .is("correo_enviado_en", null)
    .select("*")
    .maybeSingle();

  if (errReclamo) return json({ error: errReclamo.message }, 500);
  if (!reporte) return json({ enviado: false, motivo: "no existe o ya se envió" });

  const liberar = (motivo: string) =>
    supabase.from("reportes_soporte").update({ correo_enviado_en: null, correo_error: motivo.slice(0, 300) }).eq("id", id!);

  const clave = Deno.env.get("RESEND_API_KEY");
  if (!clave) {
    await liberar("RESEND_API_KEY no está configurada en la Edge Function");
    return json({ enviado: false, motivo: "RESEND_API_KEY no configurada" });
  }

  const categoria = CATEGORIAS[reporte.categoria] ?? reporte.categoria;
  const filas: [string, string][] = [
    ["Usuario", `${reporte.nombre_usuario || "(sin nombre)"} · ${reporte.rol || "sin rol"}`],
    ["Correo del usuario", reporte.correo_usuario || "(no disponible)"],
    ["ID de usuario", reporte.usuario_id],
    ["Categoría / pantalla", categoria],
    ["Ruta donde ocurrió", reporte.ruta || "(no indicada)"],
    ["Fecha", fechaColombia(reporte.creado_en)],
    ["Navegador", reporte.agente || "(no disponible)"],
  ];

  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#f4f1ea;font-family:Arial,Helvetica,sans-serif;color:#15163a">
<div style="max-width:620px;margin:0 auto;padding:24px">
  <p style="margin:0 0 4px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#5b5d8a">EduClaret · Soporte</p>
  <h1 style="margin:0 0 20px;font-size:24px;line-height:1.2">${esc(reporte.titulo)}</h1>
  <table role="presentation" style="width:100%;border-collapse:collapse;background:#fff;border-radius:12px">
    ${filas.map(([k, v]) => `<tr><td style="padding:10px 14px;border-bottom:1px solid #ece8de;font-weight:bold;white-space:nowrap;vertical-align:top;width:170px">${esc(k)}</td><td style="padding:10px 14px;border-bottom:1px solid #ece8de;word-break:break-word">${esc(v)}</td></tr>`).join("")}
  </table>
  <h2 style="margin:24px 0 8px;font-size:16px">Descripción</h2>
  <div style="background:#fff;border-radius:12px;padding:14px;white-space:pre-wrap;word-break:break-word">${esc(reporte.descripcion)}</div>
  <h2 style="margin:24px 0 8px;font-size:16px">Pasos para reproducir</h2>
  <div style="background:#fff;border-radius:12px;padding:14px;white-space:pre-wrap;word-break:break-word">${esc(reporte.pasos || "(no indicados)")}</div>
  <p style="margin:20px 0 0;font-size:12px;color:#5b5d8a">Reporte ${esc(reporte.id)}</p>
</div></body></html>`;

  const texto = [
    `EduClaret · Soporte: ${reporte.titulo}`,
    ...filas.map(([k, v]) => `${k}: ${v}`),
    "",
    "Descripción:",
    reporte.descripcion,
    "",
    "Pasos para reproducir:",
    reporte.pasos || "(no indicados)",
    "",
    `Reporte ${reporte.id}`,
  ].join("\n");

  let respuesta: Response;
  try {
    respuesta = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: Deno.env.get("RESEND_FROM") ?? REMITENTE_POR_DEFECTO,
        to: [Deno.env.get("REPORTES_DESTINO") ?? DESTINO_POR_DEFECTO],
        subject: `[EduClaret · ${categoria}] ${reporte.titulo}`.slice(0, 200),
        html,
        text: texto,
      }),
    });
  } catch (e) {
    await liberar(`Resend no respondió: ${(e as Error).message}`);
    return json({ enviado: false, motivo: "Resend no respondió" }, 502);
  }

  if (!respuesta.ok) {
    const detalle = await respuesta.text().catch(() => "");
    await liberar(`Resend ${respuesta.status}: ${detalle}`);
    return json({ enviado: false, motivo: `Resend ${respuesta.status}` }, 502);
  }

  return json({ enviado: true });
});
