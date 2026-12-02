-- Phase 1: Cash-on-Delivery (COD) e-commerce order confirmation tables.
-- All five tables are strictly tenant-scoped by business_id with forced RLS.
-- Separate from `calls` (which is coupled to the inbound GPT-Live/Twilio runtime).

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  external_ref varchar(120) NOT NULL,
  store_source varchar(32) NOT NULL DEFAULT 'manual',
  customer_name text NOT NULL,
  phone varchar(32) NOT NULL,
  secondary_phone varchar(32),
  address_line text NOT NULL,
  confirmed_address text,
  city varchar(120),
  governorate varchar(120),
  items_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  product_details text,
  unit_price_tnd numeric(12, 3),
  delivery_fee_tnd numeric(12, 3) NOT NULL DEFAULT 0,
  total_amount numeric(12, 3) NOT NULL,
  final_cod_amount numeric(12, 3),
  currency varchar(3) NOT NULL DEFAULT 'TND',
  status varchar(32) NOT NULL DEFAULT 'pending',
  shipment_status varchar(32) NOT NULL DEFAULT 'none',
  courier_code varchar(64),
  tracking_number varchar(128),
  courier_notes text,
  modifications_summary text,
  language varchar(16) NOT NULL DEFAULT 'ar-TN',
  suppress_calls boolean NOT NULL DEFAULT false,
  next_retry_at timestamptz,
  attempt_count integer NOT NULL DEFAULT 0,
  confirmed_at timestamptz,
  shipped_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS orders_business_external_ref_unique
  ON public.orders(business_id, external_ref);
CREATE INDEX IF NOT EXISTS orders_business_status_idx
  ON public.orders(business_id, status, created_at);
CREATE INDEX IF NOT EXISTS orders_business_phone_idx
  ON public.orders(business_id, phone, created_at);
CREATE INDEX IF NOT EXISTS orders_retry_due_idx
  ON public.orders(business_id, status, next_retry_at);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS orders_tenant_isolation ON public.orders;
CREATE POLICY orders_tenant_isolation ON public.orders
  USING (business_id = app.current_business_id() AND (app.current_actor_type() IN ('system', 'worker', 'dispatcher') OR app.has_business_membership(business_id)))
  WITH CHECK (business_id = app.current_business_id() AND (app.current_actor_type() IN ('system', 'worker', 'dispatcher') OR app.has_business_membership(business_id)));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders TO lobbystack_app, lobbystack_worker;
GRANT SELECT ON public.orders TO lobbystack_readonly;

CREATE TABLE IF NOT EXISTS public.order_call_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  attempt_number integer NOT NULL,
  status varchar(32) NOT NULL DEFAULT 'queued',
  dograh_run_id integer,
  dograh_workflow_run_name varchar(128),
  dograh_agent_id varchar(128),
  disposition varchar(64),
  mapped_outcome varchar(32),
  extracted_json jsonb,
  transcript_url text,
  recording_url text,
  duration_seconds integer,
  cost_usd double precision,
  placed_at timestamptz,
  finished_at timestamptz,
  error_text text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS order_call_attempts_order_attempt_unique
  ON public.order_call_attempts(order_id, attempt_number);
CREATE UNIQUE INDEX IF NOT EXISTS order_call_attempts_dograh_run_unique
  ON public.order_call_attempts(dograh_run_id)
  WHERE dograh_run_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS order_call_attempts_business_order_idx
  ON public.order_call_attempts(business_id, order_id, created_at);
CREATE INDEX IF NOT EXISTS order_call_attempts_business_status_idx
  ON public.order_call_attempts(business_id, status, placed_at);

ALTER TABLE public.order_call_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_call_attempts FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS order_call_attempts_tenant_isolation ON public.order_call_attempts;
CREATE POLICY order_call_attempts_tenant_isolation ON public.order_call_attempts
  USING (business_id = app.current_business_id() AND (app.current_actor_type() IN ('system', 'worker', 'dispatcher') OR app.has_business_membership(business_id)))
  WITH CHECK (business_id = app.current_business_id() AND (app.current_actor_type() IN ('system', 'worker', 'dispatcher') OR app.has_business_membership(business_id)));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_call_attempts TO lobbystack_app, lobbystack_worker;
GRANT SELECT ON public.order_call_attempts TO lobbystack_readonly;

