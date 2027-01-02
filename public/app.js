// STIER Fitness · App de clientes (coaching 1:1)
// Firebase (Auth con correo y contraseña + Firestore). La configuración está en config.js
// Vista de prueba sin Firebase: index.html?demo (como coach) o index.html?demo=cliente
import { firebaseConfig, COACH, VAPID } from "./config.js";

const VERSION = 42;                       // súbela junto con CACHE en sw.js y version.json en cada cambio
const QS = new URLSearchParams(location.search);
const DEMO = QS.has("demo");
const SIN_CONFIG = !firebaseConfig.apiKey || firebaseConfig.apiKey === "PENDIENTE";
const COACH_EMAIL = COACH.toLowerCase();
// Al tocar una notificación la app abre en la pantalla correcta (?ir=chat&uid=…, ?ir=rutina, ?ir=clientes)
let IR = QS.get("ir") ? { ir: QS.get("ir"), uid: QS.get("uid") } : null;
if (IR) history.replaceState(null, "", location.pathname + (DEMO ? "?demo" + (QS.get("demo") ? "=" + QS.get("demo") : "") : ""));

/* ---------- Ayudas ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const key = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const parse = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
const hoy = () => key(new Date());
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MESES_C = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const vibrar = ms => { try { navigator.vibrate?.(ms); } catch {} };
const conEnlaces = s => esc(s).replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u.length > 40 ? u.slice(0, 38) + "…" : u}</a>`);
const iniciales = n => (n || "?").trim().split(/\s+/).slice(0, 2).map(p => p[0] || "").join("").toUpperCase() || "?";
const FOTO_OK = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
// Íconos de línea (mismo estilo que la barra de abajo), en vez de emojis
const ICO_P = {
  cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  gal: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  chat: '<path d="M20 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z"/>',
  rutina: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
  editar: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  pausa: '<path d="M9 5v14M15 5v14"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  reloj: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>',
  campana: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  pin: '<path d="M12 17v5M9 3h6l-1 6 4 4H6l4-4z"/>',
  papelera: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  tip: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z"/>',
  doc: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  ojo: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  brujula: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  flecha: '<path d="M7 17 17 7M8 7h9v9"/>',
  x: '<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>'
};
const ico = (n, t = 16) => `<svg class="ic" viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO_P[n] || ""}</svg>`;
// Caritas del check-in (1 = muy mal … 5 = excelente), dibujadas en línea
const BOCA = ["", "M8 16.6q4-3.2 8 0", "M8.6 16q3.4-1.5 6.8 0", "M8.6 15.4h6.8", "M8.4 14.4q3.6 2.6 7.2 0", "M7.8 13.8q4.2 4.8 8.4 0z"];
const cara = (n, t = 24) => `<svg class="cara" viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.2"/><circle cx="9" cy="10" r=".6" fill="currentColor"/><circle cx="15" cy="10" r=".6" fill="currentColor"/><path d="${BOCA[n] || BOCA[3]}"${n === 5 ? ' fill="currentColor"' : ""}/></svg>`;
const urlOK = u => /^https?:\/\/[^\s"'<>]+$/i.test(String(u || "").trim()) ? String(u).trim() : null;
const fotoOK = s => (typeof s === "string" && FOTO_OK.test(s)) ? s : null;
const avatar = (p, cls = "") => fotoOK(p?.foto)
  ? `<span class="av ${cls}" style="background-image:url('${p.foto}')"></span>`
  : `<span class="av ${cls}">${esc(iniciales(p?.nombre))}</span>`;
// El coach usa el logo de STIER como foto mientras no suba otra
const avatarCoach = (p, cls = "") => fotoOK(p?.foto) ? avatar(p, cls) : `<span class="av av-logo ${cls}" style="background-image:url('iconos/icono-512.png')"></span>`;
const aFecha = t => !t ? null : t instanceof Date ? t : typeof t.toDate === "function" ? t.toDate() : typeof t === "number" ? new Date(t) : null;
const horaCorta = d => { let H = d.getHours(); const ap = H < 12 ? "am" : "pm"; H = H % 12 || 12; return H + ":" + pad(d.getMinutes()) + " " + ap; };
function haceCuanto(t) {
  const d = aFecha(t); if (!d) return "";
  const s = (Date.now() - d) / 1000;
  if (s < 60) return "ahora";
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (key(d) === hoy()) return horaCorta(d);
  const dias = Math.round((parse(hoy()) - parse(key(d))) / 864e5);
  if (dias === 1) return "ayer";
  if (dias < 7) return DIAS[d.getDay()];
  return d.getDate() + " " + MESES_C[d.getMonth()];
}
function diaHumano(k) {
  const dias = Math.round((parse(hoy()) - parse(k)) / 864e5);
  if (dias === 0) return "Hoy";
  if (dias === 1) return "Ayer";
  const d = parse(k); return DIAS[d.getDay()] + " " + d.getDate() + " de " + MESES[d.getMonth()];
}
const lunes = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const num = v => { const n = parseFloat(String(v ?? "").replace(",", ".")); return isFinite(n) ? n : null; };
const fmtNum = n => n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1) + "k" : String(Math.round(n));
// "90", "90s", "1:30", "2 min" -> segundos
function segundos(t) {
  const s = String(t || "").trim().toLowerCase(); if (!s) return 0;
  const mm = s.match(/^(\d+):(\d{1,2})$/); if (mm) return +mm[1] * 60 + +mm[2];
  const n = parseFloat(s); if (!isFinite(n)) return 0;
  return /m/.test(s) && !/s/.test(s.replace("min", "")) ? Math.round(n * 60) : Math.round(n);
}

const SEMANA = [[1, "L"], [2, "M"], [3, "X"], [4, "J"], [5, "V"], [6, "S"], [0, "D"]];
const SEMANA_C = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const diasDe = d => (d.semana || []).map(k => SEMANA_C[k]).join(" · ");
const ANIMOS = [1, 2, 3, 4, 5].map((n, i) => [n, cara(n), ["Muy mal", "Mal", "Normal", "Bien", "Excelente"][i]]);
const animo = n => ANIMOS.find(a => a[0] === +n) || ANIMOS[2];
const resumenMsg = m => m.checkin ? `Check-in: ${m.checkin.peso} lb · ${animo(m.checkin.animo)[2]}` : m.texto ? m.texto.slice(0, 120) : "Foto";
const fmtDif = d => d == null || !isFinite(d) ? "" : (d > 0 ? "+" : d < 0 ? "−" : "±") + Math.abs(Math.round(d * 10) / 10) + " lb";
const OBJETIVOS = { "Ganar músculo": ["#3b3bb0", "#7272f2"], "Perder grasa": ["#b0413b", "#f2a272"], "Recomposición": ["#2f7a6a", "#72f2c8"],
  "Fuerza": ["#7a2f6a", "#f272d6"], "Salud general": ["#2f5f9a", "#72c3f2"], "Rendimiento": ["#7a6a2f", "#f2d672"] };
const NIVELES = ["Principiante", "Intermedio", "Avanzado"];

/* ---------- Estadísticas del cliente (salen de sus entrenos) ---------- */
function estadisticas(sesiones, diasSemana) {
  const lun = key(lunes());
  const semana = sesiones.filter(s => s.fecha >= lun).length;
  // Racha: semanas seguidas con al menos un entreno (la semana actual no rompe la racha si aún no entrena)
  const conEntreno = new Set(sesiones.map(s => key(lunes(parse(s.fecha)))));
  let racha = 0, w = lunes();
  if (!conEntreno.has(key(w))) w.setDate(w.getDate() - 7);
  while (conEntreno.has(key(w))) { racha++; w.setDate(w.getDate() - 7); }
  let volumen = 0; const records = {};
  for (const s of sesiones) for (const e of s.series || []) for (const x of e.s || []) {
    if (!x.ok) continue;
    const p = num(x.p) || 0, r = num(x.r) || 0;
    volumen += p * r;
    const k = (e.n || "").trim(); if (!k || !p) continue;
    if (!records[k] || p > records[k].p || (p === records[k].p && r > records[k].r)) records[k] = { p, r, fecha: s.fecha };
  }
  const meta = Math.max(1, +diasSemana || 3);
  return { semana, meta, pct: Math.min(100, Math.round(semana / meta * 100)), racha, total: sesiones.length, volumen,
    records: Object.entries(records).sort((a, b) => b[1].p - a[1].p) };
}
function ultimaVez(sesiones, nombre) {
  const n = (nombre || "").trim().toLowerCase();
  for (const s of sesiones) {
    const e = (s.series || []).find(x => (x.n || "").trim().toLowerCase() === n);
    if (!e) continue;
    const ok = (e.s || []).filter(x => x.ok && num(x.p));
    if (!ok.length) continue;
    const mejor = ok.reduce((a, b) => (num(b.p) > num(a.p) ? b : a));
    return { p: num(mejor.p), r: num(mejor.r), fecha: s.fecha };
  }
  return null;
}

/* =====================================================================
   Datos: Firebase de verdad, o la vista de prueba (mismas funciones)
   ===================================================================== */
async function crearFirebase() {
  const V = "https://www.gstatic.com/firebasejs/11.0.2/";
  const [{ initializeApp }, FA, FS] = await Promise.all([import(V + "firebase-app.js"), import(V + "firebase-auth.js"), import(V + "firebase-firestore.js")]);
  const app = initializeApp(firebaseConfig);
  const auth = FA.getAuth(app);
  auth.languageCode = "es";   // correos de Firebase (recuperar contraseña) en español
  let db;
  try { db = FS.initializeFirestore(app, { localCache: FS.persistentLocalCache({ tabManager: FS.persistentMultipleTabManager() }) }); }
  catch { db = FS.getFirestore(app); }
  const d = (...p) => FS.doc(db, ...p), c = (...p) => FS.collection(db, ...p);
  const datos = s => ({ id: s.id, ...s.data({ serverTimestamps: "estimate" }) });
  const snapDoc = (ref, cb) => FS.onSnapshot(ref, s => cb(s.exists() ? datos(s) : null), errorDatos);
  const snapCol = (q, cb) => FS.onSnapshot(q, s => cb(s.docs.map(datos)), errorDatos);
  const ahora = FS.serverTimestamp;
  return {
    demo: false,
    onAuth: cb => FA.onAuthStateChanged(auth, u => cb(u ? { uid: u.uid, email: (u.email || "").toLowerCase() } : null)),
    entrar: (e, p) => FA.signInWithEmailAndPassword(auth, e, p),
    registrar: (e, p) => FA.createUserWithEmailAndPassword(auth, e, p),
    // El enlace del correo pasa por Firebase y después abre la página de STIER (cuenta.html) para poner la contraseña nueva
    olvide: e => FA.sendPasswordResetEmail(auth, e, { url: location.origin + "/cuenta.html", handleCodeInApp: true }),
    salir: () => FA.signOut(auth),
    onCoach: cb => snapDoc(d("config", "coach"), cb),
    guardarCoach: data => FS.setDoc(d("config", "coach"), data, { merge: true }),
    onClientes: cb => snapCol(c("clientes"), cb),
    onCliente: (uid, cb) => snapDoc(d("clientes", uid), cb),
    crearCliente: (uid, data) => FS.setDoc(d("clientes", uid), { ...data, creado: ahora() }),
    guardarCliente: (uid, data) => FS.updateDoc(d("clientes", uid), data),
    borrarCliente: uid => FS.deleteDoc(d("clientes", uid)),
    onInvitaciones: cb => snapCol(c("invitaciones"), cb),
    getInvitacion: async e => { const s = await FS.getDoc(d("invitaciones", e)); return s.exists() ? s.data() : null; },
    invitar: (e, nombre) => FS.setDoc(d("invitaciones", e), { nombre, creado: ahora() }),
    quitarInvitacion: e => FS.deleteDoc(d("invitaciones", e)),
    onPlan: (uid, cb) => snapDoc(d("planes", uid), cb),
    getPlan: async uid => { const s = await FS.getDoc(d("planes", uid)); return s.exists() ? s.data() : null; },
    guardarPlan: (uid, plan) => FS.setDoc(d("planes", uid), { ...plan, actualizado: ahora() }),
    onSesiones: (uid, cb) => snapCol(FS.query(c("clientes", uid, "sesiones"), FS.orderBy("fecha", "desc"), FS.limit(80)), cb),
    guardarSesion: (uid, data) => FS.addDoc(c("clientes", uid, "sesiones"), { ...data, creado: ahora() }),
    onCheckins: (uid, cb) => snapCol(FS.query(c("clientes", uid, "checkins"), FS.orderBy("fecha", "desc"), FS.limit(52)), cb),
    guardarCheckin: (uid, data) => FS.addDoc(c("clientes", uid, "checkins"), { ...data, creado: ahora() }),
    borrarCheckin: (uid, cid) => FS.deleteDoc(d("clientes", uid, "checkins", cid)),
    guardarSuscripcion: (id, x) => FS.setDoc(d("suscripciones", id), { ...x, creada: ahora() }),
    borrarSuscripcion: id => FS.deleteDoc(d("suscripciones", id)),
    borrarSesion: (uid, sid) => FS.deleteDoc(d("clientes", uid, "sesiones", sid)),
    // Papelera de entrenos (24 h), compartida entre teléfonos
    onPapelera: (uid, cb) => snapCol(FS.query(c("clientes", uid, "papelera"), FS.orderBy("borrado", "desc"), FS.limit(30)), cb),
    aPapelera: (uid, x) => FS.addDoc(c("clientes", uid, "papelera"), { ...x, borrado: ahora(), expira: FS.Timestamp.fromMillis(Date.now() + 24 * 3600 * 1000) }),
    quitarPapelera: (uid, pid) => FS.deleteDoc(d("clientes", uid, "papelera", pid)),
    // Explorar: videos, lecturas y notas del coach para todos los que tienen cuenta (clientes o no)
    onPublicaciones: cb => snapCol(FS.query(c("publicaciones"), FS.orderBy("creado", "desc"), FS.limit(60)), cb),
    guardarPublicacion: (id, x) => id ? FS.updateDoc(d("publicaciones", id), { ...x, editado: ahora() }) : FS.addDoc(c("publicaciones"), { ...x, creado: ahora() }),
    borrarPublicacion: id => FS.deleteDoc(d("publicaciones", id)),
    onChats: cb => snapCol(c("chats"), cb),
    onChat: (uid, cb) => snapDoc(d("chats", uid), cb),
    onMensajes: (uid, cb) => snapCol(FS.query(c("chats", uid, "mensajes"), FS.orderBy("creado", "desc"), FS.limit(150)), l => cb(l.reverse())),
    enviar: async (uid, de, msg, nombre) => {
      await FS.addDoc(c("chats", uid, "mensajes"), { de, ...msg, creado: ahora() });
      await FS.setDoc(d("chats", uid), { ultimo: resumenMsg(msg), ultimoDe: de, actualizado: ahora(), nombre: nombre || "",
        [de === "coach" ? "sinLeerCliente" : "sinLeerCoach"]: FS.increment(1) }, { merge: true });
    },
    leido: (uid, quien) => FS.setDoc(d("chats", uid), { [quien === "coach" ? "sinLeerCoach" : "sinLeerCliente"]: 0 }, { merge: true }),
    borrarMensaje: (uid, mid) => FS.deleteDoc(d("chats", uid, "mensajes", mid))
  };
}

function crearDemo(rol) {
  const S = datosDemo();
  const subs = new Set();
  const emit = () => queueMicrotask(() => subs.forEach(f => f()));
  const sub = f => { subs.add(f); f(); return () => subs.delete(f); };
  const cl = o => o == null ? null : structuredClone(o);
  let me = rol === "cliente" ? { uid: "c1", email: "carlos@demo.com" } : rol === "registro" ? null : { uid: "coach", email: COACH_EMAIL };
  let alAuth = () => {};
  let n = 1000; const nid = () => "d" + (n++);
  const api = {
    demo: true, rol,
    onAuth: cb => { alAuth = cb; setTimeout(() => cb(me), 200); return () => {}; },
    entrar: async () => {}, olvide: async () => {},
    registrar: async e => { await new Promise(r => setTimeout(r, 300)); me = { uid: "nuevo", email: e }; alAuth(me); },
    salir: async () => { location.search = rol === "cliente" ? "?demo" : "?demo=cliente"; },
    onCoach: cb => sub(() => cb(cl(S.coach))),
    guardarCoach: async x => { Object.assign(S.coach, x); emit(); },
    onClientes: cb => sub(() => cb(Object.entries(S.clientes).map(([id, c]) => ({ id, ...cl(c) })))),
    onCliente: (uid, cb) => sub(() => cb(S.clientes[uid] ? { id: uid, ...cl(S.clientes[uid]) } : null)),
    crearCliente: async (uid, x) => { S.clientes[uid] = { ...x, creado: new Date() }; emit(); },
    guardarCliente: async (uid, x) => { Object.assign(S.clientes[uid], cl(x)); emit(); },
    borrarCliente: async uid => { delete S.clientes[uid]; emit(); },
    onInvitaciones: cb => sub(() => cb(Object.entries(S.invit).map(([id, v]) => ({ id, ...cl(v) })))),
    getInvitacion: async e => S.invit[e] || null,
    invitar: async (e, nombre) => { S.invit[e] = { nombre, creado: new Date() }; emit(); },
    quitarInvitacion: async e => { delete S.invit[e]; emit(); },
    onPlan: (uid, cb) => sub(() => cb(cl(S.planes[uid] || null))),
    getPlan: async uid => cl(S.planes[uid] || null),
    guardarPlan: async (uid, p) => { S.planes[uid] = { ...cl(p), actualizado: new Date() }; emit(); },
    onSesiones: (uid, cb) => sub(() => cb(cl((S.sesiones[uid] || []).slice().sort((a, b) => b.fecha.localeCompare(a.fecha))))),
    guardarSesion: async (uid, x) => { (S.sesiones[uid] ||= []).push({ id: nid(), ...cl(x), creado: new Date() }); emit(); },
    onCheckins: (uid, cb) => sub(() => cb(cl((S.checkins[uid] || []).slice().sort((a, b) => b.fecha.localeCompare(a.fecha))))),
    guardarCheckin: async (uid, x) => { (S.checkins[uid] ||= []).push({ id: nid(), ...cl(x), creado: new Date() }); emit(); },
    borrarCheckin: async (uid, cid) => { S.checkins[uid] = (S.checkins[uid] || []).filter(x => x.id !== cid); emit(); },
    borrarSesion: async (uid, sid) => { S.sesiones[uid] = (S.sesiones[uid] || []).filter(s => s.id !== sid); emit(); },
    onPapelera: (uid, cb) => sub(() => cb(cl((S.pap[uid] || []).slice().sort((a, b) => b.borrado - a.borrado)))),
    aPapelera: async (uid, x) => { const id = nid(); (S.pap[uid] ||= []).push({ id, ...cl(x), borrado: new Date(), expira: new Date(Date.now() + 24 * 3600 * 1000) }); emit(); return { id }; },
    quitarPapelera: async (uid, pid) => { S.pap[uid] = (S.pap[uid] || []).filter(p => p.id !== pid); emit(); },
    onPublicaciones: cb => sub(() => cb(cl(S.pubs.slice().sort((a, b) => b.creado - a.creado)))),
    guardarPublicacion: async (id, x) => { if (id) Object.assign(S.pubs.find(p => p.id === id) || {}, cl(x), { editado: new Date() }); else S.pubs.push({ id: nid(), ...cl(x), creado: new Date() }); emit(); },
    borrarPublicacion: async id => { S.pubs = S.pubs.filter(p => p.id !== id); emit(); },
    onChats: cb => sub(() => cb(Object.entries(S.chats).map(([id, c]) => ({ id, ...cl(c) })))),
    onChat: (uid, cb) => sub(() => cb(S.chats[uid] ? { id: uid, ...cl(S.chats[uid]) } : null)),
    onMensajes: (uid, cb) => sub(() => cb(cl((S.msgs[uid] || []).slice().sort((a, b) => a.creado - b.creado)))),
    enviar: async (uid, de, m, nombre) => {
      (S.msgs[uid] ||= []).push({ id: nid(), de, ...cl(m), creado: new Date() });
      const c = (S.chats[uid] ||= { sinLeerCoach: 0, sinLeerCliente: 0 });
      Object.assign(c, { ultimo: resumenMsg(m), ultimoDe: de, actualizado: new Date(), nombre: nombre || c.nombre || "" });
      const k = de === "coach" ? "sinLeerCliente" : "sinLeerCoach"; c[k] = (c[k] || 0) + 1;
      emit();
      // En la prueba, el coach contesta solo para ver cómo se siente el chat
      if (rol === "cliente" && de === "cliente") setTimeout(() => api.enviar(uid, "coach", { texto: "¡Recibido! Lo reviso y te digo 💪" }, nombre), 1600);
    },
    leido: async (uid, quien) => { const c = S.chats[uid]; const k = quien === "coach" ? "sinLeerCoach" : "sinLeerCliente"; if (c && c[k]) { c[k] = 0; emit(); } },
    borrarMensaje: async (uid, mid) => { S.msgs[uid] = (S.msgs[uid] || []).filter(m => m.id !== mid); emit(); }
  };
  return api;
}

