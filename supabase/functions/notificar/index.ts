// Manda notificaciones push con Expo Push. La llama la base (pg_net) cuando hay
// un match nuevo, un mensaje o un plan. Se despliega con --no-verify-jwt y se protege
// con el encabezado x-notificar-secreto (variable NOTIFICAR_SECRETO).
// Por privacidad nunca mandamos el texto del mensaje, solo quién escribió.
import { admin, json } from "../_shared/cliente.ts";

type Push = { to: string; title: string; body: string; data: Record<string, string>; sound: "default"; channelId: string };

async function tokensDe(perfil: string): Promise<string[]> {
  const { data } = await admin().from("dispositivos").select("token").eq("perfil_id", perfil);
  return (data ?? []).map((d) => d.token as string);
}

async function nombreDe(perfil: string): Promise<string> {
  const { data } = await admin().from("perfiles").select("nombre").eq("id", perfil).single();
  return data?.nombre ?? "Alguien";
}

async function enviar(mensajes: Push[]) {
  if (mensajes.length === 0) return;
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
  const tokenExpo = Deno.env.get("EXPO_ACCESS_TOKEN");
  if (tokenExpo) headers.Authorization = `Bearer ${tokenExpo}`;
  const r = await fetch("https://exp.host/--/api/v2/push/send", { method: "POST", headers, body: JSON.stringify(mensajes) });
  const res = await r.json().catch(() => null);
  // Sacamos los tokens de celus que desinstalaron la app
  const tickets: { status: string; details?: { error?: string } }[] = res?.data ?? [];
  const muertos = tickets
    .map((t, i) => (t.status === "error" && t.details?.error === "DeviceNotRegistered" ? mensajes[i].to : null))
    .filter((t): t is string => !!t);
  if (muertos.length) await admin().from("dispositivos").delete().in("token", muertos);
}

function push(tokens: string[], title: string, body: string, url: string, canal = "matches"): Push[] {
  return tokens.map((to) => ({ to, title, body, data: { url }, sound: "default", channelId: canal }));
}

Deno.serve(async (req) => {
  const secreto = Deno.env.get("NOTIFICAR_SECRETO");
  if (!secreto || req.headers.get("x-notificar-secreto") !== secreto) {
    return json({ error: "No autorizado" }, 401);
  }
  const { evento, datos } = await req.json();
  const db = admin();
  const { data: m } = await db.from("matches")
    .select("id, persona_a, persona_b, mazo, plan_lugar_id, plan_cuando, plan_propuesto_por")
    .eq("id", datos.match_id).single();
  if (!m) return json({ ok: false });
  const url = `/chat/${m.id}`;
  const otra = (yo: string) => (m.persona_a === yo ? m.persona_b : m.persona_a);
  const mensajes: Push[] = [];

  if (evento === "match") {
    const [na, nb] = await Promise.all([nombreDe(m.persona_a), nombreDe(m.persona_b)]);
    const titulo = m.mazo === "amigos" ? "¡Nueva junta!" : "¡Es un match!";
    mensajes.push(...push(await tokensDe(m.persona_a), titulo, `Vos y ${nb} se dieron like. Escribile, tienen 72 horas.`, url));
    mensajes.push(...push(await tokensDe(m.persona_b), titulo, `Vos y ${na} se dieron like. Escribile, tienen 72 horas.`, url));
  } else if (evento === "mensaje") {
    const nombre = await nombreDe(datos.autor);
    mensajes.push(...push(await tokensDe(otra(datos.autor)), nombre, `${nombre} te escribió`, url, "mensajes"));
  } else if (evento === "plan_propuesto" || evento === "plan_confirmado") {
    const { data: lugar } = await db.from("lugares").select("nombre").eq("id", m.plan_lugar_id).single();
    const propone = m.plan_propuesto_por as string;
    if (evento === "plan_propuesto") {
      const nombre = await nombreDe(propone);
      mensajes.push(...push(await tokensDe(otra(propone)), "Te propusieron un plan",
        `${nombre} propone ${lugar?.nombre ?? "un lugar"}, ${m.plan_cuando}.`, url));
    } else {
      const nombre = await nombreDe(otra(propone));
      mensajes.push(...push(await tokensDe(propone), "Plan confirmado",
        `${nombre} aceptó: ${lugar?.nombre ?? "el lugar"}, ${m.plan_cuando}.`, url));
    }
  }

  await enviar(mensajes);
  return json({ ok: true, enviados: mensajes.length });
});