CREATE TABLE IF NOT EXISTS public.order_voice_settings (
  business_id uuid PRIMARY KEY REFERENCES public.businesses(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT false,
  dograh_agent_uuid varchar(128),
  telephony_config_id integer,
  from_phone_number_id integer,
  store_name_arabic text,
  default_delivery_fee_tnd numeric(12, 3) NOT NULL DEFAULT 7,
  delivery_fee_policy text,
  delivery_eta_spoken text NOT NULL DEFAULT 'ثمانية وأربعين ساعة',
  inspection_and_exchange_policy text,
  calling_hours_json jsonb NOT NULL DEFAULT '[{"dayOfWeek":1,"startMinutes":540,"endMinutes":1200},{"dayOfWeek":2,"startMinutes":540,"endMinutes":1200},{"dayOfWeek":3,"startMinutes":540,"endMinutes":1200},{"dayOfWeek":4,"startMinutes":540,"endMinutes":1200},{"dayOfWeek":5,"startMinutes":540,"endMinutes":1200},{"dayOfWeek":6,"startMinutes":540,"endMinutes":1200}]'::jsonb,
  timezone varchar(80) NOT NULL DEFAULT 'Africa/Tunis',
  max_attempts integer NOT NULL DEFAULT 3,
  retry_delay_minutes integer NOT NULL DEFAULT 60,
  concurrency_per_business integer NOT NULL DEFAULT 2,
  auto_ship_on_confirm boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.order_voice_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_voice_settings FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS order_voice_settings_tenant_isolation ON public.order_voice_settings;
CREATE POLICY order_voice_settings_tenant_isolation ON public.order_voice_settings
  USING (business_id = app.current_business_id() AND (app.current_actor_type() IN ('system', 'worker', 'dispatcher') OR app.has_business_membership(business_id)))
  WITH CHECK (business_id = app.current_business_id() AND (app.current_actor_type() IN ('system', 'worker', 'dispatcher') OR app.has_business_membership(business_id)));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_voice_settings TO lobbystack_app, lobbystack_worker;
GRANT SELECT ON public.order_voice_settings TO lobbystack_readonly;

CREATE TABLE IF NOT EXISTS public.order_imports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  uploaded_by_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  file_name text NOT NULL,
  row_count integer NOT NULL DEFAULT 0,
  ok_count integer NOT NULL DEFAULT 0,
  error_count integer NOT NULL DEFAULT 0,
  error_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  status varchar(32) NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS order_imports_business_created_idx
  ON public.order_imports(business_id, created_at);

ALTER TABLE public.order_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_imports FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS order_imports_tenant_isolation ON public.order_imports;
CREATE POLICY order_imports_tenant_isolation ON public.order_imports
  USING (business_id = app.current_business_id() AND (app.current_actor_type() IN ('system', 'worker', 'dispatcher') OR app.has_business_membership(business_id)))
  WITH CHECK (business_id = app.current_business_id() AND (app.current_actor_type() IN ('system', 'worker', 'dispatcher') OR app.has_business_membership(business_id)));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_imports TO lobbystack_app, lobbystack_worker;
GRANT SELECT ON public.order_imports TO lobbystack_readonly;

CREATE TABLE IF NOT EXISTS public.courier_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  connected_by_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  courier_code varchar(64) NOT NULL,
  label varchar(120) NOT NULL,
  encrypted_credentials text NOT NULL,
  config_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_default boolean NOT NULL DEFAULT false,
  enabled boolean NOT NULL DEFAULT true,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS courier_connections_business_code_label_unique
  ON public.courier_connections(business_id, courier_code, label);
CREATE INDEX IF NOT EXISTS courier_connections_business_enabled_idx
  ON public.courier_connections(business_id, enabled, is_default);

ALTER TABLE public.courier_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courier_connections FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS courier_connections_tenant_isolation ON public.courier_connections;
CREATE POLICY courier_connections_tenant_isolation ON public.courier_connections
  USING (business_id = app.current_business_id() AND (app.current_actor_type() IN ('system', 'worker', 'dispatcher') OR app.has_business_membership(business_id)))
  WITH CHECK (business_id = app.current_business_id() AND (app.current_actor_type() IN ('system', 'worker', 'dispatcher') OR app.has_business_membership(business_id)));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.courier_connections TO lobbystack_app, lobbystack_worker;
-- Never grant encrypted_credentials to lobbystack_readonly.
GRANT SELECT (id, business_id, connected_by_user_id, courier_code, label, config_json, is_default, enabled, last_error, created_at, updated_at)
  ON public.courier_connections TO lobbystack_readonly;