const ej = (n, s, r, d = "90s") => ({ n, s, r, d, nota: "", video: "" });
const PLANTILLAS = {
  "Push / Pull / Legs": { nombre: "Push / Pull / Legs", dias: [
    { titulo: "Push", semana: [1, 4], ejercicios: [ej("Press de banca", 3, "6-8", "2-3 min"), ej("Press inclinado con mancuernas", 3, "8-10", "2 min"), ej("Press de hombro en máquina", 2, "8-12"), ej("Elevaciones laterales", 3, "12-15", "60s"), ej("Extensión de tríceps en polea", 2, "10-12", "60s")] },
    { titulo: "Pull", semana: [2, 5], ejercicios: [ej("Jalón al pecho", 3, "6-8", "2 min"), ej("Remo sentado en máquina", 3, "8-10", "2 min"), ej("Remo unilateral en polea", 2, "8-12"), ej("Face pull", 2, "12-15", "60s"), ej("Curl de bíceps", 3, "10-12", "60s")] },
    { titulo: "Legs", semana: [3, 6], ejercicios: [ej("Sentadilla en Smith", 3, "6-8", "2-3 min"), ej("Peso muerto rumano", 3, "8-10", "2 min"), ej("Prensa", 2, "10-12", "2 min"), ej("Curl femoral", 2, "10-15"), ej("Pantorrillas", 3, "12-15", "60s")] }] },
  "Full body (3 días)": { nombre: "Full body", dias: [
    { titulo: "Full body A", semana: [1], ejercicios: [ej("Sentadilla en Smith", 3, "6-8", "2-3 min"), ej("Press de banca", 3, "6-8", "2 min"), ej("Jalón al pecho", 3, "8-10", "2 min"), ej("Elevaciones laterales", 2, "12-15", "60s")] },
    { titulo: "Full body B", semana: [3], ejercicios: [ej("Peso muerto rumano", 3, "8-10", "2 min"), ej("Press inclinado con mancuernas", 3, "8-10", "2 min"), ej("Remo sentado en máquina", 3, "8-10", "2 min"), ej("Curl de bíceps", 2, "10-12", "60s")] },
    { titulo: "Full body C", semana: [5], ejercicios: [ej("Prensa", 3, "8-12", "2 min"), ej("Press de hombro en máquina", 3, "8-10", "2 min"), ej("Remo en T", 3, "6-8", "2 min"), ej("Extensión de tríceps en polea", 2, "10-12", "60s")] }] },
  "Bro split (5 días)": { nombre: "Bro split", dias: [
    { titulo: "Pecho", semana: [1], ejercicios: [ej("Press de banca", 3, "6-8", "2-3 min"), ej("Press inclinado con mancuernas", 3, "8-10", "2 min"), ej("Aperturas en máquina", 2, "10-12")] },
    { titulo: "Espalda", semana: [2], ejercicios: [ej("Jalón al pecho", 2, "6-8", "2 min"), ej("Remo sentado en máquina", 2, "6-8", "2 min"), ej("Remo unilateral en polea", 2, "6-8"), ej("Remo en T", 2, "6-8", "2 min")] },
    { titulo: "Pierna", semana: [3], ejercicios: [ej("Sentadilla en Smith", 3, "6-8", "2-3 min"), ej("Prensa", 3, "8-12", "2 min"), ej("Curl femoral", 3, "10-12"), ej("Extensión de cuádriceps", 2, "12-15")] },
    { titulo: "Hombro", semana: [4], ejercicios: [ej("Press de hombro en máquina", 3, "6-10", "2 min"), ej("Elevaciones laterales", 4, "12-15", "60s"), ej("Face pull", 3, "12-15", "60s")] },
    { titulo: "Brazos", semana: [5], ejercicios: [ej("Curl de bíceps", 3, "8-12", "60s"), ej("Curl martillo", 2, "10-12", "60s"), ej("Extensión de tríceps en polea", 3, "10-12", "60s"), ej("Fondos en máquina", 2, "8-12")] }] },
  "Espalda STIER (2 × 6-8)": { nombre: "Fuerza e hipertrofia", dias: [
    { titulo: "Espalda", ejercicios: [
      { n: "Jalón al pecho", s: 2, r: "6-8", d: "2 min", nota: "Pecho arriba, lleva los codos a los bolsillos", video: "" },
      { n: "Remo sentado en máquina", s: 2, r: "6-8", d: "2 min", nota: "", video: "" },
      { n: "Remo unilateral en polea", s: 2, r: "6-8", d: "90s", nota: "Estira bien arriba", video: "" },
      { n: "Remo en máquina", s: 2, r: "6-8", d: "90s", nota: "", video: "" },
      { n: "Remo en T", s: 2, r: "6-8", d: "2 min", nota: "", video: "" }] }] },
  "Torso / Pierna (4 días)": { nombre: "Torso / Pierna", dias: [
    { titulo: "Torso A", ejercicios: [{ n: "Press inclinado con mancuernas", s: 3, r: "6-10", d: "2 min", nota: "", video: "" }, { n: "Jalón al pecho", s: 3, r: "8-10", d: "2 min", nota: "", video: "" },
      { n: "Press de hombro en máquina", s: 2, r: "8-12", d: "90s", nota: "", video: "" }, { n: "Remo sentado en máquina", s: 2, r: "8-12", d: "90s", nota: "", video: "" }] },
    { titulo: "Pierna A", ejercicios: [{ n: "Sentadilla en Smith", s: 3, r: "6-10", d: "2-3 min", nota: "", video: "" }, { n: "Peso muerto rumano", s: 3, r: "8-10", d: "2 min", nota: "", video: "" },
      { n: "Extensión de cuádriceps", s: 2, r: "10-15", d: "90s", nota: "", video: "" }, { n: "Curl femoral", s: 2, r: "10-15", d: "90s", nota: "", video: "" }] },
    { titulo: "Torso B", ejercicios: [{ n: "Press de pecho en máquina", s: 3, r: "8-10", d: "2 min", nota: "", video: "" }, { n: "Remo en T", s: 3, r: "6-8", d: "2 min", nota: "", video: "" },
      { n: "Elevaciones laterales", s: 3, r: "12-15", d: "60s", nota: "", video: "" }, { n: "Curl de bíceps", s: 2, r: "10-12", d: "60s", nota: "", video: "" }] },
    { titulo: "Pierna B", ejercicios: [{ n: "Prensa", s: 3, r: "8-12", d: "2 min", nota: "", video: "" }, { n: "Hip thrust", s: 3, r: "8-10", d: "2 min", nota: "", video: "" },
      { n: "Zancadas", s: 2, r: "10 c/pierna", d: "90s", nota: "", video: "" }, { n: "Pantorrillas", s: 3, r: "12-15", d: "60s", nota: "", video: "" }] }] }
};

function datosDemo() {
  const hace = (dias, h = 18) => { const d = new Date(); d.setDate(d.getDate() - dias); d.setHours(h, 10, 0, 0); return d; };
  const plan = structuredClone(PLANTILLAS["Torso / Pierna (4 días)"]);
  const sesiones = [];
  let sid = 1;
  for (let w = 3; w >= 0; w--) {
    [0, 1, 3, 4].forEach((o, i) => {
      const dias = w * 7 + (6 - o) - (new Date().getDay() === 0 ? 0 : 0);
      if (dias < 1) return;
      const dia = plan.dias[i];
      sesiones.push({ id: "s" + sid++, fecha: key(hace(dias)), dia: i, titulo: dia.titulo, duracion: 55 + i * 3, nota: i === 0 && w === 0 ? "Me sentí fuerte hoy 🔥" : "",
        series: dia.ejercicios.map((e, j) => ({ n: e.n, s: Array.from({ length: e.s }, (_, k) => ({ p: 60 + j * 15 + (3 - w) * 5, r: 8 - k, ok: true })) })) });
    });
  }
  return {
    coach: { nombre: "Jeriel", bio: "Coach de STIER Fitness 🇵🇷 · Entreno de fuerza e hipertrofia. Te escribo todos los lunes para revisar tu semana.", foto: null },
    clientes: {
      c1: { email: "carlos@demo.com", nombre: "Carlos Rivera", estado: "activo", objetivo: "Ganar músculo", nivel: "Intermedio", edad: 24, peso: 172, altura: "5'10\"",
        diasSemana: 4, lesiones: "Molestia leve en hombro derecho", bio: "Estudiante de la UPR. Quiero subir 10 lb limpio para el verano.", plan: plan.nombre, creado: hace(40), ultimaActividad: hace(1), conChat: true, conCheckins: true },
      c2: { email: "andrea@demo.com", nombre: "Andrea López", estado: "activo", objetivo: "Perder grasa", nivel: "Principiante", edad: 29, peso: 150, altura: "5'4\"",
        diasSemana: 3, lesiones: "", bio: "Primera vez con coach 💪", creado: hace(6) },
      c3: { email: "luis@demo.com", nombre: "Luis Ortiz", estado: "pendiente", objetivo: "Fuerza", nivel: "Avanzado", edad: 31, peso: 195, altura: "6'0\"", diasSemana: 5, lesiones: "", bio: "", creado: hace(0, 9) }
    },
    pap: {},
    invit: { "maria@demo.com": { nombre: "María", creado: hace(1) } },
    pubs: [
      { id: "p1", tipo: "video", titulo: "Cómo hacer el jalón al pecho bien", texto: "Los 3 errores que más veo en el gym y cómo arreglarlos. Pecho arriba, codos a los bolsillos 👇", url: "https://www.youtube.com/watch?v=CAwf7n6Luuc", fijada: true, creado: hace(2, 12) },
      { id: "p2", tipo: "lectura", titulo: "¿Cuántas series por semana para crecer?", texto: "Resumen del estudio: entre 10 y 20 series semanales por músculo es donde la mayoría crece mejor. Más no siempre es mejor: la calidad de cada serie importa.", url: "https://pubmed.ncbi.nlm.nih.gov/27433992/", creado: hace(4, 9) },
      { id: "p3", tipo: "nota", titulo: "Tip de la semana", texto: "Duerme 7-9 horas. Sin descanso no hay progreso, por más perfecto que sea tu plan 😴💪", creado: hace(6, 19) }
    ],
    planes: { c1: plan },
    sesiones: { c1: sesiones },
    checkins: { c1: [{ id: "k1", fecha: key(hace(14)), peso: 170, animo: 4, nota: "Buena semana, comí bien.", fotos: [], creado: hace(14) },
                     { id: "k2", fecha: key(hace(7)), peso: 171.5, animo: 5, nota: "Me siento más fuerte 💪", fotos: [], creado: hace(7) }] },
    chats: {
      c1: { nombre: "Carlos Rivera", ultimo: "Perfecto, súbele 5 lb al jalón la próxima 👌", ultimoDe: "coach", actualizado: hace(1, 20), sinLeerCoach: 0, sinLeerCliente: 1 },
      c2: { nombre: "Andrea López", ultimo: "Coach, ¿puedo cambiar la prensa por sentadilla?", ultimoDe: "cliente", actualizado: hace(0, 8), sinLeerCoach: 2, sinLeerCliente: 0 }
    },
    msgs: {
      c1: [{ id: "m1", de: "cliente", texto: "Terminé torso A. El jalón se sintió liviano", creado: hace(1, 19) },
           { id: "m2", de: "coach", texto: "Perfecto, súbele 5 lb al jalón la próxima 👌", creado: hace(1, 20) }],
      c2: [{ id: "m3", de: "coach", texto: "¡Bienvenida Andrea! Ya tienes tu cuenta lista. Esta semana te monto el plan.", creado: hace(2, 10) },
           { id: "m4", de: "cliente", texto: "¡Gracias! 🙌", creado: hace(2, 11) },
           { id: "m5", de: "cliente", texto: "Coach, ¿puedo cambiar la prensa por sentadilla?", creado: hace(0, 8) }]
    }
  };
}

/* =====================================================================
   Estado
   ===================================================================== */
let api = null;
const st = {
  me: null, coach: false,
  perfilCoach: null, clientes: [], chats: [], invit: [],      // coach
  yo: null, plan: null, sesiones: [], chat: null,              // cliente
  tab: "", pila: [], filtro: "",
  mensajes: [], chatUid: null, unsubChat: [],
  ver: { uid: null, plan: null, sesiones: [], checkins: [], cargado: false }, unsubVer: [], checkins: [],
  edit: null, diaSel: null, archivoPara: null, pubs: [], filtroPub: "todo", pap: []
};
let unsubBase = [];
const limpiar = l => { l.forEach(f => { try { f(); } catch {} }); l.length = 0; };
let avisoError = 0;
function errorDatos(e) {
  console.error(e);
  if (Date.now() - avisoError > 8000) { avisoError = Date.now(); toast(e?.code === "permission-denied" ? "No tienes permiso para ver esto." : "Problema de conexión. Reintentando…"); }
}
const msgError = e => ({
  "auth/invalid-credential": "Correo o contraseña incorrectos.", "auth/wrong-password": "Contraseña incorrecta.", "auth/user-not-found": "No hay cuenta con ese correo.",
  "auth/email-already-in-use": "Ya hay una cuenta con ese correo. Entra en vez de crearla.", "auth/weak-password": "La contraseña debe tener al menos 6 caracteres.",
  "auth/invalid-email": "Ese correo no es válido.", "auth/too-many-requests": "Demasiados intentos. Espera un momento.", "auth/network-request-failed": "Sin conexión a internet.",
  "permission-denied": "No tienes permiso para hacer eso.",
  "auth/configuration-not-found": "Las cuentas todavía no están activadas. Avísale a tu coach.", "auth/operation-not-allowed": "Las cuentas todavía no están activadas. Avísale a tu coach."
}[e?.code] || e?.message || "Algo salió mal.");

/* ---------- Pantallas ---------- */
function mostrar(id) { for (const s of ["cargando", "login", "onboard", "app"]) $(s).hidden = s !== id; }
function toast(t, ms = 2600, accion = null) {
  t = String(t).replace(/\s*\p{Extended_Pictographic}\uFE0F?/gu, "").trim();
  const el = $("toast"); el.textContent = t; el.hidden = false; el.classList.toggle("con-accion", !!accion);
  if (accion) { const b = document.createElement("button"); b.textContent = accion.txt; b.onclick = () => { el.hidden = true; clearTimeout(toast.t); accion.fn(); }; el.appendChild(b); }
  clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, ms);
}

function abrirHoja(html) {
  $("hoja").onclick = null; $("hoja").innerHTML = html; $("hoja").hidden = false; $("hoja-fondo").hidden = false;
  const f = $("hoja").querySelector("input,textarea"); if (f && !matchMedia("(pointer:coarse)").matches) setTimeout(() => f.focus(), 60);
  return $("hoja");
}
function cerrarHoja() { $("hoja").classList.remove("hoja-resumen"); $("hoja").hidden = true; $("hoja-fondo").hidden = true; $("hoja").innerHTML = ""; }
$("hoja-fondo").onclick = cerrarHoja;
$("hoja").addEventListener("click", ev => { if (ev.target.closest("[data-cerrar]")) cerrarHoja(); });
function confirmar(texto, boton = "Sí", peligro = false) {
  return new Promise(res => {
    const h = abrirHoja(`<h2>${esc(texto)}</h2><div class="fila-btn"><button class="btn sec" data-r="0">Cancelar</button><button class="btn ${peligro ? "peligro" : ""}" data-r="1">${esc(boton)}</button></div>`);
    h.onclick = ev => { const b = ev.target.closest("[data-r]"); if (!b) return; h.onclick = null; cerrarHoja(); res(b.dataset.r === "1"); };
  });
}
async function intentar(fn, ok) { try { await fn(); if (ok) toast(ok); return true; } catch (e) { console.error(e); toast(msgError(e)); return false; } }

/* ---------- Arranque ---------- */
async function iniciar() {
  mostrar("cargando"); $("carga-retry").hidden = true;
  try {
    if (DEMO) api = crearDemo(["cliente", "registro"].includes(QS.get("demo")) ? QS.get("demo") : "coach");
    else if (SIN_CONFIG) {
      $("carga-msg").innerHTML = `Falta conectar Firebase (config.js).<br>Mientras tanto, mira la <a href="?demo">vista de prueba</a>.`;
      document.querySelector(".spin").hidden = true; return;
    } else api = await crearFirebase();
    api.onAuth(alEntrar);
  } catch (e) {
    console.error(e); $("carga-msg").textContent = "No se pudo abrir: " + msgError(e);
    $("carga-retry").hidden = false;
  }
}
$("carga-retry").onclick = iniciar;
if (DEMO) window.stierDemo = { st, api: () => api, render };   // solo en la prueba: para revisar pantallas

// El coach puede usar la app como cliente (su propia rutina, check-ins…) y volver cuando quiera
const MODO_KEY = "stier-modo-cliente";
const modoCliente = () => { try { return localStorage.getItem(MODO_KEY) === "1"; } catch { return false; } };
function cambiarModo(cliente) {
  try { cliente ? localStorage.setItem(MODO_KEY, "1") : localStorage.removeItem(MODO_KEY); } catch {}
  st.tab = ""; alEntrar(st.me); window.scrollTo(0, 0);
  toast(cliente ? "Modo cliente: así te ven tus clientes 👀" : "De vuelta en modo coach");
}
function alEntrar(u) {
  limpiar(unsubBase); limpiar(st.unsubChat); limpiar(st.unsubVer);
  Object.assign(st, { me: u, coach: false, clientes: [], chats: [], invit: [], yo: null, plan: null, sesiones: [], chat: null, pila: [], mensajes: [], chatUid: null,
    ver: { uid: null, plan: null, sesiones: [], checkins: [], pap: [], cargado: false }, edit: null, diaSel: null, checkins: [], pap: [] });
  if (!u) { mostrar("login"); return; }
  st.esCoach = u.email === COACH_EMAIL;
  st.coach = st.esCoach && !modoCliente();
  const tag = $("demo-tag");
  tag.textContent = st.esCoach && !st.coach ? "MODO CLIENTE" : "PRUEBA";
  tag.hidden = !(DEMO || (st.esCoach && !st.coach));
  tag.onclick = st.esCoach && !st.coach ? () => cambiarModo(false) : null;
  unsubBase.push(api.onCoach(p => { st.perfilCoach = p || { nombre: "Coach STIER" }; cambio("coach"); }));
  unsubBase.push(api.onPublicaciones(l => { st.pubs = l; cambio("pubs"); }));
  if (st.coach) {
    st.tab = "clientes";
    unsubBase.push(api.onClientes(l => { st.miPerfil = l.find(c => c.id === u.uid) || null; st.clientes = l.map(c => c.id === u.uid ? { ...c, soyYo: true } : c); cambio("clientes");
      for (const c of l) if (c.premium == null && c.estado !== "rechazado") api.guardarCliente(c.id, { premium: conChat(c) || conCk(c) }).catch(() => {}); }));
    unsubBase.push(api.onChats(l => { st.chats = l; cambio("chats"); }));
    unsubBase.push(api.onInvitaciones(l => { st.invit = l; cambio("invit"); }));
    mostrar("app");
    if (IR?.ir === "chat" && IR.uid) { st.tab = "chats"; st.pila = [{ v: "chat", uid: IR.uid }]; } else if (IR?.ir === "clientes") st.tab = "clientes"; else if (IR?.ir === "explorar") st.tab = "explorar";
    IR = null; render();
  } else {
    st.tab = "perfil";
    let primera = true;
    unsubBase.push(api.onCliente(u.uid, c => {
      const antes = st.yo?.estado; st.yo = c;
      if (!c) {
        if (st.esCoach) {   // primera vez en modo cliente: su perfil se crea solo
          const p = st.perfilCoach || {};
          api.crearCliente(u.uid, { nombre: p.nombre || "Coach STIER", email: u.email, estado: "activo", objetivo: "Fuerza", nivel: "Avanzado", diasSemana: 4 }).catch(e => toast(msgError(e)));
          return;
        }
        mostrarOnboard(); return;
      }
      if (primera) {
        primera = false;
        unsubBase.push(api.onPlan(u.uid, p => { st.plan = p; cambio("plan"); }));
        unsubBase.push(api.onSesiones(u.uid, l => { st.sesiones = l; cambio("sesiones"); }));
        unsubBase.push(api.onCheckins(u.uid, l => { st.checkins = l; cambio("checkins"); }));
        unsubBase.push(api.onPapelera(u.uid, l => { st.pap = l; cambio("pap"); }));
        migrarPapeleraLocal();
        if (IR?.ir === "chat" && conChat(st.yo)) st.tab = "chat"; else if (IR?.ir === "rutina") st.tab = "entreno"; else if (IR?.ir === "explorar") st.tab = "explorar";
        IR = null;
        unsubBase.push(api.onChat(u.uid, ch => { st.chat = ch; cambio("chat"); }));
      }
      mostrar("app");
      if (antes !== c.estado) { st.pila = []; render(); } else cambio("yo");
    }));
  }
}

/* ---------- Entrada ---------- */
$("l-modo").onclick = () => mostrarRegistro(true);
$("l-ojo").onclick = () => { const p = $("l-pass"); p.type = p.type === "password" ? "text" : "password"; };
$("loginFrm").onsubmit = async ev => {
  ev.preventDefault();
  const e = $("l-email").value.trim().toLowerCase(), p = $("l-pass").value;
  $("l-err").textContent = ""; $("l-entrar").disabled = true;
  try { await api.entrar(e, p); }
  catch (er) { $("l-err").textContent = msgError(er); }
  finally { $("l-entrar").disabled = false; }
};
$("l-olvide").onclick = () => {
  const h = abrirHoja(`<h2>Recuperar contraseña</h2>
    <p class="suave" style="margin-top:-6px">Escribe el correo de tu cuenta y te enviamos un enlace para crear una contraseña nueva.</p>
    <form class="frm" id="rec-frm" style="max-width:none">
      <label>Correo<input name="email" type="email" autocomplete="email" required value="${esc($("l-email").value.trim())}"></label>
      <p class="err" id="rec-err"></p>
      <div class="fila-btn"><button type="button" class="btn sec" data-cerrar>Cancelar</button><button class="btn">Enviar enlace</button></div>
    </form>`);
  h.querySelector("#rec-frm").onsubmit = async ev => {
    ev.preventDefault();
    const e = String(new FormData(ev.target).get("email") || "").trim().toLowerCase(), btn = ev.target.querySelector(".btn:not(.sec)");
    btn.disabled = true;
    try {
      await api.olvide(e);
      h.innerHTML = `<h2>Revisa tu correo</h2>
        <p>Si hay una cuenta con <b>${esc(e)}</b>, te llegó un enlace para crear una contraseña nueva.</p>
        <p class="suave">Si no lo ves en unos minutos, busca en <b>Spam</b> o <b>Promociones</b>. Después vuelve aquí y entra con tu contraseña nueva.</p>
        <button class="btn ancho" data-cerrar style="margin-top:8px">Entendido</button>`;
      $("l-email").value = e;
    } catch (er) {
      h.querySelector("#rec-err").textContent = er?.code === "auth/user-not-found" ? "No hay ninguna cuenta con ese correo." : msgError(er);
      btn.disabled = false;
    }
  };
};

