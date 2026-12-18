-- Pedidos de la tienda: se guardan al enviarse por WhatsApp para gestionarlos desde el panel.
-- Solo agrega tablas nuevas; no modifica las existentes.

CREATE TYPE order_status AS ENUM ('NUEVO', 'PAGO_CONFIRMADO', 'ENVIADO', 'ENTREGADO', 'CANCELADO');

CREATE TABLE orders (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference            text NOT NULL UNIQUE,
  status               order_status NOT NULL DEFAULT 'NUEVO',
  customer_name        text NOT NULL,
  customer_phone       text NOT NULL,
  customer_document    text NOT NULL DEFAULT '',
  customer_city        text NOT NULL,
  customer_address     text NOT NULL,
  customer_neighborhood text NOT NULL DEFAULT '',
  payment_method       text NOT NULL,
  notes                text NOT NULL DEFAULT '',
  total_cop            integer NOT NULL CHECK (total_cop >= 0),
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_created_at_idx ON orders (created_at DESC);
CREATE INDEX orders_status_idx ON orders (status);

-- Cada línea guarda nombre, casa y precio del momento de la compra: si el perfume cambia o se borra, el pedido no.
CREATE TABLE order_lines (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id       uuid NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  position       integer NOT NULL,
  perfume_id     uuid REFERENCES perfumes (id) ON DELETE SET NULL,
  perfume_name   text NOT NULL,
  house          text NOT NULL,
  ml             integer NOT NULL,
  type           product_type NOT NULL,
  unit_price_cop integer NOT NULL CHECK (unit_price_cop >= 0),
  quantity       integer NOT NULL CHECK (quantity > 0)
);
CREATE INDEX order_lines_order_idx ON order_lines (order_id, position);

-- La tienda y el panel acceden por el servidor (conexión directa), nunca con las llaves públicas de Supabase.
-- RLS activado sin políticas: la API pública de Supabase no puede leer ni escribir pedidos.
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_lines ENABLE ROW LEVEL SECURITY;
