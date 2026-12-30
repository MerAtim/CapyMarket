ALTER TABLE pedidos
  ADD COLUMN orden_mp     TEXT UNIQUE, -- id de la order en Mercado Pago
  ADD COLUMN checkout_url TEXT;        -- adonde se manda a pagar

-- a_devolver: el pago llegó cuando la reserva ya se había cancelado.
ALTER TABLE pedidos DROP CONSTRAINT pedidos_estado_check;
ALTER TABLE pedidos ADD CONSTRAINT pedidos_estado_check
  CHECK (estado IN ('pendiente', 'pagado', 'cancelado', 'a_devolver'));

-- Índice parcial: solo incluye los pendientes, que son los que hay que vencer.
CREATE INDEX pedidos_pendientes ON pedidos (creado) WHERE estado = 'pendiente';
