# Docta Date

App de citas y amigos solo para gente que está en la provincia de Córdoba.

- **App:** React Native con Expo (SDK 58) y Expo Router. Un solo código para Android e iOS.
- **Backend:** Supabase (Postgres, login por SMS, chat en tiempo real, fotos privadas, Edge Functions).
- **Builds y Play Store:** EAS Build y EAS Submit.

## Qué hace hoy

| Parte | Estado |
| --- | --- |
| Login con código por SMS a un celu +54 (o por mail para probar) | Listo |
| Verificación "En Córdoba": GPS dentro del límite real de la provincia (287 puntos, 2 km de tolerancia), detección de GPS falso, IP argentina (opcional) | Listo |
| Perfil: fotos, datos inclusivos, qué buscás (multi), barrio, 5 lugares favoritos, preguntas cordobesas, prompts, política opcional | Listo |
| Selfie de verificación: gesto al azar elegido por el backend + comparación con las fotos (Amazon Rekognition) | Listo |
| Descubrir con mazo de citas y de amigos, ordenado por afinidad (lugares, barrio, preguntas) | Listo |
| 50 likes por día, match mutuo, chat que se abre al toque, match que vence a las 72 h sin mensajes | Listo |
| Chat en tiempo real, sin links ni teléfonos en los primeros 10 mensajes | Listo |
| Proponer y aceptar un plan en un lugar, compartir la cita con alguien de confianza | Listo |
| Reportar, bloquear, pausar perfil, modo discreto, borrar cuenta | Listo |
| Notificaciones push de match, mensajes (sin el texto) y planes | Listo |
| Pagos (Plus), panel de moderación | Pendiente |

## Estructura

```
src/app/                 Pantallas (Expo Router)
  bienvenida, ingresar   Entrada
  onboarding/            ubicacion → perfil → selfie
  (tabs)/                descubrir, matches, yo
  chat/[id], match/[id]  Chat y festejo del match
src/lib/                 Cliente de Supabase, API, textos y opciones, colores
src/components/          Botones, chips, campos, fotos
supabase/migrations/     Esquema, reglas de seguridad (RLS) y funciones del matching
supabase/seed.sql        Barrios y 38 lugares favoritos
supabase/functions/      verificar-ubicacion, verificar-selfie, notificar, borrar-cuenta
scripts/                 Límite de la provincia: actualizar desde el IGN y probarlo
supabase/tests/          Pruebas de la base
```

## Cómo correrla

1. Instalá Node 20 o más nuevo y corré `npm install`.
2. Creá un proyecto en [supabase.com](https://supabase.com) (región São Paulo, la más cercana).
3. Cargá la base y las funciones con la CLI de Supabase:
   ```bash
   npx supabase login
   npx supabase init            # solo la primera vez, crea supabase/config.toml
   npx supabase link --project-ref TU-PROYECTO
   npx supabase db push         # aplica supabase/migrations
   psql "$(npx supabase db url)" -f supabase/seed.sql   # o pegá seed.sql en el SQL Editor
   npx supabase functions deploy verificar-ubicacion verificar-selfie borrar-cuenta
   npx supabase functions deploy notificar --no-verify-jwt
   ```
4. En Supabase, Authentication › Providers: activá **Phone** (con Twilio o MessageBird) y **Email**.
5. Copiá `.env.example` a `.env` y poné la URL y la anon key del proyecto.
6. Como la app usa módulos nativos (ubicación, cámara), se prueba con un development build:
   ```bash
   npx eas-cli@latest login
   npx eas-cli@latest init                     # completa extra.eas.projectId en app.json
   npx eas-cli@latest build -p android --profile development
   npx expo start --dev-client
   ```

Variables de las Edge Functions (Project Settings › Edge Functions › Secrets):

| Variable | Para qué |
| --- | --- |
| `SELFIE_PROVEEDOR` | `rekognition` (por defecto). `dev` aprueba todas las selfies: solo para probar. |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` | Usuario de AWS con permiso solo para `rekognition:DetectFaces` y `rekognition:CompareFaces`. Región sugerida: `us-east-1`. |
| `NOTIFICAR_SECRETO` | Una clave larga cualquiera. La misma va en Vault (abajo). |
| `EXPO_ACCESS_TOKEN` | Opcional. Si activás "push security" en Expo. |
| `IPINFO_TOKEN` | Opcional. Activa el chequeo de IP argentina. |

### Notificaciones

1. En el SQL Editor de Supabase guardá dos secretos en Vault, para que la base pueda llamar a `notificar`:
   ```sql
   select vault.create_secret('https://TU-PROYECTO.supabase.co', 'project_url');
   select vault.create_secret('LA-MISMA-CLAVE-DE-NOTIFICAR_SECRETO', 'notificar_secreto');
   ```
   Sin estos secretos la app anda igual, solo que no manda avisos.
2. Creá un proyecto en Firebase, agregá una app Android con el paquete `com.doctadate.app` y bajá
   `google-services.json` a la raíz del repo (no es secreto, se puede subir).
3. En Firebase › Cuentas de servicio generá una clave privada y subila a Expo:
   `npx eas-cli@latest credentials` › Android › Google Service Account Key for Push Notifications (FCM V1).
4. Hacé un build nuevo. Las notificaciones solo andan en un celu real, no en el emulador.

### Límite de la provincia

`supabase/functions/_shared/limite-cordoba.json` tiene el contorno de Natural Earth (escala 1:10 millones, dominio
público), con 2 km de tolerancia en el borde. Para cambiarlo por el límite oficial del IGN, desde una compu con
acceso a `wms.ign.gob.ar`:

```bash
npm run limite:ign      # baja el límite del IGN y lo simplifica a ~400 puntos
npm run test:limite     # prueba 21 ciudades de adentro y de afuera
npx supabase functions deploy verificar-ubicacion
```

## Pruebas

```bash
npm run typecheck    # TypeScript
npm run test:db      # lógica de la base, necesita un Postgres local en el puerto 5499
npm run test:limite  # límite de la provincia
```

## Subir a Play Store

```bash
npm run build:android:production   # genera el .aab firmado en la nube
npm run submit:android             # lo sube a la prueba interna de Play Console
```

Necesitás una cuenta de Google Play Console (USD 25, un solo pago) y una clave de servicio
`play-service-account.json` (no se sube al repo). El paso a paso completo está en el plan técnico.

## Antes de lanzar

- Correr `npm run limite:ign` para pasar al límite oficial del IGN.
- Cargar las credenciales de AWS y confirmar que `SELFIE_PROVEEDOR` no esté en `dev`.
- Verificar direcciones de los lugares y marcar como aliados solo los que firmen.
- Política de privacidad y términos (Ley 25.326), y registrar la base en la AAIP.
