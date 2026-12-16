begin;
set local search_path=public,pg_catalog;
set local lock_timeout='5s';
-- Las filas anteriores quedan sin dueño hasta que se verifique su administrador.
do $$
declare t text; p record; k text; s text;
begin
 foreach t in array array['fincas','lotes','cultivos','ciclos_cultivo','bioinsumos','recetas_bioinsumo','receta_ingredientes','receta_plagas_objetivo','lotes_bioinsumo','aplicaciones','cosechas_eventos','analisis_suelo','detalle_parametros_suelo'] loop
  execute format('alter table %I add column propietario uuid references auth.users(id)',t);
  execute format('alter table %I alter column propietario set default auth.uid()',t);
  execute format('alter table %I enable row level security',t);
  for p in select policyname from pg_policies where schemaname='public' and tablename=t loop
    execute format('drop policy %I on %I',p.policyname,t);
  end loop;
  execute format('revoke all on %I from public,anon,authenticated',t);
  execute format('grant select,insert on %I to authenticated',t);
  execute format('create policy cuenta on %I to authenticated using (propietario=(select auth.uid())) with check (propietario=(select auth.uid()))',t);
  select a.attname into strict k from pg_constraint c join pg_attribute a on a.attrelid=c.conrelid and a.attnum=c.conkey[1] where c.contype='p' and c.conrelid=t::regclass;
  execute format('alter table %I add unique(propietario,%I)',t,k);
  s:=pg_get_serial_sequence(t,k);
  if s is not null then execute format('grant usage on sequence %s to authenticated',s); end if;
 end loop;
 -- Cada vínculo exige el mismo propietario.
 for p in select c.conrelid::regclass as hijo,c.confrelid::regclass as padre,a.attname as fk,b.attname as pk
 from pg_constraint c join pg_attribute a on a.attrelid=c.conrelid and a.attnum=c.conkey[1]
 join pg_attribute b on b.attrelid=c.confrelid and b.attnum=c.confkey[1]
 where c.contype='f' and c.connamespace='public'::regnamespace and b.attrelid in
 (select oid from pg_class where relnamespace='public'::regnamespace and relkind='r') and cardinality(c.conkey)=1
 and exists(select from pg_attribute where attrelid=c.conrelid and attname='propietario')
 loop
  execute format('alter table %s add foreign key(propietario,%I) references %s(propietario,%I)',p.hijo,p.fk,p.padre,p.pk);
 end loop;
end $$;
grant update(nombre,ubicacion,area_total_ha,responsable,estado) on fincas to authenticated;
grant update(nombre,codigo_lote,area_m2,tipo_suelo,estrato_predominante,porcentaje_cobertura_arborea,etapa_sucesion,estado) on lotes to authenticated;
grant update(estado_ciclo,fecha_cosecha_estimada,densidad_siembra) on ciclos_cultivo to authenticated;
grant update(estado_batch,notas_fermentacion) on lotes_bioinsumo to authenticated;
grant update(nombre_receta,precauciones) on recetas_bioinsumo to authenticated;
grant update(plaga_o_patogeno,nombre_cientifico_plaga) on receta_plagas_objetivo to authenticated;
alter table lotes add unique(id_finca,id_lote);
alter table analisis_suelo add foreign key(id_finca,id_lote) references lotes(id_finca,id_lote) not valid;
alter table recetas_bioinsumo add unique(id_bioinsumo,id_receta);
alter table lotes_bioinsumo add foreign key(id_bioinsumo,id_receta) references recetas_bioinsumo(id_bioinsumo,id_receta) not valid;
alter table lotes_bioinsumo add costo_materiales_crc numeric(14,2) not null default 0 check(costo_materiales_crc>=0),
 add costo_labor_crc numeric(14,2) not null default 0 check(costo_labor_crc>=0),
 add check(cantidad_disponible<=cantidad_producida) not valid;
alter table aplicaciones add costo_crc numeric(14,2), add area_ha numeric(14,6);
alter table cosechas_eventos add destino text, add check(tipo_registro<>'COSECHA' or (cantidad_cosechada_kg is not null and cantidad_cosechada_kg>0)) not valid,
 add check(tipo_registro<>'PLAGA_ENFERMEDAD' or incidencia_plaga is not null) not valid;
