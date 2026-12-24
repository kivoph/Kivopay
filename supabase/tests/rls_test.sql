-- Run after local_stub.sql + migrations. Any failed check raises and stops.
\set ON_ERROR_STOP on
create function public.expect_fail(q text, label text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then raise notice 'PASS %  (%)', label, sqlerrm; return; end;
  raise exception 'FAIL: % was allowed', label;
end $$;
create function public.expect(ok boolean, label text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'FAIL: %', label; end if; raise notice 'PASS %', label; end $$;

insert into auth.users values ('00000000-0000-0000-0000-00000000000a','a@test.ph','{"full_name":"Ana"}'),
 ('00000000-0000-0000-0000-00000000000b','b@test.ph','{}'), ('00000000-0000-0000-0000-00000000000c','admin@test.ph','{}');
update profiles set is_admin = true where email = 'admin@test.ph';
select id as wa from workspaces where owner_id='00000000-0000-0000-0000-00000000000a' \gset
select id as wb from workspaces where owner_id='00000000-0000-0000-0000-00000000000b' \gset
select id as acc from accounts where workspace_id=:'wa' \gset
select id as accb from accounts where workspace_id=:'wb' \gset
select id as salary from categories where workspace_id=:'wa' and name='Salary' \gset
select id as food from categories where workspace_id=:'wa' and name='Food' \gset
select set_config('t.wa', :'wa', false), set_config('t.acc', :'acc', false), set_config('t.accb', :'accb', false), set_config('t.salary', :'salary', false) \gset x_

set role authenticated;
set test.uid = '00000000-0000-0000-0000-00000000000a';
insert into transactions(workspace_id,type,account_id,category_id,amount) values (:'wa','income',:'acc',:'salary',60000), (:'wa','expense',:'acc',:'food',420);
insert into accounts(workspace_id,name,type) values (:'wa','Bank','bank');
select id as bank from accounts where name='Bank' \gset
insert into transactions(workspace_id,type,account_id,to_account_id,amount) values (:'wa','transfer',:'acc',:'bank',10000);
select expect((select sum(balance) from account_balances) = 59580, 'transfer keeps total balance');
select expect((select sum(total) from report_totals(array[:'wa'::uuid],'2000-01-01','2100-01-01') where type='income') = 60000, 'transfer is not income');
insert into goals(workspace_id,name,target) values (:'wa','g1',1),(:'wa','g2',1);
select expect_fail($$insert into goals(workspace_id,name,target) values (current_setting('t.wa')::uuid,'g3',1)$$, 'free goal limit');
select expect_fail($$insert into bills(workspace_id,name,amount,next_due) values (current_setting('t.wa')::uuid,'x',1,'2026-01-01')$$, 'free plan has no bills');
select expect_fail($$insert into workspaces(owner_id,type,name) values (auth.uid(),'business','Shop')$$, 'free plan has no business');
select expect_fail($$update profiles set is_admin=true$$, 'cannot self-promote');
select expect_fail($$update subscriptions set plan_code='complete'$$, 'cannot self-upgrade');
select expect_fail($$insert into transactions(workspace_id,type,account_id,amount) values (current_setting('t.wa')::uuid,'expense',current_setting('t.accb')::uuid,5)$$, 'cannot use another workspace account');
select expect_fail($$insert into transactions(workspace_id,type,account_id,category_id,amount) values (current_setting('t.wa')::uuid,'expense',current_setting('t.acc')::uuid,current_setting('t.salary')::uuid,5)$$, 'category/type mismatch');

set test.uid = '00000000-0000-0000-0000-00000000000b';
select expect((select count(*) from transactions) = 0 and (select count(*) from account_balances) = 1, 'user B cannot see user A data');
select expect_fail($$insert into transactions(workspace_id,type,account_id,amount) values (current_setting('t.wa')::uuid,'expense',current_setting('t.acc')::uuid,5)$$, 'user B cannot write to user A');

set test.uid = '00000000-0000-0000-0000-00000000000a';
insert into payments(user_id,plan_code,method,reference_no,amount,status) values (auth.uid(),'complete','gcash','REF12345',1,'approved');
select expect((select amount=299 and status='pending' from payments), 'price and status are set by the server');
select id as pay from payments \gset
select set_config('t.pay', :'pay', false) \gset x_
select expect_fail($$select review_payment(current_setting('t.pay')::uuid, true)$$, 'user cannot approve own payment');
set test.uid = '00000000-0000-0000-0000-00000000000c';
select expect((select count(*) from transactions) = 0, 'admin cannot read user finances');
select review_payment(:'pay', true);
select expect_fail($$select review_payment(current_setting('t.pay')::uuid, true)$$, 'payment cannot be approved twice');

set test.uid = '00000000-0000-0000-0000-00000000000a';
select expect((select code from my_plan()) = 'complete', 'plan activated');
insert into workspaces(owner_id,type,name) values (auth.uid(),'business','Shop');
select id as biz from workspaces where type='business' \gset
select id as bacc from accounts where workspace_id=:'biz' \gset
insert into contacts(workspace_id,type,name) values (:'biz','customer','Juan');
insert into invoices(workspace_id,direction,contact_id,number,issue_date,due_date,total)
 select :'biz','receivable',id,'INV-1','2026-01-01','2026-01-31',1000 from contacts;
select id as inv from invoices \gset
select set_config('t.biz', :'biz', false), set_config('t.bacc', :'bacc', false), set_config('t.inv', :'inv', false) \gset x_
insert into transactions(workspace_id,type,account_id,invoice_id,amount) values (:'biz','income',:'bacc',:'inv',600);
select expect((select status='overdue' and balance=400 from invoice_status), 'invoice balance from payments');
select expect_fail($$insert into transactions(workspace_id,type,account_id,invoice_id,amount) values (current_setting('t.biz')::uuid,'income',current_setting('t.bacc')::uuid,current_setting('t.inv')::uuid,500)$$, 'no invoice overpayment');
insert into recurring(workspace_id,type,account_id,amount,frequency,start_date) values (:'wa','expense',:'acc',100,'monthly', (manila_today() - interval '2 months')::date);
select expect(run_due_recurring() = 3, 'recurring catches up');
select expect(run_due_recurring() = 0, 'recurring never duplicates');
insert into bills(workspace_id,name,amount,next_due) values (:'wa','Internet',1500,manila_today());
select id as bill from bills \gset
select pay_bill(:'bill', :'acc');
select expect((select next_due > manila_today() from bills), 'paying a bill advances the due date');
insert into debts(workspace_id,name,principal) values (:'wa','Loan',5000);
insert into transactions(workspace_id,type,account_id,debt_id,amount) select :'wa','expense',:'acc',id,1000 from debts;
select expect((select sum(total) from report_totals(array[:'wa'::uuid],'2000-01-01','2100-01-01') where type='expense') = 2220, 'debt repayment is not an expense');
select refresh_notifications(); select refresh_notifications();
select expect((select count(*) = count(distinct dedupe_key) from notifications), 'no duplicate notifications');
delete from workspaces where type='business';
select expect((select count(*) from invoices) = 0, 'deleting a business removes its records');

-- admin, AI quota and suspension
select expect_fail($$select admin_stats()$$, 'normal user cannot read admin stats');
select expect((select use_ai_quota(30)), 'AI quota for complete plan');
select expect_fail($$update ai_usage set n = 0$$, 'cannot reset AI quota');
set test.uid = '00000000-0000-0000-0000-00000000000b';
select expect((select not use_ai_quota(30)), 'no AI quota on free plan');
set test.uid = '00000000-0000-0000-0000-00000000000c';
select expect((select (admin_stats()->>'revenue')::numeric = 299), 'revenue analytics');
select admin_set_suspended('00000000-0000-0000-0000-00000000000a', true);
set test.uid = '00000000-0000-0000-0000-00000000000a';
select expect((select count(*) from transactions) = 0, 'suspended user loses access');
reset role;
select expect((select count(*) > 0 from activity_log), 'activity is recorded');
