// Avisos de STIER Fitness · corre en GitHub Actions cada 5 minutos (GitHub a veces lo atrasa unos minutos).
// Lee Firebase y manda notificaciones push a los teléfonos:
//   Al coach:    mensajes y check-ins nuevos de clientes · clientes nuevos pidiendo acceso
//   Al cliente:  mensajes nuevos del coach · rutina nueva o cambiada · cuando lo aprueban
//                · recordatorio cuando se cumplen 6 días desde su último check-in
// Secretos (en GitHub, nunca en el código): FIREBASE_SA, VAPID_PRIVADA.
import admin from "firebase-admin";
import webpush from "web-push";

const COACH = "0311jerielm@gmail.com";
const VAPID_PUBLICA = "BJN--Jo5uuuHTvk5vCFEwhji0KgkE4nrojO5w0vKVDiBErcMI8UeLbCPrfe3ZLePIKicfqQIY39KxPfDJ-GkUGw";
const URL_APP = "https://stier-clientes.web.app/";
const PRUEBA = process.argv.includes("--prueba");   // solo muestra lo que mandaría
const PING = process.env.PING === "true";            // manda una notificación de prueba a todos
const HORA = 3600 * 1000;
const ANIMO = { 1: "Muy mal", 2: "Mal", 3: "Normal", 4: "Bien", 5: "Excelente" };

const limpio = s => (s || "").replace(/^\uFEFF/, "").trim();   // Windows a veces añade un BOM a los secretos
const sa = JSON.parse(limpio(process.env.FIREBASE_SA) || "null");
if (!sa) throw new Error("Falta el secreto FIREBASE_SA");
if (!process.env.VAPID_PRIVADA && !PRUEBA) throw new Error("Falta el secreto VAPID_PRIVADA");
admin.initializeApp({ credential: admin.credential.cert(sa) });
const db = admin.firestore();
const TS = admin.firestore.Timestamp;
if (!PRUEBA) webpush.setVapidDetails(URL_APP, VAPID_PUBLICA, limpio(process.env.VAPID_PRIVADA));

const resumen = m => m.checkin ? `Check-in: ${m.checkin.peso} lb${ANIMO[m.checkin.animo] ? " · " + ANIMO[m.checkin.animo] : ""}`
  : [m.foto || m.fotos?.length ? "Foto" : "", String(m.texto || "")].filter(Boolean).join(" · ").slice(0, 160);
const primerNombre = n => String(n || "").trim().split(/\s+/)[0] || "Tu cliente";

