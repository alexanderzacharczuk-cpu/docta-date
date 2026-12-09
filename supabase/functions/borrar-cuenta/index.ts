// Borra la cuenta completa: perfil, fotos, matches y chats (on delete cascade).
import { admin, cors, json, usuario } from "../_shared/cliente.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const id = await usuario(req);
  if (!id) return json({ error: "Tenés que iniciar sesión." }, 401);

  const db = admin();
  for (const bucket of ["fotos", "selfies"]) {
    const { data } = await db.storage.from(bucket).list(id);
    if (data?.length) await db.storage.from(bucket).remove(data.map((f) => `${id}/${f.name}`));
  }
  const { error } = await db.auth.admin.deleteUser(id);
  if (error) return json({ error: error.message }, 500);
  return json({ ok: true });
});
