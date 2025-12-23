import React, { useState, useEffect } from "react";
import { Button, Table, Modal, Form, Row, Col, Badge, Container } from "react-bootstrap";
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from "firebase/firestore";
import { auth, db, functions } from "../firebaseConfig"; // Asegúrate de tu import correcto
import { useNavigate } from "react-router-dom";
import { Eye, Edit, Trash2, ArrowLeft, Key, Plus } from "lucide-react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { httpsCallable } from "firebase/functions";
import Navbar from "./Navbar";

export default function RegistrarAsistente() {
  const navigate = useNavigate();
  const [asistentes, setAsistentes] = useState([]);
  const [formData, setFormData] = useState({
    nombreUsuario: "",
    correo: "",
    role: "asistente",
    activo: true,
    password: "",
  });
  const [showModal, setShowModal] = useState(false);
  const [editingAsistente, setEditingAsistente] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [selectedAsistente, setSelectedAsistente] = useState(null);

  // Cargar asistentes
  useEffect(() => {
    const fetchAsistentes = async () => {
      const res = await fetch("http://localhost:4000/usuarios");
      const data = await res.json();
      setAsistentes(data);
    };
    fetchAsistentes();
  }, []);

  /*useEffect(() => {
    const fetchAsistentes = async () => {
      const querySnapshot = await getDocs(collection(db, "usuarios"));
      const data = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setAsistentes(data);
    };
    fetchAsistentes();
  }, []);*/

  // Manejar cambios en formulario
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  // Guardar o actualizar asistente
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingAsistente) {
        // EDITAR
        await fetch(`http://localhost:4000/usuarios/${editingAsistente.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
      } else {
        // CREAR
        await fetch("http://localhost:4000/usuarios", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
      }

      setShowModal(false);
      setEditingAsistente(null);
      setFormData({
        nombreUsuario: "",
        correo: "",
        role: "asistente",
        activo: true,
        password: "",
      });

      // Recargar tabla
      const res = await fetch("http://localhost:4000/usuarios");
      setAsistentes(await res.json());
    } catch (error) {
      alert("Error al guardar usuario");
    }
  };

  /*
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingAsistente) {
        // 🔹 Si estás editando, solo actualiza Firestore
        const docRef = doc(db, "usuarios", editingAsistente.id);
        await updateDoc(docRef, formData);
        setAsistentes(
          asistentes.map((a) =>
            a.id === editingAsistente.id ? { ...a, ...formData } : a
          )
        );
      } else {
        // 🔹 Si es nuevo → crea el usuario en Firebase Authentication también
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          formData.correo,
          formData.password
        );

        // 🔹 Después lo guardas en Firestore (colección "usuarios")
        const docRef = await addDoc(collection(db, "usuarios"), {
          ...formData,
          uid: userCredential.user.uid, // opcional pero útil
        });

        setAsistentes([...asistentes, { id: docRef.id, ...formData }]);
      }

      // 🔹 Limpiar formulario y cerrar modal
      setShowModal(false);
      setEditingAsistente(null);
      setFormData({
        nombreUsuario: "",
        correo: "",
        role: "asistente",
        activo: true,
        password: "",
      });
    } catch (error) {
      alert("Error al guardar asistente:", error);
      console.error("Error al guardar asistente:", error);

      // Mostrar mensaje legible si el correo ya existe
      if (error.code === "auth/email-already-in-use") {
        alert("Este correo ya está registrado en el sistema.");
      } else {
        alert("Ocurrió un error al registrar el asistente.");
      }
    }
  };
  */

  // Editar asistente
  const handleEdit = (asistente) => {
    setEditingAsistente(asistente);
    setFormData(asistente);
    setShowModal(true);
  };

  // Eliminar asistente
  const handleDelete = async (uid) => {
    if (!window.confirm("¿Eliminar usuario definitivamente?")) return;

    try {
      await fetch(`http://localhost:4000/usuarios/${uid}`, {
        method: "DELETE",
      });

      setAsistentes(asistentes.filter((a) => a.id !== uid));
    } catch (error) {
      alert("Error al eliminar usuario");
    }
  };

  /*
  const handleDelete = async (id) => {
    if (!window.confirm("¿Seguro que deseas eliminar este asistente?")) return;
    try {
      await deleteDoc(doc(db, "usuarios", id));
      setAsistentes(asistentes.filter((a) => a.id !== id));
    } catch (error) {
      console.error("Error al eliminar asistente:", error);
    }
  };
  */
  /*
  const handleDelete = async (id, uid) => {
    if (!window.confirm("¿Seguro que deseas eliminar este asistente?")) return;

    try {
      // 🔸 1. Eliminar del Authentication usando la Cloud Function
      const deleteAuthUser = httpsCallable(functions, "deleteAuthUser");
      await deleteAuthUser({ uid });

      // 🔸 2. Eliminar el documento de Firestore
      await deleteDoc(doc(db, "asistentes", id));

      // 🔸 3. Actualizar estado local
      setAsistentes(asistentes.filter((a) => a.id !== id));

      alert("Asistente eliminado correctamente de Auth y Firestore ✅");
    } catch (err) {
      console.error("Error al eliminar asistente:", err);
      alert("Hubo un error al eliminar el asistente.");
    }
  };
  */

  // Ver detalles
  const handleView = (asistente) => {
    setSelectedAsistente(asistente);
    setShowDetails(true);
  };

  // Restablecer contraseña (solo visual, ejemplo)
  const handleResetPassword = async () => {
    alert("Función de restablecer contraseña próximamente...");
  };

  return (
    <>
        {/* 🔹 Contenedor principal igual que en ClientesCompacto */}
        <Container fluid className="dashboard-container fade-in">
          {/* Encabezado */}
          <header className="d-flex justify-content-between align-items-center mb-4">
            <div className="d-flex align-items-center gap-3">
              <Button variant="outline-secondary" onClick={() => navigate("/dashboard")}>
                <ArrowLeft size={18} /> Volver
              </Button>
              <div>
                <h2 className="fw-bold">Gestión de Asistentes</h2>
                <p className="text-muted mb-0">Registrar, editar o eliminar asistentes del despacho</p>
              </div>
            </div>
            <Button variant="outline-success" onClick={() => setShowModal(true)}>
              + Nuevo Asistente
            </Button>
          </header>

          {/* Tabla de asistentes */}
          <div className="bg-white p-3 rounded shadow-sm">
            <Table hover responsive className="align-middle">
              <thead className="table-success">
                <tr>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Activo</th>
                  <th className="text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {asistentes.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center text-muted py-4">
                      No hay asistentes registrados.
                    </td>
                  </tr>
                ) : (
                  asistentes.map((a) => (
                    <tr key={a.id}>
                      <td>{a.nombreUsuario}</td>
                      <td>{a.correo}</td>
                      <td>{a.role}</td>
                      <td>
                        <Badge bg={a.activo ? "success" : "secondary"}>
                          {a.activo ? "Activo" : "Inactivo"}
                        </Badge>
                      </td>
                      <td className="text-center">
                        <div className="d-flex justify-content-center gap-2">
                          <Button
                            variant="outline-success"
                            size="sm"
                            onClick={() => handleView(a)}
                          >
                            <Eye size={14} />
                          </Button>
                          <Button
                            variant="outline-primary"
                            size="sm"
                            onClick={() => handleEdit(a)}
                          >
                            <Edit size={14} />
                          </Button>
                          <Button
                            variant="outline-danger"
                            size="sm"
                            onClick={() => handleDelete(a.id)}
                          >
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </div>

          {/* Modal Crear/Editar */}
          <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
            <Modal.Header closeButton>
              <Modal.Title>
                {editingAsistente ? "Editar Asistente" : "Registrar Nuevo Asistente"}
              </Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <Form onSubmit={handleSubmit}>
                <Row className="mb-3">
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Nombre de Usuario</Form.Label>
                      <Form.Control
                        name="nombreUsuario"
                        value={formData.nombreUsuario}
                        onChange={handleChange}
                        required
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Correo Electrónico</Form.Label>
                      <Form.Control
                        type="email"
                        name="correo"
                        value={formData.correo}
                        onChange={handleChange}
                        required
                      />
                    </Form.Group>
                  </Col>
                </Row>
                <Row className="mb-3">
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Rol</Form.Label>
                      <Form.Select
                        name="role"
                        value={formData.role}
                        onChange={handleChange}
                      >
                        <option value="asistente">Asistente</option>
                        <option value="admin">Administrador</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Contraseña</Form.Label>
                      <Form.Control
                        type="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        required={!editingAsistente}
                      />
                    </Form.Group>
                  </Col>
                </Row>
                <Form.Group className="mb-3">
                  <Form.Check
                    type="checkbox"
                    label="Activo"
                    name="activo"
                    checked={formData.activo}
                    onChange={handleChange}
                  />
                </Form.Group>
                <Button type="submit" variant="success">
                  {editingAsistente ? "Guardar Cambios" : "Crear Asistente"}
                </Button>
              </Form>
            </Modal.Body>
          </Modal>

          {/* Modal Detalles */}
          <Modal show={showDetails} onHide={() => setShowDetails(false)} size="md">
            <Modal.Header closeButton>
              <Modal.Title>Detalles del Asistente</Modal.Title>
            </Modal.Header>
            <Modal.Body>
              {selectedAsistente && (
                <>
                  <p><strong>Nombre:</strong> {selectedAsistente.nombreUsuario}</p>
                  <p><strong>Correo:</strong> {selectedAsistente.correo}</p>
                  <p><strong>Rol:</strong> {selectedAsistente.role}</p>
                  <p><strong>Activo:</strong> {selectedAsistente.activo ? "Sí" : "No"}</p>
                  <Button
                    variant="outline-success"
                    size="sm"
                    className="me-2"
                    onClick={handleResetPassword}
                  >
                    <Key size={14} /> Restablecer Contraseña
                  </Button>
                </>
              )}
            </Modal.Body>
          </Modal>
        </Container>
    </>
  );
};