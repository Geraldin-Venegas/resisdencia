// middlewares/authMiddleware.js
import admin from "firebase-admin";

export const verifyToken = async (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1]; // Bearer <token>
  if (!token) return res.status(401).json({ error: "Token requerido" });

  try {
    const decoded = await admin.auth().verifyIdToken(token);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ error: "Token inválido" });
  }
};
import { verifyToken } from "./middlewares/authMiddleware.js";

app.get("/perfil", verifyToken, (req, res) => {
  res.json({ mensaje: "Acceso permitido", usuario: req.user });
});
