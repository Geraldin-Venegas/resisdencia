import Navbar from "./Navbar";
import { Outlet } from "react-router-dom";

export default function Layout({ onLogout, role }) {
  return (
    <div className="app-layout">
      <Navbar onLogout={onLogout} role={role} />

      <main className="app-content">
        <Outlet />
      </main>
    </div>
  );
}
