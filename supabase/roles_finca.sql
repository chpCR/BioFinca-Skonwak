begin;
set local lock_timeout='5s';
set local search_path=pg_catalog,public;
-- Solo la cuenta titular conserva administración global.
do $$
begin
 if (select count(*) from skonwak_privado.accesos where administrador is not null)<>1
 or exists(select from public.fincas f where not exists(select from skonwak_privado.accesos a where a.administrador=f.propietario))
 then raise exception 'Revisar titularidad antes de continuar'; end if;
end $$;
create table skonwak_privado.permisos (
 correo text not null references skonwak_privado.accesos(correo),
 id_finca integer not null references public.fincas(id_finca),
 rol text not null check(rol in ('administrador_finca','consulta')),
 activo boolean not null default true,
 actualizado timestamptz not null default now(),
 primary key(correo,id_finca)
);
alter table skonwak_privado.permisos enable row level security;
revoke all on skonwak_privado.permisos from public,anon,authenticated;
-- La política anterior otorgaba consulta de 1 y 2, sin futuras fincas.
insert into skonwak_privado.permisos(correo,id_finca,rol,activo)
select a.correo,f.id_finca,'consulta',a.activo from skonwak_privado.accesos a
cross join public.fincas f where a.administrador is null and f.id_finca in (1,2);

create or replace function public.acceso_skonwak() returns text stable language sql security definer set search_path=pg_catalog as $$
 select case when a.administrador=u.id and a.activo then 'admin'
 when a.administrador is null then
 (select case when bool_or(rol='administrador_finca') then 'administrador_finca'
 when count(*)>0 then 'consulta' end from skonwak_privado.permisos p where p.correo=a.correo and p.activo) end
 from auth.users u join skonwak_privado.accesos a on a.correo=lower(u.email)
 where u.id=auth.uid() and u.email_confirmed_at is not null
$$;

create function public.mis_fincas() returns table(id_finca int,rol text)
language sql stable security definer set search_path=pg_catalog as $$
 select p.id_finca,p.rol from skonwak_privado.permisos p
 join auth.users u on lower(u.email)=p.correo
 where u.id=auth.uid() and u.email_confirmed_at is not null and p.activo
$$;
create function skonwak_privado.permitido(f int, escritura boolean) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select coalesce(public.acceso_skonwak()='admin',false)
 or exists(select from public.mis_fincas() m
 where ((not escritura and f is null) or m.id_finca=f)
 and (not escritura or m.rol='administrador_finca'))
$$;
revoke all on function skonwak_privado.permitido(int,boolean) from public,anon;
grant execute on function skonwak_privado.permitido(int,boolean) to authenticated;

drop function public.gestionar_acceso(text,text);
drop function public.usuarios_skonwak();
create function public.usuarios_skonwak() returns table(correo text,rol text,activo boolean,verificado boolean,id_finca integer)
language plpgsql stable security definer set search_path=pg_catalog as $$
begin
 if public.acceso_skonwak() is distinct from 'admin' then raise exception 'Solo administración general' using errcode='42501'; end if;
 return query select a.correo,coalesce(p.rol,'admin'),coalesce(p.activo,a.activo),
 exists(select from auth.users u where lower(u.email)=a.correo and u.email_confirmed_at is not null),p.id_finca
 from skonwak_privado.accesos a left join skonwak_privado.permisos p using(correo)
 where a.administrador is not null or p.id_finca is not null
 order by a.administrador is null,a.correo,p.id_finca;
end $$;

