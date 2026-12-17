set time zone 'America/Costa_Rica';
create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$ select current_setting('demo.uid')::uuid $$;
grant usage on schema auth,public to authenticated,anon;
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
set demo.uid='00000000-0000-0000-0000-000000000001';
