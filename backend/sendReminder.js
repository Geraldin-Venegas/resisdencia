// sendReminder.js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
const admin = require("firebase-admin");
const { readFileSync } = require("fs");
const cron = require("node-cron");
const fetch = require("node-fetch"); // si node >=18 puedes usar global fetch; dejo esto por compatibilidad

async function getClienteById(clienteId) {
  if (!clienteId) return null;
  const doc = await db.collection("clientes").doc(clienteId).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

// ----------------- CONFIG & FIREBASE -----------------
const TEST_DATE = process.env.TEST_DATE || null; // ejemplo: "2025-11-12"
const FORCE_RUN = process.env.FORCE_RUN === "true";

const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT || "./firebase-key.json";
admin.initializeApp({
  credential: admin.credential.cert(require(serviceAccountPath)),
});
const db = admin.firestore();

// Nodemailer transport
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_SECURE === "true", // true para 465
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

// Verificar transport (útil para debug)
transporter.verify().then(() => {
  console.log("SMTP conectado correctamente.");
}).catch(err => {
  console.warn("Advertencia: no se pudo verificar el SMTP. Revisar credenciales.", err);
});

// ----------------- HELPERS -----------------
function parseFlexibleDate(value) {
  // Normaliza string / timestamp / Firestore timestamp
  if (!value) return null;
  // Firestore Timestamp
  if (typeof value === "object" && value.seconds) return new Date(value.seconds * 1000);
  // Date object
  if (value instanceof Date) return value;
  // ISO-like string
  if (typeof value === "string") {
    // Aceptar 'YYYY-MM-DD' o 'DD/MM/YYYY' o ISO con hora
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(value + "T00:00:00");
    if (/^\d{4}-\d{2}-\d{2}T/.test(value)) return new Date(value);
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
      const [d,m,y] = value.split("/");
      return new Date(`${y}-${m}-${d}T00:00:00`);
    }
    const maybe = new Date(value);
    if (!isNaN(maybe)) return maybe;
  }
  return null;
}

function dateToYMD(d) {
  if (!d) return "";
  const dt = new Date(d);
  const y = dt.getFullYear();
  const m = String(dt.getMonth()+1).padStart(2,"0");
  const day = String(dt.getDate()).padStart(2,"0");
  return `${y}-${m}-${day}`;
}

function daysDiff(a, b) {
  // número de días enteros: (b - a)
  const A = new Date(a); A.setHours(0,0,0,0);
  const B = new Date(b); B.setHours(0,0,0,0);
  const ms = B - A;
  return Math.floor(ms / (1000*60*60*24));
}

function applyTemplate(text = "", vars = {}) {
  let out = text || "";
  Object.keys(vars).forEach(k => {
    const re = new RegExp(`{{\\s*${k}\\s*}}`, "gi");
    out = out.replace(re, vars[k] ?? "");
  });
  return out;
}

async function alreadySent(pagoId, tipo, clienteEmail) {
  // Busca en historialCorreos si ya existe un registro (para evita duplicados)
  try {
    const q = db.collection("historialCorreos")
      .where("pagoId", "==", pagoId)
      .where("tipo", "==", tipo)
      .where("clienteEmail", "==", clienteEmail)
      .limit(1);
    const snap = await q.get();
    return !snap.empty;
  } catch (err) {
    console.warn("Error comprobando historialCorreos:", err);
    return false; // en caso de fallo no bloquear envío (mejor enviar que no)
  }
}

// ----------------- SEND MAIL (core) -----------------
async function sendMailFromTemplate(remitente, plantilla, pago) {
  const clienteEmail = pago.clienteEmail || pago.cliente || pago.email;
  const clienteNombre = pago.clienteNombre || pago.cliente || "";
  const vars = {
    nombreDelCliente: clienteNombre,
    cantidad: pago.monto != null ? `$${Number(pago.monto).toFixed(2)}` : "",
    fechaDeVencimiento: pago.fechaVencimiento ? dateToYMD(parseFlexibleDate(pago.fechaVencimiento)) : "",
    fechaPago: pago.fechaPago ? dateToYMD(parseFlexibleDate(pago.fechaPago)) : "",
    numeroDeFactura: pago.numeroFactura || pago.numero || "",
    descripcion: pago.descripcion || "",
    nombreDeEmpresa: remitente.nombreUsuario || remitente.nombre || process.env.FROM_NAME || "Empresa"
  };

  const subject = applyTemplate(plantilla.asunto || plantilla.subject || "", vars);
  const bodyHtml = applyTemplate(plantilla.cuerpo || plantilla.body || "", vars);

  const fromEmail = process.env.FROM_EMAIL || remitente.correo || remitente.email;
  const fromName = process.env.FROM_NAME || remitente.nombreUsuario || remitente.nombre || "Empresa";

  const mailOptions = {
    from: `"${fromName}" <${fromEmail}>`,
    to: clienteEmail,
    subject,
    html: `<div style="font-family: Arial, sans-serif; white-space: pre-wrap;">${bodyHtml}</div>`,
    text: (bodyHtml || "").replace(/<\/?[^>]+(>|$)/g, "") // fallback plano
  };

  const info = await transporter.sendMail(mailOptions);
  // guardar historial
  await db.collection("historialCorreos").add({
    remitenteEmail: remitente.correo || remitente.email || fromEmail,
    remitenteId: remitente.id || null,
    clienteEmail,
    clienteNombre,
    plantillaId: plantilla.id || null,
    plantillaNombre: plantilla.nombre || "",
    tipo: plantilla.tipo || "",
    asunto: subject,
    cuerpo: bodyHtml,
    mensajeNodemailer: info,
    pagoId: pago.id || pago.pagoId || null,
    creadoEn: admin.firestore.FieldValue.serverTimestamp()
  });
  return info;
}

