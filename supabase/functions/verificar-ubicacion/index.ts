// Verifica que la persona esté en la provincia de Córdoba.
// Guarda el resultado del chequeo, nunca las coordenadas.
import { admin, cors, json, usuario } from "../_shared/cliente.ts";
import { dentroDeCordoba } from "../_shared/cordoba.ts";

const DIAS_SELLO = 14; // si pasa más de 14 días sin chequear desde Córdoba, el perfil se pausa

// País de la IP. Configurá IPINFO_TOKEN (ipinfo.io, plan gratis) para activarlo.
async function paisDeIp(req: Request): Promise<string | null> {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  const token = Deno.env.get("IPINFO_TOKEN");
  if (!ip || !token) return null;
  try {
    const r = await fetch(`https://ipinfo.io/${ip}/json?token=${token}`);
    const d = await r.json();
    return d.country ?? null;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const id = await usuario(req);
  if (!id) return json({ error: "Tenés que iniciar sesión." }, 401);

  const { lat, lng, gpsFalso } = await req.json();
  if (typeof lat !== "number" || typeof lng !== "number") {
    return json({ error: "Faltan las coordenadas." }, 400);
  }

  const dentro = dentroDeCordoba(lat, lng);
  const pais = await paisDeIp(req);
  const ipOk = pais === null || pais === "AR"; // sin token no bloqueamos por IP
  const aprobado = dentro && !gpsFalso && ipOk;

  const db = admin();
  await db.from("chequeos_ubicacion").insert({
    perfil_id: id,
    dentro_provincia: dentro,
    gps_falso: !!gpsFalso,
    pais_ip: pais,
    aprobado,
  });

  if (aprobado) {
    const hasta = new Date(Date.now() + DIAS_SELLO * 24 * 3600 * 1000).toISOString();
    await db.from("perfiles")
      .update({ en_cordoba_hasta: hasta, ultimo_chequeo_at: new Date().toISOString() })
      .eq("id", id);
  }

  let motivo: string | null = null;
  if (!dentro) motivo = "fuera";
  else if (gpsFalso) motivo = "gps_falso";
  else if (!ipOk) motivo = "ip";

  return json({ aprobado, motivo, checks: { gps: dentro, real: !gpsFalso, red: ipOk } });
});
