-- Exclusivo para una demo vacía y aislada.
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