// ----------------- ENDPOINT /api/send-reminder -----------------
const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.post("/api/send-reminder", async (req, res) => {
  try {
    const { tipoEnvio, remitenteId, remitenteEmail, plantillaId, pago } = req.body;
    if (!remitenteId && !remitenteEmail) return res.status(400).json({ success:false, message: "Falta remitenteId o remitenteEmail" });
    //if (!pago || !pago.clienteEmail) return res.status(400).json({ success:false, message: "Falta información del pago / clienteEmail" });
    if (!pago || !pago.clienteId)
      return res.status(400).json({ success:false, message: "Falta clienteId en el pago" });

    const cliente = await getClienteById(pago.clienteId);
    if (!cliente || !cliente.email)
      return res.status(400).json({ success:false, message: "Cliente sin correo válido" });

    // cargar remitente admin
    let remitenteDoc = null;
    if (remitenteId) {
      const d = await db.collection("usuarios").doc(remitenteId).get();
      if (!d.exists) return res.status(403).json({ success:false, message: "Remitente no encontrado por id" });
      remitenteDoc = { id: d.id, ...d.data() };
    } else {
      const q = db.collection("usuarios").where("correo", "==", remitenteEmail).limit(1);
      const snap = await q.get();
      if (snap.empty) return res.status(403).json({ success:false, message: "Remitente no encontrado por correo" });
      const d = snap.docs[0];
      remitenteDoc = { id: d.id, ...d.data() };
    }
    if (remitenteDoc.role !== "admin" && remitenteDoc.role !== "superadmin") {
      return res.status(403).json({ success:false, message: "Remitente no autorizado (no es admin)." });
    }

    // cargar plantilla (si plantillaId o por tipoEnvio)
    let plantilla = null;
    if (plantillaId) {
      const tdoc = await db.collection("plantillasCorreo").doc(plantillaId).get();
      if (tdoc.exists) plantilla = { id: tdoc.id, ...tdoc.data() };
    } else if (tipoEnvio) {
      const q = db.collection("plantillasCorreo").where("tipo", "==", tipoEnvio).where("activa","==",true).limit(1);
      const snap = await q.get();
      if (!snap.empty) plantilla = { id: snap.docs[0].id, ...snap.docs[0].data() };
    }
    if (!plantilla) return res.status(404).json({ success:false, message: "No se encontró plantilla." });

    // saneamiento básico del pago
    const pagoSanit = { ...pago };
    pagoSanit.monto = (pagoSanit.monto == null) ? 0 : Number(pagoSanit.monto);
    pagoSanit.fechaVencimiento = pagoSanit.fechaVencimiento || pagoSanit.fecha_de_vencimiento || "";
    pagoSanit.fechaPago = pagoSanit.fechaPago || pagoSanit.fecha_pago || "";
    pagoSanit.clienteEmail = cliente.email;
    pagoSanit.clienteNombre = cliente.nombre || "";
    pagoSanit.numeroFactura = pagoSanit.numeroFactura || pagoSanit.numero || "";

    // evitar envíos duplicados consultando historialCorreos
    const pagoIdParaHist = pagoSanit.id || pagoSanit.pagoId || null;
    const tipoParaHist = plantilla.tipo || tipoEnvio || "auto";
    const esEnvioManual = true; // endpoint llamado por botón

      if (!esEnvioManual) {
        const ya = pagoIdParaHist
          ? await alreadySent(pagoIdParaHist, tipoParaHist, pagoSanit.clienteEmail)
          : false;

        if (ya) {
          return res.json({
            success: true,
            message: "Correo ya enviado anteriormente (historial detectado).",
            duplicated: true
          });
        }
      }


    if (!pagoSanit.clienteEmail) {
      return res.status(400).json({
        success: false,
        message: "El correo del cliente no está definido"
      });
    }

    // enviar
    const info = await sendMailFromTemplate(remitenteDoc, plantilla, pagoSanit);
    //if (!clienteEmail) {
      //throw new Error("Correo del cliente vacío. Abortando envío.");
    //}
    return res.json({ success: true, message: "Correo enviado", info });
  } catch (err) {
    console.error("/api/send-reminder error:", err);
    return res.status(500).json({ success:false, message: "Error interno", error: err.message });
  }
});