/* ---------- Formulario de perfil (registro por pasos y editar perfil) ---------- */
const OPC = {
  sexo: ["Hombre", "Mujer", "Prefiero no decir"],
  experiencia: ["Nunca he entrenado", "Menos de 6 meses", "6 meses a 1 año", "1 a 3 años", "Más de 3 años"],
  tiempoSesion: ["30 min", "45 min", "1 hora", "Más de 1 hora"],
  lugar: ["Planet Fitness", "Otro gym", "En casa"],
  horario: ["Mañana", "Mediodía", "Tarde", "Noche"],
  comoNosConociste: ["Instagram", "TikTok", "Un amigo", "Otro"]
};
const CAMPOS_TEXTO = { instagram: 40, telefono: 20, meta: 200, lesiones: 300, salud: 300, bio: 400 };
function seccionesPerfil(p = {}) {
  const chips = (g, l, sel = p[g]) => `<div class="chips izq">${l.map(v => `<button type="button" class="chip ${String(sel) === String(v) ? "on" : ""}" data-chip="${g}" data-v="${esc(v)}">${esc(v)}</button>`).join("")}</div>`;
  const campo = (lbl, html, req) => `<div class="campo"><span class="lbl">${lbl}${req ? ' <i class="req">*</i>' : ""}</span>${html}</div>`;
  const [pies, pulg] = (String(p.altura || "").match(/(\d+)'\s*(\d+)?/) || []).slice(1);
  const sel = (n, desde, hasta, v, suf) => `<select name="${n}"><option value="">—</option>${Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i).map(x => `<option ${String(v) === String(x) ? "selected" : ""} value="${x}">${x}${suf}</option>`).join("")}</select>`;
  return [
    { t: "Sobre ti", d: "Para que tu coach te conozca.", h: `
      ${campo("Nombre completo", `<input name="nombre" maxlength="60" autocomplete="name" value="${esc(p.nombre || "")}" placeholder="Ej: Carlos Rivera">`, 1)}
      <div class="g2c">${campo("Edad", `<input name="edad" type="number" inputmode="numeric" min="12" max="90" value="${esc(p.edad ?? "")}" placeholder="años">`, 1)}
        ${campo("Teléfono", `<input name="telefono" type="tel" inputmode="tel" maxlength="20" autocomplete="tel" value="${esc(p.telefono || "")}" placeholder="787…">`)}</div>
      ${campo("Sexo", chips("sexo", OPC.sexo), 1)}
      ${campo("Instagram", `<input name="instagram" maxlength="40" value="${esc(p.instagram || "")}" placeholder="@tuusuario" autocapitalize="off">`)}` },
    { t: "Medidas y metas", d: "Así medimos tu progreso.", h: `
      <div class="g2c">${campo("Peso actual (lb)", `<input name="peso" type="number" inputmode="decimal" min="60" max="600" value="${esc(p.peso ?? "")}">`, 1)}
        ${campo("Peso meta (lb)", `<input name="pesoMeta" type="number" inputmode="decimal" min="60" max="600" value="${esc(p.pesoMeta ?? "")}">`)}</div>
      ${campo("Estatura", `<div class="g2c">${sel("pies", 4, 7, pies, " pies")}${sel("pulg", 0, 11, pulg ?? (pies ? 0 : ""), " pulg")}</div>`, 1)}
      ${campo("Objetivo principal", chips("objetivo", Object.keys(OBJETIVOS)), 1)}
      ${campo("¿Qué quieres lograr exactamente?", `<textarea name="meta" maxlength="200" placeholder="Ej: bajar 15 lb para junio, hacer mi primera dominada…">${esc(p.meta || "")}</textarea>`)}` },
    { t: "Tu entreno", d: "Para armar una rutina que puedas cumplir.", h: `
      ${campo("Nivel", chips("nivel", NIVELES), 1)}
      ${campo("¿Cuánto tiempo llevas entrenando?", chips("experiencia", OPC.experiencia))}
      ${campo("Días que puedes entrenar por semana", chips("diasSemana", [2, 3, 4, 5, 6]), 1)}
      ${campo("Tiempo por sesión", chips("tiempoSesion", OPC.tiempoSesion))}
      ${campo("¿Dónde entrenas?", chips("lugar", OPC.lugar))}
      ${campo("¿A qué hora entrenas usualmente?", chips("horario", OPC.horario))}` },
    { t: "Salud y algo más", d: "Todo esto es opcional, pero ayuda mucho.", h: `
      ${campo("Lesiones o molestias", `<textarea name="lesiones" maxlength="300" placeholder="Ej: molestia en la rodilla izquierda">${esc(p.lesiones || "")}</textarea>`)}
      ${campo("Condiciones médicas o medicamentos", `<textarea name="salud" maxlength="300" placeholder="Ej: asma, presión alta… o nada">${esc(p.salud || "")}</textarea>`)}
      ${campo("¿Cómo conociste a STIER?", chips("comoNosConociste", OPC.comoNosConociste))}
      ${campo("Algo más que tu coach deba saber", `<textarea name="bio" maxlength="400" placeholder="Tu horario, tu trabajo, qué te ha funcionado antes…">${esc(p.bio || "")}</textarea>`)}` }
  ];
}
const camposPerfilHTML = p => seccionesPerfil(p).map(s => `<div class="sec-tit">${s.t}</div>${s.h}`).join("");
function leerPerfil(form) {
  const f = new FormData(form), x = {};
  x.nombre = String(f.get("nombre") || "").trim().replace(/\s+/g, " ").slice(0, 60);
  for (const g of ["objetivo", "nivel", "diasSemana", "sexo", ...Object.keys(OPC).filter(k => k !== "sexo")]) {
    const b = form.querySelector(`[data-chip="${g}"].on`); if (b) x[g] = g === "diasSemana" ? +b.dataset.v : b.dataset.v;
  }
  const edad = num(f.get("edad")), peso = num(f.get("peso")), meta = num(f.get("pesoMeta"));
  if (edad) x.edad = Math.round(edad); if (peso) x.peso = peso; if (meta) x.pesoMeta = meta;
  const pies = f.get("pies"), pulg = f.get("pulg");
  if (pies) x.altura = `${pies}'${pulg || 0}"`;
  for (const [k, max] of Object.entries(CAMPOS_TEXTO)) if (f.has(k)) x[k] = String(f.get(k) || "").trim().slice(0, max);
  if (x.instagram) x.instagram = "@" + x.instagram.replace(/^@+/, "").replace(/\s/g, "");
  return x;
}
// Qué falta en cada paso (los obligatorios llevan *)
function faltaEnPaso(i, x) {
  const req = [[["nombre", "tu nombre"], ["edad", "tu edad"], ["sexo", "tu sexo"]],
    [["peso", "tu peso"], ["altura", "tu estatura"], ["objetivo", "tu objetivo"]],
    [["nivel", "tu nivel"], ["diasSemana", "los días por semana"]], []][i] || [];
  const f = req.find(([k]) => !x[k]);
  if (f) return "Falta " + f[1] + ".";
  if (i === 0 && (x.edad < 12 || x.edad > 90)) return "Revisa tu edad.";
  if (i === 1 && (x.peso < 60 || x.peso > 600)) return "Revisa tu peso.";
  return "";
}
document.addEventListener("click", ev => {   // chips de una sola opción (tocar otra vez la quita)
  const b = ev.target.closest("[data-chip]"); if (!b) return;
  const on = !b.classList.contains("on");
  for (const o of b.parentElement.querySelectorAll(`[data-chip="${b.dataset.chip}"]`)) o.classList.toggle("on", on && o === b);
});

/* Registro: paso 0 = correo y contraseña; pasos 1-4 = perfil. La cuenta se crea al final. */
let perfilPendiente = null;
function mostrarRegistro(conCuenta, previo = {}) {
  mostrar("onboard");
  const secs = seccionesPerfil(previo);
  const pasos = [...(conCuenta ? [{ t: "Crea tu cuenta", d: "Con esto vas a entrar a la app.", h: `
      <div class="campo"><span class="lbl">Correo <i class="req">*</i></span><input name="email" type="email" autocomplete="email" value="${esc(previo.email || $("l-email").value)}"></div>
      <div class="campo"><span class="lbl">Contraseña <i class="req">*</i></span><span class="pass"><input name="pass" type="password" autocomplete="new-password" minlength="6" placeholder="Mínimo 6 caracteres"><button type="button" data-ojo aria-label="Ver contraseña">${ico("ojo", 18)}</button></span></div>
      <div class="campo"><span class="lbl">Repite la contraseña <i class="req">*</i></span><span class="pass"><input name="pass2" type="password" autocomplete="new-password"><button type="button" data-ojo aria-label="Ver contraseña">${ico("ojo", 18)}</button></span></div>` }] : []), ...secs];
  const off = conCuenta ? 1 : 0;
  let paso = 0;
  const f = $("onbFrm");
  f.innerHTML = `<div class="pasos">${pasos.map((_, i) => `<i data-p="${i}"></i>`).join("")}</div>
    ${pasos.map((s, i) => `<fieldset class="paso" data-paso="${i}"><h2>${s.t}</h2><p class="suave">${s.d}</p>${s.h}</fieldset>`).join("")}
    <p class="err" id="onb-err"></p>
    <div class="fila-btn"><button type="button" class="btn sec" id="onb-atras">Atrás</button><button class="btn" id="onb-sig">Siguiente</button></div>
    <button type="button" class="btn-link suave" id="onb-salir">${conCuenta ? "Ya tengo cuenta · Entrar" : "Salir"}</button>`;
  const pintar = () => {
    f.querySelectorAll(".paso").forEach(p => p.hidden = +p.dataset.paso !== paso);
    f.querySelectorAll(".pasos i").forEach(p => p.classList.toggle("on", +p.dataset.p <= paso));
    $("onb-atras").hidden = paso === 0;
    $("onb-sig").textContent = paso === pasos.length - 1 ? (conCuenta ? "Crear cuenta" : "Listo") : "Siguiente";
    $("onb-err").textContent = ""; window.scrollTo(0, 0);
  };
  f.querySelectorAll("[data-ojo]").forEach(b => b.onclick = () => { const i = b.previousElementSibling; i.type = i.type === "password" ? "text" : "password"; });
  $("onb-atras").onclick = () => { paso--; pintar(); };
  $("onb-salir").onclick = () => conCuenta ? mostrar("login") : api.salir();
  f.onsubmit = async ev => {
    ev.preventDefault();
    const fd = new FormData(f), x = leerPerfil(f);
    let err = "";
    if (conCuenta && paso === 0) {
      const e = String(fd.get("email") || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) err = "Escribe un correo válido.";
      else if (String(fd.get("pass")).length < 6) err = "La contraseña debe tener al menos 6 caracteres.";
      else if (fd.get("pass") !== fd.get("pass2")) err = "Las contraseñas no son iguales.";
    } else err = faltaEnPaso(paso - off, x);
    if (err) { $("onb-err").textContent = err; return; }
    if (paso < pasos.length - 1) { paso++; pintar(); return; }
    const btn = $("onb-sig"); btn.disabled = true;
    try {
      if (conCuenta) {
        perfilPendiente = x;   // se guarda apenas Firebase confirme la cuenta (ver alEntrar)
        await api.registrar(String(fd.get("email")).trim().toLowerCase(), String(fd.get("pass")));
      } else await guardarPerfilNuevo(x);
    } catch (er) {
      perfilPendiente = null;
      $("onb-err").textContent = msgError(er);
      if (conCuenta && /auth\/(email|invalid-email|weak)/.test(er?.code || "")) { paso = 0; pintar(); $("onb-err").textContent = msgError(er); }
    } finally { btn.disabled = false; }
  };
  pintar();
}
async function guardarPerfilNuevo(x) {
  let inv = null; try { inv = await api.getInvitacion(st.me.email); } catch {}
  await api.crearCliente(st.me.uid, { ...x, email: st.me.email, estado: inv ? "activo" : "pendiente" });
}
function mostrarOnboard() {
  if (perfilPendiente) {
    const x = perfilPendiente; perfilPendiente = null;
    guardarPerfilNuevo(x).catch(e => { toast(msgError(e)); mostrarRegistro(false, x); });
    return;
  }
  mostrarRegistro(false);
}

/* =====================================================================
   Navegación y vistas
   ===================================================================== */
const vistaActual = () => st.pila.at(-1) || { v: st.tab };
const DEPS = {
  clientes: ["clientes", "chats", "invit"], chats: ["chats", "clientes"], perfilCoach: ["coach", "clientes", "chats"],
  cliente: ["clientes", "ver", "chats"], plan: [], chat: ["coach", "clientes", "chat", "chats"],
  entreno: ["plan", "sesiones", "yo", "checkins", "pap"], perfil: ["yo", "sesiones", "coach", "plan", "chat", "checkins"], historial: ["sesiones", "pap"], checkins: ["checkins", "ver", "yo", "clientes"], espera: ["yo", "coach"], explorar: ["pubs", "coach"]
};
function nombreVista() {
  if (!st.coach && st.yo && st.yo.estado !== "activo") return st.tab === "explorar" && !st.pila.length ? "explorar" : "espera";
  if (!st.coach && st.yo && !conChat(st.yo) && st.tab === "chat" && !st.pila.length) st.tab = "perfil";
  const v = vistaActual().v; return st.coach && v === "perfil" ? "perfilCoach" : v;
}
function cambio(que) {
  if ($("app").hidden) return;
  pintarTabs();
  if (que === "ver" && nombreVista() === "plan" && !st.edit && st.ver.cargado) { render(); return; }
  if ((DEPS[nombreVista()] || []).includes(que)) render();
}
function ir(v) { st.pila.push(v); render(true); }
function atras() { st.pila.pop(); if (!st.pila.some(x => x.v === "plan")) st.edit = null; render(true); }
$("atras").onclick = atras;
function irTab(t) { st.pila = []; st.edit = null; st.tab = t; render(true); }

function sincronizar() {
  const v = vistaActual(), nv = nombreVista();
  const chatUid = nv === "chat" ? (st.coach ? v.uid : st.me.uid) : null;
  if (chatUid !== st.chatUid) {
    limpiar(st.unsubChat); st.mensajes = []; st.chatUid = chatUid; chatPintado = null;
    if (chatUid) st.unsubChat.push(api.onMensajes(chatUid, l => { st.mensajes = l; pintarMsgs(); leer(); }));
  }
  const verUid = st.coach && ["cliente", "plan", "checkins"].includes(v.v) ? v.uid : null;
  if (verUid !== st.ver.uid) {
    limpiar(st.unsubVer); st.ver = { uid: verUid, plan: null, sesiones: [], checkins: [], pap: [], cargado: false };
    if (verUid) {
      let a = false, b = false;
      st.unsubVer.push(api.onPlan(verUid, p => { st.ver.plan = p; a = true; st.ver.cargado = a && b; cambio("ver"); }));
      st.unsubVer.push(api.onSesiones(verUid, l => { st.ver.sesiones = l; b = true; st.ver.cargado = a && b; cambio("ver"); }));
      st.unsubVer.push(api.onCheckins(verUid, l => { st.ver.checkins = l; cambio("ver"); }));
      st.unsubVer.push(api.onPapelera(verUid, l => { st.ver.pap = l; cambio("ver"); }));
    }
  }
}

const ICONOS = {"perfil":"<svg viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7\"/></svg>","entreno":"<svg viewBox=\"0 0 24 24\"><path d=\"M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11\"/></svg>","clientes":"<svg viewBox=\"0 0 24 24\"><circle cx=\"9\" cy=\"8\" r=\"3.5\"/><path d=\"M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6\"/><path d=\"M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.1.7 3.5 2.8 3.5 5.7\"/></svg>","chat":"<svg viewBox=\"0 0 24 24\"><path d=\"M20 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z\"/></svg>","explorar":"<svg viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m15.5 8.5-2 5-5 2 2-5z\"/></svg>","inicio":"<svg viewBox=\"0 0 24 24\"><path d=\"M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z\"/></svg>"};
function pintarTabs() {
  const nv = nombreVista();
  const espera = !st.coach && st.yo && st.yo.estado !== "activo";
  $("tabs").hidden = false;
  const nuevas = st.coach ? 0 : pubsNuevas();
  const sinLeer = st.coach ? st.chats.reduce((n, c) => n + (c.sinLeerCoach || 0), 0) : (st.chat?.sinLeerCliente || 0);
  const pend = st.clientes.filter(c => c.estado === "pendiente").length;
  const tabs = st.coach
    ? [["clientes", "🏋️", "Clientes", pend], ["chats", "💬", "Chats", sinLeer], ["explorar", "🧭", "Explorar", 0], ["perfil", "👤", "Perfil", 0]]
    : espera ? [["perfil", "🏠", "Inicio", 0], ["explorar", "🧭", "Explorar", nuevas]]
    : [["perfil", "👤", "Perfil", 0], ["entreno", "🏋️", "Rutina", 0], ["explorar", "🧭", "Explorar", nuevas], ...(conChat(st.yo) ? [["chat", "💬", "Chat", sinLeer]] : [])];
  const activa = st.pila[0]?.v === "chat" && st.coach ? "chats" : st.tab;
  $("tabs").innerHTML = tabs.map(([k, i, n, b]) => `<button data-tab="${k}" class="${activa === k ? "on" : ""}"><i>${ICONOS[k === "chats" ? "chat" : espera && k === "perfil" ? "inicio" : k]}</i>${n}${b ? `<span class="punto">${b > 99 ? "99+" : b}</span>` : ""}</button>`).join("");
}
$("tabs").onclick = ev => { const b = ev.target.closest("[data-tab]"); if (b) irTab(b.dataset.tab); };

let pagTit = null;
function cabecera(titulo, sub = "", av = null) {
  // Pantallas principales: barra con el logo centrado y el título grande debajo. Dentro de un chat o un cliente: barra normal.
  const centrada = !st.pila.length && nombreVista() !== "chat";
  $("app").querySelector(".top").classList.toggle("centrada", centrada);
  pagTit = centrada ? { titulo, sub } : null;
  $("top-titulo").textContent = titulo; $("top-sub").textContent = sub;
  $("top-av").innerHTML = av || "";
  $("atras").hidden = !st.pila.length;
  document.title = titulo ? titulo + " · STIER" : "STIER Fitness";
}

let ultimaVistaClave = "";
function render(navego = false) {
  sincronizar();
  pintarTabs();
  const nv = nombreVista(), v = vistaActual();
  const clave = nv + ":" + (v.uid || "");
  const main = $("vista");
  const scroll = clave === ultimaVistaClave ? window.scrollY : 0;
  main.classList.toggle("chat-main", nv === "chat");
  if (nv !== "chat") chatPintado = null;
  ({ clientes: vClientes, chats: vChats, perfilCoach: vPerfilCoach, cliente: vClienteDet, plan: vPlan, chat: vChat,
     entreno: vEntreno, perfil: vPerfil, historial: vHistorial, espera: vEspera, checkins: vCheckins, explorar: vExplorar })[nv]?.(v);
  if ($("av-btn")) pintarAvisos();
  if (pagTit?.titulo) main.insertAdjacentHTML("afterbegin", `<div class="pag-tit"><h1>${esc(pagTit.titulo)}</h1>${pagTit.sub ? `<small>${esc(pagTit.sub)}</small>` : ""}</div>`);
  if (nv !== "chat") window.scrollTo(0, navego ? 0 : scroll);
  $("descanso").hidden = !descanso || nv !== "entreno";
  pintarCampana();
  const ed = $("top-editar"); ed.hidden = !(nv === "perfil" || nv === "perfilCoach"); ed.dataset.acc = nv === "perfilCoach" ? "editar-coach" : "editar-perfil";
  $("app").querySelector(".top").classList.toggle("con-editar", !ed.hidden);
  ultimaVistaClave = clave;
}

/* ---------- Tarjeta de perfil dinámico (cliente) ---------- */
function tarjetaPerfil(c, sesiones, { editable = false, sinStats = false, extra = "" } = {}) {
  const [c1, c2] = OBJETIVOS[c.objetivo] || ["#3b3bb0", "#7272f2"];
  const e = estadisticas(sesiones, c.diasSemana);
  const desde = aFecha(c.creado);
  const linea = [c.nivel, desde ? "Miembro desde " + MESES[desde.getMonth()] + " " + desde.getFullYear() : ""].filter(Boolean).join(" · ");
  return `<div class="perfil" style="--c1:${c1};--c2:${c2}">
    <div class="portada"></div>
    <div class="cabeza">
      <div class="av-wrap">${avatar(c, "g")}${editable ? `<button class="av-cam" data-acc="foto-perfil" aria-label="Cambiar foto">${ico("cam", 15)}</button>` : ""}</div>
      <h2>${esc(c.nombre)}</h2>
      <div class="linea2">${esc(linea)}</div>
      ${c.objetivo ? `<div class="chips"><span class="chip on">${esc(c.objetivo)}</span>${c.plan ? `<span class="chip">${esc(c.plan)}</span>` : ""}</div>` : ""}
      ${c.bio ? `<p class="bio">${conEnlaces(c.bio)}</p>` : ""}
      ${extra}
    </div>
    ${sinStats ? "" : `<div class="stats">
      <div class="stat"><b>${e.semana}/${e.meta}</b><small>Esta semana</small></div>
      <div class="stat"><b>${e.racha}</b><small>Semanas seguidas</small></div>
      <div class="stat"><b>${e.total}</b><small>Entrenos</small></div>
    </div>`}
  </div>`;
}
function tarjetaSemana(c, sesiones) {
  const e = estadisticas(sesiones, c.diasSemana);
  const falta = Math.max(0, e.meta - e.semana);
  return `<div class="card"><div class="anillo-fila">
    <div class="anillo" style="--p:${e.pct}"><span>${e.pct}%</span></div>
    <div class="txt"><b>${e.semana} de ${e.meta} entrenos esta semana</b>
      <small>${falta ? `Te ${falta === 1 ? "falta 1" : "faltan " + falta} para tu meta` : "¡Meta de la semana cumplida!"}</small></div>
  </div></div>`;
}
/* Stats del cliente (se abren desde el botón 📊 Stats del perfil) */
function abrirStats() {
  const c = st.yo, e = estadisticas(st.sesiones, c.diasSemana);
  const min = st.sesiones.reduce((n, x) => n + (+x.duracion || 0), 0);
  const series = st.sesiones.reduce((n, x) => n + (x.series || []).reduce((m, y) => m + (y.s || []).length, 0), 0);
  const horas = min >= 60 ? Math.round(min / 6) / 10 + " h" : min + " min";
  const h = abrirHoja(`<h2>Stats</h2>
    ${tarjetaSemana(c, st.sesiones)}
    <div class="stats" style="padding:0;grid-template-columns:repeat(2,1fr)">
      <div class="stat"><b>${e.racha}</b><small>Semanas seguidas</small></div>
      <div class="stat"><b>${e.total}</b><small>Entrenos en total</small></div>
      <div class="stat"><b>${series}</b><small>Series en total</small></div>
      <div class="stat"><b>${horas}</b><small>Entrenando</small></div>
    </div>
    <button class="btn-link ancho" data-hist style="margin-top:12px">Ver mis entrenos anteriores ›</button>
    <button class="btn sec ancho" data-cerrar style="margin-top:6px">Cerrar</button>`);
  h.onclick = ev => { if (!ev.target.closest("[data-hist]")) return; h.onclick = null; cerrarHoja(); ir({ v: "historial" }); };
}
function tarjetaDatos(c) {
  const d = [["Edad", c.edad ? c.edad + " años" : ""], ["Sexo", c.sexo], ["Peso", c.peso ? c.peso + " lb" : ""], ["Peso meta", c.pesoMeta ? c.pesoMeta + " lb" : ""],
    ["Estatura", c.altura], ["Días por semana", c.diasSemana], ["Experiencia", c.experiencia], ["Por sesión", c.tiempoSesion], ["Entrena en", c.lugar], ["Horario", c.horario],
    ["Instagram", c.instagram], ["Teléfono", c.telefono], ...(st.coach ? [["Nos conoció por", c.comoNosConociste]] : [])].filter(([, v]) => v);
  const largo = [["Lo que quiere lograr", c.meta], ["Lesiones o molestias", c.lesiones], ["Salud / medicamentos", c.salud]].filter(([, v]) => v);
  return `<div class="card"><h3>Datos</h3><div class="datos">${d.map(([k, v]) => `<div class="dato"><small>${k}</small><b>${esc(v)}</b></div>`).join("")}
    ${largo.map(([k, v]) => `<div class="dato ancho"><small>${k}</small><b>${esc(v)}</b></div>`).join("")}</div></div>`;
}
function detalleSesion(s) {
  return (s.series || []).map(e => {
    const ok = (e.s || []).filter(x => x.ok);
    return `<div><b style="color:var(--txt)">${esc(e.n)}</b> · ${ok.map(x => `${num(x.p) ?? "—"}×${num(x.r) ?? "—"}`).join(", ")}</div>`;
  }).join("");
}
function listaSesiones(sesiones, max = 8, borrar = false) {
  if (!sesiones.length) return `<div class="vacio"><b>Todavía no hay entrenos</b>Cuando registre uno, sale aquí.</div>`;
  return sesiones.slice(0, max).map(s => {
    const series = (s.series || []).reduce((n, e) => n + (e.s || []).filter(x => x.ok).length, 0);
    return `<details class="card" style="padding:12px 14px"><summary style="list-style:none;cursor:pointer;display:flex;gap:10px;align-items:center">
      <div style="flex:1;min-width:0"><b>${esc(s.titulo || "Entreno")}</b><div class="suave" style="font-size:12.5px">${diaHumano(s.fecha)}${s.duracion ? " · " + s.duracion + " min" : ""}</div></div>
      <span class="etq ok">${series} series</span></summary>
      <div class="sesion-det">${detalleSesion(s)}${s.nota ? `<div class="con-ic">${ico("chat", 13)} ${esc(s.nota)}</div>` : ""}</div>
      ${borrar ? `<button class="btn-link" data-acc="borrar-sesion" data-id="${esc(s.id)}" style="color:var(--mal);padding:8px 0 0">Borrar este entreno</button>` : ""}
    </details>`;
  }).join("");
}

/* ---------- COACH: Clientes ---------- */
function vClientes() {
  const act = st.clientes.filter(c => c.estado === "activo");
  cabecera("Clientes", `${act.length} activo${act.length === 1 ? "" : "s"}`);
  $("vista").innerHTML = `<input class="buscar" id="buscar" type="search" placeholder="Buscar cliente…" value="${esc(st.filtro)}" autocomplete="off">
    <div class="fila-btn" style="margin-bottom:6px"><button class="btn" data-acc="invitar">＋ Invitar cliente</button></div>
    <div id="lista-cl"></div>`;
  pintarListaClientes();
  $("buscar").oninput = ev => { st.filtro = ev.target.value; pintarListaClientes(); };
}
const conChat = c => c?.conChat === true, conCk = c => c?.conCheckins === true;
// Premium = coaching 1:1 (el coach le hace la rutina, chat y check-ins). Normal = gratis: el cliente arma su propia rutina.
// Los clientes de antes sin "premium" cuentan como premium si ya tenían chat o check-ins.
const esPremium = c => c?.premium === true || (c?.premium == null && (conChat(c) || conCk(c)));
const armaSuRutina = () => !st.coach && st.yo?.estado === "activo" && !esPremium(st.yo);
function filaCliente(c) {
  const ch = st.chats.find(x => x.id === c.id), sinLeer = ch?.sinLeerCoach || 0;
  const act = c.ultimaActividad ? "Entrenó " + haceCuanto(c.ultimaActividad) : "Aún no registra entrenos";
  return `<button class="item" data-acc="abrir-cliente" data-id="${esc(c.id)}">${avatar(c)}
    <div class="txt"><b>${esc(c.nombre)}${c.soyYo ? ' <span class="etq">Tú · prueba</span>' : ""}${esPremium(c) && c.estado === "activo" ? ' <span class="etq prem">Premium</span>' : ""}</b><small>${esc([c.objetivo, c.plan ? c.plan : "Sin plan"].filter(Boolean).join(" · "))}</small><small>${esc(act)}</small></div>
    <div class="meta">${sinLeer ? `<span class="badge">${sinLeer}</span>` : ""}${!c.plan ? `<span class="etq aviso">Sin plan</span>` : !conCk(c) ? "" : !tocaCheckin(c.ultimoCheckin) ? `<span class="etq ok">✓ Check-in</span>` : c.ultimoCheckin && c.estado === "activo" ? `<span class="etq aviso">Check-in</span>` : ""}</div></button>`;
}
function pintarListaClientes() {
  const q = st.filtro.trim().toLowerCase();
  const coincide = c => !q || (c.nombre || "").toLowerCase().includes(q) || (c.email || "").includes(q);
  const orden = (a, b) => (a.nombre || "").localeCompare(b.nombre || "", "es");
  const pend = st.clientes.filter(c => c.estado === "pendiente" && coincide(c));
  const act = st.clientes.filter(c => c.estado === "activo" && coincide(c)).sort(orden);
  const pausa = st.clientes.filter(c => c.estado === "pausado" && coincide(c)).sort(orden);
  const correos = new Set(st.clientes.map(c => c.email));
  const inv = st.invit.filter(i => !correos.has(i.id) && (!q || i.id.includes(q) || (i.nombre || "").toLowerCase().includes(q)));
  let h = "";
  if (pend.length) h += `<div class="sec-tit">Pidiendo acceso <span class="badge mal">${pend.length}</span></div><div class="lista">` + pend.map(c => `
    <div class="item">${avatar(c)}<div class="txt"><b>${esc(c.nombre)}</b><small>${esc(c.email)}</small><small>${esc([c.objetivo, c.nivel].filter(Boolean).join(" · "))}</small></div>
      <div class="meta"><button class="btn ok chico" data-acc="aprobar" data-id="${esc(c.id)}">Aprobar</button><button class="btn-link" style="color:var(--mal);font-size:12px" data-acc="rechazar" data-id="${esc(c.id)}">Rechazar</button></div></div>`).join("") + `</div>`;
  h += `<div class="sec-tit">Activos <span class="der suave">${act.length}</span></div>`;
  h += act.length ? `<div class="lista">${act.map(filaCliente).join("")}</div>` : `<div class="vacio"><b>${q ? "Nadie con ese nombre" : "Todavía no tienes clientes activos"}</b>${q ? "" : "Invita a tu primer cliente con su correo."}</div>`;
  if (inv.length) h += `<div class="sec-tit">Invitados (aún sin cuenta)</div><div class="lista">` + inv.map(i => `
    <div class="item"><span class="av">${ico("mail", 18)}</span><div class="txt"><b>${esc(i.nombre || i.id)}</b><small>${esc(i.id)}</small></div>
      <button class="btn-link" style="color:var(--mal)" data-acc="quitar-inv" data-id="${esc(i.id)}">Quitar</button></div>`).join("") + `</div>`;
  if (pausa.length) h += `<div class="sec-tit">Pausados</div><div class="lista">${pausa.map(filaCliente).join("")}</div>`;
  $("lista-cl").innerHTML = h;
}

/* ---------- COACH: detalle de un cliente ---------- */
function vClienteDet(v) {
  const c = st.clientes.find(x => x.id === v.uid);
  if (!c) { cabecera("Cliente"); $("vista").innerHTML = `<div class="vacio"><b>Este cliente ya no existe</b></div>`; return; }
  cabecera(c.nombre, c.email, avatar(c, "p"));
  const plan = st.ver.plan, ses = st.ver.sesiones;
  const sinLeer = st.chats.find(x => x.id === c.id)?.sinLeerCoach || 0;
  $("vista").innerHTML = `${tarjetaPerfil(c, ses)}
    <div class="card serv"><h3>Tipo de cliente</h3>
      <div class="tipo-cli">
        <button class="${esPremium(c) ? "" : "on"}" data-acc="tipo-cliente" data-id="${esc(c.id)}" data-p="0"><b>Normal</b><small>Arma y edita su propia rutina</small></button>
        <button class="${esPremium(c) ? "on" : ""}" data-acc="tipo-cliente" data-id="${esc(c.id)}" data-p="1"><b>Premium</b><small>Tú le haces la rutina · chat y check-ins</small></button>
      </div>
      ${esPremium(c) ? `<button class="interr ${conChat(c) ? "on" : ""}" data-acc="servicio" data-id="${esc(c.id)}" data-campo="conChat"><span><b>Chat con el coach</b><small>${conChat(c) ? "Puede escribirte" : "No ve la pestaña de Chat"}</small></span><i></i></button>
      <button class="interr ${conCk(c) ? "on" : ""}" data-acc="servicio" data-id="${esc(c.id)}" data-campo="conCheckins"><span><b>Check-ins</b><small>${conCk(c) ? "Cada 6 días, con recordatorio" : "No ve el check-in"}</small></span><i></i></button>` : ""}
    </div>
    <div class="fila-btn" style="margin-bottom:12px">
      ${conChat(c) ? `<button class="btn" data-acc="chat-cliente" data-id="${esc(c.id)}">${ico("chat")} Chat${sinLeer ? ` (${sinLeer})` : ""}</button>` : ""}
      <button class="btn sec" data-acc="editar-plan" data-id="${esc(c.id)}">${ico("rutina")} ${plan ? "Editar rutina" : "Crear rutina"}</button>
    </div>
    <button class="btn sec ancho" data-acc="editar-perfil" data-id="${esc(c.id)}" style="margin:-4px 0 12px">${ico("editar")} Editar datos de ${esc((c.nombre || "").split(" ")[0])}</button>
    ${c.estado !== "activo" ? `<div class="card" style="border-color:var(--aviso)"><b>Estado: ${esc(c.estado)}</b><div class="suave" style="font-size:13px">No puede registrar entrenos ni escribir en el chat.</div></div>` : ""}
    ${tarjetaSemana(c, ses)}
    ${conCk(c) || st.ver.checkins.length ? tarjetaCheckin(st.ver.checkins, false, c.id) : ""}
    <div class="card"><h3>Rutina<span class="der suave" style="font-weight:600;font-size:12px">${plan?.actualizado ? "Actualizado " + haceCuanto(plan.actualizado) : ""}</span></h3>
      ${plan?.dias?.length ? plan.dias.map((d, i) => `<div class="record"><span><b style="color:var(--txt)">${d.semana?.length ? esc(diasDe(d)) : "Día " + (i + 1)}</b> · ${esc(d.titulo)}</span><span class="suave">${(d.ejercicios || []).length} ejercicios</span></div>`).join("")
        : `<div class="suave">Todavía no tiene rutina. Toca “Crear rutina”.</div>`}</div>
    <div class="sec-tit">Últimos entrenos</div>${btnPapelera(v.uid, "display:block;margin:0 0 8px")}${listaSesiones(ses, 10, true)}
    ${tarjetaDatos(c)}
    <div class="fila-btn">${c.estado === "activo" ? `<button class="btn sec" data-acc="pausar" data-id="${esc(c.id)}">${ico("pausa")} Pausar</button>` : `<button class="btn ok" data-acc="aprobar" data-id="${esc(c.id)}">${ico("play")} Activar</button>`}
      ${c.soyYo ? "" : `<button class="btn peligro" data-acc="quitar-cliente" data-id="${esc(c.id)}">Quitar cliente</button>`}</div>`;
}

/* ---------- COACH: editor del plan ---------- */
function vPlan(v) {
  const propio = !st.coach;   // cliente normal armando su propia rutina
  if (propio && !armaSuRutina()) { st.pila = []; st.tab = "entreno"; return render(true); }
  const c = propio ? st.yo : st.clientes.find(x => x.id === v.uid) || (v.uid === st.me.uid ? { ...(st.miPerfil || {}), nombre: "Mi rutina" } : { nombre: "Cliente" });
  cabecera(v.uid === st.me.uid ? "Mi rutina" : "Rutina de " + (c.nombre || "").split(" ")[0], st.edit?.sucio ? "Cambios sin guardar" : "Toca Guardar al terminar", propio ? avatar(c, "p") : v.uid === st.me.uid ? avatarCoach(st.perfilCoach, "p") : avatar(c, "p"));
  if (!st.edit && propio) { st.edit = { uid: st.me.uid, sucio: false, plan: structuredClone(st.plan || { nombre: "", dias: [] }), diasSemana: +c.diasSemana || 3 }; delete st.edit.plan.actualizado; }
  if (!st.edit) {
    if (!st.ver.cargado) { $("vista").innerHTML = `<div class="vacio"><div class="spin" style="margin:0 auto 10px"></div>Cargando el plan…</div>`; return; }
    st.edit = { uid: v.uid, sucio: false, plan: structuredClone(st.ver.plan || { nombre: "", dias: [] }), diasSemana: +c.diasSemana || 3 };
    delete st.edit.plan.actualizado;
  }
  const p = st.edit.plan;
  const ejHTML = (e, i, j) => `<div class="ed-ej">
    <input data-ed="n" data-d="${i}" data-j="${j}" value="${esc(e.n)}" placeholder="Ejercicio (ej: Jalón al pecho)">
    <div class="g2">
      <label><span class="lbl">Series</span><input data-ed="s" data-d="${i}" data-j="${j}" type="number" inputmode="numeric" min="1" max="10" value="${esc(e.s)}"></label>
      <label><span class="lbl">Reps</span><input data-ed="r" data-d="${i}" data-j="${j}" value="${esc(e.r)}" placeholder="6-8"></label>
      <label><span class="lbl">Descanso</span><input data-ed="d" data-d="${i}" data-j="${j}" value="${esc(e.d)}" placeholder="90s"></label>
    </div>
    <input data-ed="nota" data-d="${i}" data-j="${j}" value="${esc(e.nota)}" placeholder="Nota de técnica (opcional)" style="margin-top:6px">
    <input data-ed="video" data-d="${i}" data-j="${j}" value="${esc(e.video)}" placeholder="Enlace del video (TikTok, IG, YouTube…)" style="margin-top:6px" inputmode="url">
    <div class="mini"><button data-acc="ej-mover" data-d="${i}" data-j="${j}" data-m="-1">↑</button><button data-acc="ej-mover" data-d="${i}" data-j="${j}" data-m="1">↓</button>
      <button data-acc="ej-borrar" data-d="${i}" data-j="${j}" style="color:var(--mal)">✕ Quitar</button></div></div>`;
  const usados = p.dias.flatMap(d => d.semana || []);
  $("vista").innerHTML = `<div class="card">
      <label class="lbl">Nombre de la rutina / split</label><input data-ed="nombre" value="${esc(p.nombre)}" placeholder="Ej: Push / Pull / Legs · Fase 1">
      <span class="lbl" style="margin-top:12px">Días de entreno por semana</span>
      <div class="chips izq">${[1, 2, 3, 4, 5, 6, 7].map(n => `<button type="button" class="chip ${st.edit.diasSemana === n ? "on" : ""}" data-acc="ed-dias" data-n="${n}">${n}</button>`).join("")}</div>
      <div class="fila-btn" style="margin-top:10px"><button class="btn sec chico" data-acc="plantilla">Usar plantilla</button>${propio ? "" : '<button class="btn sec chico" data-acc="copiar-plan">Copiar de otro cliente</button>'}</div>
    </div>
    ${p.dias.map((d, i) => `<div class="card ed-dia">
      <h3>Día ${i + 1}<span class="der" style="display:flex;gap:4px"><button class="btn-link" data-acc="dia-mover" data-d="${i}" data-m="-1">↑</button><button class="btn-link" data-acc="dia-mover" data-d="${i}" data-m="1">↓</button><button class="btn-link" style="color:var(--mal)" data-acc="dia-borrar" data-d="${i}">Borrar</button></span></h3>
      <input data-ed="titulo" data-d="${i}" value="${esc(d.titulo)}" placeholder="Ej: Espalda y bíceps">
      <span class="lbl" style="margin-top:8px">¿Qué días de la semana? (opcional)</span>
      <div class="semana">${SEMANA.map(([k, l]) => { const on = (d.semana || []).includes(k); return `<button type="button" class="${on ? "on" : ""} ${!on && usados.includes(k) ? "usado" : ""}" data-acc="ed-sem" data-d="${i}" data-k="${k}">${l}</button>`; }).join("")}</div>
      ${(d.ejercicios || []).map((e, j) => ejHTML(e, i, j)).join("")}
      <button class="btn sec chico ancho" style="margin-top:10px" data-acc="ej-nuevo" data-d="${i}">＋ Ejercicio</button>
    </div>`).join("")}
    <button class="btn sec ancho" data-acc="dia-nuevo" style="margin-bottom:12px">＋ Añadir día</button>
    <div class="fila-btn"><button class="btn sec" data-acc="plan-cancelar">Cancelar</button><button class="btn" data-acc="plan-guardar">Guardar rutina</button></div>`;
}
const nuevoEj = () => ({ n: "", s: 3, r: "8-10", d: "90s", nota: "", video: "" });
$("vista").addEventListener("input", ev => {
  const t = ev.target.closest("[data-ed]"); if (!t || !st.edit) return;
  const p = st.edit.plan, f = t.dataset.ed, i = +t.dataset.d, j = +t.dataset.j;
  if (f === "nombre") p.nombre = t.value;
  else if (f === "titulo") p.dias[i].titulo = t.value;
  else p.dias[i].ejercicios[j][f] = f === "s" ? (parseInt(t.value) || "") : t.value;
  if (!st.edit.sucio) { st.edit.sucio = true; $("top-sub").textContent = "Cambios sin guardar"; }
});
function moverEn(l, i, m) { const k = i + m; if (k < 0 || k >= l.length) return; [l[i], l[k]] = [l[k], l[i]]; }
async function guardarPlan() {
  const p = st.edit.plan, uid = st.edit.uid;
  const limpio = { nombre: (p.nombre || "").trim().slice(0, 60) || "Plan de entreno", dias: [] };
  for (const d of p.dias) {
    const ej = (d.ejercicios || []).filter(e => (e.n || "").trim()).map(e => ({ n: e.n.trim().slice(0, 60), s: Math.min(10, Math.max(1, parseInt(e.s) || 3)),
      r: String(e.r || "").trim().slice(0, 20), d: String(e.d || "").trim().slice(0, 12), nota: String(e.nota || "").trim().slice(0, 200), video: String(e.video || "").trim().slice(0, 300) }));
    const semana = [...new Set((d.semana || []).filter(k => k >= 0 && k <= 6))].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
    if (ej.length || (d.titulo || "").trim()) limpio.dias.push({ titulo: (d.titulo || "").trim().slice(0, 40) || `Día ${limpio.dias.length + 1}`, ...(semana.length ? { semana } : {}), ejercicios: ej });
  }
  if (!limpio.dias.length) { toast("Añade al menos un día con ejercicios."); return; }
  const ok = await intentar(async () => { await api.guardarPlan(uid, limpio); await api.guardarCliente(uid, { plan: limpio.nombre, diasSemana: st.edit.diasSemana }); }, st.coach ? "Rutina guardada. Ya la ve tu cliente" : "Rutina guardada");
  if (ok) { st.edit = null; atras(); }
}

/* ---------- COACH: Chats ---------- */
// El coach también aparece en sus chats cuando se escribe desde el modo cliente
const clienteOYo = id => st.clientes.find(x => x.id === id) || (id === st.me?.uid ? { ...(st.miPerfil || {}), id, nombre: (st.miPerfil?.nombre || "Yo") + " (modo cliente)", estado: "activo" } : null);
function vChats() {
  const total = st.chats.reduce((n, c) => n + (c.sinLeerCoach || 0), 0);
  cabecera("Chats", total ? `${total} sin leer` : "Todo al día");
  $("vista").innerHTML = `<input class="buscar" id="buscar-chat" type="search" placeholder="Buscar chat…" autocomplete="off">
    <div class="fila-btn" style="margin-bottom:12px"><button class="btn" data-acc="nuevo-chat">＋ Nuevo chat</button></div><div id="lista-chats" class="lista"></div>`;
  const pintar = () => {
    const q = $("buscar-chat").value.trim().toLowerCase();
    const l = st.chats.map(ch => ({ ch, c: clienteOYo(ch.id) })).filter(x => x.c && x.c.estado !== "pendiente")
      .filter(x => !q || (x.c.nombre || "").toLowerCase().includes(q))
      .sort((a, b) => (aFecha(b.ch.actualizado) || 0) - (aFecha(a.ch.actualizado) || 0));
    $("lista-chats").innerHTML = l.length ? l.map(({ ch, c }) => `<button class="item" data-acc="chat-cliente" data-id="${esc(c.id)}">${avatar(c)}
      <div class="txt"><b>${esc(c.nombre)}</b><small class="${ch.sinLeerCoach ? "fuerte" : ""}">${ch.ultimoDe === "coach" ? "Tú: " : ""}${esc(ch.ultimo || "")}</small></div>
      <div class="meta"><span>${haceCuanto(ch.actualizado)}</span>${ch.sinLeerCoach ? `<span class="badge">${ch.sinLeerCoach}</span>` : ""}</div></button>`).join("")
      : `<div class="vacio"><b>${q ? "Nada con ese nombre" : "No hay chats todavía"}</b>${q ? "" : "Toca “Nuevo chat” para escribirle a un cliente."}</div>`;
  };
  pintar(); $("buscar-chat").oninput = pintar;
}

/* ---------- Chat (coach con un cliente, o cliente con su coach) ---------- */
let chatPintado = null;
function vChat(v) {
  const uid = st.coach ? v.uid : st.me.uid;
  if (st.coach) { const c = clienteOYo(uid) || { nombre: "Cliente" }; cabecera(c.nombre, [c.objetivo, c.plan].filter(Boolean).join(" · "), avatar(c, "p")); }
  else { const p = st.perfilCoach || { nombre: "Coach" }; cabecera(p.nombre || "Tu coach", "Tu coach · STIER Fitness", avatarCoach(p, "p")); }
  if (chatPintado === uid) { pintarMsgs(); ajustarChat(); leer(); return; }
  chatPintado = uid;
  $("vista").innerHTML = `<div class="chat"><div class="msgs" id="msgs"></div>
    <form class="componer" id="componer"><button type="button" class="ico" data-acc="foto-chat" aria-label="Mandar foto">${ico("cam", 20)}</button>
      <textarea id="txt" rows="1" maxlength="2000" placeholder="Escribe un mensaje…"></textarea>
      <button class="ico enviar" aria-label="Enviar">➤</button></form></div>`;
  const txt = $("txt");
  txt.addEventListener("input", () => { txt.style.height = "auto"; txt.style.height = Math.min(120, txt.scrollHeight) + "px"; });
  txt.addEventListener("keydown", ev => { if (ev.key === "Enter" && !ev.shiftKey && !matchMedia("(pointer:coarse)").matches) { ev.preventDefault(); $("componer").requestSubmit(); } });
  $("componer").onsubmit = async ev => {
    ev.preventDefault();
    const t = txt.value.trim(); if (!t) return;
    txt.value = ""; txt.style.height = "auto";
    await intentar(() => api.enviar(uid, st.coach ? "coach" : "cliente", { texto: t }, nombreChat(uid)));
  };
  pintarMsgs(true); ajustarChat(); leer();
}
function ajustarChat() {
  const ch = document.querySelector(".chat"); if (!ch) return;
  const vh = window.visualViewport?.height || innerHeight;
  ch.style.height = (vh - document.querySelector(".top").offsetHeight - ($("tabs").hidden ? 0 : $("tabs").offsetHeight)) + "px";
}
window.visualViewport?.addEventListener("resize", ajustarChat); addEventListener("resize", ajustarChat);
const nombreChat = uid => st.coach ? (st.clientes.find(x => x.id === uid)?.nombre || "") : (st.yo?.nombre || "");
function pintarMsgs(abajo = false) {
  const box = $("msgs"); if (!box || chatPintado !== st.chatUid) return;
  const cerca = abajo || box.scrollHeight - box.scrollTop - box.clientHeight < 120;
  const yo = st.coach ? "coach" : "cliente";
  let h = "", dia = "";
  if (!st.mensajes.length) h = `<div class="vacio"><b>${st.coach ? "Empieza la conversación" : "Escríbele a tu coach"}</b>${st.coach ? "Lo que escribas le llega a tu cliente." : "Pregunta lo que quieras: técnica, comidas, cómo te sentiste…"}</div>`;
  for (const m of st.mensajes) {
    const d = aFecha(m.creado) || new Date(), k = key(d);
    if (k !== dia) { dia = k; h += `<div class="dia-sep">${diaHumano(k)}</div>`; }
    const mio = m.de === yo;
    const fotos = [m.foto, ...(Array.isArray(m.fotos) ? m.fotos : [])].map(fotoOK).filter(Boolean);
    const ck = m.checkin ? `<div class="ck-msg"><small>CHECK-IN SEMANAL</small><b>${esc(m.checkin.peso)} lb</b><span>${animo(m.checkin.animo)[1]} ${animo(m.checkin.animo)[2]}</span>${m.checkin.nota ? `<p>${esc(m.checkin.nota)}</p>` : ""}</div>` : "";
    h += `<div class="burb ${mio ? "yo" : "otro"}${m.checkin ? " ck" : ""}" ${mio || st.coach ? `data-acc="msg" data-id="${esc(m.id)}"` : ""}>${ck}${fotos.length ? `<div class="fotos f${fotos.length}">${fotos.map(f => `<img src="${f}" alt="Foto" loading="lazy">`).join("")}</div>` : ""}${m.texto ? conEnlaces(m.texto) : ""}<time>${horaCorta(d)}</time></div>`;
  }
  box.innerHTML = h;
  if (cerca) requestAnimationFrame(() => { box.scrollTop = box.scrollHeight; });
}
function leer() {
  if (!st.chatUid || document.hidden || nombreVista() !== "chat") return;
  const n = st.coach ? (st.chats.find(x => x.id === st.chatUid)?.sinLeerCoach || 0) : (st.chat?.sinLeerCliente || 0);
  if (n) api.leido(st.chatUid, st.coach ? "coach" : "cliente").catch(() => {});
}
document.addEventListener("visibilitychange", leer);

/* ---------- COACH: Perfil ---------- */
function vPerfilCoach() {
  const p = st.perfilCoach || {};
  cabecera("Perfil", "Así te ven tus clientes");
  const act = st.clientes.filter(c => c.estado === "activo").length, pend = st.clientes.filter(c => c.estado === "pendiente").length;
  const sinLeer = st.chats.reduce((n, c) => n + (c.sinLeerCoach || 0), 0);
  const semana = st.clientes.filter(c => c.estado === "activo" && aFecha(c.ultimaActividad) >= lunes()).length;
  $("vista").innerHTML = `<div class="perfil"><div class="portada"></div><div class="cabeza">
      <div class="av-wrap">${avatarCoach(p, "g")}<button class="av-cam" data-acc="foto-coach" aria-label="Cambiar foto">${ico("cam", 15)}</button></div>
      <h2>${esc(p.nombre || "Coach")}</h2><div class="linea2">Coach · STIER Fitness</div>
      ${p.bio ? `<p class="bio">${conEnlaces(p.bio)}</p>` : `<p class="bio suave">Escribe una bio para que tus clientes te conozcan.</p>`}</div>
    <div class="stats"><div class="stat"><b>${act}</b><small>Clientes activos</small></div><div class="stat"><b>${semana}</b><small>Entrenaron esta semana</small></div><div class="stat"><b>${sinLeer}</b><small>Mensajes sin leer</small></div></div></div>
    ${pend ? `<button class="item" data-acc="ir-clientes" style="margin-bottom:12px"><span class="av">${ico("campana", 18)}</span><div class="txt"><b>${pend} pidiendo acceso</b><small>Toca para aprobar</small></div></button>` : ""}
    <div class="card"><h3>Mi entreno</h3><div class="suave" style="font-size:13.5px;margin-bottom:12px">Entra en modo cliente para hacer tu propia rutina, registrar tus pesos y ver la app tal como la ven tus clientes.</div>
      <div class="fila-btn"><button class="btn sec" data-acc="mi-rutina">${ico("rutina")} ${st.miPerfil?.plan ? "Editar mi rutina" : "Crear mi rutina"}</button><button class="btn" data-acc="modo-cliente">Modo cliente</button></div></div>
    ${DEMO ? "" : `<div class="fila-btn"><button class="btn peligro" data-acc="salir">Salir</button></div>`}
    <div class="firma"><img src="iconos/logo-completo.png" alt="STIER Fitness"><span>${esc(st.me.email)} · Versión ${VERSION}</span></div>`;
}

/* ---------- CLIENTE: Entreno ---------- */
const claveBorr = dia => `stier-borr-${st.me.uid}-${dia}`;
function leerBorr(dia) { try { return JSON.parse(localStorage.getItem(claveBorr(dia))) || null; } catch { return null; } }
const nuevoBorr = () => ({ inicio: null, ej: {}, nota: "" });
// Tiempo del entreno: se congela mientras está en pausa. A las 2 h se pausa solo y hay que reanudarlo a mano.
const LIMITE_MS = 2 * 3600 * 1000;
const transcurrido = b => !b?.inicio ? 0 : (b.pausa || Date.now()) - b.inicio;
function revisarPausa(i, b) {
  if (!b?.inicio || b.pausa) return false;
  const lim = b.limite || LIMITE_MS;
  if (Date.now() - b.inicio < lim) return false;
  b.pausa = b.inicio + lim; b.autoPausa = true; guardarBorr(i, b); pararDescanso();
  return true;
}
function guardarBorr(dia, b) { try { localStorage.setItem(claveBorr(dia), JSON.stringify(b)); } catch {} }
function diaSugerido() {
  const n = st.plan?.dias?.length || 0; if (!n) return 0;
  const hoyK = new Date().getDay(), porSemana = st.plan.dias.findIndex(d => (d.semana || []).includes(hoyK));
  if (porSemana >= 0) return porSemana;
  const u = st.sesiones[0]; if (!u || typeof u.dia !== "number") return 0;
  return (u.dia + 1) % n;
}
function vEntreno() {
  const c = st.yo, nombre = (c.nombre || "").split(" ")[0];
  const dias = st.plan?.dias || [];
  if (!dias.length && armaSuRutina()) {
    cabecera("Mi rutina", "Ármala a tu gusto");
    $("vista").innerHTML = `${tarjetaSemana(c, st.sesiones)}<div class="card vacio"><b>Arma tu rutina</b>Pon tus días y ejercicios. Después registras cada serie, el peso y las reps, y la app te recuerda lo que levantaste la vez pasada.<br><br>
      <button class="btn" data-acc="mi-rutina-cliente">${ico("rutina")} Crear mi rutina</button></div>`;
    return;
  }
  if (!dias.length) {
    cabecera("Mi rutina", "Tu coach la está preparando");
    $("vista").innerHTML = `${tarjetaSemana(c, st.sesiones)}<div class="card vacio"><b>Tu coach está preparando tu rutina</b>Cuando esté lista, aparece aquí día por día con tus ejercicios.<br><br>
      <button class="btn" data-acc="ir-chat">${ico("chat")} Escribirle a mi coach</button></div>`;
    return;
  }
  if (st.diaSel == null || st.diaSel >= dias.length) st.diaSel = diaSugerido();
  const i = st.diaSel, dia = dias[i];
  const hecho = st.sesiones.some(s => s.fecha === hoy() && s.dia === i);
  cabecera("Mi rutina", `${st.plan.nombre || "Plan de entreno"} · ${dias.length} día${dias.length === 1 ? "" : "s"}`);
  const b = leerBorr(i) || nuevoBorr();
  if (revisarPausa(i, b)) setTimeout(() => toast("⏸ Pausamos tu entreno: llevaba 2 horas. Toca Reanudar si sigues entrenando.", 6000), 50);
  const total = dia.ejercicios.reduce((n, e) => n + (+e.s || 0), 0);
  const listas = Object.values(b.ej).reduce((n, l) => n + l.filter(x => x?.ok).length, 0);
  $("vista").innerHTML = `${tarjetaSemana(c, st.sesiones)}
    ${armaSuRutina() ? `<div class="rut-editar"><button class="btn sec chico" data-acc="mi-rutina-cliente">${ico("editar", 14)} Editar mi rutina</button></div>` : ""}
    <div class="dias">${dias.map((d, k) => `<button class="dia ${k === i ? "on" : ""}" data-acc="dia" data-d="${k}"><small>${d.semana?.length ? esc(diasDe(d)).toUpperCase() : "DÍA " + (k + 1)}${k === diaSugerido() ? " · HOY" : ""}</small><b>${esc(d.titulo)}</b></button>`).join("")}</div>
    ${hecho ? `<div class="card" style="border-color:rgba(62,207,142,.4)"><b class="con-ic" style="color:var(--ok)">${ico("check")} Ya registraste este día hoy</b><div class="suave" style="font-size:13px">Si entrenas otra vez, se guarda como otro entreno.</div></div>` : ""}
    ${b.inicio ? `<div class="crono${b.pausa ? " pausado" : ""}"><button class="crono-t" data-acc="pausa" aria-label="${b.pausa ? "Reanudar" : "Pausar"}"><small>${b.pausa ? ico("pausa", 12) + " En pausa" : ico("reloj", 12) + " " + esc(dia.titulo)}</small><b id="crono-t">${fmtDur(transcurrido(b))}</b></button>
        ${b.pausa ? `<button data-acc="pausa" class="reanudar">Reanudar</button>` : `<button data-acc="descanso-manual">Descanso</button>`}<button data-acc="terminar" class="fin">Terminar</button><button data-acc="cancelar-entreno" class="x" aria-label="Borrar entreno"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg></button></div>`
      : `<button class="btn ancho empezar" data-acc="empezar">${ico("play")} Empezar entreno</button>`}
    <div class="card"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><b>Progreso de hoy</b><span class="suave" id="prog-txt">${listas}/${total} series</span></div>
      <div class="barra"><i id="prog" style="width:${total ? Math.round(listas / total * 100) : 0}%"></i></div></div>
    ${dia.ejercicios.map((e, j) => {
      const u = ultimaVez(st.sesiones, e.n), filas = b.ej[j] || [];
      return `<div class="card ej"><h3>${j + 1}. ${esc(e.n)}${urlOK(e.video) ? `<a class="der btn-link" href="${esc(urlOK(e.video))}" target="_blank" rel="noopener noreferrer" style="font-size:13px">${ico("play", 12)} Técnica</a>` : ""}</h3>
        <div class="obj">${e.s} serie${e.s == 1 ? "" : "s"} × ${esc(e.r || "—")} reps${e.d ? " · Descanso " + esc(e.d) : ""}</div>
        ${e.nota ? `<div class="nota con-ic">${ico("tip", 14)} ${esc(e.nota)}</div>` : ""}
        ${u ? `<div class="ultima">Última vez: ${fmtNum(u.p)} lb × ${u.r ?? "—"} (${diaHumano(u.fecha).toLowerCase()})</div>` : ""}
        <div class="serie-cab"><span>#</span><span>Peso (lb)</span><span>Reps</span><span>✓</span></div>
        ${Array.from({ length: +e.s || 1 }, (_, k) => { const x = filas[k] || {};
          return `<div class="serie ${x.ok ? "hecha" : ""}" data-j="${j}" data-k="${k}"><span class="n">${k + 1}</span>
            <input data-se="p" inputmode="decimal" value="${esc(x.p ?? "")}" placeholder="${u ? fmtNum(u.p) : "lb"}">
            <input data-se="r" inputmode="numeric" value="${esc(x.r ?? "")}" placeholder="${esc(String(e.r || "").split("-").pop() || "reps")}">
            <button class="ck" data-acc="serie" aria-label="Serie hecha">✓</button></div>`; }).join("")}
      </div>`; }).join("")}
    <div class="card"><label class="lbl">¿Cómo te sentiste? (tu coach lo ve)</label><textarea id="nota-ses" maxlength="500" placeholder="Ej: el jalón se sintió liviano, la rodilla bien…">${esc(b.nota || "")}</textarea></div>
    <button class="btn-link ancho" data-acc="historial" style="margin-top:10px">Ver mis entrenos anteriores</button>${btnPapelera(st.me.uid, "display:block;margin:2px auto 0")}`;
  const nota = $("nota-ses"); nota.oninput = () => { const bb = leerBorr(i) || b; bb.nota = nota.value; guardarBorr(i, bb); };
}
$("vista").addEventListener("input", ev => {   // pesos y reps mientras entrena
  const inp = ev.target.closest("[data-se]"); if (!inp) return;
  const fila = inp.closest(".serie"), i = st.diaSel, j = +fila.dataset.j, k = +fila.dataset.k;
  const b = leerBorr(i) || nuevoBorr();
  (b.ej[j] ||= [])[k] = { ...(b.ej[j][k] || {}), [inp.dataset.se]: inp.value };
  const arranca = !b.inicio; if (arranca) b.inicio = Date.now();
  guardarBorr(i, b);
  if (arranca) { const y = scrollY, f = document.activeElement?.closest?.(".serie"), cual = f && [f.dataset.j, f.dataset.k, inp.dataset.se]; render(); scrollTo(0, y);
    if (cual) document.querySelector(`.serie[data-j="${cual[0]}"][data-k="${cual[1]}"] [data-se="${cual[2]}"]`)?.focus(); }
});
function marcarSerie(btn) {
  const fila = btn.closest(".serie"), i = st.diaSel, j = +fila.dataset.j, k = +fila.dataset.k;
  const e = st.plan.dias[i].ejercicios[j];
  const b = leerBorr(i) || nuevoBorr();
  const x = ((b.ej[j] ||= [])[k] ||= {});
  const [ip, ir] = fila.querySelectorAll("input");
  x.ok = !x.ok;
  if (x.ok) {   // si no escribió nada, usa lo que sugiere la app
    if (!ip.value && num(ip.placeholder) != null) ip.value = ip.placeholder;
    if (!ir.value && num(ir.placeholder) != null) ir.value = ir.placeholder;
    vibrar(30);
    const s = segundos(e.d); if (s) empezarDescanso(s, e.n);
  }
  x.p = ip.value; x.r = ir.value;
  const arranca = !b.inicio; if (arranca) b.inicio = Date.now();
  guardarBorr(i, b);
  if (arranca) { const y = scrollY; render(); scrollTo(0, y); return; }
  fila.classList.toggle("hecha", x.ok);
  const total = st.plan.dias[i].ejercicios.reduce((n, z) => n + (+z.s || 0), 0);
  const listas = Object.values(b.ej).reduce((n, l) => n + l.filter(z => z?.ok).length, 0);
  $("prog").style.width = Math.round(listas / total * 100) + "%"; $("prog-txt").textContent = `${listas}/${total} series`;
  if (listas === total) toast("¡Todas las series listas! Toca “Terminar” arriba 🔥");
}
async function terminarEntreno() {
  const i = st.diaSel, dia = st.plan.dias[i], b = leerBorr(i); if (!b) return;
  const series = dia.ejercicios.map((e, j) => ({ n: e.n, s: (b.ej[j] || []).filter(x => x?.ok).map(x => ({ p: num(x.p), r: num(x.r), ok: true })) })).filter(e => e.s.length);
  if (!series.length) { toast("Marca al menos una serie ✓ para terminar"); return; }
  const durMs = transcurrido(b);
  const datos = { fecha: hoy(), dia: i, titulo: dia.titulo, series, nota: ($("nota-ses")?.value || "").trim().slice(0, 500), duracion: Math.max(1, Math.round(durMs / 60000)) };
  const ok = await intentar(async () => {
    await api.guardarSesion(st.me.uid, datos);
    await api.guardarCliente(st.me.uid, { ultimaActividad: new Date() });
  });
  if (ok) {
    localStorage.removeItem(claveBorr(i)); pararDescanso(); st.diaSel = null;
    vibrar([60, 40, 60]);
    window.scrollTo(0, 0); render();
    mostrarResumen({ ...datos, durMs, nombre: st.yo?.nombre || "" });
  }
}

/* Papelera: los entrenos borrados (en curso o guardados) se pueden recuperar durante 24 h, desde cualquier teléfono */
const PAPELERA_MS = 24 * 3600 * 1000;
const msDe = t => aFecha(t)?.getTime() || Date.now();
const vencidos = new Set();
function papDe(uid) {
  const l = st.coach ? (uid === st.ver.uid ? st.ver.pap : []) : uid === st.me?.uid ? st.pap : [];   // el coach ve la de la ficha abierta (también la suya)
  const vivos = [];
  for (const x of l) {
    if (Date.now() - msDe(x.borrado) < PAPELERA_MS) { vivos.push(x); continue; }
    if (!vencidos.has(x.id)) { vencidos.add(x.id); api.quitarPapelera(uid, x.id).catch(() => {}); }   // ya pasaron las 24 h
  }
  return vivos.map(x => { let dat = null; try { dat = JSON.parse(x.json); } catch {} return { ...x, dat }; }).filter(x => x.dat);
}
function aPapelera(uid, x) { const { datos, ...resto } = x; return api.aPapelera(uid, { ...resto, json: JSON.stringify(datos) }).catch(e => console.error(e)); }
// La papelera de la versión anterior vivía en el teléfono: se sube a la cuenta una sola vez
function migrarPapeleraLocal() {
  const k = "stier-papelera-" + st.me.uid; let l = [];
  try { l = JSON.parse(localStorage.getItem(k)) || []; localStorage.removeItem(k); } catch {}
  for (const x of l) if (Date.now() - x.borrado < PAPELERA_MS)
    aPapelera(x.uid, { tipo: x.tipo, dia: x.dia ?? null, titulo: x.titulo || "Entreno", datos: x.tipo === "guardado" ? x.sesion : x.borr });
}
function btnPapelera(uid, estilo = "") { const n = papDe(uid).length; return n ? `<button class="btn-link papelera-btn" data-acc="papelera" data-uid="${esc(uid)}" style="${estilo}">${ico("papelera", 13)} Papelera (${n}) · se vacía en 24 h</button>` : ""; }
function abrirPapelera(uid) {
  const l = papDe(uid);
  if (!l.length) { cerrarHoja(); toast("La papelera está vacía"); render(); return; }
  const h = abrirHoja(`<h2>Papelera</h2><p class="suave" style="margin-top:-6px">Los entrenos borrados se quedan aquí 24 horas, en cualquier teléfono. Después se borran para siempre.</p>
    <div class="lista">${l.map(x => { const falta = PAPELERA_MS - (Date.now() - msDe(x.borrado)), hh = Math.max(1, Math.ceil(falta / 3600000));
      const series = x.tipo === "guardado" ? (x.dat.series || []).reduce((n, e) => n + (e.s || []).length, 0) : Object.values(x.dat.ej || {}).reduce((n, f) => n + f.filter(z => z?.ok).length, 0);
      return `<div class="item pap-item"><div class="txt"><b>${esc(x.titulo || "Entreno")}</b><small>${x.tipo === "guardado" ? diaHumano(x.dat.fecha) + " · guardado" : "En curso"} · ${series} series · se borra en ${hh} h</small></div>
        <button class="btn chico" data-rec="${esc(x.id)}">Recuperar</button></div>`; }).join("")}</div>
    <button class="btn sec ancho" data-cerrar style="margin-top:12px">Cerrar</button>`);
  h.onclick = async ev => {
    const b = ev.target.closest("[data-rec]"); if (!b) return;
    const x = papDe(uid).find(z => z.id === b.dataset.rec); if (!x) return;
    if (x.tipo === "curso") {
      if (st.coach) { toast("Ese entreno estaba en curso: solo el cliente lo puede recuperar desde su app."); return; }
      if (localStorage.getItem(claveBorr(x.dia))) { toast("Ya tienes un entreno en curso de ese día. Termínalo o bórralo primero."); return; }
      localStorage.setItem(claveBorr(x.dia), JSON.stringify(x.dat));
    } else {
      const { id, creado, ...datos } = x.dat;
      b.disabled = true;
      if (!await intentar(() => api.guardarSesion(uid, datos))) { b.disabled = false; return; }
    }
    b.disabled = true;
    await api.quitarPapelera(uid, x.id).catch(() => {});
    if (st.coach) st.ver.pap = st.ver.pap.filter(z => z.id !== x.id); else st.pap = st.pap.filter(z => z.id !== x.id);
    toast("Entreno recuperado ✅");
    if (x.tipo === "curso" && !st.coach) { cerrarHoja(); st.diaSel = x.dia; irTab("entreno"); return; }
    if (papDe(uid).length) abrirPapelera(uid); else cerrarHoja();
    render();
  };
}

/* Cronómetro del entreno */
const fmtDur = ms => { const t = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), x = t % 60; return h ? `${h}:${pad(m)}:${pad(x)}` : `${pad(m)}:${pad(x)}`; };
setInterval(() => {
  const el = $("crono-t"); if (!el || st.diaSel == null) return;
  const b = leerBorr(st.diaSel); if (!b?.inicio) return;
  if (revisarPausa(st.diaSel, b)) { vibrar([80, 60, 80]); const y = scrollY; render(); scrollTo(0, y); toast("⏸ Pausamos tu entreno: llevaba 2 horas. Toca Reanudar si sigues entrenando.", 6000); return; }
  el.textContent = fmtDur(transcurrido(b));
}, 1000);
function empezarEntreno(i) {
  const b = leerBorr(i) || nuevoBorr();
  if (!b.inicio) { b.inicio = Date.now(); guardarBorr(i, b); vibrar(40); toast("¡A darle! ⏱ El tiempo está corriendo"); }
}

/* Resumen al terminar (para compartir en historias, estilo Strava) */
const cargarImg = src => new Promise((ok, mal) => { const im = new Image(); im.onload = () => ok(im); im.onerror = mal; im.src = src; });
// foto: imagen del pump (opcional). Sin foto: fondo negro con el emblema.
async function tarjetaEntreno(x, foto = null) {
  await Promise.all(['400 100px "Bebas Neue"', '600 40px "Barlow"', '500 40px "Barlow"'].map(f => document.fonts.load(f).catch(() => {})));
  const [logo, emb] = await Promise.all([cargarImg("iconos/logo-completo.png"), cargarImg("iconos/emblema.png")]);
  const W = 1080, H = 1920, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d"), BEBAS = '"Bebas Neue", Impact, sans-serif', BARLOW = 'Barlow, system-ui, sans-serif';
  const espaciado = (t, px) => { try { g.letterSpacing = px + "px"; } catch {} return t; };
  const degradado = (y1, y2, a1, a2) => { const l = g.createLinearGradient(0, y1, 0, y2); l.addColorStop(0, `rgba(0,0,0,${a1})`); l.addColorStop(1, `rgba(0,0,0,${a2})`); g.fillStyle = l; g.fillRect(0, Math.min(y1, y2), W, Math.abs(y2 - y1)); };
  const nSeries = x.series.reduce((n, e) => n + e.s.length, 0);
  const fd = parse(x.fecha), fecha = `${fd.getDate()} ${MESES[fd.getMonth()].slice(0, 3)} ${fd.getFullYear()}`.toUpperCase();
  const tit = String(x.titulo || "Entreno").toUpperCase();
  const titulo = (y, max) => {
    let fs = max; do { g.font = `400 ${fs}px ${BEBAS}`; fs -= 6; } while (g.measureText(tit).width > W - 140 && fs > 80);
    const pl = g.createLinearGradient(0, y - fs, 0, y); pl.addColorStop(0, "#ffffff"); pl.addColorStop(.55, "#e4e6ef"); pl.addColorStop(1, "#a3a6b8");
    g.fillStyle = pl; g.fillText(tit, W / 2, y);
  };
  const numeros = (y, big) => {
    const cols = [[W / 2 - 250, fmtDur(x.durMs), "TIEMPO"], [W / 2 + 250, String(nSeries), "SERIES"]];
    g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(W / 2 - 1.5, y - big * .8, 3, big * 1.05);
    for (const [cx, val, lbl] of cols) {
      g.fillStyle = "#fff"; g.font = `400 ${val.length > 5 ? Math.round(big * .82) : big}px ${BEBAS}`; g.fillText(val, cx, y);
      g.fillStyle = "#b4b4bf"; g.font = `600 32px ${BARLOW}`; g.fillText(espaciado(lbl, 6), cx, y + 58); espaciado("", 0);
    }
  };
  g.textAlign = "center";
  if (foto) {
    // Foto de fondo (recortada para llenar) y oscurecida arriba y abajo para que se lea el texto
    const k = Math.max(W / foto.width, H / foto.height), fw = foto.width * k, fh = foto.height * k;
    g.drawImage(foto, (W - fw) / 2, (H - fh) / 2, fw, fh);
    degradado(0, 520, .7, 0); degradado(880, H, 0, .93);
    const lw = 380; g.drawImage(logo, (W - lw) / 2, 150, lw, lw * logo.height / logo.width);
    g.fillStyle = "#aab0ff"; g.font = `400 50px ${BEBAS}`; g.fillText(espaciado("ENTRENO COMPLETADO", 9), W / 2, 1250); espaciado("", 0);
    titulo(1440, 200);
    numeros(1650, 150);
    g.fillStyle = "#fff"; g.font = `600 38px ${BARLOW}`; g.fillText("@stier_fitness", W / 2, 1800);
    g.fillStyle = "#a0a0ab"; g.font = `500 28px ${BARLOW}`; g.fillText(espaciado(fecha, 4), W / 2, 1850); espaciado("", 0);
  } else {
    // Fondo: negro, brillo azul, franjas del logo y el toro de marca de agua
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    const rg = g.createRadialGradient(W / 2, 0, 0, W / 2, 0, 1000); rg.addColorStop(0, "rgba(88,99,251,.35)"); rg.addColorStop(1, "rgba(88,99,251,0)"); g.fillStyle = rg; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W - 30, -60); g.rotate(.42); g.fillStyle = "#5863fb"; g.fillRect(0, 0, 40, 470); g.fillStyle = "rgba(88,99,251,.5)"; g.fillRect(70, 0, 14, 470); g.restore();
    g.globalAlpha = .07; g.drawImage(emb, W - 760, H - 900, 900, 900 * emb.height / emb.width); g.globalAlpha = 1;
    const lw = 560; g.drawImage(logo, (W - lw) / 2, 250, lw, lw * logo.height / logo.width);
    g.fillStyle = "#8f97ff"; g.font = `400 58px ${BEBAS}`; g.fillText(espaciado("ENTRENO COMPLETADO", 10), W / 2, 830); espaciado("", 0);
    titulo(1060, 270);
    numeros(1400, 210);
    g.fillStyle = "#fff"; g.font = `600 40px ${BARLOW}`; g.fillText("@stier_fitness", W / 2, 1770);
    g.fillStyle = "#7c7c88"; g.font = `500 30px ${BARLOW}`; g.fillText(espaciado(fecha, 4), W / 2, 1824); espaciado("", 0);
  }
  // Nombre de la persona en la esquina de arriba a la izquierda (con la franja azul de la marca)
  const nom = String(x.nombre || "").trim().toUpperCase();
  if (nom) {
    g.textAlign = "left"; g.font = `400 46px ${BEBAS}`;
    let n = nom; while (g.measureText(n).width > 560 && n.length > 3) n = n.slice(0, -1);
    g.fillStyle = "#5863fb"; g.fillRect(64, 70, 8, 46);
    g.fillStyle = "#fff"; g.fillText(espaciado(n, 3), 88, 112); espaciado("", 0);
  }
  return cv;
}
async function mostrarResumen(x) {
  const h = abrirHoja(`<div class="resumen"><h2>¡Entreno completado!</h2>
    <div class="res-tipo"><button data-t="normal" class="on">Normal</button><button data-t="foto">${ico("cam", 15)} Con foto</button></div>
    <div class="res-img"><div class="spin"></div></div>
    <p class="suave" id="res-txt">Súbelo a tu historia y etiqueta a <b>@stier_fitness</b>.</p>
    <div class="fila-btn"><button class="btn" data-r="compartir" disabled>Compartir</button><button class="btn sec" data-r="guardar" disabled>Guardar imagen</button></div>
    <button class="btn-link ancho" data-cerrar>Listo</button></div>`);
  h.classList.add("hoja-resumen");
  const img = h.querySelector(".res-img"), txt = h.querySelector("#res-txt");
  const blobs = { normal: null, foto: null }; let tipo = "normal";
  const botones = on => h.querySelectorAll("[data-r]").forEach(b => b.disabled = !on);
  const ponerTipo = t => { tipo = t; h.querySelectorAll("[data-t]").forEach(b => b.classList.toggle("on", b.dataset.t === t)); };
  const mostrar = t => {
    ponerTipo(t); const b = blobs[t];
    img.innerHTML = b ? `<img src="${URL.createObjectURL(b)}" alt="Resumen del entreno">${t === "foto" ? botonesFoto("Tirar otra", "Galería") : ""}`
      : `<div class="res-elegir"><b>${ico("cam", 36)}</b>Tírate una foto del pump<small>ahora mismo o escoge una de tu galería</small>${botonesFoto()}</div>`;
    txt.hidden = !b; botones(!!b);
  };
  const crear = async (t, foto) => {
    img.innerHTML = `<div class="spin"></div>`; botones(false);
    try { const cv = await tarjetaEntreno(x, foto); blobs[t] = await new Promise(ok => cv.toBlob(ok, "image/jpeg", .92)); }
    catch (e) { console.error(e); img.innerHTML = `<div class="suave">No se pudo crear la imagen.</div>`; return; }
    if (h.querySelector(".res-img")) mostrar(t);
  };
  const usarFoto = async camara => {
    const [f] = await pedirFotos(camara); if (!f) return;
    let foto; try { foto = await cargarImg(URL.createObjectURL(f)); } catch { toast("No se pudo abrir esa foto."); return; }
    await crear("foto", foto);
  };
  h.onclick = async ev => {
    const t = ev.target.closest("[data-t]");
    if (t) { mostrar(t.dataset.t); return; }
    const cam = ev.target.closest("[data-cam]"); if (cam) { usarFoto(cam.dataset.cam === "1"); return; }
    const b = ev.target.closest("[data-r]"), blob = blobs[tipo]; if (!b || !blob) return;
    const nombre = `stier-${x.fecha}${tipo === "foto" ? "-foto" : ""}.jpg`, file = new File([blob], nombre, { type: "image/jpeg" });
    if (b.dataset.r === "compartir" && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text: "Entreno completado 💪 @stier_fitness" }); } catch {}
    } else {
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
      if (b.dataset.r === "compartir") toast("Imagen guardada. Súbela a tu historia 📲");
    }
  };
  await crear("normal");
}

