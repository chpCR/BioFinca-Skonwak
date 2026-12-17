-- Exclusivo para una demo vacía y aislada.
begin;
do $$
begin
 if current_setting('demo.uid',true) is null or exists(select from fincas) then
   raise exception 'Los ejemplos requieren una demo vacía';
 end if;
end $$;
insert into fincas(nombre,ubicacion,area_total_ha,responsable) values ('Skönwak','Talamanca',4,'Equipo de campo');
insert into lotes(id_finca,codigo_lote,nombre,area_m2,tipo_suelo,porcentaje_cobertura_arborea) values (1,'SK-01','Ribera',12500,'Franco',68),(1,'SK-02','Ladera',8400,'Arcilloso',42);
insert into cultivos(nombre_comun,nombre_cientifico,estrato_ecologico,rol_sucesional) values ('Cacao','Theobroma cacao','SOTOBOSQUE','FRUTAL'),('Plátano','Musa × paradisiaca','MEDIO','SOMBRA');
insert into ciclos_cultivo(id_lote,id_cultivo,fecha_siembra,fecha_cosecha_estimada) values (1,1,current_date-360,current_date+5),(1,2,current_date-240,current_date+28),(2,1,current_date-310,current_date+12);
insert into bioinsumos(nombre, categoria,unidad_medida,es_preparado_propio) values ('Enmienda mineral comercial','BIOINSUMO','L',false);
insert into recetas_bioinsumo(id_bioinsumo,nombre_receta,categoria,rendimiento_base,dosis_recomendada,protocolo_pasos) values (1,'Ficha mineral de referencia','BIOINSUMO',1,'Consultar etiqueta del proveedor','Producto adquirido');
insert into lotes_bioinsumo(id_finca,id_bioinsumo,id_receta,codigo_batch,fecha_preparacion,cantidad_producida,costo_materiales_crc) values (1,1,1,'MIN-001',current_date-30,40,86000);
insert into cosechas_eventos(id_ciclo,tipo_registro,fecha_evento,cantidad_cosechada_kg,calidad,descripcion,destino) values (1,'COSECHA',current_date-1,124,'Primera','Cacao en baba','Cooperativa'),(3,'COSECHA',current_date-6,76,'Primera','Cacao en baba','Mercado local');
insert into aplicaciones(id_ciclo,id_batch,fecha_aplicacion,dosis_aplicada,responsable) values(1,1,current_date-8,6,'Equipo de campo');
insert into analisis_suelo(id_finca,id_lote,fecha_muestreo,responsable_muestreo) values(1,1,current_date-120,'Equipo de campo'),(1,1,current_date-3,'Equipo de campo');
insert into detalle_parametros_suelo(id_analisis,categoria,parametro,valor_numerico) values(1,'QUIMICO','pH',5.6),(2,'QUIMICO','pH',6.1);

insert into fincas(nombre,ubicacion,area_total_ha,responsable) values
 ('La Ceiba','Cahuita',6.25,'María Solís'),
 ('Río Claro','Sixaola',3.8,'Luis Mora'),
 ('Las Brisas','Bratsi',8.5,'Elena Vega'),
 ('El Guayabal','Valle La Estrella',5.2,'Andrés Rojas');
insert into lotes(id_finca,codigo_lote,nombre,area_m2,tipo_suelo,estrato_predominante,porcentaje_cobertura_arborea,etapa_sucesion) values
 (2,'LC-01','Terraza alta',18400,'Franco arenoso','DOSEL',73,'MADURA_BOSQUE'),
 (3,'RC-01','Vega del río',9200,'Aluvial','HERBACEO',26,'PIONERA'),
 (4,'BR-01','Mirador',25300,'Franco arcilloso','SOTOBOSQUE',59,'SECUNDARIA_TEMPRANA'),
 (5,'GU-01','Camino sur',16700,'Franco limoso','TRANSICION_BOSQUE',62,'MADURA_BOSQUE');
insert into cultivos(nombre_comun,nombre_cientifico,estrato_ecologico,rol_sucesional) values
 ('Aguacate','Persea americana','DOSEL_SUPERIOR','FRUTAL'),
 ('Yuca','Manihot esculenta','MEDIO','RAIZ_TUBERCULO'),
 ('Piña','Ananas comosus','RASTRERO_COBERTURA','FRUTAL'),
 ('Guayaba','Psidium guajava','MEDIO','FRUTAL');
insert into ciclos_cultivo(id_lote,id_cultivo,fecha_siembra,fecha_cosecha_estimada) values
 (3,3,current_date-1100,current_date+20),(4,4,current_date-265,current_date+4),
 (5,5,current_date-435,current_date+15),(6,6,current_date-820,current_date+2);

-- Mercadería ficticia para practicar compras y movimientos de inventario.
insert into bioinsumos(nombre,categoria,unidad_medida,es_preparado_propio) values
 ('Cal agrícola comercial','BIOINSUMO','kg',false),
 ('Yeso agrícola comercial','BIOINSUMO','kg',false),
 ('Cobertura vegetal seca','BIOINSUMO','kg',false),
 ('Enmienda de roca comercial','BIOINSUMO','kg',false),
 ('Tarjeta adhesiva amarilla','BIOINSUMO','unidad',false),
 ('Tarjeta adhesiva azul','BIOINSUMO','unidad',false),
 ('Barrera de malla','BIOINSUMO','unidad',false),
 ('Bolsa protectora de fruta','BIOINSUMO','unidad',false),
 ('Banda protectora de tronco','BIOINSUMO','unidad',false);