// ----------------- CRON - lógica diaria -----------------
async function runDailyCheck(simToday = null) {
  try {
    const hoy = simToday ? new Date(simToday) : new Date();
    hoy.setHours(0,0,0,0);

    console.log(`[CRON] Ejecutando verificación automática. Fecha: ${dateToYMD(hoy)} - ${new Date().toLocaleString()}`);

    // 1) admin activo
    const qAdmin = await db.collection("usuarios")
      .where("role", "==", "admin")
      .where("activo", "==", true)
      .limit(1)
      .get();

    if (qAdmin.empty) {
      console.warn("[CRON] No se encontró administrador activo.");
      return;
    }
    const adminDoc = qAdmin.docs[0];
    const adminData = { id: adminDoc.id, ...adminDoc.data() };

    // 2) plantillas
    const plantSnap = await db.collection("plantillasCorreo").where("activa","==",true).get();
    const plantillas = plantSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    // 3) pagos
    const pagosSnap = await db.collection("pagos").get();
    const pagos = pagosSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    for (const pago of pagos) {
      //if (!pago.clienteEmail || !pago.fechaVencimiento) continue;
      if (!pago.clienteId || !pago.fechaVencimiento) continue;

      const cliente = await getClienteById(pago.clienteId);
      if (!cliente || !cliente.email) continue;

      pago.clienteEmail = cliente.email;
      pago.clienteNombre = cliente.nombre || "";


      const fechaVenc = parseFlexibleDate(pago.fechaVencimiento);
      if (!fechaVenc) continue;

      const diasAntes = daysDiff(hoy, fechaVenc);   // hoy -> vencimiento (p.ej. 3 si faltan 3)
      const diasDespues = daysDiff(fechaVenc, hoy); // vencimiento -> hoy

      // RECORDATORIO = 3 días antes
      if (diasAntes === 3) {
        const plantilla = plantillas.find(p => p.tipo === "recordatorio");
        if (plantilla) {
          const pagoForSend = { id: pago.id, ...pago };
          const already = await alreadySent(pago.id, "recordatorio", pago.clienteEmail);
          if (!already) {
            try {
              await sendMailFromTemplate(adminData, plantilla, pagoForSend);
              console.log(`✅ Recordatorio enviado a ${pago.clienteEmail} (pago ${pago.id})`);
            } catch (err) {
              console.error("Error enviando recordatorio:", err);
            }
          } else {
            console.log(`(skip) Ya existe recordatorio previo para ${pago.clienteEmail} pago ${pago.id}`);
          }
        }
      }

      // AVISO = 3 días después
      if (diasDespues === 3) {
        const plantilla = plantillas.find(p => p.tipo === "aviso");
        if (plantilla) {
          const already = await alreadySent(pago.id, "aviso", pago.clienteEmail);
          if (!already) {
            try {
              await sendMailFromTemplate(adminData, plantilla, { id: pago.id, ...pago });
              console.log(`✅ Aviso enviado a ${pago.clienteEmail} (pago ${pago.id})`);
            } catch (err) {
              console.error("Error enviando aviso:", err);
            }
          } else {
            console.log(`(skip) Ya existe aviso previo para ${pago.clienteEmail} pago ${pago.id}`);
          }
        }
      }

      // CONFIRMACIÓN = mismo día de la fechaPago (si fechaPago existe)
      if (pago.fechaPago) {
        const fechaPago = parseFlexibleDate(pago.fechaPago);
        if (fechaPago) {
          const iguales = dateToYMD(fechaPago) === dateToYMD(hoy);
          if (iguales) {
            const plantilla = plantillas.find(p => p.tipo === "confirmacion");
            if (plantilla) {
              const already = await alreadySent(pago.id, "confirmacion", pago.clienteEmail);
              if (!already) {
                try {
                  await sendMailFromTemplate(adminData, plantilla, { id: pago.id, ...pago });
                  console.log(`✅ Confirmación enviada a ${pago.clienteEmail} (pago ${pago.id})`);
                } catch (err) {
                  console.error("Error enviando confirmación:", err);
                }
              } else {
                console.log(`(skip) Ya existe confirmación previa para ${pago.clienteEmail} pago ${pago.id}`);
              }
            }
          }
        }
      }
    }

    console.log("[CRON] Revisión diaria completada.");
  } catch (err) {
    console.error("[CRON] Error en runDailyCheck:", err);
  }
}

// Programar cron diario a las 08:00
cron.schedule("45 06 * * *", async () => {
  const sim = TEST_DATE ? new Date(TEST_DATE) : null;
  await runDailyCheck(sim);
});

// Forzar ejecución en arranque para pruebas si FORCE_RUN=true
if (FORCE_RUN) {
  const sim = TEST_DATE ? new Date(TEST_DATE) : null;
  (async () => {
    console.log("[MANUAL] FORCE_RUN activado. Ejecutando runDailyCheck inmediatamente (modo prueba).");
    await runDailyCheck(sim);
  })();
}

// puerto
const PORT = process.env.REMINDER_PORT || 4001;
app.listen(PORT, () => console.log(`sendReminder API listening on port ${PORT}`));