alter table detalle_parametros_suelo add check(valor_numerico is not null or nullif(trim(valor_cualitativo),'') is not null) not valid;
alter table ciclos_cultivo add check(fecha_cosecha_estimada>=fecha_siembra) not valid;
alter table lotes_bioinsumo drop constraint if exists lotes_bioinsumo_codigo_batch_key;
create unique index codigo_por_cuenta on lotes_bioinsumo(propietario,codigo_batch);
create or replace function public.fn_calcular_fecha_disponible_batch() returns trigger language plpgsql set search_path=pg_catalog,public as $$
declare dias int:=0;
begin
 if tg_op='INSERT' then
  if new.id_receta is not null then
   select dias_fermentacion_incubacion into strict dias from public.recetas_bioinsumo where id_receta=new.id_receta and id_bioinsumo=new.id_bioinsumo;
  end if;
  new.fecha_disponible:=greatest(new.fecha_disponible,new.fecha_preparacion+dias);
  new.cantidad_disponible:=new.cantidad_producida;
  new.estado_batch:=case when dias=0 and new.fecha_disponible<=(now() at time zone 'America/Costa_Rica')::date then 'MADURO_DISPONIBLE' else 'FERMENTANDO' end;
 elsif new.estado_batch<>old.estado_batch then
  if not ((old.estado_batch='FERMENTANDO' and new.estado_batch='MADURO_DISPONIBLE' and coalesce(new.fecha_disponible<=(now() at time zone 'America/Costa_Rica')::date,false) and new.cantidad_disponible>0)
   or (old.estado_batch in ('FERMENTANDO','MADURO_DISPONIBLE') and new.estado_batch='DESCARTADO')
   or (old.estado_batch='MADURO_DISPONIBLE' and new.estado_batch='AGOTADO' and new.cantidad_disponible=0))
   then raise exception 'Cambio de estado no permitido'; end if;
  if new.estado_batch='DESCARTADO' then new.cantidad_disponible:=0; end if;
 end if;
 return new;
end $$;
drop trigger if exists trg_calcular_fecha_disponible on lotes_bioinsumo;
create trigger trg_calcular_fecha_disponible before insert or update on lotes_bioinsumo for each row execute function fn_calcular_fecha_disponible_batch();
create or replace function public.fn_descontar_stock_bioinsumo() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare b public.lotes_bioinsumo; finca int;
begin
 if auth.uid() is null or new.propietario is distinct from auth.uid() or new.dosis_aplicada<=0 then raise exception 'Aplicación inválida'; end if;
 select l.id_finca,l.area_m2/10000 into finca,new.area_ha from public.ciclos_cultivo c join public.lotes l using(id_lote)
 where c.id_ciclo=new.id_ciclo and c.propietario=auth.uid() and c.estado_ciclo='ACTIVO' and c.fecha_siembra<=new.fecha_aplicacion for share of c,l;
 if not found then raise exception 'Ciclo inactivo o fecha inválida'; end if;
 select * into b from public.lotes_bioinsumo where id_batch=new.id_batch and propietario=auth.uid() and id_finca=finca for update;
 if not found or b.estado_batch<>'MADURO_DISPONIBLE' or b.fecha_disponible is null or b.fecha_disponible>new.fecha_aplicacion or new.fecha_aplicacion>(now() at time zone 'America/Costa_Rica')::date or b.cantidad_disponible<new.dosis_aplicada then raise exception 'Lote no disponible, finca incorrecta o saldo insuficiente'; end if;
 new.costo_crc:=round((b.costo_materiales_crc+b.costo_labor_crc)*new.dosis_aplicada/b.cantidad_producida,2);
 update public.lotes_bioinsumo set cantidad_disponible=cantidad_disponible-new.dosis_aplicada,
 estado_batch=case when cantidad_disponible=new.dosis_aplicada then 'AGOTADO' else estado_batch end where id_batch=b.id_batch;
 return new;
end $$;
revoke all on function public.fn_descontar_stock_bioinsumo() from public,anon,authenticated;
drop trigger if exists trg_descontar_stock_aplicacion on aplicaciones;
create trigger trg_descontar_stock_aplicacion before insert on aplicaciones for each row execute function fn_descontar_stock_bioinsumo();
commit;
