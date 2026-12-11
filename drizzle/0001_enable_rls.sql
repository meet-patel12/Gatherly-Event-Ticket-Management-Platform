-- Enable PostgreSQL Row-Level Security (RLS) on user-scoped and financial tables.
-- Pair with a non-BYPASSRLS application role and `withUserRlsContext()` per transaction.

ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY bookings_rls_policy ON bookings
  USING (
    current_setting('app.current_user_role', true) = 'admin'
    OR user_id = NULLIF(current_setting('app.current_user_id', true), '')::int
    OR event_id IN (
      SELECT id FROM events
      WHERE organizer_id = NULLIF(current_setting('app.current_user_id', true), '')::int
    )
  );

CREATE POLICY orders_rls_policy ON orders
  USING (
    current_setting('app.current_user_role', true) = 'admin'
    OR user_id = NULLIF(current_setting('app.current_user_id', true), '')::int
  );

CREATE POLICY payments_rls_policy ON payments
  USING (
    current_setting('app.current_user_role', true) = 'admin'
    OR user_id = NULLIF(current_setting('app.current_user_id', true), '')::int
  );

CREATE POLICY invoices_rls_policy ON invoices
  USING (
    current_setting('app.current_user_role', true) = 'admin'
    OR user_id = NULLIF(current_setting('app.current_user_id', true), '')::int
  );

CREATE POLICY receipts_rls_policy ON receipts
  USING (
    current_setting('app.current_user_role', true) = 'admin'
    OR user_id = NULLIF(current_setting('app.current_user_id', true), '')::int
  );

CREATE POLICY notifications_rls_policy ON notifications
  USING (
    current_setting('app.current_user_role', true) = 'admin'
    OR user_id = NULLIF(current_setting('app.current_user_id', true), '')::int
  );

CREATE POLICY saved_payment_methods_rls_policy ON saved_payment_methods
  USING (
    current_setting('app.current_user_role', true) = 'admin'
    OR user_id = NULLIF(current_setting('app.current_user_id', true), '')::int
  );

CREATE POLICY refresh_tokens_rls_policy ON refresh_tokens
  USING (
    current_setting('app.current_user_role', true) = 'admin'
    OR user_id = NULLIF(current_setting('app.current_user_id', true), '')::int
  );

CREATE POLICY sessions_rls_policy ON sessions
  USING (
    current_setting('app.current_user_role', true) = 'admin'
    OR user_id = NULLIF(current_setting('app.current_user_id', true), '')::int
  );