insert into recetas_bioinsumo(id_bioinsumo,nombre_receta,categoria,rendimiento_base,unidad_rendimiento,dosis_recomendada,protocolo_pasos)
select id_bioinsumo,nombre||' · presentación comercial','BIOINSUMO',
 case id_bioinsumo when 2 then 25 when 3 then 20 when 4 then 15 when 5 then 10 else 1 end,
 unidad_medida,'Consultar etiqueta del proveedor','Ficha comercial'
from bioinsumos where id_bioinsumo between 2 and 10 order by id_bioinsumo;
insert into bioinsumos(nombre,categoria,unidad_medida,es_preparado_propio) values
 ('Lámina amarilla','MATERIA_PRIMA','unidad',false),
 ('Lámina azul','MATERIA_PRIMA','unidad',false),
 ('Malla de protección','MATERIA_PRIMA','unidad',false),
 ('Funda de papel','MATERIA_PRIMA','unidad',false),
 ('Banda de cartón','MATERIA_PRIMA','unidad',false);
insert into receta_ingredientes(id_receta,id_bioinsumo,cantidad_base,unidad,observacion)
select id_receta,id_bioinsumo+5,1,'unidad','Componente declarado en el empaque de ejemplo'
from recetas_bioinsumo where id_bioinsumo between 6 and 10;
insert into receta_plagas_objetivo(id_receta,plaga_o_patogeno,nivel_eficacia_esperado) values
 (6,'Mosca blanca',null),(7,'Trips',null),(8,'Saltamontes',null),
 (9,'Mosca de la fruta',null),(10,'Hormigas',null);
insert into lotes_bioinsumo(id_finca,id_bioinsumo,id_receta,codigo_batch,fecha_preparacion,cantidad_producida,costo_materiales_crc) values
 (2,2,2,'CAL-012',current_date-60,100,28000),
 (3,3,3,'YES-017',current_date-44,80,33500),
 (4,4,4,'COB-023',current_date-38,150,42000),
 (5,5,5,'ROC-031',current_date-28,50,19500);
insert into aplicaciones(id_ciclo,id_batch,fecha_aplicacion,dosis_aplicada,responsable,observaciones) values
 (4,2,current_date-20,25,'María Solís','Sector norte'),
 (5,3,current_date-15,20,'Luis Mora','Primera sección'),
 (6,4,current_date-12,45,'Elena Vega','Camas centrales'),
 (7,5,current_date-7,10,'Andrés Rojas','Hilera sur');
insert into cosechas_eventos(id_ciclo,tipo_registro,fecha_evento,cantidad_cosechada_kg,calidad,descripcion,destino) values
 (4,'COSECHA',current_date-5,92,'Primera','Aguacate seleccionado','Feria local'),
 (5,'COSECHA',current_date-2,185,'Segunda','Yuca clasificada','Procesadora'),
 (6,'COSECHA',current_date,143,'Primera','Piña fresca','Cooperativa'),
 (7,'COSECHA',current_date-4,58,'Primera','Guayaba madura','Mercado regional');
insert into cosechas_eventos(id_ciclo,tipo_registro,fecha_evento,descripcion,incidencia_plaga) values
 (2,'LABOR_CULTURAL',current_date-3,'Limpieza de senderos',null),
 (4,'CLIMA',current_date-9,'Lluvia intensa durante la tarde',null),
 (7,'PLAGA_ENFERMEDAD',current_date-6,'Daños superficiales en frutos','BAJA');
insert into analisis_suelo(id_finca,id_lote,fecha_muestreo,responsable_muestreo,profundidad_cm,laboratorio)
select l.id_finca,l.id_lote,current_date-d.dias,f.responsable,20,'Laboratorio de ejemplo'
from lotes l join fincas f using(id_finca) cross join (values(100),(2)) d(dias)
where l.id_lote>1 order by l.id_lote,d.dias desc;
insert into detalle_parametros_suelo(id_analisis,categoria,parametro,valor_numerico,unidad,interpretacion)
select a.id_analisis,p.categoria,p.parametro,p.valor,p.unidad,p.interpretacion
from analisis_suelo a cross join lateral (values
 ('QUIMICO','pH',5.1+a.id_lote*0.1+case when a.fecha_muestreo>current_date-30 then 0.3 else 0 end,null,'OPTIMO'),
 ('QUIMICO','Materia orgánica',2.3+a.id_analisis*0.17,'%','OPTIMO'),
 ('FISICO','Humedad',19+a.id_analisis*0.8,'%','OPTIMO'),
 ('FISICO','Densidad aparente',1.42-a.id_analisis*0.012,'g/cm³','OPTIMO'),
 ('BIOLOGICO','Biomasa microbiana',210+a.id_analisis*12,'mg C/kg','OPTIMO')
) p(categoria,parametro,valor,unidad,interpretacion)
where a.id_analisis>2 or p.parametro<>'pH';
commit;
