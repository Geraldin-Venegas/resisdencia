import { useState, useEffect } from "react";
import { Container, Row, Col, Button, Form, Table, Badge, Modal } from "react-bootstrap";
import { ArrowLeft, Plus, Download, Mail, Phone, Edit, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { db } from "../firebaseConfig";
import { collection, addDoc, getDocs, updateDoc, doc } from "firebase/firestore";
import Navbar from "./Navbar"; // 👈 importa tu nueva barra

export default function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingCliente, setEditingCliente] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false); // 👈 modal confirmación
  const [clienteToArchive, setClienteToArchive] = useState(null); // 👈 cliente seleccionado
  const navigate = useNavigate();
  // Paginación
  //const [currentPage, setCurrentPage] = useState(1);
  //const [entriesPerPage, setEntriesPerPage] = useState(10);
  
  // filtros
  const [search, setSearch] = useState("");
  const [estadoFilter, setEstadoFilter] = useState("Todos los estados");
  const [pagoFilter, setPagoFilter] = useState("Todos los métodos de pago");
  const [regimenFilter, setRegimenFilter] = useState("Todos los regímenes fiscales");

  // Estado del formulario
  const [formData, setFormData] = useState({
    nombre: "",
    email: "",
    telefono: "",
    estado: "Activo",
    rfc: "",
    regimenFiscal: "",
    metodoPago: "",
    periodicidad: "Mensual",
    notas: "",
    fechaCreacion: new Date().toLocaleDateString(),
  });

  // Cargar clientes desde Firestore
  useEffect(() => {
    const fetchClientes = async () => {
      const querySnapshot = await getDocs(collection(db, "clientes"));
      const data = querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setClientes(data);
    };
    fetchClientes();
  }, []);

  // Manejar cambios en formulario
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Guardar o actualizar cliente
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingCliente) {
        // actualizar
        const docRef = doc(db, "clientes", editingCliente.id);
        await updateDoc(docRef, formData);
        setClientes(clientes.map((c) => (c.id === editingCliente.id ? { ...c, ...formData } : c)));
      } else {
        // crear
        const docRef = await addDoc(collection(db, "clientes"), formData);
        setClientes([...clientes, { id: docRef.id, ...formData }]);
      }
      setShowModal(false);
      setEditingCliente(null);
      setFormData({
        nombre: "",
        email: "",
        telefono: "",
        estado: "Activo",
        rfc: "",
        regimenFiscal: "",
        metodoPago: "",
        periodicidad: "Mensual",
        notas: "",
        fechaCreacion: new Date().toLocaleDateString(),
      });
    } catch (error) {
      console.error("Error al guardar cliente:", error);
    }
  };

  // Abrir modal de confirmación antes de inactivar
  const handleDelete = (cliente) => {
    setClienteToArchive(cliente);
    setShowConfirm(true);
  };

  const confirmArchive = async () => {
    if (!clienteToArchive) return;
    try {
      const clienteRef = doc(db, "clientes", clienteToArchive.id);
      await updateDoc(clienteRef, { estado: "Inactivo" });

      // Actualizar UI
      setClientes(clientes.map((c) =>
        c.id === clienteToArchive.id ? { ...c, estado: "Inactivo" } : c
      ));
      setShowConfirm(false);
      setClienteToArchive(null);
    } catch (error) {
      console.error("Error al archivar cliente:", error);
    }
  };

  // abrir modal en modo edición
  const handleEdit = (cliente) => {
    setEditingCliente(cliente);
    setFormData(cliente);
    setShowModal(true);
  };

  // aplicar filtros
  const filteredClientes = clientes.filter((c) => {
    return (
      (search === "" ||
        c.nombre.toLowerCase().includes(search.toLowerCase()) ||
        c.email.toLowerCase().includes(search.toLowerCase()) ||
        c.rfc.toLowerCase().includes(search.toLowerCase())) &&
      (estadoFilter === "Todos los estados" || c.estado === estadoFilter) &&
      (pagoFilter === "Todos los métodos de pago" || c.metodoPago === pagoFilter) &&
      (regimenFilter === "Todos los regímenes fiscales" || c.regimenFiscal === regimenFilter)
    );
  })
    // 👇 Ordenar: primero activos, luego inactivos
    .sort((a, b) => (a.estado === "Inactivo") - (b.estado === "Inactivo"));
  // 🔹 Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);

  // 🔹 Cálculos de paginación
  const indexOfLast = currentPage * entriesPerPage;
  const indexOfFirst = indexOfLast - entriesPerPage;
  const currentClientes = filteredClientes.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.ceil(filteredClientes.length / entriesPerPage);

  // 🔹 Manejadores
  const handleEntriesChange = (e) => {
    setEntriesPerPage(Number(e.target.value));
    setCurrentPage(1);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };


  return (
    <>
      <Navbar /> {/* 👈 Aquí va la barra superior */}

      <Container fluid className="bg-light min-vh-100 p-4">
        {/* Encabezado */}
        <header className="d-flex justify-content-between align-items-center mb-4">
          <div className="d-flex align-items-center gap-3">
            <Button variant="outline-secondary" onClick={() => navigate("/dashboard")}>
              <ArrowLeft size={18} /> Volver
            </Button>
            <div>
              <h2 className="fw-bold">Gestión de Clientes</h2>
              <p className="text-muted">Gestionar la información del cliente y los datos fiscales</p>
            </div>
          </div>

          <div className="d-flex gap-2">
            <Button variant="outline-dark" className="d-flex align-items-center gap-2">
              <Download size={16} /> Exportar
            </Button>
            <Button
              variant="dark"
              className="d-flex align-items-center gap-2"
              onClick={() => {
                setEditingCliente(null);
                setFormData({
                  nombre: "",
                  email: "",
                  telefono: "",
                  estado: "Activo",
                  rfc: "",
                  regimenFiscal: "",
                  metodoPago: "",
                  periodicidad: "Mensual",
                  notas: "",
                  fechaCreacion: new Date().toLocaleDateString(),
                });
                setShowModal(true);
              }}
            >
              <Plus size={16} /> Agregar cliente
            </Button>
          </div>
        </header>

        {/* Filtros */}
        <div className="bg-white p-3 rounded shadow-sm mb-4">
          <h6 className="fw-bold">Filtros</h6>
          <Row className="g-3">
            <Col md={3}>
              <Form.Control
                type="text"
                placeholder="Busca por nombre, correo electrónico o RFC..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Form.Select value={estadoFilter} onChange={(e) => setEstadoFilter(e.target.value)}>
                <option>Todos los estados</option>
                <option>Activo</option>
                <option>Inactivo</option>
              </Form.Select>
            </Col>
            <Col md={3}>
              <Form.Select value={pagoFilter} onChange={(e) => setPagoFilter(e.target.value)}>
                <option>Todos los métodos de pago</option>
                <option>Transferencia</option>
                <option>Tarjeta</option>
                <option>Efectivo</option>
              </Form.Select>
            </Col>
            <Col md={3}>
              <Form.Select value={regimenFilter} onChange={(e) => setRegimenFilter(e.target.value)}>
                <option>Todos los regímenes fiscales</option>
                <option>Actividad empresarial</option>
                <option>Plataformas digitales</option>
                <option>Enredamiento</option>
                <option>Incorporación fiscal</option>
                <option>Simplificado de confianza</option>
                <option>Personas morales</option>
              </Form.Select>
            </Col>
          </Row>
        </div>

        {/* Controles de paginación arriba */}
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div className="d-flex align-items-center gap-2">
              <span>Mostrar</span>
              <Form.Select
                value={entriesPerPage}
                onChange={(e) => {
                  setEntriesPerPage(Number(e.target.value));
                  setCurrentPage(1); // volver a la primera página
                }}
                style={{ width: "80px" }}
              >
                <option value="5">5</option>
                <option value="10">10</option>
                <option value="25">25</option>
                <option value="50">50</option>
              </Form.Select>
              <span>clientes</span>
            </div>
        </div>

        {/* Tabla */}
        <div className="bg-white rounded shadow-sm p-3">
          <Table hover responsive>
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Contacto</th>
                <th>RFC</th>
                <th>Régimen fiscal</th>
                <th>Pago</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredClientes.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center text-muted">
                    No hay clientes registrados todavía.
                  </td>
                </tr>
              ) : (
                currentClientes.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.nombre}</strong>
                      <br />
                      <small className="text-muted">
                        Creado{" "}
                        {c.fechaCreacion?.toDate
                          ? c.fechaCreacion.toDate().toLocaleDateString()
                          : c.fechaCreacion}
                      </small>
                    </td>
                    <td>
                      <Mail size={14} className="me-2 text-muted" />
                      {c.email}
                      <br />
                      <Phone size={14} className="me-2 text-muted" />
                      {c.telefono}
                    </td>
                    <td>{c.rfc}</td>
                    <td>{c.regimenFiscal}</td>
                    <td>{c.metodoPago}</td>
                    <td>
                      <Badge bg={c.estado === "Activo" ? "success" : "secondary"}>{c.estado}</Badge>
                    </td>
                    <td className="d-flex gap-2">
                      <Button variant="outline-primary" size="sm" onClick={() => handleEdit(c)}>
                        <Edit size={14} />
                      </Button>
                      <Button variant="outline-danger" size="sm" onClick={() => handleDelete(c)}>
                        <Trash2 size={14} />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
          {/* Controles de paginación */}
          <div className="d-flex justify-content-between align-items-center mt-3 flex-wrap gap-2">
            <div className="text-muted">
              Mostrando {indexOfFirst + 1} a{" "}
              {Math.min(indexOfLast, filteredClientes.length)} de{" "}
              {filteredClientes.length} clientes
            </div>

            <div className="d-flex align-items-center gap-2">
              <Button
                variant="outline-secondary"
                size="sm"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
              >
                Previous
              </Button>
              <span>{currentPage}</span>
              <Button
                variant="outline-secondary"
                size="sm"
                disabled={currentPage === totalPages || totalPages === 0}
                onClick={() => setCurrentPage(currentPage + 1)}
              >
                Next
              </Button>
            </div>
          </div>

        </div>

        {/* Modal Crear/Editar Cliente */}
        <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
          <Modal.Header closeButton>
            <Modal.Title>{editingCliente ? "Editar Cliente" : "Agregar Nuevo Cliente"}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form onSubmit={handleSubmit}>
              <Row className="mb-3">
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>Nombre completo</Form.Label>
                    <Form.Control
                      name="nombre"
                      value={formData.nombre}
                      onChange={handleChange}
                      required
                    />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>Correo electrónico</Form.Label>
                    <Form.Control
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                    />
                  </Form.Group>
                </Col>
              </Row>
              <Row className="mb-3">
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>Teléfono</Form.Label>
                    <Form.Control
                      name="telefono"
                      value={formData.telefono}
                      onChange={handleChange}
                    />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>Estatus</Form.Label>
                    <Form.Select name="estado" value={formData.estado} onChange={handleChange}>
                      <option>Activo</option>
                      <option>Inactivo</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
              </Row>
              <Row className="mb-3">
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>RFC</Form.Label>
                    <Form.Control
                      name="rfc"
                      value={formData.rfc}
                      onChange={handleChange}
                      required
                    />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>Régimen Fiscal</Form.Label>
                    <Form.Select
                      name="regimenFiscal"
                      value={formData.regimenFiscal}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Seleccionar</option>
                      <option>Actividad empresarial</option>
                      <option>Plataformas digitales</option>
                      <option>Enredamiento</option>
                      <option>Incorporación fiscal</option>
                      <option>Simplificado de confianza</option>
                      <option>Personas morales</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
              </Row>
              <Row className="mb-3">
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>Método de Pago</Form.Label>
                    <Form.Select
                      name="metodoPago"
                      value={formData.metodoPago}
                      onChange={handleChange}
                    >
                      <option value="">Seleccionar</option>
                      <option>Transferencia</option>
                      <option>Tarjeta</option>
                      <option>Efectivo</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>Periodicidad de Pago</Form.Label>
                    <Form.Select
                      name="periodicidad"
                      value={formData.periodicidad}
                      onChange={handleChange}
                    >
                      <option>Mensual</option>
                      <option>Trimestral</option>
                      <option>Anual</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
              </Row>
              <Form.Group className="mb-3">
                <Form.Label>Notas</Form.Label>
                <Form.Control
                  as="textarea"
                  name="notas"
                  value={formData.notas}
                  onChange={handleChange}
                />
              </Form.Group>
              <Button type="submit" variant="dark">
                {editingCliente ? "Guardar Cambios" : "Crear Cliente"}
              </Button>
            </Form>
          </Modal.Body>
        </Modal>

        {/* Modal Confirmación */}
        <Modal show={showConfirm} onHide={() => setShowConfirm(false)}>
          <Modal.Header closeButton>
            <Modal.Title>Confirmar acción</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            ¿Estás seguro de que deseas marcar al cliente{" "}
            <strong>{clienteToArchive?.nombre}</strong> como <b>Inactivo</b>?
            <br />
            El cliente no será eliminado, solo se archivará.
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowConfirm(false)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={confirmArchive}>
              Confirmar
            </Button>
          </Modal.Footer>
        </Modal>
      </Container>
    </>
  );
}