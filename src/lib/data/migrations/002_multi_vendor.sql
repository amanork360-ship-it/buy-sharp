-- Multi-vendor Paystack Subaccount & Payout fields on shops
ALTER TABLE shops ADD COLUMN IF NOT EXISTS paystack_subaccount_code text;
ALTER TABLE shops ADD COLUMN IF NOT EXISTS settlement_bank text;
ALTER TABLE shops ADD COLUMN IF NOT EXISTS account_number text;
ALTER TABLE shops ADD COLUMN IF NOT EXISTS platform_fee_pct numeric(5,2) DEFAULT 3.00;
