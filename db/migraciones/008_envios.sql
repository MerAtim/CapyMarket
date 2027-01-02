-- Después del pago, un pedido avanza a enviado y después a entregado.
ALTER TABLE pedidos DROP CONSTRAINT pedidos_estado_check;
ALTER TABLE pedidos ADD CONSTRAINT pedidos_estado_check
  CHECK (estado IN ('pendiente', 'pagado', 'enviado', 'entregado', 'cancelado', 'a_devolver'));