/* Contador de descanso entre series */
let descanso = null;
function empezarDescanso(seg, ejercicio) {
  pararDescanso();
  descanso = { fin: Date.now() + seg * 1000, ejercicio };
  const tick = () => {
    if (!descanso) return;
    const r = Math.max(0, Math.round((descanso.fin - Date.now()) / 1000));
    $("descanso").innerHTML = `<b>${Math.floor(r / 60)}:${pad(r % 60)}</b><span>Descanso<small>${esc(descanso.ejercicio)}</small></span>
      <button data-d="-15">−15</button><button data-d="15">+15</button><button data-d="x">Listo</button>`;
    if (r <= 0) { vibrar([200, 100, 200]); toast("¡A la siguiente serie! 💪"); pararDescanso(); return; }
    descanso.t = setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
  };
  $("descanso").hidden = nombreVista() !== "entreno"; tick();
}
function pararDescanso() { if (descanso?.t) clearTimeout(descanso.t); descanso = null; $("descanso").hidden = true; }
$("descanso").onclick = ev => {
  const b = ev.target.closest("[data-d]"); if (!b || !descanso) return;
  if (b.dataset.d === "x") { pararDescanso(); return; }
  descanso.fin += +b.dataset.d * 1000; clearTimeout(descanso.t);
  const seg = Math.max(1, Math.round((descanso.fin - Date.now()) / 1000)); empezarDescanso(seg, descanso.ejercicio);
};

