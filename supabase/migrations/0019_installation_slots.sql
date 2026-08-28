-- Add installation_slot column to orders table
-- Stores the selected time slot as JSON: { "date": "YYYY-MM-DD", "hour": 10..19 }
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS installation_slot jsonb DEFAULT NULL;

-- Comment for documentation
COMMENT ON COLUMN orders.installation_slot IS
  'Chosen installation time slot. JSON: { date: string, hour: number (10-19) }';

-- Index to quickly find booked slots for a given date
CREATE INDEX IF NOT EXISTS idx_orders_installation_slot_date
  ON orders USING btree (((installation_slot ->> 'date')::text))
  WHERE installation_slot IS NOT NULL;