create function public.gestionar_acceso(p_correo text,p_accion text,p_finca int,p_rol text) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare destino text:=lower(trim(p_correo));
begin
 if public.acceso_skonwak() is distinct from 'admin' then raise exception 'Solo administración general' using errcode='42501'; end if;
 if destino is null or length(destino)>254 or destino !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then raise exception 'Correo inválido'; end if;
 if p_rol is null or p_rol not in ('administrador_finca','consulta') or not exists(select from public.fincas where id_finca=p_finca)
 then raise exception 'Finca o rol inválido'; end if;
 if exists(select from skonwak_privado.accesos where correo=destino and administrador is not null)
 then raise exception 'Cuenta general protegida'; end if;
 if p_accion='autorizar' then
  insert into skonwak_privado.accesos(correo) values(destino) on conflict do nothing;
  insert into skonwak_privado.permisos(correo,id_finca,rol) values(destino,p_finca,p_rol) on conflict do nothing;
  if not found then raise exception 'La cuenta ya figura en esa finca. Usá Cambiar rol.'; end if;
 elsif p_accion='cambiar' then
  update skonwak_privado.permisos set rol=p_rol,actualizado=now() where correo=destino and id_finca=p_finca;
  if not found then raise exception 'Asignación inexistente'; end if;
 elsif p_accion in ('suspender','reactivar') then
  update skonwak_privado.permisos set activo=(p_accion='reactivar'),actualizado=now()
  where correo=destino and id_finca=p_finca and activo=(p_accion='suspender') and rol=p_rol;
  if not found then raise exception 'Actualizá la lista de accesos'; end if;
 else raise exception 'Acción inválida'; end if;
end $$;
revoke all on function public.mis_fincas(),public.usuarios_skonwak(),public.gestionar_acceso(text,text,int,text) from public,anon;
grant execute on function public.mis_fincas(),public.usuarios_skonwak(),public.gestionar_acceso(text,text,int,text) to authenticated;

-- Los catálogos históricos sin finca son compartidos y de edición general.
alter table public.cultivos add column id_finca integer references public.fincas(id_finca);
alter table public.bioinsumos add column id_finca integer references public.fincas(id_finca);
alter table public.recetas_bioinsumo add column id_finca integer references public.fincas(id_finca);
alter table public.ciclos_cultivo add column id_finca integer references public.fincas(id_finca);
alter table public.aplicaciones add column id_finca integer references public.fincas(id_finca);
alter table public.cosechas_eventos add column id_finca integer references public.fincas(id_finca);
alter table public.detalle_parametros_suelo add column id_finca integer references public.fincas(id_finca);
alter table public.receta_ingredientes add column id_finca integer references public.fincas(id_finca);
alter table public.receta_plagas_objetivo add column id_finca integer references public.fincas(id_finca);
update public.ciclos_cultivo x set id_finca=p.id_finca from public.lotes p where p.id_lote=x.id_lote;
alter table public.ciclos_cultivo alter column id_finca set not null;
update public.aplicaciones x set id_finca=p.id_finca from public.ciclos_cultivo p where p.id_ciclo=x.id_ciclo;
alter table public.aplicaciones alter column id_finca set not null;
update public.cosechas_eventos x set id_finca=p.id_finca from public.ciclos_cultivo p where p.id_ciclo=x.id_ciclo;
alter table public.cosechas_eventos alter column id_finca set not null;
update public.detalle_parametros_suelo x set id_finca=p.id_finca from public.analisis_suelo p where p.id_analisis=x.id_analisis;
alter table public.detalle_parametros_suelo alter column id_finca set not null;

-- Deriva la finca de la relación real y la titularidad de la cuenta general.
create function skonwak_privado.vincular_finca() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare f integer;
begin
 select administrador into strict new.propietario from skonwak_privado.accesos where administrador is not null;
 case tg_table_name
 when 'ciclos_cultivo' then select id_finca into strict f from public.lotes where id_lote=new.id_lote;
 when 'aplicaciones' then select id_finca into strict f from public.ciclos_cultivo where id_ciclo=new.id_ciclo;
 when 'cosechas_eventos' then select id_finca into strict f from public.ciclos_cultivo where id_ciclo=new.id_ciclo;
 when 'detalle_parametros_suelo' then select id_finca into strict f from public.analisis_suelo where id_analisis=new.id_analisis;
 when 'receta_ingredientes' then select id_finca into strict f from public.recetas_bioinsumo where id_receta=new.id_receta;
 when 'receta_plagas_objetivo' then select id_finca into strict f from public.recetas_bioinsumo where id_receta=new.id_receta;
 else f:=new.id_finca;
 end case;
 if new.id_finca is not null and new.id_finca is distinct from f then raise exception 'Finca incorrecta'; end if;
 new.id_finca:=f;
 if not skonwak_privado.permitido(f,true) then raise exception 'Sin permiso de escritura para esta finca' using errcode='42501'; end if;
 if tg_table_name='ciclos_cultivo' then
  if not exists(select from public.cultivos where id_cultivo=new.id_cultivo and (id_finca is null or id_finca=f)) then raise exception 'Cultivo de otra finca'; end if;
 end if;
 if tg_table_name in ('lotes_bioinsumo','recetas_bioinsumo','receta_ingredientes') then
  if not exists(select from public.bioinsumos where id_bioinsumo=new.id_bioinsumo and (id_finca is null or id_finca=f)) then raise exception 'Insumo de otra finca'; end if;
 end if;
 if tg_table_name='lotes_bioinsumo' then
  if new.id_receta is not null and not exists(select from public.recetas_bioinsumo where id_receta=new.id_receta and (id_finca is null or id_finca=f)) then raise exception 'Ficha de otra finca'; end if;
 end if;
 return new;
