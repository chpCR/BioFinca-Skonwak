begin;
set local lock_timeout='5s';
create schema skonwak_privado;
revoke all on schema skonwak_privado from public,anon,authenticated;
create table skonwak_privado.accesos (
 correo text primary key check (correo=lower(trim(correo))),
 administrador uuid unique references auth.users(id),
 activo boolean not null default true,
 actualizado timestamptz not null default now(),
 check (administrador is null or activo)
);
alter table skonwak_privado.accesos enable row level security;
revoke all on skonwak_privado.accesos from public,anon,authenticated;
do $$
declare titular uuid;
begin
 select id into strict titular from auth.users where lower(email)='{{ADMIN}}' and email_confirmed_at is not null;
 if (select count(*) from public.fincas where id_finca in (1,2) and propietario=titular)<>2 then
 raise exception 'Verificá la titularidad de las fincas'; end if;
 insert into skonwak_privado.accesos(correo,administrador) values ('{{ADMIN}}',titular),('{{CONSULTA}}',null);
end $$;

create or replace function public.acceso_skonwak() returns text stable language sql security definer set search_path=pg_catalog as $$
 select case when a.administrador=u.id then 'admin' when a.administrador is null then 'consulta' end
 from auth.users u join skonwak_privado.accesos a on a.correo=lower(u.email)
 where u.id=auth.uid() and u.email_confirmed_at is not null and a.activo
$$;

create function public.usuarios_skonwak() returns table(correo text,rol text,activo boolean,verificado boolean)
language plpgsql stable security definer set search_path=pg_catalog as $$
begin
 if public.acceso_skonwak() is distinct from 'admin' then raise exception 'Solo administración' using errcode='42501'; end if;
 return query select a.correo,case when a.administrador is null then 'consulta' else 'admin' end,a.activo,
 exists(select from auth.users u where lower(u.email)=a.correo and u.email_confirmed_at is not null)
 from skonwak_privado.accesos a order by a.administrador is null,a.correo;
end $$;

create function public.gestionar_acceso(p_correo text,p_accion text) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare destino text:=lower(trim(p_correo));
begin
 if public.acceso_skonwak() is distinct from 'admin' then raise exception 'Solo administración' using errcode='42501'; end if;
 if destino is null or length(destino)>254 or destino !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then raise exception 'Correo inválido'; end if;
 if p_accion='autorizar' then
  insert into skonwak_privado.accesos(correo) values(destino) on conflict do nothing;
  if not found then raise exception 'El correo ya figura en la lista'; end if;
 elsif p_accion in ('suspender','reactivar') then
  update skonwak_privado.accesos set activo=p_accion='reactivar',actualizado=now()
  where correo=destino and administrador is null and activo=(p_accion='suspender');
  if not found then raise exception 'Cuenta protegida o estado ya modificado'; end if;
 else raise exception 'Acción inválida'; end if;
end $$;
revoke all on function public.acceso_skonwak(),public.usuarios_skonwak(),public.gestionar_acceso(text,text) from public,anon,authenticated;
grant execute on function public.acceso_skonwak(),public.usuarios_skonwak(),public.gestionar_acceso(text,text) to authenticated;
notify pgrst,'reload schema';
commit;
