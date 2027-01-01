-- La entrega se copia en el pedido: si la persona se muda, las compras viejas no cambian.
-- Son datos personales. Los pedidos anteriores a esta migración no los tienen.
ALTER TABLE pedidos
  ADD COLUMN nombre    TEXT,
  ADD COLUMN telefono  TEXT,
  ADD COLUMN direccion TEXT,
  -- O están los tres datos, o no está ninguno.
  ADD CONSTRAINT pedidos_entrega_completa
  CHECK (num_nonnulls(nombre, telefono, direccion) IN (0, 3));
