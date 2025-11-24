-- Enable RLS on the roommate_balances view
ALTER VIEW public.roommate_balances SET (security_invoker = true);

-- Grant necessary permissions
GRANT SELECT ON public.roommate_balances TO authenticated;

-- Note: Views with security_invoker = true use the permissions of the calling user
-- This ensures RLS policies from underlying tables are respected