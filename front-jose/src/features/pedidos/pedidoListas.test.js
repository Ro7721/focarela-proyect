import { ordenarPedidosPorPrioridad } from './pedidoListas';

describe('ordenarPedidosPorPrioridad', () => {
  test('prioriza pedidos listos por cobrar, listos pagados, activos y entregados', () => {
    const pedidos = [
      { idPedido: 'entregado', estado: 'Entregado', fecha: '2026-12-01' },
      { idPedido: 'activo', estado: 'En cocina', fecha: '2026-12-01' },
      { idPedido: 'listo-pagado', estado: 'Listo', estadoPago: 'PAGADO', fecha: '2026-12-02' },
      { idPedido: 'listo-impago', estado: 'Listo', fecha: '2026-12-03' },
      { idPedido: 'listo-impago-antiguo', estado: 'Listo', fecha: '2026-12-01' },
    ];

    expect(ordenarPedidosPorPrioridad(pedidos).map(pedido => pedido.idPedido)).toEqual([
      'listo-impago-antiguo', 'listo-impago', 'listo-pagado', 'activo', 'entregado',
    ]);
  });

  test('en cocina pone Pendiente antes de En cocina y ordena por antigüedad', () => {
    const pedidos = [
      { idPedido: 'cocina', estado: 'En cocina', fecha: '2026-12-01' },
      { idPedido: 'pendiente-nuevo', estado: 'Pendiente', fecha: '2026-12-02' },
      { idPedido: 'pendiente-antiguo', estado: 'Pendiente', fecha: '2026-12-01' },
    ];

    expect(ordenarPedidosPorPrioridad(pedidos, true).map(pedido => pedido.idPedido)).toEqual([
      'pendiente-antiguo', 'pendiente-nuevo', 'cocina',
    ]);
  });
});
