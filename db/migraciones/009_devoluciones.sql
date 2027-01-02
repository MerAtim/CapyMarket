-- devuelto: Mercado Pago confirmó que devolvió el dinero de un pedido "a_devolver".
ALTER TABLE pedidos DROP CONSTRAINT pedidos_estado_check;
ALTER TABLE pedidos ADD CONSTRAINT pedidos_estado_check
  CHECK (estado IN ('pendiente', 'pagado', 'enviado', 'entregado', 'cancelado',
                    'a_devolver', 'devuelto'));
