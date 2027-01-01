-- TEST ONLY: bootstrap an isolated PostgreSQL 17 container. Never run on AWS.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth."user"(id text primary key);
create function auth.uid() returns text language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true),'');
$$;
grant usage on schema auth to anon,authenticated,service_role;
grant execute on function auth.uid() to anon,authenticated,service_role;
