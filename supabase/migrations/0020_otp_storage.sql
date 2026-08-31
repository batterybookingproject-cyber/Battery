-- Persistent OTP Storage

CREATE TABLE IF NOT EXISTS public.otp_codes (
  phone text PRIMARY KEY,
  code text NOT NULL,
  expires_at timestamp with time zone NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.otp_codes ENABLE ROW LEVEL SECURITY;

-- Grant access to service role only
GRANT ALL ON TABLE public.otp_codes TO service_role;
-- Revoke all from anon and authenticated
REVOKE ALL ON TABLE public.otp_codes FROM anon, authenticated;
