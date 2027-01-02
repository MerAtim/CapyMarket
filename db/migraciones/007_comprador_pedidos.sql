-- comprador: huella (SHA-256) del token que guarda el navegador de quien compró.
-- El token no está en la base: si alguien la lee, no puede hacerse pasar por nadie.
ALTER TABLE pedidos ADD COLUMN comprador TEXT;