function vHistorial() {
  cabecera("Mis entrenos", `${st.sesiones.length} registrados`);
  $("vista").innerHTML = btnPapelera(st.me.uid, "display:block;margin:0 auto 10px") + listaSesiones(st.sesiones, 80, true);
}

/* ---------- CLIENTE: Perfil ---------- */
/* ---------- Check-ins semanales ---------- */
/* Check-in cada 6 días (así lo pueden hacer un día antes de cumplir la semana): el temporizador cuenta desde el último */
const SEM_MS = 6 * 24 * 3600 * 1000;
const proxCheckin = f => { const d = parse(f); d.setDate(d.getDate() + 6); return d; };
const tocaCheckin = f => !f || Date.now() >= proxCheckin(f).getTime();
const fmtCuenta = ms => { const m = Math.max(0, Math.ceil(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mm = m % 60;
  return d ? `${d}d ${h}h` : h ? `${h}h ${pad(mm)}m` : `${mm}m`; };
setInterval(() => document.querySelectorAll("[data-cuenta]").forEach(el => {
  const fin = +el.dataset.cuenta, falta = fin - Date.now();
  if (falta <= 0) { el.removeAttribute("data-cuenta"); if (nombreVista?.() !== "chat") render(); return; }
  el.textContent = fmtCuenta(falta); const bar = el.closest(".ck-timer")?.querySelector("i"); if (bar) bar.style.width = (100 - falta / SEM_MS * 100).toFixed(1) + "%";
}), 30000);
function timerCheckin(f, propio) {
  const fin = proxCheckin(f).getTime(), falta = fin - Date.now();
  return `<div class="ck-timer"><div><span>${propio ? "Próximo check-in en" : "Le toca el próximo en"}</span><b data-cuenta="${fin}">${fmtCuenta(falta)}</b></div>
    <div class="barra"><i style="width:${(100 - falta / SEM_MS * 100).toFixed(1)}%"></i></div>
    <small>${DIAS[new Date(fin).getDay()]} ${new Date(fin).getDate()} de ${MESES[new Date(fin).getMonth()]}</small></div>`;
}
function tarjetaCheckin(lista, propio, uid) {
  const u = lista[0], hecho = u && !tocaCheckin(u.fecha);
  const dif = u && lista[1] ? num(u.peso) - num(lista[1].peso) : null;
  const ver = lista.length ? `<button class="btn-link" data-acc="checkins" ${uid ? `data-id="${esc(uid)}"` : ""} style="padding:0">Ver todos (${lista.length}) ›</button>` : "";
  const fin = hecho ? proxCheckin(u.fecha).getTime() : 0;
  const esquina = hecho ? `<span class="ck-pill" title="Próximo check-in: ${DIAS[new Date(fin).getDay()]} ${new Date(fin).getDate()} de ${MESES[new Date(fin).getMonth()]}">${ico("reloj", 12)} <b data-cuenta="${fin}">${fmtCuenta(fin - Date.now())}</b></span>`
    : propio ? `<button class="ck-pill toca" data-acc="hacer-checkin">${u ? "Hacer check-in" : "＋ Primer check-in"}</button>` : "";
  return `<div class="card ck-card"><h3>Check-in${esquina}</h3>
    ${u ? `<div class="ck-ult"><div><small>Último · ${diaHumano(u.fecha).toLowerCase()}</small><b>${esc(u.peso)} lb</b>${dif != null ? `<span class="dif ${dif < 0 ? "baja" : dif > 0 ? "sube" : ""}">${fmtDif(dif)}</span>` : ""}</div><span class="emo" title="${animo(u.animo)[2]}">${animo(u.animo)[1]}</span></div>`
      : `<div class="suave" style="font-size:13.5px">${propio ? "Cada semana dile a tu coach cómo vas: tu peso, cómo te sientes y fotos si quieres." : "Todavía no ha hecho ningún check-in."}</div>`}
    ${ver ? `<div style="margin-top:8px">${ver}</div>` : ""}
    ${hecho || propio ? "" : u ? `<div class="ck-toca">Ya le toca su check-in</div>` : ""}
  </div>`;
}
function vCheckins(v) {
  const uid = st.coach ? v.uid : st.me.uid, lista = st.coach ? st.ver.checkins : st.checkins;
  const c = st.coach ? st.clientes.find(x => x.id === uid) : st.yo;
  cabecera("Check-ins", (c?.nombre || "") + " · " + lista.length + " en total", st.coach ? avatar(c, "p") : "");
  $("vista").innerHTML = (!st.coach && tocaCheckin(lista[0]?.fecha) ? `<button class="btn ancho" data-acc="hacer-checkin" style="margin-bottom:12px">Hacer check-in</button>` : !st.coach ? `<div class="card">${timerCheckin(lista[0].fecha, true)}</div>` : "")
    + (lista.length ? lista.map((k, i) => { const dif = lista[i + 1] ? num(k.peso) - num(lista[i + 1].peso) : null; const fotos = (k.fotos || []).map(fotoOK).filter(Boolean);
      return `<div class="card ck-item"><div class="ck-ult"><div><small>${diaHumano(k.fecha)}</small><b>${esc(k.peso)} lb</b>${dif != null ? `<span class="dif ${dif < 0 ? "baja" : dif > 0 ? "sube" : ""}">${fmtDif(dif)}</span>` : ""}</div><span class="emo">${animo(k.animo)[1]}</span></div>
        ${k.nota ? `<p class="ck-nota">${esc(k.nota)}</p>` : ""}
        ${fotos.length ? `<div class="ck-fotos">${fotos.map(f => `<button data-acc="ver-foto" data-src="${f}" style="background-image:url('${f}')"></button>`).join("")}</div>` : ""}
        <button class="btn-link" data-acc="borrar-checkin" data-id="${esc(k.id)}" style="color:var(--mal);padding:8px 0 0;font-size:13px">Borrar</button></div>`; }).join("")
      : `<div class="vacio"><b>Todavía no hay check-ins</b>${st.coach ? "Cuando tu cliente haga uno, sale aquí y en el chat." : "Haz el primero y tu coach lo ve en el chat."}</div>`);
}
function abrirCheckin() {
  const ult = st.checkins[0];
  let fotos = [];
  const h = abrirHoja(`<h2>Check-in</h2><p class="suave" style="margin-top:-6px">Le llega a tu coach por el chat.</p>
    <form class="frm" id="ck-frm" style="max-width:none">
      <label>Peso de hoy (lb)<input name="peso" type="number" inputmode="decimal" step="0.1" min="60" max="600" required value="${esc(ult?.peso ?? st.yo?.peso ?? "")}"></label>
      <div class="campo"><span class="lbl">¿Cómo te sentiste esta semana?</span><div class="animos">${ANIMOS.map(([n, e, t]) => `<button type="button" data-animo="${n}" class="${n === 4 ? "on" : ""}"><i>${e}</i><small>${t}</small></button>`).join("")}</div></div>
      <label>¿Cómo te fue? (opcional)<textarea name="nota" maxlength="500" placeholder="Entrenos, comida, sueño, algo que quieras contarle…"></textarea></label>
      <div class="campo"><span class="lbl">Fotos de progreso (opcional, hasta 3)</span><div class="ck-fotos" id="ck-fotos"></div>
        <div id="ck-addfoto">${botonesFoto()}</div></div>
      <p class="err" id="ck-err"></p>
      <div class="fila-btn"><button type="button" class="btn sec" data-cerrar>Cancelar</button><button class="btn">Enviar</button></div>
    </form>`);
  const pintarFotos = () => { h.querySelector("#ck-fotos").innerHTML = fotos.map((f, i) => `<button type="button" data-quitar="${i}" style="background-image:url('${f}')"><span>✕</span></button>`).join(""); h.querySelector("#ck-addfoto").hidden = fotos.length >= 3; };
  h.querySelector(".animos").onclick = ev => { const b = ev.target.closest("[data-animo]"); if (!b) return; h.querySelectorAll("[data-animo]").forEach(x => x.classList.toggle("on", x === b)); };
  h.querySelector("#ck-fotos").onclick = ev => { const b = ev.target.closest("[data-quitar]"); if (b) { fotos.splice(+b.dataset.quitar, 1); pintarFotos(); } };
  h.querySelector("#ck-addfoto").onclick = async ev => {
    const b = ev.target.closest("[data-cam]"); if (!b) return;
    const l = await pedirFotos(b.dataset.cam === "1", true);
    for (const f of l.slice(0, 3 - fotos.length)) { try { fotos.push(await achicar(f, 900, .62)); } catch {} } pintarFotos();
  };
  h.querySelector("#ck-frm").onsubmit = async ev => {
    ev.preventDefault();
    const f = new FormData(ev.target), peso = num(f.get("peso"));
    if (!peso || peso < 60 || peso > 600) { h.querySelector("#ck-err").textContent = "Escribe tu peso."; return; }
    const datos = { fecha: hoy(), peso, animo: +(h.querySelector("[data-animo].on")?.dataset.animo || 3), nota: String(f.get("nota") || "").trim().slice(0, 500), fotos };
    const btn = ev.target.querySelector(".btn:not(.sec)"); btn.disabled = true; btn.textContent = "Enviando…";
    const ok = await intentar(async () => {
      await api.guardarCheckin(st.me.uid, datos);
      if (conChat(st.yo)) await api.enviar(st.me.uid, "cliente", { checkin: { peso: datos.peso, animo: datos.animo, nota: datos.nota }, ...(fotos.length ? { fotos } : {}) }, st.yo?.nombre || "");
      await api.guardarCliente(st.me.uid, { peso: datos.peso, ultimoCheckin: datos.fecha });
    }, conChat(st.yo) ? "Check-in enviado ✅ Tu coach lo ve en el chat" : "Check-in enviado ✅");
    if (ok) cerrarHoja(); else { btn.disabled = false; btn.textContent = "Enviar"; }
  };
  pintarFotos();
}

function vPerfil() {
  const c = st.yo, p = st.perfilCoach || {};
  cabecera("");
  const dd = st.plan?.dias || [], ds = diaSugerido(), hoyD = dd[ds];
  const ult = st.checkins[0], toca = tocaCheckin(ult?.fecha), fin = toca ? 0 : proxCheckin(ult.fecha).getTime();
  const ckBtn = toca
    ? `<button class="ck-caja toca" data-acc="hacer-checkin"><em><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></em><span><b>${ult ? "¡Te toca tu check-in!" : "Haz tu primer check-in"}</b><small>Tu peso y cómo te sentiste · 1 minuto</small></span><i>›</i></button>`
    : `<button class="ck-caja" data-acc="checkins"><em><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#3ecf8e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></em><span><b>Check-in listo</b><small>Próximo en <strong data-cuenta="${fin}">${fmtCuenta(fin - Date.now())}</strong></small></span><i>›</i></button>`;
  $("vista").innerHTML = `${tarjetaPerfil(c, st.sesiones, { editable: true, sinStats: true, extra: conCk(c) ? ckBtn : "" })}
    ${hoyD ? `<button class="item hoy-toca" data-acc="ir-rutina"><div class="txt"><small class="eti">Hoy toca · ${hoyD.semana?.length ? esc(diasDe(hoyD)) : "Día " + (ds + 1)}</small><b>${esc(hoyD.titulo)}</b><small>${(hoyD.ejercicios || []).length} ejercicios</small></div><span class="ir">Empezar ›</span></button>` : `<div class="card"><b>Tu rutina está en camino</b><div class="suave" style="font-size:13px">Tu coach la está preparando.</div></div>`}
    <div class="fila-btn" style="margin-bottom:12px"><button class="btn sec" data-acc="stats">Stats</button>${conCk(c) && st.checkins.length ? `<button class="btn sec" data-acc="checkins">Mis check-ins</button>` : ""}</div>
    ${tarjetaDatos(c)}
    ${st.esCoach ? `<button class="btn ancho" data-acc="modo-coach" style="margin-bottom:10px">Volver a modo coach</button>` : `<div class="fila-btn"><button class="btn peligro" data-acc="salir">${DEMO ? "Cambiar a coach (prueba)" : "Salir"}</button></div>`}
    <div class="firma"><img src="iconos/logo-completo.png" alt="STIER Fitness"><span>Coaching 1:1 · Versión ${VERSION}</span></div>`;
}

/* ---------- CLIENTE: esperando aprobación ---------- */
function vEspera() {
  const c = st.yo, rech = c.estado === "rechazado", pausa = c.estado === "pausado";
  cabecera("");
  $("vista").innerHTML = `<div class="card vacio" style="padding:22px 14px">
      <div class="espera-ic">${ico(rech ? "x" : pausa ? "pausa" : "reloj", 40)}</div>
      <b>${rech ? "Tu solicitud no fue aprobada" : pausa ? "Tu cuenta está en pausa" : "Tu coach está revisando tu solicitud"}</b>
      ${rech ? "Si crees que es un error, escríbele a tu coach por Instagram." : pausa ? "Cuando tu coach la active, vuelves a ver tu plan y tu chat." : "Ya le llegó tu información. Apenas te apruebe, aquí mismo vas a ver tu rutina y tu chat."}
    </div>
    ${st.pubs.length ? `<button class="item" data-acc="ir-explorar" style="margin-bottom:12px"><span class="av">${ico("brujula", 18)}</span><div class="txt"><b>Mientras tanto, mira Explorar</b><small>Videos, lecturas y tips de tu coach</small></div><span class="ir">›</span></button>` : ""}
    ${tarjetaPerfil(c, [], { editable: true })}
    ${tarjetaDatos(c)}
    <div class="fila-btn"><button class="btn sec" data-acc="editar-perfil">${ico("editar")} Editar perfil</button><button class="btn peligro" data-acc="salir">Salir</button></div>`;
}

/* ---------- EXPLORAR: videos, lecturas y notas del coach (para todos) ---------- */
const TIPOS_PUB = { video: [ico("play", 14), "Video"], lectura: [ico("doc", 14), "Lectura"], nota: [ico("tip", 14), "Tip"] };
const VISTO_KEY = () => "stier-explorar-visto-" + (st.me?.uid || "");
const pubsNuevas = () => { let v = 0; try { v = +localStorage.getItem(VISTO_KEY()) || 0; } catch {} if (!v) return 0; return st.pubs.filter(p => (aFecha(p.creado)?.getTime() || 0) > v).length; };
function marcarVisto() { try { localStorage.setItem(VISTO_KEY(), String(Date.now())); } catch {} }
function idYoutube(u) {
  const m = String(u || "").match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}
function dominio(u) { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } }
function fuente(u) {
  const d = dominio(u);
  return /instagram\.com$/.test(d) ? "Instagram" : /tiktok\.com$/.test(d) ? "TikTok" : /youtube\.com$|youtu\.be$/.test(d) ? "YouTube" : d;
}
function fechaPub(t) {
  const d = aFecha(t); if (!d) return "";
  const dias = Math.floor((Date.now() - d.getTime()) / 864e5);
  return dias < 1 ? "Hoy" : dias === 1 ? "Ayer" : dias < 7 ? `Hace ${dias} días` : d.getDate() + " " + MESES[d.getMonth()].slice(0, 3) + (d.getFullYear() !== new Date().getFullYear() ? " " + d.getFullYear() : "");
}
function tarjetaPub(p) {
  const co = st.perfilCoach || {}, url = urlOK(p.url), yt = idYoutube(url), img = fotoOK(p.imagen), [ic, nom] = TIPOS_PUB[p.tipo] || TIPOS_PUB.nota;
  let media = "";
  if (yt) media = `<button class="pub-media video" data-acc="ver-video" data-yt="${esc(yt)}" style="background-image:url('https://i.ytimg.com/vi/${esc(yt)}/hqdefault.jpg')" aria-label="Ver video"><span class="play"></span></button>`;
  else if (img && url) media = `<a class="pub-media foto-enlace" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><img src="${img}" alt="" loading="lazy">${p.tipo === "video" ? `<span class="play"></span>` : ""}<span class="ir-a">${esc(fuente(url))} ${ico("flecha", 12)}</span></a>`;
  else if (img) media = `<div class="pub-media"><img src="${img}" alt="" loading="lazy"></div>`;
  else if (p.tipo === "lectura" && url) media = `<a class="pub-media portada-lect" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><span class="ic">${ico("doc", 26)}</span><b>${esc(fuente(url))}</b></a>`;
  if (media && !media.includes("portada-lect")) media = media.replace(/<\/(button|a|div)>$/, '<span class="sello"></span><i class="rayas"></i></$1>');   // toque de marca
  const enlace = url && !yt ? `<a class="pub-enlace" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${p.tipo === "video" ? "Ver en " + esc(fuente(url)) : p.tipo === "lectura" ? "Leer completo" : "Abrir enlace"}<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg></a>` : "";
  return `<article class="pub t-${esc(p.tipo || "nota")}${p.fijada ? " fijada" : ""}${media ? "" : " sin-media"}">
    <div class="pub-cabeza">
      <div class="pub-meta"><span class="tag"><i class="pt"></i>${nom}</span>${p.fijada ? `<span class="pin"><svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M16 3l5 5-3 1-4 4 1 5-2 2-4-4-5 5-1-1 5-5-4-4 2-2 5 1 4-4z"/></svg>Fijada</span>` : ""}<span class="fecha">${fechaPub(p.creado)}</span>
        ${st.coach ? `<button class="pub-menu" data-acc="menu-pub" data-id="${esc(p.id)}" aria-label="Opciones">⋯</button>` : ""}</div>
      ${p.titulo ? `<h3>${esc(p.titulo)}</h3>` : ""}
    </div>
    ${media}
    <div class="pub-cuerpo">
      ${p.texto ? `<p class="pub-txt corto">${conEnlaces(p.texto)}</p><button class="pub-mas" data-acc="mas-pub" hidden>Ver más</button>` : ""}
      <div class="pub-pie">${avatarCoach(co, "p")}<span class="autor"><b>${esc(co.nombre || "Coach")}</b><small>Coach · STIER</small></span>${enlace}</div>
    </div>
  </article>`;
}
function vExplorar() {
  cabecera("Explorar", st.coach ? "Lo ven todos: clientes y no clientes" : "Videos, lecturas y tips de tu coach");
  const f = st.filtroPub, l = st.pubs.filter(p => f === "todo" || p.tipo === f).sort((a, b) => (b.fijada ? 1 : 0) - (a.fijada ? 1 : 0));
  const hay = t => st.pubs.some(p => p.tipo === t);
  const chips = [["todo", "Todo"], ["video", "Videos"], ["lectura", "Lecturas"], ["nota", "Tips"]].filter(([k]) => k === "todo" || hay(k));
  $("vista").innerHTML = `${st.coach ? `<button class="btn ancho" data-acc="nueva-pub" style="margin-bottom:12px">+ Publicar</button>` : ""}
    ${chips.length > 2 ? `<div class="chips izq" style="margin-bottom:12px">${chips.map(([k, n]) => `<button class="chip ${f === k ? "on" : ""}" data-acc="filtro-pub" data-f="${k}">${n}</button>`).join("")}</div>` : ""}
    ${l.length ? l.map(tarjetaPub).join("") : `<div class="card vacio"><b>${st.coach ? "Todavía no has publicado nada" : "Pronto hay contenido aquí"}</b>${st.coach ? "Comparte tus videos, artículos o estudios que recomiendes y tips. Lo ve todo el que tenga cuenta, aunque no sea cliente." : "Tu coach va a compartir videos, lecturas y tips."}</div>`}`;
  requestAnimationFrame(() => document.querySelectorAll(".pub-txt.corto").forEach(el => { if (el.scrollHeight > el.clientHeight + 2) el.nextElementSibling.hidden = false; }));
  if (!st.coach) { marcarVisto(); pintarTabs(); }
}
function editarPub(p) {
  const x = p || { tipo: "video", titulo: "", texto: "", url: "", imagen: null, fijada: false };
  let imagen = fotoOK(x.imagen), tipo = x.tipo || "video";
  const h = abrirHoja(`<h2>${p ? "Editar publicación" : "Nueva publicación"}</h2>
    <form class="frm" id="pub-frm" style="max-width:none">
      <div class="campo"><span class="lbl">Tipo</span><div class="seg" id="pub-tipo">${Object.entries(TIPOS_PUB).map(([k, [ic, n]]) => `<button type="button" data-t="${k}" class="${tipo === k ? "on" : ""}">${ic} ${n}</button>`).join("")}</div></div>
      <label>Título<input name="titulo" maxlength="120" value="${esc(x.titulo || "")}" placeholder="Ej: Cómo hacer el jalón al pecho bien"></label>
      <label>Texto<textarea name="texto" maxlength="3000" rows="5" placeholder="Explica de qué trata, un resumen del artículo, o tu tip…">${esc(x.texto || "")}</textarea></label>
      <label><span id="pub-url-lbl"></span><input name="url" type="url" inputmode="url" value="${esc(x.url || "")}" placeholder="https://…"></label>
      <div class="campo" id="pub-foto-campo"><span class="lbl">Foto (opcional)</span><div id="pub-foto"></div><div id="pub-addfoto">${botonesFoto()}</div></div>
      <label class="check"><input type="checkbox" name="fijada" ${x.fijada ? "checked" : ""}> Fijar arriba de todo</label>
      <p class="err" id="pub-err"></p>
      <div class="fila-btn"><button type="button" class="btn sec" data-cerrar>Cancelar</button><button class="btn">${p ? "Guardar" : "Publicar"}</button></div>
    </form>`);
  const pintar = () => {
    h.querySelectorAll("#pub-tipo [data-t]").forEach(b => b.classList.toggle("on", b.dataset.t === tipo));
    h.querySelector("#pub-url-lbl").textContent = tipo === "video" ? "Enlace del video (YouTube, Instagram o TikTok)" : tipo === "lectura" ? "Enlace del artículo o estudio" : "Enlace (opcional)";
    h.querySelector("#pub-foto").innerHTML = imagen ? `<div class="pub-foto-prev"><img src="${imagen}" alt=""><button type="button" id="pub-quitar">✕</button></div>` : "";
    const q = h.querySelector("#pub-quitar"); if (q) q.onclick = () => { imagen = null; pintar(); };
  };
  h.querySelector("#pub-tipo").onclick = ev => { const b = ev.target.closest("[data-t]"); if (b) { tipo = b.dataset.t; pintar(); } };
  h.querySelector("#pub-addfoto").onclick = async ev => {
    const b = ev.target.closest("[data-cam]"); if (!b) return;
    const [f] = await pedirFotos(b.dataset.cam === "1"); if (!f) return;
    try { let d = await achicar(f, 1280, .75); if (d.length > 700000) d = await achicar(f, 900, .6); imagen = d; pintar(); } catch { toast("No se pudo abrir esa foto."); }
  };
  h.querySelector("#pub-frm").onsubmit = async ev => {
    ev.preventDefault();
    const f = new FormData(ev.target), err = h.querySelector("#pub-err");
    const datos = { tipo, titulo: String(f.get("titulo") || "").trim().slice(0, 120), texto: String(f.get("texto") || "").trim().slice(0, 3000), url: String(f.get("url") || "").trim().slice(0, 500), imagen: imagen || null, fijada: !!f.get("fijada") };
    if (datos.url && !urlOK(datos.url)) { err.textContent = "El enlace tiene que empezar con https://"; return; }
    if (tipo !== "nota" && !datos.url) { err.textContent = tipo === "video" ? "Pega el enlace del video." : "Pega el enlace del artículo."; return; }
    if (!datos.titulo && !datos.texto) { err.textContent = "Escribe un título o un texto."; return; }
    const btn = ev.target.querySelector(".btn:not(.sec)"); btn.disabled = true; btn.textContent = "Guardando…";
    if (await intentar(() => api.guardarPublicacion(p?.id || null, datos), p ? "Publicación guardada ✅" : "Publicado ✅ Ya lo ven todos")) { cerrarHoja(); st.filtroPub = "todo"; }
    else { btn.disabled = false; btn.textContent = p ? "Guardar" : "Publicar"; }
  };
  pintar();
}

/* ---------- Fotos (se achican antes de guardarse) ---------- */
// camara = true abre la cámara directo para tirarla al momento; si no, la galería
function pedirFotos(camara, multiple = false) {
  return new Promise(res => {
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*";
    if (camara) inp.setAttribute("capture", "environment"); else inp.multiple = multiple;
    inp.onchange = () => res([...inp.files]); inp.click();
  });
}
const botonesFoto = (txtCam = "Tomar foto", txtGal = "Galería") => `<div class="fila-foto"><button type="button" class="btn sec chico" data-cam="1">${ico("cam")} ${txtCam}</button><button type="button" class="btn sec chico" data-cam="0">${ico("gal")} ${txtGal}</button></div>`;
function achicar(file, max, calidad) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement("canvas"); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
      res(cv.toDataURL("image/jpeg", calidad));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("No se pudo leer la foto.")); };
    img.src = url;
  });
}
async function achicarCuadrada(file, lado) {
  const d = await achicar(file, lado * 2, .9);
  return new Promise(res => { const img = new Image(); img.onload = () => {
    const s = Math.min(img.width, img.height), cv = document.createElement("canvas"); cv.width = cv.height = lado;
    cv.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, lado, lado); res(cv.toDataURL("image/jpeg", .82)); }; img.src = d; });
}
function pedirFoto(para) { st.archivoPara = para; $("archivo").value = ""; $("archivo").click(); }
$("archivo").onchange = async () => {
  const f = $("archivo").files[0]; if (!f) return;
  try {
    if (st.archivoPara === "chat") {
      let d = await achicar(f, 1280, .75); if (d.length > 850000) d = await achicar(f, 900, .6);
      const uid = st.chatUid; toast("Enviando foto…");
      await api.enviar(uid, st.coach ? "coach" : "cliente", { foto: d }, nombreChat(uid));
    } else {
      const d = await achicarCuadrada(f, 320);
      if (st.archivoPara === "coach") await api.guardarCoach({ foto: d }); else await api.guardarCliente(st.me.uid, { foto: d });
      toast("Foto actualizada ✅");
    }
  } catch (e) { toast(msgError(e)); }
};

/* =====================================================================
   Acciones (botones con data-acc)
   ===================================================================== */
const ACC = {
  "invitar": () => {
    const h = abrirHoja(`<h2>Invitar cliente</h2><p class="suave" style="margin-top:-6px">Cuando cree su cuenta con este correo, entra directo sin esperar aprobación.</p>
      <form class="frm" id="inv-frm" style="max-width:none"><label>Correo del cliente<input name="email" type="email" required autocomplete="off"></label>
      <label>Nombre (para reconocerlo)<input name="nombre" maxlength="60"></label>
      <div class="fila-btn"><button type="button" class="btn sec" data-cerrar>Cancelar</button><button class="btn">Invitar</button></div></form>`);
    h.querySelector("#inv-frm").onsubmit = async ev => {
      ev.preventDefault(); const f = new FormData(ev.target);
      const e = String(f.get("email")).trim().toLowerCase(), n = String(f.get("nombre") || "").trim();
      if (await intentar(() => api.invitar(e, n), "Invitación lista ✉️ Mándale el enlace de la app")) cerrarHoja();
    };
  },
  "quitar-inv": async b => { if (await confirmar(`¿Quitar la invitación de ${b.dataset.id}?`, "Quitar", true)) intentar(() => api.quitarInvitacion(b.dataset.id)); },
  "tipo-cliente": b => {
    const c = st.clientes.find(x => x.id === b.dataset.id); if (!c) return;
    const p = b.dataset.p === "1"; if (p === esPremium(c)) return;
    intentar(() => api.guardarCliente(c.id, { premium: p, conChat: p, conCheckins: p }),
      p ? `${(c.nombre || "").split(" ")[0]} ahora es Premium` : `${(c.nombre || "").split(" ")[0]} ahora es Normal: arma su propia rutina`);
  },
  "mi-rutina-cliente": () => { if (!armaSuRutina()) return; st.edit = null; ir({ v: "plan", uid: st.me.uid }); },
  "servicio": b => {
    const c = st.clientes.find(x => x.id === b.dataset.id); if (!c) return;
    const campo = b.dataset.campo, nuevo = c[campo] !== true, nom = campo === "conChat" ? "Chat" : "Check-ins";
    intentar(() => api.guardarCliente(c.id, { [campo]: nuevo }), `${nom} ${nuevo ? "activado ✅" : "desactivado"}`);
  },
  "aprobar": b => intentar(() => api.guardarCliente(b.dataset.id, { estado: "activo" }), "Cliente activo ✅"),
  "rechazar": async b => { if (await confirmar("¿Rechazar esta solicitud?", "Rechazar", true)) intentar(() => api.guardarCliente(b.dataset.id, { estado: "rechazado" })); },
  "pausar": async b => { if (await confirmar("¿Pausar a este cliente? No podrá registrar entrenos ni escribir.", "Pausar")) intentar(() => api.guardarCliente(b.dataset.id, { estado: "pausado" }), "Cliente en pausa"); },
  "quitar-cliente": async b => {
    const c = st.clientes.find(x => x.id === b.dataset.id);
    if (!await confirmar(`¿Quitar a ${c?.nombre || "este cliente"}? Pierde el acceso. Su historial queda guardado.`, "Quitar", true)) return;
    if (await intentar(() => api.guardarCliente(b.dataset.id, { estado: "rechazado" }), "Cliente quitado")) atras();
  },
  "abrir-cliente": b => ir({ v: "cliente", uid: b.dataset.id }),
  "chat-cliente": b => ir({ v: "chat", uid: b.dataset.id }),
  "editar-plan": b => { st.edit = null; ir({ v: "plan", uid: b.dataset.id }); },
  "nuevo-chat": () => {
    const l = st.clientes.filter(c => c.estado === "activo").sort((a, b) => (a.nombre || "").localeCompare(b.nombre || "", "es"));
    const h = abrirHoja(`<h2>Nuevo chat</h2><div class="lista">${l.length ? l.map(c => `<button class="item" data-nc="${esc(c.id)}">${avatar(c)}<div class="txt"><b>${esc(c.nombre)}</b><small>${esc(c.objetivo || c.email)}</small></div></button>`).join("")
      : `<div class="vacio">No tienes clientes activos todavía.</div>`}</div>`);
    h.onclick = ev => { const x = ev.target.closest("[data-nc]"); if (!x) return; h.onclick = null; cerrarHoja(); ir({ v: "chat", uid: x.dataset.nc }); };
  },
  "msg": async b => {
    const m = st.mensajes.find(x => x.id === b.dataset.id); if (!m) return;
    if (await confirmar("¿Borrar este mensaje?", "Borrar", true)) intentar(() => api.borrarMensaje(st.chatUid, m.id));
  },
  "foto-chat": () => pedirFoto("chat"),
  "foto-perfil": () => pedirFoto("perfil"),
  "foto-coach": () => pedirFoto("coach"),
  "editar-perfil": b => {
    const uid = st.coach ? b.dataset.id : st.me.uid;
    const c = st.coach ? st.clientes.find(x => x.id === uid) : st.yo; if (!c) return;
    const h = abrirHoja(`<h2>${st.coach ? "Datos de " + esc(c.nombre) : "Editar perfil"}</h2><form class="frm" id="pf-frm" style="max-width:none">${camposPerfilHTML(c)}
      <div class="fila-btn"><button type="button" class="btn sec" data-cerrar>Cancelar</button><button class="btn">Guardar</button></div></form>`);
    h.querySelector("#pf-frm").onsubmit = async ev => {
      ev.preventDefault(); const x = leerPerfil(ev.target);
      const falta = st.coach ? (x.nombre ? "" : "Falta el nombre.") : [0, 1, 2].map(i => faltaEnPaso(i, x)).find(Boolean);
      if (falta) { toast(falta); return; }
      if (await intentar(() => api.guardarCliente(uid, x), st.coach ? "Datos guardados ✅" : "Perfil actualizado ✅")) cerrarHoja();
    };
  },
  "editar-coach": () => {
    const p = st.perfilCoach || {};
    const h = abrirHoja(`<h2>Mi perfil de coach</h2><form class="frm" id="co-frm" style="max-width:none">
      <label>Nombre<input name="nombre" maxlength="60" required value="${esc(p.nombre || "")}"></label>
      <label>Bio (la ven tus clientes)<textarea name="bio" maxlength="400" placeholder="Tu experiencia, cómo trabajas, cuándo contestas…">${esc(p.bio || "")}</textarea></label>
      <div class="fila-btn"><button type="button" class="btn sec" data-cerrar>Cancelar</button><button class="btn">Guardar</button></div></form>`);
    h.querySelector("#co-frm").onsubmit = async ev => {
      ev.preventDefault(); const f = new FormData(ev.target);
      if (await intentar(() => api.guardarCoach({ nombre: String(f.get("nombre")).trim().slice(0, 60), bio: String(f.get("bio") || "").trim().slice(0, 400) }), "Perfil guardado ✅")) cerrarHoja();
    };
  },
  "avisos": b => alternarAvisos(b),
  "stats": () => abrirStats(),
  "ir-explorar": () => irTab("explorar"),
  "nueva-pub": () => editarPub(null),
  "editar-pub": b => editarPub(st.pubs.find(p => p.id === b.dataset.id)),
  "borrar-pub": async b => { if (await confirmar("¿Borrar esta publicación? Nadie la va a ver más.", "Borrar", true)) intentar(() => api.borrarPublicacion(b.dataset.id), "Publicación borrada"); },
  "fijar-pub": b => { const p = st.pubs.find(x => x.id === b.dataset.id); if (p) intentar(() => api.guardarPublicacion(p.id, { fijada: !p.fijada }), p.fijada ? "Ya no está fijada" : "Fijada arriba 📌"); },
  "filtro-pub": b => { st.filtroPub = b.dataset.f; render(); },
  "ver-video": b => { const id = b.dataset.yt; b.outerHTML = `<div class="pub-media video"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&playsinline=1" title="Video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`; },
  "mas-pub": b => { const a = b.closest(".pub").classList.toggle("abierta"); b.textContent = a ? "Ver menos" : "Ver más"; },
  "menu-pub": b => {
    const p = st.pubs.find(x => x.id === b.dataset.id); if (!p) return;
    const h = abrirHoja(`<h2>${esc(p.titulo || "Publicación")}</h2><div class="lista menu-hoja">
      <button class="item" data-m="fijar"><span class="av">${ico("pin", 18)}</span><div class="txt"><b>${p.fijada ? "Desfijar" : "Fijar arriba"}</b></div></button>
      <button class="item" data-m="editar"><span class="av">${ico("editar", 18)}</span><div class="txt"><b>Editar</b></div></button>
      <button class="item" data-m="borrar"><span class="av" style="color:var(--mal)">${ico("papelera", 18)}</span><div class="txt"><b style="color:var(--mal)">Borrar</b></div></button></div>`);
    h.onclick = ev => { const x = ev.target.closest("[data-m]"); if (!x) return; h.onclick = null; cerrarHoja();
      ACC[{ fijar: "fijar-pub", editar: "editar-pub", borrar: "borrar-pub" }[x.dataset.m]]({ dataset: { id: p.id } }); };
  },
  "modo-cliente": () => cambiarModo(true),
  "modo-coach": () => cambiarModo(false),
  "mi-rutina": async () => {
    if (!st.miPerfil) {   // la rutina propia necesita su perfil de cliente
      const p = st.perfilCoach || {};
      if (!await intentar(() => api.crearCliente(st.me.uid, { nombre: p.nombre || "Coach STIER", email: st.me.email, estado: "activo", objetivo: "Fuerza", nivel: "Avanzado", diasSemana: 4 }))) return;
    }
    st.edit = null; ir({ v: "plan", uid: st.me.uid });
  },
  "salir": async () => { if (DEMO || await confirmar("¿Salir de tu cuenta?", "Salir")) api.salir(); },
  "ir-chat": () => irTab("chat"),
  "ir-rutina": () => { st.diaSel = diaSugerido(); empezarEntreno(st.diaSel); irTab("entreno"); },
  "empezar": () => { empezarEntreno(st.diaSel); render(); },
  "descanso-manual": () => {
    const h = abrirHoja(`<h2>Descanso</h2><div class="desc-opc">${[[30, "0:30"], [60, "1:00"], [90, "1:30"], [120, "2:00"], [180, "3:00"], [240, "4:00"]].map(([sg, t]) => `<button data-sg="${sg}">${t}</button>`).join("")}</div>
      <button class="btn sec ancho" data-cerrar style="margin-top:12px">Cancelar</button>`);
    h.onclick = ev => { const b = ev.target.closest("[data-sg]"); if (!b) return; h.onclick = null; cerrarHoja(); empezarDescanso(+b.dataset.sg, "Descanso"); };
  },
  "cancelar-entreno": () => {
    const dia = st.diaSel, copia = localStorage.getItem(claveBorr(dia));
    let borr = null; try { borr = JSON.parse(copia); } catch {}
    const enPap = borr ? aPapelera(st.me.uid, { tipo: "curso", dia, titulo: st.plan?.dias?.[dia]?.titulo || "Entreno", datos: borr }) : null;
    localStorage.removeItem(claveBorr(dia)); pararDescanso(); render();
    toast("Entreno a la papelera (24 h)", 6000, { txt: "Deshacer", fn: async () => { if (copia) localStorage.setItem(claveBorr(dia), copia); st.diaSel = dia; render();
      const ref = await enPap; if (ref?.id) api.quitarPapelera(st.me.uid, ref.id).catch(() => {}); } });
  },
  "pausa": () => {
    const i = st.diaSel, b = leerBorr(i); if (!b?.inicio) return;
    if (b.pausa) { const ya = b.pausa - b.inicio; b.inicio = Date.now() - ya; b.pausa = null; if (b.autoPausa) { b.limite = ya + LIMITE_MS; b.autoPausa = false; } toast("▶ Seguimos. El tiempo corre otra vez"); }
    else { b.pausa = Date.now(); pararDescanso(); toast("⏸ Entreno en pausa"); }
    guardarBorr(i, b); vibrar(30); const y = scrollY; render(); scrollTo(0, y);
  },
  "papelera": b => abrirPapelera(b.dataset.uid),
  "ir-clientes": () => irTab("clientes"),
  "historial": () => ir({ v: "historial" }),
  "checkins": b => ir({ v: "checkins", uid: b.dataset.id }),
  "hacer-checkin": () => abrirCheckin(),
  "borrar-checkin": async b => { if (!await confirmar("¿Borrar este check-in?", "Borrar", true)) return; const uid = st.coach ? st.ver.uid : st.me.uid; intentar(() => api.borrarCheckin(uid, b.dataset.id), "Check-in borrado"); },
  "ver-foto": b => abrirHoja(`<img src="${b.dataset.src}" alt="Foto" style="width:100%;border-radius:14px;display:block"><button class="btn sec ancho" data-cerrar style="margin-top:10px">Cerrar</button>`),
  "dia": b => { st.diaSel = +b.dataset.d; pararDescanso(); render(true); },
  "serie": b => marcarSerie(b),
  "terminar": () => terminarEntreno(),
  "borrar-sesion": async b => {
    if (!await confirmar("¿Borrar este entreno? Queda 24 horas en la papelera por si te equivocas.", "Borrar", true)) return;
    const uid = st.coach ? st.ver.uid : st.me.uid, lista = st.coach ? st.ver.sesiones : st.sesiones, ses = lista.find(x => x.id === b.dataset.id);
    const ok = await intentar(() => api.borrarSesion(uid, b.dataset.id));
    if (ok && ses) {
      const { creado, ...sesion } = ses; aPapelera(uid, { tipo: "guardado", dia: ses.dia ?? null, titulo: ses.titulo || "Entreno", datos: sesion });
      toast("Entreno en la papelera (24 h)", 6000, { txt: "Ver papelera", fn: () => abrirPapelera(uid) }); render();
    }
  },
  // Editor de plan
  "dia-nuevo": () => { st.edit.plan.dias.push({ titulo: "", ejercicios: [nuevoEj()] }); st.edit.sucio = true; render(); },
  "dia-borrar": async b => { if (await confirmar("¿Borrar este día del plan?", "Borrar", true)) { st.edit.plan.dias.splice(+b.dataset.d, 1); st.edit.sucio = true; render(); } },
  "dia-mover": b => { moverEn(st.edit.plan.dias, +b.dataset.d, +b.dataset.m); st.edit.sucio = true; render(); },
  "ej-nuevo": b => { st.edit.plan.dias[+b.dataset.d].ejercicios.push(nuevoEj()); st.edit.sucio = true; render(); },
  "ej-borrar": b => { st.edit.plan.dias[+b.dataset.d].ejercicios.splice(+b.dataset.j, 1); st.edit.sucio = true; render(); },
  "ej-mover": b => { moverEn(st.edit.plan.dias[+b.dataset.d].ejercicios, +b.dataset.j, +b.dataset.m); st.edit.sucio = true; render(); },
  "plan-cancelar": async () => { if (!st.edit?.sucio || await confirmar("¿Salir sin guardar los cambios?", "Salir sin guardar", true)) { st.edit = null; atras(); } },
  "plan-guardar": () => guardarPlan(),
  "ed-dias": b => { st.edit.diasSemana = +b.dataset.n; st.edit.sucio = true; render(); },
  "ed-sem": b => { const d = st.edit.plan.dias[+b.dataset.d], k = +b.dataset.k; d.semana = (d.semana || []).includes(k) ? d.semana.filter(x => x !== k) : [...(d.semana || []), k]; st.edit.sucio = true; render(); },
  "plantilla": () => {
    const h = abrirHoja(`<h2>Usar plantilla</h2><p class="suave" style="margin-top:-6px">Reemplaza lo que hay en el editor. Después la ajustas a este cliente.</p>
      <div class="lista">${Object.keys(PLANTILLAS).map(k => `<button class="item" data-pl="${esc(k)}"><span class="av">${ico("rutina", 18)}</span><div class="txt"><b>${esc(k)}</b><small>${PLANTILLAS[k].dias.map(d => d.titulo).join(" · ")}</small></div></button>`).join("")}</div>`);
    h.onclick = ev => { const x = ev.target.closest("[data-pl]"); if (!x) return; h.onclick = null; cerrarHoja();
      st.edit.plan = structuredClone(PLANTILLAS[x.dataset.pl]); st.edit.sucio = true; render(); };
  },
  "copiar-plan": () => {
    const l = st.clientes.filter(c => c.plan && c.id !== st.edit.uid);
    const h = abrirHoja(`<h2>Copiar plan de…</h2><div class="lista">${l.length ? l.map(c => `<button class="item" data-cp="${esc(c.id)}">${avatar(c)}<div class="txt"><b>${esc(c.nombre)}</b><small>${esc(c.plan)}</small></div></button>`).join("")
      : `<div class="vacio">Ningún otro cliente tiene plan todavía.</div>`}</div>`);
    h.onclick = async ev => { const x = ev.target.closest("[data-cp]"); if (!x) return; h.onclick = null; cerrarHoja();
      try { const p = await api.getPlan(x.dataset.cp); if (p) { delete p.actualizado; st.edit.plan = p; st.edit.sucio = true; render(); toast("Plan copiado. Ajústalo y guarda."); } } catch (e) { toast(msgError(e)); } };
  }
};
$("vista").addEventListener("click", ev => {
  if (ev.target.closest("a")) return;
  const b = ev.target.closest("[data-acc]"); if (!b) return;
  ev.preventDefault();
  ACC[b.dataset.acc]?.(b, ev);
});

/* ---------- Actualizarse sola al volver a la app (como el calendario) ---------- */
async function buscarVersion() {
  if (DEMO) return;
  try { const r = await fetch("version.json?t=" + Date.now(), { cache: "no-store" }); const { v } = await r.json(); if (v > VERSION) location.reload(); } catch {}
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) buscarVersion(); });
if ("serviceWorker" in navigator && !DEMO) navigator.serviceWorker.register("sw.js").catch(() => {});

/* ---------- Notificaciones push (las manda el programa de avisos en GitHub cada ~5 min) ---------- */
const soportaAvisos = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const enIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const instalada = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const llaveU8 = b64 => { const x = atob((b64 + "=".repeat((4 - b64.length % 4) % 4)).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(x, c => c.charCodeAt(0)); };
const hashTxt = t => { let h = 5381; for (const c of t) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
async function miSuscripcion() { try { const reg = await navigator.serviceWorker.ready; return await reg.pushManager.getSubscription(); } catch { return null; } }
/* Campana arriba a la izquierda: abre todo lo de notificaciones */
async function pintarCampana() {
  const c = $("top-campana"); if (!c) return;
  const on = !DEMO && soportaAvisos() && Notification.permission === "granted" && !!(await miSuscripcion());
  c.classList.toggle("on", on);
  c.classList.toggle("falta", !on && !DEMO && soportaAvisos() && Notification.permission !== "denied");
}
function abrirAvisos() {
  const h = abrirHoja(`<h2>Notificaciones</h2>${tarjetaAvisos(true)}<button class="btn-link ancho" data-cerrar style="margin-top:8px">Cerrar</button>`);
  h.onclick = ev => { const b = ev.target.closest("#av-btn"); if (b) alternarAvisos(b).then(pintarCampana); };
  pintarAvisos();
}
function tarjetaAvisos(suelto) {
  if (suelto) return `<div class="suave" id="av-msg" style="font-size:14px;margin:-4px 0 14px">${st.coach
    ? "Te avisamos cuando un cliente te escribe, hace su check-in o pide acceso."
    : "Te avisamos cuando tu coach te escribe o te cambia la rutina, y cuando te toca el check-in."}</div>
    <button class="btn ancho" id="av-btn">…</button>`;
  return `<div class="card"><h3>Notificaciones</h3><div class="suave" id="av-msg" style="font-size:13.5px;margin-bottom:10px">${st.coach
    ? "Te avisamos cuando un cliente te escribe, hace su check-in o pide acceso."
    : "Te avisamos cuando tu coach te escribe o te cambia la rutina, y te recordamos el check-in."}</div>
    <button class="btn sec ancho" id="av-btn" data-acc="avisos">…</button></div>`;
}
async function pintarAvisos() {
  const b = $("av-btn"), m = $("av-msg"); if (!b) return;
  b.disabled = false;
  if (DEMO) { b.textContent = "Activar notificaciones"; b.dataset.on = ""; return; }
  if (!soportaAvisos()) {
    b.disabled = true; b.textContent = "No disponibles en este navegador";
    if (enIOS) m.textContent = !instalada() ? "En iPhone primero añade la app a la pantalla de inicio (Safari → Compartir → Añadir a pantalla de inicio) y ábrela desde ahí." : "Necesitas iOS 16.4 o más nuevo.";
    return;
  }
  if (Notification.permission === "denied") {
    b.disabled = true; b.textContent = "Notificaciones bloqueadas";
    m.textContent = "Las bloqueaste antes. Actívalas en los Ajustes del teléfono → Notificaciones → STIER.";
    return;
  }
  const sub = Notification.permission === "granted" ? await miSuscripcion() : null;
  if (!$("av-btn")) return;
  b.textContent = sub ? "Activadas · toca para apagar" : "Activar notificaciones";
  b.classList.toggle("on", !!sub); b.dataset.on = sub ? "1" : "";
}
async function alternarAvisos(b) {
  if (DEMO) { toast("En la vista de prueba no hay notificaciones."); return; }
  if (!soportaAvisos()) return;
  const id = sub => st.me.uid + "_" + hashTxt(sub.endpoint);
  if (b.dataset.on === "1") {
    b.disabled = true;
    const sub = await miSuscripcion();
    if (sub) { await api.borrarSuscripcion(id(sub)).catch(() => {}); await sub.unsubscribe().catch(() => {}); }
    toast("Notificaciones apagadas"); return pintarAvisos();
  }
  const pedido = Notification.requestPermission();   // tiene que ser lo primero del toque (iPhone)
  b.disabled = true; b.textContent = "Activando…";
  try {
    if (await pedido !== "granted") return pintarAvisos();
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: llaveU8(VAPID) });
    const j = sub.toJSON();
    await api.guardarSuscripcion(id(sub), { uid: st.me.uid, email: st.me.email, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
    toast("¡Listo! Te van a llegar las notificaciones 🔔");
  } catch (e) { console.warn(e); toast("No se pudieron activar. Intenta otra vez."); }
  pintarAvisos();
}

$("top-campana").onclick = () => abrirAvisos();
$("top-editar").onclick = ev => ACC[ev.currentTarget.dataset.acc]?.(ev.currentTarget, ev);
iniciar();
