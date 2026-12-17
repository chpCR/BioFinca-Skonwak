-- Después de roles_finca.sql. Una ejecución por proyecto.
begin;
set local lock_timeout='5s';
set local search_path=pg_catalog;
lock table skonwak_privado.permisos in access exclusive mode;
do $$
begin
 if (select count(*) from skonwak_privado.accesos a join auth.users u on u.id=a.administrador
 where a.activo and u.email_confirmed_at is not null)<>1 then raise exception 'Titular no verificado'; end if;
end $$;
-- Se conserva el UUID histórico incluso si la identidad deja de existir.
alter table skonwak_privado.permisos
 add column sujeto uuid,
 add column asignado_por uuid,
 add column asignado_en timestamptz not null default now(),
 add column invitacion_hasta timestamptz,
 add column vence timestamptz,
 add column revocado boolean not null default false,
 add column permiso_id uuid not null default gen_random_uuid() unique;
update skonwak_privado.permisos p set
 sujeto=(select id from auth.users u where lower(u.email)=p.correo and u.email_confirmed_at is not null),
 asignado_en=p.actualizado;
update skonwak_privado.permisos set invitacion_hasta=now()+interval '7 days' where sujeto is null;
create unique index permisos_identidad on skonwak_privado.permisos(sujeto,id_finca) where not revocado;

create table skonwak_privado.auditoria_seguridad(
 id bigint generated always as identity primary key,
 fecha timestamptz not null default clock_timestamp(),
 actor uuid not null, sujeto uuid, correo text, finca int,
 evento text not null, anterior jsonb, posterior jsonb, resultado text not null,
 motivo text
);
create index auditoria_fecha on skonwak_privado.auditoria_seguridad(fecha desc,id desc);
alter table skonwak_privado.auditoria_seguridad enable row level security;
revoke all on skonwak_privado.auditoria_seguridad from public,anon,authenticated;
create function skonwak_privado.estado(p skonwak_privado.permisos) returns text language sql stable set search_path=pg_catalog as $$
 select case when p.revocado then 'Revocado'
 when p.vence<=now() or (p.sujeto is null and p.invitacion_hasta<=now()) then 'Vencido'
 when not p.activo then 'Suspendido' when p.sujeto is null then 'Pendiente' else 'Activo' end
$$;
create or replace function public.mis_fincas() returns table(id_finca int,rol text)
language sql stable security definer set search_path=pg_catalog as $$
 select p.id_finca,p.rol from skonwak_privado.permisos p join auth.users u on u.id=p.sujeto
 where u.id=auth.uid() and u.email_confirmed_at is not null and skonwak_privado.estado(p)='Activo'
$$;
create or replace function public.acceso_skonwak() returns text language sql stable security definer set search_path=pg_catalog as $$
 select case when exists(select from skonwak_privado.accesos a join auth.users u on u.id=a.administrador
  where u.id=auth.uid() and u.email_confirmed_at is not null and a.activo) then 'admin'
 when exists(select from public.mis_fincas() where rol='administrador_finca') then 'administrador_finca'
 when exists(select from public.mis_fincas()) then 'consulta' end
$$;
create function skonwak_privado.resumen(p skonwak_privado.permisos) returns jsonb language sql stable set search_path=pg_catalog as $$
 select jsonb_build_object('rol',p.rol,'estado',skonwak_privado.estado(p),'vence',p.vence,'invitacion_hasta',p.invitacion_hasta)
