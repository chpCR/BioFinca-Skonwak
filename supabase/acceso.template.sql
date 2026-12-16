-- Se ejecuta dentro de la misma transacción de integridad.
do $$
declare u uuid;
begin
 select id into strict u from auth.users where lower(email)='{{ADMIN}}' and email_confirmed_at is not null;
 if (select array_agg(id_finca order by id_finca) from public.fincas) is distinct from array[1,2] then raise exception 'Revisar inventario antes de asignar'; end if;
 update public.fincas set propietario=u where propietario is null;
 update public.lotes set propietario=u where propietario is null;
 update public.cultivos set propietario=u where propietario is null;
 update public.ciclos_cultivo set propietario=u where propietario is null;
 update public.bioinsumos set propietario=u where propietario is null;
 update public.recetas_bioinsumo set propietario=u where propietario is null;
 update public.receta_ingredientes set propietario=u where propietario is null;
 update public.receta_plagas_objetivo set propietario=u where propietario is null;
 update public.lotes_bioinsumo set propietario=u where propietario is null;
 update public.aplicaciones set propietario=u where propietario is null;
 update public.cosechas_eventos set propietario=u where propietario is null;
 update public.analisis_suelo set propietario=u where propietario is null;
 update public.detalle_parametros_suelo set propietario=u where propietario is null;
end $$;
create function public.acceso_skonwak() returns text stable language sql security definer set search_path=pg_catalog as $$
 select case lower(email) when '{{ADMIN}}' then 'admin' when '{{CONSULTA}}' then 'consulta' end from auth.users where id=auth.uid() and email_confirmed_at is not null
$$;
revoke all on function public.acceso_skonwak() from public,anon;
grant execute on function public.acceso_skonwak() to authenticated;
alter policy cuenta on public.fincas using (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin') with check (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin');
create policy lectura on public.fincas for select to authenticated using ((select public.acceso_skonwak())='consulta' and id_finca in (1,2));
alter policy cuenta on public.lotes using (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin') with check (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin');
create policy lectura on public.lotes for select to authenticated using ((select public.acceso_skonwak())='consulta' and id_finca in (1,2));
alter policy cuenta on public.cultivos using (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin') with check (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin');
create policy lectura on public.cultivos for select to authenticated using ((select public.acceso_skonwak())='consulta' and true);
alter policy cuenta on public.ciclos_cultivo using (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin') with check (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin');
create policy lectura on public.ciclos_cultivo for select to authenticated using ((select public.acceso_skonwak())='consulta' and id_lote in (select id_lote from public.lotes));
alter policy cuenta on public.bioinsumos using (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin') with check (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin');
create policy lectura on public.bioinsumos for select to authenticated using ((select public.acceso_skonwak())='consulta' and true);
alter policy cuenta on public.recetas_bioinsumo using (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin') with check (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin');
create policy lectura on public.recetas_bioinsumo for select to authenticated using ((select public.acceso_skonwak())='consulta' and true);
alter policy cuenta on public.receta_ingredientes using (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin') with check (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin');
create policy lectura on public.receta_ingredientes for select to authenticated using ((select public.acceso_skonwak())='consulta' and true);
alter policy cuenta on public.receta_plagas_objetivo using (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin') with check (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin');
create policy lectura on public.receta_plagas_objetivo for select to authenticated using ((select public.acceso_skonwak())='consulta' and true);
alter policy cuenta on public.lotes_bioinsumo using (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin') with check (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin');
create policy lectura on public.lotes_bioinsumo for select to authenticated using ((select public.acceso_skonwak())='consulta' and id_finca in (1,2));
alter policy cuenta on public.aplicaciones using (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin') with check (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin');
create policy lectura on public.aplicaciones for select to authenticated using ((select public.acceso_skonwak())='consulta' and id_ciclo in (select id_ciclo from public.ciclos_cultivo));
alter policy cuenta on public.cosechas_eventos using (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin') with check (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin');
create policy lectura on public.cosechas_eventos for select to authenticated using ((select public.acceso_skonwak())='consulta' and id_ciclo in (select id_ciclo from public.ciclos_cultivo));
alter policy cuenta on public.analisis_suelo using (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin') with check (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin');
create policy lectura on public.analisis_suelo for select to authenticated using ((select public.acceso_skonwak())='consulta' and id_finca in (1,2));
alter policy cuenta on public.detalle_parametros_suelo using (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin') with check (propietario=(select auth.uid()) and (select public.acceso_skonwak())='admin');
create policy lectura on public.detalle_parametros_suelo for select to authenticated using ((select public.acceso_skonwak())='consulta' and id_analisis in (select id_analisis from public.analisis_suelo));
notify pgrst,'reload schema';
