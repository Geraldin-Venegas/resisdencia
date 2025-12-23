import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import admin from "firebase-admin";
import { readFileSync } from "fs";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// 🔐 Inicializar Firebase Admin
const serviceAccount = JSON.parse(
  readFileSync("./firebase-key.json", "utf-8")
);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

/* ==============================
   RUTA DE PRUEBA
================================ */
app.get("/", (req, res) => {
  res.send("Backend funcionando correctamente");
});

/* ==============================
   CREAR USUARIO (ADMIN)
   Auth + Firestore
================================ */
app.post("/usuarios", async (req, res) => {
  try {
    const { nombreUsuario, correo, password, role, activo } = req.body;

    if (!correo || !password) {
      return res.status(400).json({ message: "Correo y contraseña requeridos" });
    }

    // 1️⃣ Crear usuario en Firebase Auth
    const userRecord = await admin.auth().createUser({
      email: correo,
      password,
    });

    const uid = userRecord.uid;

    // 2️⃣ Guardar en Firestore usando UID como ID
    await db.collection("usuarios").doc(uid).set({
      uid,
      nombreUsuario,
      correo,
      role,
      activo,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.status(201).json({
      message: "Usuario creado correctamente",
      uid,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
});

/* ==============================
   OBTENER USUARIOS
================================ */
app.get("/usuarios", async (req, res) => {
  try {
    const snapshot = await db.collection("usuarios").get();
    const usuarios = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    res.json(usuarios);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* ==============================
   ACTUALIZAR USUARIO
================================ */
app.put("/usuarios/:uid", async (req, res) => {
  try {
    const { uid } = req.params;
    const data = req.body;

    await db.collection("usuarios").doc(uid).update(data);

    res.json({ message: "Usuario actualizado correctamente" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* ==============================
   ELIMINAR USUARIO
   Auth + Firestore
================================ */
app.delete("/usuarios/:uid", async (req, res) => {
  try {
    const { uid } = req.params;

    // 1️⃣ Eliminar de Authentication
    await admin.auth().deleteUser(uid);

    // 2️⃣ Eliminar de Firestore
    await db.collection("usuarios").doc(uid).delete();

    res.json({ message: "Usuario eliminado correctamente" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* ==============================
   SERVER
================================ */
const PORT = process.env.MAIN_PORT || 4000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
