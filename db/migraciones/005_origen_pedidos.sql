-- origen: la IP que hizo el pedido, para limitar cuántos puede tener sin pagar.
-- Es un dato personal: se borra cuando el pedido deja de estar pendiente.
ALTER TABLE pedidos ADD COLUMN origen TEXT;
