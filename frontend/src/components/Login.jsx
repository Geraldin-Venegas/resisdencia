import { useState } from "react";
import { auth, googleProvider, db } from "../firebaseConfig"; // asegúrate de tener Firestore inicializado
import { signInWithEmailAndPassword, signInWithPopup, createUserWithEmailAndPassword } from "firebase/auth";
import logo from "../assets/logo.png";
import { collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";



export default function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      // 1️⃣ Login con Firebase Auth
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const user = cred.user;

      // 2️⃣ Obtener token
      const token = await user.getIdToken();

      // 3️⃣ Leer perfil desde Firestore (por UID)
      const userRef = doc(db, "usuarios", user.uid);
      const docSnap = await getDoc(userRef);

      if (!docSnap.exists()) {
        setError("No se encontró el perfil del usuario.");
        return;
      }

      const { role, activo } = docSnap.data();

      if (!activo) {
        setError("El usuario está inactivo. Contacta al administrador.");
        return;
      }

      // 4️⃣ Login exitoso
      onLogin({ token, rol: role });

    } catch (err) {
      console.error(err);
      setError("Error al iniciar sesión. Verifica tus credenciales.");
    }
  };


  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      const user = auth.currentUser;
      if (user) {
        const userRef = doc(db, "usuarios", user.email);
        const docSnap = await getDoc(userRef);

        if (docSnap.exists()) {
          const role = docSnap.data().rol;
          onLogin({ token: await user.getIdToken(), role });
        } else {
          setError("Tu cuenta no tiene rol asignado. Contacta al administrador.");
        }
      }
    } catch (err) {
      setError("Error al iniciar sesión con Google.");
    }
  };

  return (
    <div className="login-background">
      <div className="login-container">
        {<img src={logo} alt="Logo" className="company-logo" />}
        
        
        <h2>Bienvenido D-Conta & Fiscal +</h2>
        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Correo electrónico"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="login-input"
          />
          <input
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="login-input"
          />
          <button type="submit" className="login-button">
            Ingresar
          </button>
        </form>
        {/*  
        <button onClick={handleGoogleLogin} className="google-button">
          Iniciar sesión con Google
        </button>
        */}
        {error && <p className="error-message">{error}</p>}
        
        
        <div className="extra">
          {/*<p>
            ¿Olvidaste tu contraseña? <a href="#">Restablecer</a>
          </p>
          */}
          {/*
          <p>
            ¿Nuevo aquí? <a href="#">Crear cuenta</a>
          </p>
          */}
        </div>

        
      </div>
    </div>
  );
}