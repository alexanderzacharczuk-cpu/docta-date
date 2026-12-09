// Verificación de selfie en dos pasos:
//   1. { accion: "desafio" }            → devuelve un gesto elegido al azar por el backend
//   2. { accion: "verificar", ruta }    → chequea con Amazon Rekognition que:
//        - haya una sola cara, nítida y con buena luz
//        - haga el gesto pedido (que no sea una foto vieja)
//        - sea la misma persona que en las fotos del perfil (CompareFaces ≥ 90 %)
//        - no parezca menor de edad (si sí, va a revisión manual)
// La selfie se borra siempre al terminar. No guardamos datos biométricos, solo el resultado.
//
// Variables: SELFIE_PROVEEDOR ("rekognition" o "dev"), AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION.
import { CompareFacesCommand, DetectFacesCommand, RekognitionClient } from "npm:@aws-sdk/client-rekognition@3";
import { admin, cors, json, usuario } from "../_shared/cliente.ts";
import { Cara, GESTOS, gestoAlAzar } from "../_shared/gestos.ts";

const SIMILITUD_MINIMA = 90;
const MINUTOS_DESAFIO = 10;
const MAX_INTENTOS = 5;

function rekognition() {
  return new RekognitionClient({
    region: Deno.env.get("AWS_REGION") ?? "us-east-1",
    credentials: {
      accessKeyId: Deno.env.get("AWS_ACCESS_KEY_ID")!,
      secretAccessKey: Deno.env.get("AWS_SECRET_ACCESS_KEY")!,
    },
  });
}

async function bajar(bucket: string, ruta: string): Promise<Uint8Array> {
  const { data, error } = await admin().storage.from(bucket).download(ruta);
  if (error || !data) throw new Error(`No se pudo leer ${bucket}/${ruta}`);
  return new Uint8Array(await data.arrayBuffer());
}

type Resultado = { estado: "verificada" | "rechazada" | "en_revision"; motivo?: string; gestoOk?: boolean; similitud?: number };

async function analizar(selfie: Uint8Array, fotos: string[], gestoId: string): Promise<Resultado> {
  const rk = rekognition();

  const det = await rk.send(new DetectFacesCommand({ Image: { Bytes: selfie }, Attributes: ["ALL"] }));
  const caras = (det.FaceDetails ?? []) as Cara[];
  if (caras.length === 0) return { estado: "rechazada", motivo: "sin_cara" };
  if (caras.length > 1) return { estado: "rechazada", motivo: "varias_caras" };
  const cara = caras[0];
  if ((cara.Quality?.Brightness ?? 100) < 25 || (cara.Quality?.Sharpness ?? 100) < 20) {
    return { estado: "rechazada", motivo: "mala_calidad" };
  }

  const gesto = GESTOS.find((g) => g.id === gestoId);
  const gestoOk = !!gesto?.cumple(cara);
  if (!gestoOk) return { estado: "rechazada", motivo: "gesto", gestoOk };

  // La comparamos con hasta 3 fotos del perfil y nos quedamos con la mejor
  let mejor = 0;
  for (const ruta of fotos.slice(0, 3)) {
    try {
      const foto = await bajar("fotos", ruta);
      const cmp = await rk.send(new CompareFacesCommand({
        SourceImage: { Bytes: selfie },
        TargetImage: { Bytes: foto },
        SimilarityThreshold: 70,
      }));
      for (const m of cmp.FaceMatches ?? []) mejor = Math.max(mejor, m.Similarity ?? 0);
    } catch {
      // una foto sin cara (paisaje, mascota) no corta la verificación
    }
    if (mejor >= SIMILITUD_MINIMA) break;
  }
  if (mejor < SIMILITUD_MINIMA) return { estado: "rechazada", motivo: "no_coincide", gestoOk, similitud: mejor };

  // La edad estimada no decide sola: si parece menor, lo mira una persona del equipo
  if ((cara.AgeRange?.High ?? 99) < 18) {
    return { estado: "en_revision", motivo: "edad", gestoOk, similitud: mejor };
  }
  return { estado: "verificada", gestoOk, similitud: mejor };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const id = await usuario(req);
  if (!id) return json({ error: "Tenés que iniciar sesión." }, 401);
  const db = admin();
  const body = await req.json().catch(() => ({}));

  if (body.accion === "desafio") {
    const g = gestoAlAzar();
    await db.from("selfie_desafios").upsert({ perfil_id: id, gesto: g.id, creado_at: new Date().toISOString(), intentos: 0 });
    return json({ gesto: g.id, texto: g.texto });
  }

  const ruta = body.ruta;
  if (typeof ruta !== "string" || !ruta.startsWith(`${id}/`)) return json({ error: "Selfie inválida." }, 400);

  try {
    const { data: desafio } = await db.from("selfie_desafios").select("*").eq("perfil_id", id).maybeSingle();
    if (!desafio || Date.now() - new Date(desafio.creado_at).getTime() > MINUTOS_DESAFIO * 60000) {
      return json({ estado: "rechazada", motivo: "desafio_vencido" });
    }
    if (desafio.intentos >= MAX_INTENTOS) return json({ estado: "rechazada", motivo: "demasiados_intentos" });
    await db.from("selfie_desafios").update({ intentos: desafio.intentos + 1 }).eq("perfil_id", id);

    const { data: perfil } = await db.from("perfiles").select("fotos").eq("id", id).single();
    const fotos: string[] = perfil?.fotos ?? [];
    if (fotos.length === 0) return json({ estado: "rechazada", motivo: "sin_fotos" });

    let r: Resultado;
    if ((Deno.env.get("SELFIE_PROVEEDOR") ?? "rekognition") === "dev") {
      r = { estado: "verificada", motivo: "modo_dev" };
    } else {
      r = await analizar(await bajar("selfies", ruta), fotos, desafio.gesto);
    }

    await db.from("selfie_verificaciones").insert({
      perfil_id: id, gesto: desafio.gesto, gesto_ok: r.gestoOk ?? null, similitud: r.similitud ?? null,
      resultado: r.estado, motivo: r.motivo ?? null,
    });
    if (r.estado !== "rechazada") {
      await db.from("perfiles").update({ selfie_estado: r.estado }).eq("id", id);
      await db.from("selfie_desafios").delete().eq("perfil_id", id);
    }
    return json({ estado: r.estado, motivo: r.motivo ?? null });
  } finally {
    await db.storage.from("selfies").remove([ruta]);
  }
});
