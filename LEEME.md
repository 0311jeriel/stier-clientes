# STIER Fitness · App de clientes

App (PWA) para tus clientes de coaching. Se instala desde el navegador, igual que el calendario de En La Brega.

**Cliente:**
- Entreno: ve su plan día por día, apunta peso y reps, marca cada serie y la app le corre el descanso. Al terminar, guarda el entreno.
- Chat contigo: texto y fotos.
- Perfil: foto, objetivo, racha de semanas, récords y sus datos.

**Tú (coach, entrando con 0311jerielm@gmail.com):**
- Clientes:
  - Lista de todos.
  - Apruebas a los que piden acceso.
  - Invitas por correo.
  - Pausas o quitas.
- Detalle de cada cliente: su perfil, entrenos, récords y botón de chat.
- Editor de plan: días y ejercicios (series, reps, descanso, nota, video). Puedes usar plantillas o copiar el plan de otro cliente.
- Chats con todos tus clientes, con los mensajes sin leer marcados.
- Tu perfil de coach, que es lo que ven tus clientes.

## Verla sin configurar nada (vista de prueba)

Abre `index.html?demo` (te muestra como coach) o `index.html?demo=cliente` (como cliente). Los datos son inventados y no se guardan.

## En línea

- App: https://stier-clientes.web.app
- Proyecto de Firebase: `stier-clientes` (cuenta 0311jerielm@gmail.com). Firestore en `nam5` (EE.UU.) y reglas ya subidas.
- Para subir cambios: `firebase deploy` desde esta carpeta.

## Cómo se configuró (referencia)

1. Entra a https://console.firebase.google.com con tu cuenta de Google y crea el proyecto `stier-clientes` (Analytics no hace falta).
2. **Authentication** → Comenzar → activa **Correo electrónico/contraseña**.
3. **Firestore Database** → Crear base de datos → modo producción → ubicación `us-east1`.
4. Configuración del proyecto → **Tus apps** → icono web `</>` → registra la app. Copia los valores de `firebaseConfig` en `public/config.js` (en lugar de `"PENDIENTE"`).
5. En la terminal, desde esta carpeta, haz:
   ```
   firebase login
   firebase use --add        (escoge stier-clientes)
   firebase deploy
   ```
6. Abre `https://stier-clientes.web.app`. Crea tu cuenta con **0311jerielm@gmail.com** (eres el coach). Después, en Perfil, pon tu foto y tu bio.

Todo cabe en el plan gratis (Spark). Las fotos se achican y se guardan en Firestore, así que no hace falta Storage.

## Cómo entra un cliente

- **Con invitación:** en Clientes → Invitar, pones su correo. Le mandas el enlace y, cuando crea su cuenta con ese correo, entra directo.
- **Sin invitación:** crea su cuenta, llena su perfil y queda en "Pidiendo acceso" hasta que lo apruebes.

Cada cliente solo puede ver su propio plan, sus entrenos y su chat. Esto lo garantizan las reglas de `firestore.rules`, no solo la app.

## Cuando cambies algo

Sube el número en 3 sitios: `VERSION` en `public/app.js`, `CACHE` en `public/sw.js` y `v` en `public/version.json`. Después haz `firebase deploy`. La app de los clientes se actualiza sola la próxima vez que la abran.

## Para más adelante

- Notificaciones push de mensajes nuevos (igual que en el calendario: VAPID y GitHub Actions).
- Videos en el chat.
- Check-in semanal con fotos de progreso y peso.

## Notificaciones push

- Las manda `avisos/enviar.js` desde GitHub Actions cada ~5 minutos (repo público `0311jeriel/stier-clientes`, gratis).
- Al coach: mensajes y check-ins nuevos, clientes pidiendo acceso. Al cliente: mensajes del coach, rutina nueva o cambiada,
  aviso cuando lo aprueban y, los domingos desde las 6 pm, recordatorio del check-in si no lo ha hecho.
- Cada persona las activa en su **Perfil → Notificaciones**. En iPhone la app tiene que estar añadida a la pantalla de inicio (iOS 16.4+).
- Secretos: `FIREBASE_SA` y `VAPID_PRIVADA` en GitHub Secrets. Copias locales en `avisos/.secretos/` (nunca se suben).
  Para volver a ponerlos: `avisos\poner-secretos.ps1`.
- Prueba: GitHub → Actions → "Avisos STIER" → Run workflow → marca "ping" → manda "¡Las notificaciones funcionan!" a todos.
