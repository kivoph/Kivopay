-- KIVOPAY 0003: plans and private file storage
insert into public.plans (code,name,price,features,max_business,max_budgets,max_goals,sort) values
 ('free','Free',0,'{}',0,3,2,1),
 ('personal_pro','Personal Pro',99,'{personal_premium,export}',0,null,null,2),
 ('business_pro','Business Pro',199,'{business,export}',3,3,2,3),
 ('complete','Complete',299,'{personal_premium,business,export,combined,ai}',10,null,null,4);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('receipts','receipts',false,5242880,'{image/jpeg,image/png,image/webp,application/pdf}'),
 ('proofs','proofs',false,5242880,'{image/jpeg,image/png,image/webp,application/pdf}');

-- receipts/<workspace_id>/<file>
create function public.path_ws(name text) returns uuid language sql immutable as
$$ select case when split_part(name,'/',1) ~ '^[0-9a-f-]{36}$' then split_part(name,'/',1)::uuid end $$;

create policy receipts_read on storage.objects for select to authenticated
  using (bucket_id='receipts' and public.owns_ws(public.path_ws(name)));
create policy receipts_add on storage.objects for insert to authenticated
  with check (bucket_id='receipts' and public.can_write(public.path_ws(name), true));
create policy receipts_del on storage.objects for delete to authenticated
  using (bucket_id='receipts' and public.owns_ws(public.path_ws(name)));

-- proofs/<user_id>/<file>
create policy proofs_read on storage.objects for select to authenticated
  using (bucket_id='proofs' and (split_part(name,'/',1) = auth.uid()::text or public.is_admin()));
create policy proofs_add on storage.objects for insert to authenticated
  with check (bucket_id='proofs' and split_part(name,'/',1) = auth.uid()::text);
