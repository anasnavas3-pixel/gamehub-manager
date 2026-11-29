-- Allow café staff to collect an automatically expired session's pending payment.
grant update on public.transactions to authenticated;

drop policy if exists "Staff can collect pending transactions" on public.transactions;
create policy "Staff can collect pending transactions"
  on public.transactions
  for update
  to authenticated
  using (
    public.has_business_role(business_id, array['owner', 'manager'])
    and tx_status = 'pending'
  )
  with check (
    public.has_business_role(business_id, array['owner', 'manager'])
    and tx_status = 'paid'
  );
