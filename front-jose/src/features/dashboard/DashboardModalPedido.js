import React, { useRef } from "react";
import { Icono, EstadoPedido } from "./DashboardComponentes";
import { formatoOrden, formatoFecha, soles } from "./dashboardUtils";
import useDashboardModalA11y from "./useDashboardModalA11y";
import DashboardDetalleProductos from "./DashboardDetalleProductos";

// ==========================================
// MODAL DE DETALLE
// ==========================================

export default function ModalPedido({ pedido, cerrar }) {
  const modalRef = useRef(null);
  useDashboardModalA11y(modalRef, cerrar);

  const referencia =
    pedido.referencia ||
    pedido.nota ||
    pedido.direccion;

  return (
    <div
      className="order-modal-backdrop"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) {
          cerrar();
        }
      }}
    >
      <section
        className="order-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dashboard-modal-titulo"
        ref={modalRef}
        tabIndex={-1}
      >
        <header className="modal-title">
          <div>
            <span className="eyebrow">
              DETALLE DEL PEDIDO
            </span>

            <h2 id="dashboard-modal-titulo">
              {formatoOrden(pedido.numOrden)}
            </h2>

            <p>{formatoFecha(pedido.fecha)}</p>
          </div>

          <button
            type="button"
            className="modal-close"
            onClick={cerrar}
            aria-label="Cerrar detalle del pedido"
          >
            <Icono nombre="cerrar" />
          </button>
        </header>

        <div className="modal-status">
          <span>Estado actual</span>

          <EstadoPedido estado={pedido.estado} />
        </div>

        <div className="customer-detail">
          <div>
            <span>Cliente</span>

            <strong>
              {pedido.cliente || "No identificado"}
            </strong>
          </div>

          <div>
            <span>Teléfono</span>

            <strong>
              {pedido.telefono || "No registrado"}
            </strong>
          </div>

          <div>
            <span>Tipo de atención</span>

            <strong>
              {pedido.tipoEntrega || "No registrado"}
            </strong>
          </div>

          <div>
            <span>Método de pago</span>

            <strong>
              {pedido.metodoPago || "No registrado"}
            </strong>
          </div>
        </div>

        <div className="delivery-address">
          <strong>Referencia del pedido</strong>

          <p>
            {referencia || "Sin referencia registrada"}
          </p>
        </div>

        <DashboardDetalleProductos pedido={pedido} />

        <div className="modal-total">
          <span>Total del pedido</span>

          <strong>
            {soles(pedido.total)}
          </strong>
        </div>

        <footer className="modal-actions">
          <button
            type="button"
            className="dashboard-primary-button"
            onClick={cerrar}
          >
            Cerrar detalle
          </button>
        </footer>
      </section>
    </div>
  );
}

