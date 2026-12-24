-- KIVOPAY 0004: signed-out visitors cannot call internal functions
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.prorettype = 'trigger'::regtype as is_trigger
           from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prosecdef loop
    execute format('revoke execute on function %s from public, anon', f.sig);
    if f.is_trigger then execute format('revoke execute on function %s from authenticated', f.sig);
    elsif f.sig <> 'public.effective_plan(uuid)'::regprocedure then execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;
alter function public.manila_today() set search_path = public;
alter function public.step(text) set search_path = public;
alter function public.init_recurring() set search_path = public;
alter function public.lock_workspace() set search_path = public;
alter function public.path_ws(text) set search_path = public;
