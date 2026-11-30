-- ============================================================
-- Módulo EDP — Mini-Fase 2.1: infraestructura de facturación
-- Ejecutar en Supabase (SQL Editor) ANTES del deploy del código.
-- Es seguro correrlo más de una vez. No toca ingresos ni clientes_tarifas.
-- ============================================================

-- 0) Verificación de seguridad: aborta si no existe el backup
DO $$
BEGIN
  IF to_regclass('public.ingresos_backup_pre_fase15') IS NULL THEN
    RAISE EXCEPTION 'No existe ingresos_backup_pre_fase15. Abortando.';
  END IF;
END $$;

-- 1) empresas: datos de facturación ---------------------------
--    Se agregan SIN default para que las 24 empresas actuales queden vacías;
--    el default se define después y solo aplica a filas nuevas.
ALTER TABLE empresas
  ADD COLUMN IF NOT EXISTS direccion TEXT,
  ADD COLUMN IF NOT EXISTS giro TEXT,
  ADD COLUMN IF NOT EXISTS comuna TEXT,
  ADD COLUMN IF NOT EXISTS ciudad TEXT,
  ADD COLUMN IF NOT EXISTS condicion_venta TEXT,
  ADD COLUMN IF NOT EXISTS email_facturacion TEXT;

ALTER TABLE empresas ALTER COLUMN ciudad SET DEFAULT 'Santiago';
ALTER TABLE empresas ALTER COLUMN condicion_venta SET DEFAULT 'CRÉDITO';

-- 2) estados_pago: datos del cliente congelados al emitir el EDP
ALTER TABLE estados_pago
  ADD COLUMN IF NOT EXISTS cliente_rut_snapshot TEXT,
  ADD COLUMN IF NOT EXISTS cliente_direccion_snapshot TEXT,
  ADD COLUMN IF NOT EXISTS cliente_giro_snapshot TEXT,
  ADD COLUMN IF NOT EXISTS cliente_comuna_snapshot TEXT,
  ADD COLUMN IF NOT EXISTS cliente_ciudad_snapshot TEXT,
  ADD COLUMN IF NOT EXISTS cliente_contacto_snapshot TEXT,
  ADD COLUMN IF NOT EXISTS cliente_email_snapshot TEXT;

-- 3) iva_config -----------------------------------------------
CREATE TABLE IF NOT EXISTS iva_config (
  id SERIAL PRIMARY KEY,
  porcentaje NUMERIC(5,2) NOT NULL DEFAULT 19.00,
  activo BOOLEAN DEFAULT TRUE,
  fecha_desde DATE NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW()
);

-- La app solo puede LEER el IVA (igual que admin_sessions). Se cambia por SQL.
ALTER TABLE iva_config ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "iva_config_select" ON iva_config;
CREATE POLICY "iva_config_select" ON iva_config FOR SELECT USING (true);

INSERT INTO iva_config (porcentaje, fecha_desde)
SELECT 19.00, '2025-01-01'
WHERE NOT EXISTS (SELECT 1 FROM iva_config);

-- 4) estados_pago: quitar rut_cliente (reemplazado por cliente_rut_snapshot)
--    Solo se borra si la tabla está vacía; si tiene filas, aborta sin tocar nada.
DO $$
DECLARE
  n INTEGER;
BEGIN
  SELECT COUNT(*) INTO n FROM estados_pago;
  IF n > 0 THEN
    RAISE EXCEPTION 'estados_pago tiene % fila(s). No se borra rut_cliente. Abortando.', n;
  END IF;
  ALTER TABLE estados_pago DROP COLUMN IF EXISTS rut_cliente;
END $$;

-- 5) Verificación ---------------------------------------------
SELECT
  (SELECT COUNT(*) FROM empresas)     AS empresas,      -- debe dar 24
  (SELECT COUNT(*) FROM ingresos)     AS ingresos,      -- debe dar 1704 o más
  (SELECT COUNT(*) FROM estados_pago) AS estados_pago,  -- debe dar 0
  (SELECT porcentaje FROM iva_config ORDER BY id LIMIT 1) AS iva,  -- 19.00
  (SELECT COUNT(*) FROM information_schema.columns
     WHERE table_name = 'estados_pago' AND column_name = 'rut_cliente') AS rut_cliente_existe;  -- debe dar 0
