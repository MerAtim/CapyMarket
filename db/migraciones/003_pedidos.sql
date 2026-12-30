CREATE TABLE pedidos (
  id     UUID        PRIMARY KEY,
  estado TEXT        NOT NULL DEFAULT 'pendiente'
         CHECK (estado IN ('pendiente', 'pagado', 'cancelado')),
  creado TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- precio_centavos se copia al comprar: si mañana sube, el pedido no cambia.
CREATE TABLE items_pedido (
  pedido_id       UUID    NOT NULL REFERENCES pedidos (id),
  producto_id     INTEGER NOT NULL REFERENCES productos (id),
  cantidad        INTEGER NOT NULL CHECK (cantidad > 0),
  precio_centavos INTEGER NOT NULL CHECK (precio_centavos > 0),
  PRIMARY KEY (pedido_id, producto_id)
);
