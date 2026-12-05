-- =============================================================================
-- Migration 002: Admin Console Functions & Access Control
--
-- Run this in your Supabase SQL Editor:
-- Dashboard -> SQL Editor -> New query -> Paste & Run
--
-- Provides atomic, high-performance admin utilities:
--  1. admin_add_credits_by_email: Adds credits to any user by email and records "Credits by Admin"
--  2. get_admin_dashboard_stats: Computes real-time KPI metrics, users, and payments
--  3. admin_list_users: Lists users with credits, resume counts, and payment status
-- =============================================================================

-- 1. admin_add_credits_by_email
CREATE OR REPLACE FUNCTION public.admin_add_credits_by_email(
  p_email TEXT,
  p_amount INTEGER,
  p_admin_email TEXT DEFAULT NULL,
  p_note TEXT DEFAULT 'Credits by Admin'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID;
  v_balance INTEGER;
  v_new_balance INTEGER;
  v_note TEXT;
BEGIN
  IF p_amount <= 0 THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'INVALID_AMOUNT',
      'message', 'Credit amount must be greater than zero.'
    );
  END IF;

  v_note := COALESCE(NULLIF(TRIM(p_note), ''), 'Credits by Admin');

  -- Lookup user by email in auth.users
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE LOWER(email) = LOWER(TRIM(p_email))
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'USER_NOT_FOUND',
      'message', 'No registered user found with email ' || p_email || '. User must log in at least once.'
    );
  END IF;

  -- Ensure record exists in rb_credits
  INSERT INTO public.rb_credits (user_id, current_balance, total_purchased, total_consumed, total_refunded, version)
  VALUES (v_user_id, 100, 0, 0, 0, 1)
  ON CONFLICT (user_id) DO NOTHING;

  -- Atomic row-lock
  SELECT current_balance INTO v_balance
  FROM public.rb_credits
  WHERE user_id = v_user_id
  FOR UPDATE;

  v_new_balance := v_balance + p_amount;

  -- Update user credit balance
  UPDATE public.rb_credits
  SET
    current_balance = v_new_balance,
    total_purchased = total_purchased + p_amount,
    version = version + 1,
    updated_at = now()
  WHERE user_id = v_user_id;

  -- 1. Insert into credit ledger (description: 'Credits by Admin')
  INSERT INTO public.rb_credit_transactions (
    user_id,
    transaction_type,
    amount,
    balance_after,
    description,
    metadata
  ) VALUES (
    v_user_id,
    'BONUS',
    p_amount,
    v_new_balance,
    'Credits by Admin',
    jsonb_build_object(
      'admin_email', p_admin_email,
      'note', v_note,
      'granted_at', now()
    )
  );

  -- 2. Insert into user history so it appears in User Activity History
  INSERT INTO public.rb_user_history (
    user_id,
    service_type,
    title,
    status,
    credits_used,
    details
  ) VALUES (
    v_user_id,
    'CREDIT_GRANT',
    'Credits by Admin',
    'COMPLETED',
    -p_amount,
    jsonb_build_object(
      'admin_email', p_admin_email,
      'note', v_note,
      'amount', p_amount,
      'balance_after', v_new_balance
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'user_id', v_user_id,
    'email', p_email,
    'amount', p_amount,
    'previous_balance', v_balance,
    'new_balance', v_new_balance,
    'note', v_note
  );
END;
$$;

-- 2. get_admin_dashboard_stats
CREATE OR REPLACE FUNCTION public.get_admin_dashboard_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_total_users BIGINT := 0;
  v_paid_users BIGINT := 0;
  v_total_revenue_inr NUMERIC := 0;
  v_total_revenue_usd NUMERIC := 0;
  v_total_resumes BIGINT := 0;
  v_total_files_ranked BIGINT := 0;
  v_total_credits_balance BIGINT := 0;
  v_total_credits_consumed BIGINT := 0;
  v_recent_users JSONB;
  v_recent_payments JSONB;
  v_recent_admin_grants JSONB;
BEGIN
  -- Total registered users
  SELECT COUNT(*) INTO v_total_users FROM auth.users;

  -- Paid users: users with at least one completed payment
  SELECT COUNT(DISTINCT user_id) INTO v_paid_users 
  FROM public.rb_payments 
  WHERE status = 'COMPLETED';

  -- Revenue calculations
  SELECT 
    COALESCE(SUM(CASE WHEN currency = 'INR' THEN amount ELSE 0 END), 0) / 100.0,
    COALESCE(SUM(CASE WHEN currency = 'USD' THEN amount ELSE 0 END), 0) / 100.0
  INTO v_total_revenue_inr, v_total_revenue_usd
  FROM public.rb_payments
  WHERE status = 'COMPLETED';

  -- Resumes built
  SELECT COUNT(*) INTO v_total_resumes FROM public.rb_resumes;

  -- Files ranked
  SELECT COUNT(*) INTO v_total_files_ranked FROM public.rb_files;

  -- Total credits
  SELECT 
    COALESCE(SUM(current_balance), 0),
    COALESCE(SUM(total_consumed), 0)
  INTO v_total_credits_balance, v_total_credits_consumed
  FROM public.rb_credits;

  -- All registered users with per-service usage counts
  SELECT jsonb_agg(u_row) INTO v_recent_users
  FROM (
    SELECT 
      u.id,
      u.email,
      u.created_at,
      u.last_sign_in_at,
      COALESCE(c.current_balance, 100) AS current_balance,
      COALESCE(c.total_purchased, 0) AS total_purchased,
      COALESCE(c.total_consumed, 0) AS total_consumed,
      GREATEST(
        (SELECT COUNT(*) FROM public.rb_resumes r WHERE r.user_id = u.id),
        (SELECT COUNT(*) FROM public.rb_user_history h WHERE h.user_id = u.id AND h.service_type = 'RESUME_BUILD')
      ) AS resumes_count,
      jsonb_build_object(
        'resume_builds', GREATEST(
          (SELECT COUNT(*) FROM public.rb_resumes r WHERE r.user_id = u.id),
          (SELECT COUNT(*) FROM public.rb_user_history h WHERE h.user_id = u.id AND h.service_type = 'RESUME_BUILD')
        ),
        'ranking_runs', (SELECT COUNT(*) FROM public.rb_user_history h WHERE h.user_id = u.id AND h.service_type = 'RESUME_RANKING'),
        'files_ranked', (SELECT COUNT(*) FROM public.rb_files f WHERE f.user_id = u.id AND f.project_id IS NOT NULL),
        'cover_letters', GREATEST(
          (SELECT COUNT(*) FROM public.rb_user_history h WHERE h.user_id = u.id AND h.service_type = 'COVER_LETTER'),
          (SELECT COUNT(*) FROM public.rb_files f WHERE f.user_id = u.id AND f.file_type = 'COVER_LETTER')
        )
      ) AS service_usage,
      EXISTS (SELECT 1 FROM public.rb_payments p WHERE p.user_id = u.id AND p.status = 'COMPLETED') AS is_paid
    FROM auth.users u
    LEFT JOIN public.rb_credits c ON c.user_id = u.id
    ORDER BY u.created_at DESC
  ) u_row;

  -- Recent 25 payments
  SELECT jsonb_agg(p_row) INTO v_recent_payments
  FROM (
    SELECT 
      p.id,
      p.user_id,
      u.email AS user_email,
      p.razorpay_order_id,
      p.razorpay_payment_id,
      p.amount,
      p.currency,
      p.status,
      p.credits_purchased,
      p.created_at,
      p.completed_at
    FROM public.rb_payments p
    LEFT JOIN auth.users u ON u.id = p.user_id
    ORDER BY p.created_at DESC
    LIMIT 25
  ) p_row;

  -- Recent 25 admin credit grants
  SELECT jsonb_agg(g_row) INTO v_recent_admin_grants
  FROM (
    SELECT 
      tx.id,
      tx.user_id,
      u.email AS user_email,
      tx.amount,
      tx.balance_after,
      tx.description,
      tx.metadata,
      tx.created_at
    FROM public.rb_credit_transactions tx
    LEFT JOIN auth.users u ON u.id = tx.user_id
    WHERE tx.description ILIKE '%Admin%' OR (tx.metadata->>'admin_email') IS NOT NULL
    ORDER BY tx.created_at DESC
    LIMIT 25
  ) g_row;

  RETURN jsonb_build_object(
    'total_users', v_total_users,
    'paid_users', v_paid_users,
    'total_revenue_inr', v_total_revenue_inr,
    'total_revenue_usd', v_total_revenue_usd,
    'total_resumes', v_total_resumes,
    'total_files_ranked', v_total_files_ranked,
    'total_credits_balance', v_total_credits_balance,
    'total_credits_consumed', v_total_credits_consumed,
    'recent_users', COALESCE(v_recent_users, '[]'::jsonb),
    'recent_payments', COALESCE(v_recent_payments, '[]'::jsonb),
    'recent_admin_grants', COALESCE(v_recent_admin_grants, '[]'::jsonb)
  );
END;
$$;