end $$;
revoke all on function skonwak_privado.vincular_finca() from public,anon,authenticated;
do $$
declare t text;
begin
 foreach t in array array['fincas','lotes','cultivos','ciclos_cultivo','bioinsumos','recetas_bioinsumo','receta_ingredientes','receta_plagas_objetivo','lotes_bioinsumo','aplicaciones','cosechas_eventos','analisis_suelo','detalle_parametros_suelo'] loop
  execute format('drop policy cuenta on public.%I',t);
  execute format('drop policy lectura on public.%I',t);
  execute format('create policy lectura on public.%I for select to authenticated using (skonwak_privado.permitido(id_finca,false))',t);
  if t='fincas' then
   execute 'create policy altas on public.fincas for insert to authenticated with check (public.acceso_skonwak()=''admin'' and propietario=auth.uid())';
  else
   execute format('create index on public.%I(id_finca)',t);
   execute format('create trigger asignar_finca before insert on public.%I for each row execute function skonwak_privado.vincular_finca()',t);
   execute format('create policy altas on public.%I for insert to authenticated with check (skonwak_privado.permitido(id_finca,true))',t);
  end if;
  execute format('create policy cambios on public.%I for update to authenticated using (skonwak_privado.permitido(id_finca,true)) with check (skonwak_privado.permitido(id_finca,true))',t);
 end loop;
end $$;
create or replace function public.fn_descontar_stock_bioinsumo() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare b public.lotes_bioinsumo; finca int;
begin
 if auth.uid() is null or not skonwak_privado.permitido(new.id_finca,true) or new.dosis_aplicada<=0 then raise exception 'Aplicación inválida'; end if;
 select l.id_finca,l.area_m2/10000 into finca,new.area_ha from public.ciclos_cultivo c join public.lotes l using(id_lote)
 where c.id_ciclo=new.id_ciclo and c.id_finca=new.id_finca and c.propietario=new.propietario and c.estado_ciclo='ACTIVO' and c.fecha_siembra<=new.fecha_aplicacion for share of c,l;
 if not found then raise exception 'Ciclo inactivo o fecha inválida'; end if;
 select * into b from public.lotes_bioinsumo where id_batch=new.id_batch and propietario=new.propietario and id_finca=finca for update;
 if not found or b.estado_batch<>'MADURO_DISPONIBLE' or b.fecha_disponible is null or b.fecha_disponible>new.fecha_aplicacion or new.fecha_aplicacion>(now() at time zone 'America/Costa_Rica')::date or b.cantidad_disponible<new.dosis_aplicada then raise exception 'Lote no disponible, finca incorrecta o saldo insuficiente'; end if;
 new.costo_crc:=round((b.costo_materiales_crc+b.costo_labor_crc)*new.dosis_aplicada/b.cantidad_producida,2);
 update public.lotes_bioinsumo set cantidad_disponible=cantidad_disponible-new.dosis_aplicada,
 estado_batch=case when cantidad_disponible=new.dosis_aplicada then 'AGOTADO' else estado_batch end where id_batch=b.id_batch;
 return new;
end $$;

notify pgrst,'reload schema';
commit;
