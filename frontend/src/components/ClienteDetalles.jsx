import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, Button, Row, Col, Badge } from "react-bootstrap";
import { ArrowLeft } from "lucide-react";
import { db } from "../firebaseConfig";
import { doc, getDoc } from "firebase/firestore";
import Navbar from "./Navbar";

export default function ClienteDetalles() {
  const { id } = useParams();
  const [cliente, setCliente] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchCliente = async () => {
      const docRef = doc(db, "clientes", id);
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        setCliente({ id: snapshot.id, ...snapshot.data() });
      }
    };
    fetchCliente();
  }, [id]);

  if (!cliente) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100 bg-light">
        <p className="text-muted">Cargando datos del cliente...</p>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <div
        className="min-vh-100 p-4"
        style={{
          background: "linear-gradient(135deg, #e8f5e9, #c8e6c9)",
        }}
      >
        <Button
          variant="outline-success"
          onClick={() => navigate("/clientes-compacto")}
          className="rounded-pill px-3 mb-4 shadow-sm"
        >
          <ArrowLeft size={16} className="me-2" /> Volver
        </Button>

        <Card
          className="p-4 border-0 shadow-sm"
          style={{
            borderRadius: "20px",
            backdropFilter: "blur(10px)",
            background: "rgba(255,255,255,0.9)",
            boxShadow: "0 8px 16px rgba(0,0,0,0.1)",
          }}
        >
          <Row>
            <Col>
              <h3 className="fw-bold text-success mb-0">{cliente.nombre}</h3>
              <Badge bg={cliente.estado === "Activo" ? "success" : "secondary"} className="mt-2">
                {cliente.estado}
              </Badge>
            </Col>
          </Row>

          <hr className="text-success opacity-25" />

          <Row className="mb-3">
            <Col md={6}>
              <p><strong>Email:</strong> {cliente.email}</p>
              <p><strong>Teléfono:</strong> {cliente.telefono}</p>
              <p><strong>RFC:</strong> {cliente.rfc}</p>
              <p><strong>Régimen Fiscal:</strong> {cliente.regimenFiscal}</p>
            </Col>
            <Col md={6}>
              <p><strong>Método de Pago:</strong> {cliente.metodoPago}</p>
              <p><strong>Periodicidad:</strong> {cliente.periodicidad}</p>
              <p><strong>Fecha de creación:</strong> {cliente.fechaCreacion}</p>
            </Col>
          </Row>

          {cliente.notas && (
            <div className="mt-3">
              <strong>Notas:</strong>
              <p className="text-muted">{cliente.notas}</p>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
