-- Migration 18: Add object_key to payment_batch for Minio download support
ALTER TABLE pay.payment_batch 
ADD COLUMN IF NOT EXISTS object_key TEXT;

-- Add pre-bulletin status for cancellation
-- The payslip status will use 'a_recalculer' to indicate cancelled pre-bulletins
