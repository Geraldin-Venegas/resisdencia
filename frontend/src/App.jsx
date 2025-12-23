import { useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./components/Login";
import Layout from "./components/Layout";
import Dashboard from "./components/Dashboard";
import Clientes from "./components/Clientes";
import ClientesCompacto from "./components/ClientesCompacto";
import ClienteDetalles from "./components/ClienteDetalles";
import Pagos from "./components/Pagos";
import Recordatorios from "./components/Recordatorios";
import Panel from "./components/Panel";
import RegistrarAsistente from "./components/RegistrarAsistente";

import "bootstrap/dist/css/bootstrap.min.css";

function App() {
  const [token, setToken] = useState(null);
  const [userRole, setUserRole] = useState(null);

  const handleLogin = ({ token, rol }) => {
    setToken(token);
    setUserRole(rol?.toLowerCase());
  };

  const handleLogout = () => {
    setToken(null);
    setUserRole(null);
    localStorage.removeItem("token");
  };

  return (
    <Router>
      <Routes>
        {/* LOGIN (sin layout, sin navbar) */}
        {!token && (
          <Route path="/login" element={<Login onLogin={handleLogin} />} />
        )}

        {/* RUTAS PROTEGIDAS CON LAYOUT */}
        {token && (
          <Route element={<Layout onLogout={handleLogout} role={userRole} />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/clientes" element={<Clientes />} />
            <Route path="/clientes-compacto" element={<ClientesCompacto />} />
            <Route path="/clientes/:id" element={<ClienteDetalles />} />
            <Route path="/pagos" element={<Pagos />} />
            <Route path="/recordatorios" element={<Recordatorios />} />
            <Route path="/panel" element={<Panel />} />
            <Route
              path="/registrar-asistente"
              element={<RegistrarAsistente />}
            />
          </Route>
        )}

        {/* REDIRECCIONES */}
        <Route
          path="*"
          element={<Navigate to={token ? "/dashboard" : "/login"} />}
        />
      </Routes>
    </Router>
  );
}

export default App;