$$;
revoke all on function skonwak_privado.estado(skonwak_privado.permisos),skonwak_privado.resumen(skonwak_privado.permisos) from public,anon,authenticated;
-- Admisión solo desde una sesión verificada. Nunca volver a asociar una fila vinculada.
create function public.validar_ingreso() returns text language plpgsql security definer set search_path=pg_catalog as $$
declare u uuid:=auth.uid(); destino text; r text; p skonwak_privado.permisos; previo jsonb;
begin
 if u is null then return null; end if;
 select lower(email) into destino from auth.users where id=u and email_confirmed_at is not null;
 for p in select * from skonwak_privado.permisos a where a.correo=destino and a.sujeto is null
 and skonwak_privado.estado(a)='Pendiente' and a.invitacion_hasta>now() order by id_finca for update loop
  previo:=skonwak_privado.resumen(p);
  if exists(select from skonwak_privado.permisos where sujeto=u and id_finca=p.id_finca and not revocado) then continue; end if;
  update skonwak_privado.permisos set sujeto=u,invitacion_hasta=null,actualizado=now() where permiso_id=p.permiso_id returning * into p;
  insert into skonwak_privado.auditoria_seguridad(actor,sujeto,correo,finca,evento,anterior,posterior,resultado)
  values(u,u,destino,p.id_finca,'vincular',previo,skonwak_privado.resumen(p),'Confirmado');
 end loop;
 r:=public.acceso_skonwak();
 if r is null and not exists(select from skonwak_privado.auditoria_seguridad where actor=u and evento='ingreso' and fecha>now()-interval '1 minute') then
  insert into skonwak_privado.auditoria_seguridad(actor,evento,resultado) values(u,'ingreso','Denegado');
 end if;
 return r;
end $$;

drop function public.usuarios_skonwak();
create function public.usuarios_skonwak() returns table(correo text,rol text,activo boolean,verificado boolean,id_finca int,estado text,vence timestamptz,invitacion_hasta timestamptz,cuenta_actual text)
language plpgsql stable security definer set search_path=pg_catalog as $$
begin
 if public.acceso_skonwak() is distinct from 'admin' then raise exception 'BF-002' using errcode='42501'; end if;
 return query select a.correo,'admin'::text,true,true,null::int,'Activo'::text,null::timestamptz,null::timestamptz,u.email::text
 from skonwak_privado.accesos a join auth.users u on u.id=a.administrador
 union all select p.correo,p.rol,p.activo,u.email_confirmed_at is not null,p.id_finca,
 case when p.sujeto is not null and u.id is null and not p.revocado then 'Sin identidad' else skonwak_privado.estado(p) end,
 p.vence,p.invitacion_hasta,u.email::text from skonwak_privado.permisos p left join auth.users u on u.id=p.sujeto;
end $$;

drop function public.gestionar_acceso(text,text,int,text);
create function public.gestionar_acceso(p_correo text,p_accion text,p_finca int,p_rol text,p_vence timestamptz default null,p_motivo text default null)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare destino text:=lower(trim(p_correo)); u uuid:=auth.uid(); receptor uuid; p skonwak_privado.permisos; previo jsonb;
begin
 if public.acceso_skonwak() is distinct from 'admin' then raise exception 'BF-002' using errcode='42501'; end if;
 if destino is null or length(destino)>254 or destino !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
 or p_rol is null or p_rol not in ('administrador_finca','consulta')
 or not exists(select from public.fincas where id_finca=p_finca)
 or coalesce(p_motivo,'') not in ('','Alta','Rotación','Fin de contrato','Revisión de permisos','Seguridad')
 then raise exception 'BF-011'; end if;
 if exists(select from skonwak_privado.accesos where correo=destino and administrador is not null) then raise exception 'BF-002'; end if;
 select * into p from skonwak_privado.permisos where correo=destino and id_finca=p_finca for update;
 if found then previo:=skonwak_privado.resumen(p); end if;
 if p_accion='autorizar' then
  if p_vence<=now() then raise exception 'BF-011'; end if;
  if previo is not null and not p.revocado and skonwak_privado.estado(p)<>'Vencido' then raise exception 'BF-004'; end if;
  receptor:=(select id from auth.users where lower(email)=destino and email_confirmed_at is not null);
  if receptor=u then raise exception 'BF-002'; end if;
  insert into skonwak_privado.accesos(correo) values(destino) on conflict do nothing;
  insert into skonwak_privado.permisos as actual(correo,id_finca,rol,sujeto,asignado_por,invitacion_hasta,vence)
  values(destino,p_finca,p_rol,receptor,u,case when receptor is null then now()+interval '7 days' end,p_vence)
  on conflict(correo,id_finca) do update set rol=excluded.rol,sujeto=receptor,activo=true,revocado=false,asignado_por=u,asignado_en=now(),
  invitacion_hasta=excluded.invitacion_hasta,vence=p_vence,actualizado=now()
  where actual.revocado or skonwak_privado.estado(actual)='Vencido'
  returning * into p;
  if not found then raise exception 'BF-004'; end if;
 else
  if previo is null or p.revocado then raise exception 'BF-011'; end if;
  if p_accion='revocar' then p.revocado:=true; p.activo:=false;
  elsif skonwak_privado.estado(p)='Vencido' then raise exception 'BF-011';
  elsif p_accion='cambiar' then p.rol:=p_rol;
  elsif p_accion='suspender' and p.activo then p.activo:=false;
  elsif p_accion='reactivar' and not p.activo then p.activo:=true;
  else raise exception 'BF-011'; end if;
  update skonwak_privado.permisos set rol=p.rol,activo=p.activo,revocado=p.revocado,actualizado=now() where permiso_id=p.permiso_id returning * into p;
 end if;
 insert into skonwak_privado.auditoria_seguridad(actor,sujeto,correo,finca,evento,anterior,posterior,resultado,motivo)
 values(u,p.sujeto,destino,p_finca,p_accion,previo,skonwak_privado.resumen(p),'Confirmado',nullif(p_motivo,''));
