ALTER TABLE products DROP CONSTRAINT IF EXISTS products_warranty_months_check;
ALTER TABLE products ALTER COLUMN warranty_months DROP DEFAULT;
ALTER TABLE products ALTER COLUMN warranty_months TYPE text USING warranty_months::text;
ALTER TABLE products ALTER COLUMN warranty_months SET DEFAULT '0';

ALTER TABLE order_items DROP CONSTRAINT IF EXISTS order_items_warranty_months_check;
ALTER TABLE order_items ALTER COLUMN warranty_months DROP DEFAULT;
ALTER TABLE order_items ALTER COLUMN warranty_months TYPE text USING warranty_months::text;
ALTER TABLE order_items ALTER COLUMN warranty_months SET DEFAULT '0';
