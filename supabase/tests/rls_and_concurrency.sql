-- pgTAP database test suite (run with `supabase test db`)
begin;
select plan(6);

select has_table('public', 'profiles', 'profiles table exists');
select has_table('public', 'listings', 'listings table exists');
select has_table('public', 'claims', 'claims table exists');
select has_table('public', 'pickup_tokens', 'pickup_tokens table exists');
select has_function('public', 'reserve_portions', array['uuid', 'integer', 'text', 'text'], 'reserve_portions RPC exists');
select has_function('public', 'verify_pickup', array['uuid', 'text'], 'verify_pickup RPC exists');

select * from finish();
rollback;