async function main() {
  const ahora = new Date();
  const coachUid = await admin.auth().getUserByEmail(COACH).then(u => u.uid).catch(() => null);
  const perfilCoach = (await db.doc("config/coach").get()).data() || {};
  const nombreCoach = perfilCoach.nombre || "Tu coach";

  const subs = (await db.collection("suscripciones").get()).docs.map(d => ({ id: d.id, ...d.data() }));
  const clientes = new Map((await db.collection("clientes").get()).docs.map(d => [d.id, d.data()]));
  const estadoRef = db.doc("sistema/avisos");
  const ultima = (await estadoRef.get()).data()?.ultimaRevision?.toDate() || null;   // primera vez: no avisa de lo viejo
  const desde = ultima ? TS.fromDate(ultima) : null;

  const enviadosRef = db.collection("avisosEnviados");
  const yaEnviado = async clave => (await enviadosRef.doc(clave).get()).exists;
  const marcar = clave => enviadosRef.doc(clave).set({ enviado: admin.firestore.FieldValue.serverTimestamp() });
  const avisos = [];   // { clave, para: uid | "*", title, body, url, tag }

  if (PING) avisos.push({ clave: `ping__${ahora.getTime()}`, para: "*", title: "STIER Fitness", body: "¡Las notificaciones funcionan!", url: URL_APP, tag: "ping" });

  if (desde) {
    // Chats: lo nuevo desde la última revisión, una notificación por chat (la más reciente)
    const chats = await db.collection("chats").where("actualizado", ">", desde).get();
    for (const ch of chats.docs) {
      const uid = ch.id;
      const nuevos = (await db.collection(`chats/${uid}/mensajes`).where("creado", ">", desde).orderBy("creado").get()).docs.map(d => ({ id: d.id, ...d.data() }));
      const nombre = clientes.get(uid)?.nombre || ch.data().nombre || "";
      for (const de of ["cliente", "coach"]) {
        const l = nuevos.filter(m => m.de === de); if (!l.length) continue;
        const u = l[l.length - 1], mas = l.length > 1 ? ` (+${l.length - 1})` : "";
        if (de === "cliente") avisos.push({ clave: `chat__${uid}__${u.id}`, para: coachUid, tag: `chat-${uid}`, url: `${URL_APP}?ir=chat&uid=${uid}`,
          title: `${primerNombre(nombre)}${mas}`, body: resumen(u) });
        else avisos.push({ clave: `chat__${uid}__${u.id}`, para: uid, tag: "chat", url: `${URL_APP}?ir=chat`,
          title: `${nombreCoach}${mas}`, body: resumen(u) });
      }
    }
    // Explorar: publicación nueva → a todos los que tienen avisos (menos el coach)
    const pubs = await db.collection("publicaciones").where("creado", ">", desde).get();
    for (const p of pubs.docs) {
      const x = p.data(), ic = x.tipo === "video" ? "Video nuevo" : x.tipo === "lectura" ? "Lectura nueva" : "Tip nuevo";
      avisos.push({ clave: `pub__${p.id}`, para: "*", excepto: coachUid, tag: "explorar", url: `${URL_APP}?ir=explorar`,
        title: `${ic} en Explorar`, body: (x.titulo || x.texto || "Tu coach compartió algo nuevo").slice(0, 120) });
    }
    // Rutina nueva o cambiada
    const planes = await db.collection("planes").where("actualizado", ">", desde).get();
    for (const p of planes.docs) {
      if (p.id === coachUid) continue;
      const x = p.data();
      avisos.push({ clave: `plan__${p.id}__${x.actualizado.toMillis()}`, para: p.id, tag: "rutina", url: `${URL_APP}?ir=rutina`,
        title: "Tu coach actualizó tu rutina", body: `${x.nombre || "Tu plan de entreno"} · ${(x.dias || []).length} días. ¡A darle!` });
    }
  }

  for (const [uid, c] of clientes) {
    if (uid === coachUid) continue;
    // Cliente nuevo pidiendo acceso → al coach
    if (c.estado === "pendiente" && desde && c.creado && c.creado > desde)
      avisos.push({ clave: `pendiente__${uid}`, para: coachUid, tag: "pendiente", url: `${URL_APP}?ir=clientes`,
        title: "Nuevo cliente pidiendo acceso", body: `${c.nombre || c.email}${c.objetivo ? " · " + c.objetivo : ""}` });
    // Cliente aprobado → al cliente (la primera vez solo se anotan los que ya estaban activos)
    if (c.estado === "activo" && !(await yaEnviado(`aprobado__${uid}`))) {
      if (!desde) { if (!PRUEBA) await marcar(`aprobado__${uid}`); }
      else avisos.push({ clave: `aprobado__${uid}`, para: uid, tag: "aprobado", url: URL_APP,
        title: "¡Ya tienes acceso a STIER!", body: "Tu coach te aprobó. Entra para ver tu perfil y tu rutina." });
    }
  }

  // Check-in cada 6 días (un día de margen antes de la semana): cuando se cumplen desde el último (de 9 am a 9 pm hora de PR), un aviso por ciclo
  const pr = new Date(ahora.getTime() - 4 * HORA), hoyPR = pr.toISOString().slice(0, 10);
  if (pr.getUTCHours() >= 9 && pr.getUTCHours() < 21) {
    for (const [uid, c] of clientes) {
      if (c.estado !== "activo" || c.conCheckins !== true || !/^\d{4}-\d{2}-\d{2}$/.test(c.ultimoCheckin || "")) continue;
      const toca = new Date(Date.parse(c.ultimoCheckin + "T00:00:00Z") + 6 * 24 * HORA).toISOString().slice(0, 10);
      if (hoyPR < toca) continue;
      avisos.push({ clave: `recordatorio__${uid}__${c.ultimoCheckin}`, para: uid, tag: "checkin", url: URL_APP,
        title: "¡Te toca tu check-in!", body: "Ya puedes hacerlo. Dile a tu coach tu peso y cómo te sentiste: toma 1 minuto." });
    }
  }

  // Papelera: lo que lleva más de 24 h se borra para siempre
  let vaciados = 0;
  for (const uid of clientes.keys()) {
    const viejos = await db.collection(`clientes/${uid}/papelera`).where("expira", "<", TS.fromDate(ahora)).get();
    for (const d of viejos.docs) { if (!PRUEBA) await d.ref.delete(); vaciados++; }
  }
  if (vaciados) console.log(`Papelera: ${vaciados} entrenos vencidos ${PRUEBA ? "(se borrarían)" : "borrados"}.`);

  let mandados = 0, borradas = 0;
  for (const a of avisos) {
    if (!a.para || await yaEnviado(a.clave)) continue;
    const payload = JSON.stringify({ title: a.title, body: a.body, url: a.url, tag: a.tag });
    for (const s of subs.filter(s => (a.para === "*" || s.uid === a.para) && s.uid !== a.excepto)) {
      if (PRUEBA) { console.log(`[prueba] ${s.email}: ${a.title} — ${a.body}`); continue; }
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 12 * 3600, urgency: "high" });
        mandados++;
      } catch (err) {
        if (err.statusCode === 404 || err.statusCode === 410) { await db.doc(`suscripciones/${s.id}`).delete(); borradas++; }   // ese teléfono ya no existe
        else console.warn("No se pudo enviar a", s.email, err.statusCode || err.message);
      }
    }
    if (!PRUEBA) await marcar(a.clave);
  }
  if (!PRUEBA) await estadoRef.set({ ultimaRevision: TS.fromDate(ahora) });
  console.log(`Listo: ${subs.length} teléfonos, ${clientes.size} clientes, ${avisos.length} avisos revisados, ${mandados} enviados, ${borradas} teléfonos viejos borrados.`);
}

main().then(() => process.exit(0)).catch(err => { console.error(err); process.exit(1); });