end $$;
create function public.registrar_salida(p_tipo text,p_finca int default null) returns boolean
language plpgsql security definer set search_path=pg_catalog as $$
declare autorizado boolean; r text:=public.acceso_skonwak();
begin
 if auth.uid() is null or p_tipo is null or p_tipo not in ('suelos','bitacora','aplicaciones','auditoria','impresion') then return false; end if;
 autorizado:=coalesce(r='admin' or (p_tipo<>'auditoria' and p_finca is not null and skonwak_privado.permitido(p_finca,false)),false);
 if autorizado or not exists(select from skonwak_privado.auditoria_seguridad where actor=auth.uid() and resultado='Denegado' and fecha>now()-interval '1 minute') then
 insert into skonwak_privado.auditoria_seguridad(actor,finca,evento,resultado)
 values(auth.uid(),case when autorizado then p_finca end,'exportar_'||p_tipo,case when autorizado then 'Autorizado' else 'Denegado' end);
 end if;
 return autorizado;
end $$;

create function public.historial_seguridad(p_desde timestamptz default null,p_hasta timestamptz default null,p_finca int default null,
 p_evento text default null,p_buscar text default null,p_antes bigint default null)
returns table(id bigint,fecha timestamptz,actor uuid,cuenta_actor text,sujeto uuid,correo text,finca int,evento text,anterior jsonb,posterior jsonb,resultado text,motivo text)
language plpgsql stable security definer set search_path=pg_catalog as $$
begin
 if public.acceso_skonwak() is distinct from 'admin' then raise exception 'BF-002' using errcode='42501'; end if;
 return query select a.id,a.fecha,a.actor,u.email::text,a.sujeto,a.correo,a.finca,a.evento,a.anterior,a.posterior,a.resultado,a.motivo
 from skonwak_privado.auditoria_seguridad a left join auth.users u on u.id=a.actor
 where (p_desde is null or a.fecha>=p_desde) and (p_hasta is null or a.fecha<p_hasta)
 and (p_finca is null or a.finca=p_finca) and (p_antes is null or a.id<p_antes)
 and (p_evento is null or a.evento=p_evento)
 and (p_buscar is null or strpos(lower(concat_ws(' ',u.email,a.correo,a.actor,a.sujeto)),lower(p_buscar))>0)
 order by a.id desc limit 50;
end $$;
do $$
declare f regprocedure;
begin
 for f in select oid::regprocedure from pg_proc where pronamespace='public'::regnamespace and proname in
 ('validar_ingreso','usuarios_skonwak','gestionar_acceso','historial_seguridad','registrar_salida','mis_fincas','acceso_skonwak') loop
 execute format('revoke all on function %s from public,anon',f);
 execute format('grant execute on function %s to authenticated',f);
 end loop;
end $$;
notify pgrst,'reload schema';
commit;
