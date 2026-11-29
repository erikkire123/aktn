-- =====================================================================
-- AKTN STORE — update 5: order dates are optional
-- For older orders where nobody knows the exact date. Safe to re-run.
-- =====================================================================

alter table orders alter column transaction_at drop not null;

-- Save orders with an optional date:
--   key missing        → now() for new orders / unchanged for edits
--   "transaction_at": null → date unknown
create or replace function admin_save_order(p_order_id uuid, p_order jsonb, p_items jsonb)
returns uuid
language plpgsql
as $$
declare
  v_id uuid;
  v_item jsonb;
  v_has_date boolean := p_order ? 'transaction_at';
  v_date timestamptz := nullif(p_order->>'transaction_at', '')::timestamptz;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'An order needs at least one item';
  end if;

  if p_order_id is null then
    insert into orders (customer_id, status, payment_method, subtotal, discount_percent,
                        discount_source, discount_amount, total, yen_total, notes,
                        transaction_at, created_by)
    values ((p_order->>'customer_id')::uuid,
            (p_order->>'status')::order_status,
            (p_order->>'payment_method')::payment_method,
            (p_order->>'subtotal')::int,
            (p_order->>'discount_percent')::numeric,
            p_order->>'discount_source',
            (p_order->>'discount_amount')::int,
            (p_order->>'total')::int,
            (p_order->>'yen_total')::bigint,
            coalesce(p_order->>'notes', ''),
            case when v_has_date then v_date else now() end,
            p_order->>'created_by')
    returning id into v_id;
  else
    update orders set
      customer_id      = (p_order->>'customer_id')::uuid,
      status           = (p_order->>'status')::order_status,
      payment_method   = (p_order->>'payment_method')::payment_method,
      subtotal         = (p_order->>'subtotal')::int,
      discount_percent = (p_order->>'discount_percent')::numeric,
      discount_source  = p_order->>'discount_source',
      discount_amount  = (p_order->>'discount_amount')::int,
      total            = (p_order->>'total')::int,
      yen_total        = (p_order->>'yen_total')::bigint,
      notes            = coalesce(p_order->>'notes', ''),
      transaction_at   = case when v_has_date then v_date else transaction_at end
    where id = p_order_id
    returning id into v_id;

    if v_id is null then
      raise exception 'Order not found';
    end if;
    delete from order_items where order_id = v_id;
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    insert into order_items (order_id, product_id, product_name, category_name,
                             unit_price, quantity, yen_amount, line_total)
    values (v_id,
            nullif(v_item->>'product_id', '')::uuid,
            v_item->>'product_name',
            coalesce(v_item->>'category_name', ''),
            (v_item->>'unit_price')::int,
            (v_item->>'quantity')::int,
            coalesce((v_item->>'yen_amount')::bigint, 0),
            (v_item->>'line_total')::int);
  end loop;

  return v_id;
end $$;

revoke all on function admin_save_order(uuid, jsonb, jsonb) from public;
grant execute on function admin_save_order(uuid, jsonb, jsonb) to service_role;
