-- El precio va en centavos (entero) para no perder plata por redondeo.
-- Los CHECK impiden precios o stock negativos aunque falle el código.
CREATE TABLE productos (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug            TEXT    NOT NULL UNIQUE,
  nombre          TEXT    NOT NULL,
  unidad          TEXT    NOT NULL,
  precio_centavos INTEGER NOT NULL CHECK (precio_centavos > 0),
  stock           INTEGER NOT NULL CHECK (stock >= 0),
  imagen          TEXT    NOT NULL
);
