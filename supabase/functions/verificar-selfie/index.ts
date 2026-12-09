// Verificación de selfie: compara la selfie con las fotos del perfil y confirma la pose pedida.
// Proveedor configurable con SELFIE_PROVEEDOR:
//   - "dev": aprueba siempre (solo para probar, NUNCA en producción)
//   - "rekognition": Amazon Rekognition CompareFaces (pendiente de conectar, ver plan técnico)
// Al terminar, la selfie se borra.
import { admin, cors, json, usuario } from "../_shared/cliente.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const id = await usuario(req);
  if (!id) return json({ error: "Tenés que iniciar sesión." }, 401);

  const { ruta } = await req.json();
  if (typeof ruta !== "string" || !ruta.startsWith(`${id}/`)) {
    return json({ error: "Selfie inválida." }, 400);
  }

  const db = admin();
  const proveedor = Deno.env.get("SELFIE_PROVEEDOR") ?? "dev";
  let estado: "verificada" | "rechazada" | "en_revision";

  if (proveedor === "dev") {
    estado = "verificada";
  } else {
    // TODO: descargar la selfie y la primera foto del perfil y llamar al proveedor.
    // Mientras tanto queda para revisión manual del equipo.
    estado = "en_revision";
  }

  await db.from("perfiles").update({ selfie_estado: estado }).eq("id", id);
  if (estado !== "en_revision") {
    await db.storage.from("selfies").remove([ruta]);
  }
  return json({ estado });
});
