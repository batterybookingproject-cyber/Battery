-- Add CCA specification to all existing products that don't already have one.
-- display_order = 15 places it between Capacity (10) and Voltage (20).

INSERT INTO product_specifications (product_id, spec_key, spec_value, spec_unit, display_order, is_filterable)
SELECT
  p.id,
  'CCA',
  '-',
  NULL,
  15,
  false
FROM products p
WHERE NOT EXISTS (
  SELECT 1
  FROM product_specifications ps
  WHERE ps.product_id = p.id
    AND ps.spec_key = 'CCA'
);
