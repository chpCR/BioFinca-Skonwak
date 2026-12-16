-- Base estructural para proyectos nuevos. Aplicar luego las migraciones.
create table public.analisis_suelo (
  id_analisis serial not null,
  id_finca integer not null,
  id_lote integer,
  fecha_muestreo date not null,
  profundidad_cm integer default 20 not null,
  laboratorio character varying(120),
  responsable_muestreo character varying(120) not null,
  observaciones_generales text,
  created_at timestamp with time zone default now() not null
);
alter table public.analisis_suelo enable row level security;
create table public.aplicaciones (
  id_aplicacion serial not null,
  id_ciclo integer not null,
  id_batch integer not null,
  fecha_aplicacion date default CURRENT_DATE not null,
  dosis_aplicada numeric(10,2) not null,
  volumen_mezcla_litros numeric(10,2),
  equipo_aplicacion character varying(80),
  responsable character varying(120) not null,
  observaciones text,
  created_at timestamp with time zone default now() not null
);
alter table public.aplicaciones enable row level security;
create table public.bioinsumos (
  id_bioinsumo serial not null,
  nombre character varying(120) not null,
  categoria character varying(30) not null,
  unidad_medida character varying(20) not null,
  descripcion text,
  es_preparado_propio boolean default true not null,
  created_at timestamp with time zone default now() not null
);
alter table public.bioinsumos enable row level security;
create table public.ciclos_cultivo (
  id_ciclo serial not null,
  id_lote integer not null,
  id_cultivo integer not null,
  fecha_siembra date not null,
  fecha_cosecha_estimada date,
  densidad_siembra character varying(80),
  estado_ciclo character varying(20) default 'ACTIVO'::character varying not null,
  created_at timestamp with time zone default now() not null
);
alter table public.ciclos_cultivo enable row level security;
create table public.cosechas_eventos (
  id_evento serial not null,
  id_ciclo integer not null,
  tipo_registro character varying(25) not null,
  fecha_evento date default CURRENT_DATE not null,
  cantidad_cosechada_kg numeric(10,2),
  calidad character varying(40),
  incidencia_plaga character varying(20),
  descripcion text not null,
  created_at timestamp with time zone default now() not null
);
alter table public.cosechas_eventos enable row level security;
create table public.cultivos (
  id_cultivo serial not null,
  nombre_comun character varying(100) not null,
  nombre_cientifico character varying(150),
  variedad character varying(100),
  estrato_ecologico character varying(30) default 'SOTOBOSQUE'::character varying not null,
  rol_sucesional character varying(30) default 'FRUTAL'::character varying not null,
  dias_ciclo_estimado integer,
  created_at timestamp with time zone default now() not null
);
alter table public.cultivos enable row level security;
create table public.detalle_parametros_suelo (
  id_parametro_suelo serial not null,
  id_analisis integer not null,
  categoria character varying(20) not null,
  parametro character varying(100) not null,
  valor_numerico numeric(12,3),
  valor_cualitativo character varying(120),
  unidad character varying(30),
  interpretacion character varying(20) default 'OPTIMO'::character varying not null
);
alter table public.detalle_parametros_suelo enable row level security;
create table public.fincas (
  id_finca serial not null,
  nombre character varying(120) not null,
  ubicacion character varying(200) not null,
  area_total_ha numeric(10,2) not null,
  responsable character varying(120) not null,
  estado character varying(20) default 'ACTIVA'::character varying not null,
  created_at timestamp with time zone default now() not null
);
alter table public.fincas enable row level security;
create table public.lotes (
  id_lote serial not null,
  id_finca integer not null,
  codigo_lote character varying(30) not null,
  nombre character varying(120) not null,
  area_m2 numeric(12,2) not null,
  tipo_suelo character varying(80),
  estrato_predominante character varying(30) default 'SOTOBOSQUE'::character varying not null,
  porcentaje_cobertura_arborea numeric(5,2) default 50.00,
  etapa_sucesion character varying(30) default 'SECUNDARIA_TEMPRANA'::character varying not null,
  estado character varying(20) default 'ACTIVO'::character varying not null,
  created_at timestamp with time zone default now() not null
);
alter table public.lotes enable row level security;
create table public.lotes_bioinsumo (
  id_batch serial not null,
  id_bioinsumo integer not null,
  id_finca integer not null,
  id_receta integer,
  codigo_batch character varying(40) not null,
  fecha_preparacion date not null,
  fecha_disponible date,
  cantidad_producida numeric(10,2) not null,
  cantidad_disponible numeric(10,2) not null,
  estado_batch character varying(25) default 'FERMENTANDO'::character varying not null,
  notas_fermentacion text,
  created_at timestamp with time zone default now() not null
);
alter table public.lotes_bioinsumo enable row level security;
create table public.receta_ingredientes (
  id_detalle_receta serial not null,
  id_receta integer not null,
  id_bioinsumo integer not null,
  cantidad_base numeric(10,3) not null,
  unidad character varying(20) not null,
  orden_mezcla integer default 1 not null,
  observacion character varying(200)
);
alter table public.receta_ingredientes enable row level security;
create table public.receta_plagas_objetivo (
  id_receta_plaga serial not null,
  id_receta integer not null,
  plaga_o_patogeno character varying(120) not null,
  nombre_cientifico_plaga character varying(150),
  etapa_aplicacion character varying(100),
  nivel_eficacia_esperado character varying(30) default 'ALTO'::character varying,
  notas_compatibilidad text
);
alter table public.receta_plagas_objetivo enable row level security;
create table public.recetas_bioinsumo (
  id_receta serial not null,
  id_bioinsumo integer not null,
  nombre_receta character varying(150) not null,
  categoria character varying(30) not null,
  rendimiento_base numeric(10,2) not null,
  unidad_rendimiento character varying(20) default 'L'::character varying not null,
  dias_fermentacion_incubacion integer default 0 not null,
  dosis_recomendada character varying(150) not null,
  metodo_aplicacion character varying(100),
  protocolo_pasos text not null,
  precauciones text,
  created_at timestamp with time zone default now() not null
);
alter table public.recetas_bioinsumo enable row level security;
alter table public.lotes_bioinsumo add constraint lotes_bioinsumo_codigo_batch_key UNIQUE (codigo_batch);
alter table public.lotes add constraint lotes_id_finca_codigo_lote_key UNIQUE (id_finca, codigo_lote);
alter table public.cosechas_eventos add constraint cosechas_eventos_pkey PRIMARY KEY (id_evento);
alter table public.fincas add constraint fincas_pkey PRIMARY KEY (id_finca);
alter table public.detalle_parametros_suelo add constraint detalle_parametros_suelo_pkey PRIMARY KEY (id_parametro_suelo);
alter table public.cultivos add constraint cultivos_pkey PRIMARY KEY (id_cultivo);
alter table public.recetas_bioinsumo add constraint recetas_bioinsumo_pkey PRIMARY KEY (id_receta);
alter table public.receta_ingredientes add constraint receta_ingredientes_pkey PRIMARY KEY (id_detalle_receta);
alter table public.bioinsumos add constraint bioinsumos_pkey PRIMARY KEY (id_bioinsumo);
alter table public.lotes add constraint lotes_pkey PRIMARY KEY (id_lote);
alter table public.receta_plagas_objetivo add constraint receta_plagas_objetivo_pkey PRIMARY KEY (id_receta_plaga);
alter table public.analisis_suelo add constraint analisis_suelo_pkey PRIMARY KEY (id_analisis);
alter table public.ciclos_cultivo add constraint ciclos_cultivo_pkey PRIMARY KEY (id_ciclo);
alter table public.aplicaciones add constraint aplicaciones_pkey PRIMARY KEY (id_aplicacion);
alter table public.lotes_bioinsumo add constraint lotes_bioinsumo_pkey PRIMARY KEY (id_batch);
alter table public.lotes_bioinsumo add constraint lotes_bioinsumo_cantidad_disponible_check CHECK ((cantidad_disponible >= (0)::numeric));
alter table public.lotes_bioinsumo add constraint lotes_bioinsumo_cantidad_producida_check CHECK ((cantidad_producida > (0)::numeric));
alter table public.cosechas_eventos add constraint cosechas_eventos_tipo_registro_check CHECK (((tipo_registro)::text = ANY ((ARRAY['COSECHA'::character varying, 'PLAGA_ENFERMEDAD'::character varying, 'LABOR_CULTURAL'::character varying, 'CLIMA'::character varying])::text[])));
alter table public.lotes_bioinsumo add constraint lotes_bioinsumo_estado_batch_check CHECK (((estado_batch)::text = ANY ((ARRAY['FERMENTANDO'::character varying, 'MADURO_DISPONIBLE'::character varying, 'AGOTADO'::character varying, 'DESCARTADO'::character varying])::text[])));
alter table public.analisis_suelo add constraint analisis_suelo_profundidad_cm_check CHECK ((profundidad_cm > 0));
alter table public.receta_plagas_objetivo add constraint receta_plagas_objetivo_nivel_eficacia_esperado_check CHECK (((nivel_eficacia_esperado)::text = ANY ((ARRAY['MODERADO'::character varying, 'ALTO'::character varying, 'PREVENTIVO'::character varying])::text[])));
alter table public.aplicaciones add constraint aplicaciones_dosis_aplicada_check CHECK ((dosis_aplicada > (0)::numeric));
alter table public.cosechas_eventos add constraint cosechas_eventos_incidencia_plaga_check CHECK (((incidencia_plaga)::text = ANY ((ARRAY['NINGUNA'::character varying, 'BAJA'::character varying, 'MEDIA'::character varying, 'SEVERA'::character varying])::text[])));
alter table public.lotes add constraint lotes_estado_check CHECK (((estado)::text = ANY ((ARRAY['ACTIVO'::character varying, 'DESCANSO'::character varying, 'REGENERACION'::character varying])::text[])));
alter table public.lotes add constraint lotes_estrato_predominante_check CHECK (((estrato_predominante)::text = ANY ((ARRAY['DOSEL'::character varying, 'SOTOBOSQUE'::character varying, 'HERBACEO'::character varying, 'TRANSICION_BOSQUE'::character varying])::text[])));
alter table public.lotes add constraint lotes_etapa_sucesion_check CHECK (((etapa_sucesion)::text = ANY ((ARRAY['PIONERA'::character varying, 'SECUNDARIA_TEMPRANA'::character varying, 'MADURA_BOSQUE'::character varying])::text[])));
alter table public.cosechas_eventos add constraint cosechas_eventos_cantidad_cosechada_kg_check CHECK ((cantidad_cosechada_kg >= (0)::numeric));
alter table public.recetas_bioinsumo add constraint recetas_bioinsumo_categoria_check CHECK (((categoria)::text = ANY ((ARRAY['BIOFERMENTO'::character varying, 'BIOINSUMO'::character varying, 'CONTROL_BIOLOGICO'::character varying])::text[])));
alter table public.ciclos_cultivo add constraint ciclos_cultivo_estado_ciclo_check CHECK (((estado_ciclo)::text = ANY ((ARRAY['ACTIVO'::character varying, 'COSECHADO'::character varying, 'FINALIZADO'::character varying])::text[])));
alter table public.lotes add constraint lotes_porcentaje_cobertura_arborea_check CHECK (((porcentaje_cobertura_arborea >= (0)::numeric) AND (porcentaje_cobertura_arborea <= (100)::numeric)));
alter table public.receta_ingredientes add constraint receta_ingredientes_cantidad_base_check CHECK ((cantidad_base > (0)::numeric));
alter table public.recetas_bioinsumo add constraint recetas_bioinsumo_dias_fermentacion_incubacion_check CHECK ((dias_fermentacion_incubacion >= 0));
alter table public.recetas_bioinsumo add constraint recetas_bioinsumo_rendimiento_base_check CHECK ((rendimiento_base > (0)::numeric));
alter table public.cultivos add constraint cultivos_rol_sucesional_check CHECK (((rol_sucesional)::text = ANY ((ARRAY['FIJADOR_NITROGENO'::character varying, 'SOMBRA'::character varying, 'MADERABLE'::character varying, 'FRUTAL'::character varying, 'RAIZ_TUBERCULO'::character varying])::text[])));
alter table public.detalle_parametros_suelo add constraint detalle_parametros_suelo_categoria_check CHECK (((categoria)::text = ANY ((ARRAY['QUIMICO'::character varying, 'BIOLOGICO'::character varying, 'FISICO'::character varying])::text[])));
alter table public.bioinsumos add constraint bioinsumos_categoria_check CHECK (((categoria)::text = ANY ((ARRAY['BIOFERMENTO'::character varying, 'BIOINSUMO'::character varying, 'CONTROL_BIOLOGICO'::character varying, 'MATERIA_PRIMA'::character varying])::text[])));
alter table public.detalle_parametros_suelo add constraint detalle_parametros_suelo_interpretacion_check CHECK (((interpretacion)::text = ANY ((ARRAY['BAJO'::character varying, 'OPTIMO'::character varying, 'ALTO'::character varying, 'PRESENTE'::character varying, 'AUSENTE'::character varying])::text[])));
alter table public.cultivos add constraint cultivos_estrato_ecologico_check CHECK (((estrato_ecologico)::text = ANY ((ARRAY['DOSEL_SUPERIOR'::character varying, 'MEDIO'::character varying, 'SOTOBOSQUE'::character varying, 'RASTRERO_COBERTURA'::character varying])::text[])));
alter table public.fincas add constraint fincas_area_total_ha_check CHECK ((area_total_ha > (0)::numeric));
alter table public.fincas add constraint fincas_estado_check CHECK (((estado)::text = ANY ((ARRAY['ACTIVA'::character varying, 'INACTIVA'::character varying])::text[])));
alter table public.cultivos add constraint cultivos_dias_ciclo_estimado_check CHECK ((dias_ciclo_estimado > 0));
alter table public.lotes add constraint lotes_area_m2_check CHECK ((area_m2 > (0)::numeric));
alter table public.lotes add constraint lotes_id_finca_fkey FOREIGN KEY (id_finca) REFERENCES fincas(id_finca) ON DELETE CASCADE;
alter table public.analisis_suelo add constraint analisis_suelo_id_lote_fkey FOREIGN KEY (id_lote) REFERENCES lotes(id_lote) ON DELETE SET NULL;
alter table public.aplicaciones add constraint aplicaciones_id_batch_fkey FOREIGN KEY (id_batch) REFERENCES lotes_bioinsumo(id_batch) ON DELETE RESTRICT;
alter table public.aplicaciones add constraint aplicaciones_id_ciclo_fkey FOREIGN KEY (id_ciclo) REFERENCES ciclos_cultivo(id_ciclo) ON DELETE CASCADE;
alter table public.ciclos_cultivo add constraint ciclos_cultivo_id_cultivo_fkey FOREIGN KEY (id_cultivo) REFERENCES cultivos(id_cultivo) ON DELETE RESTRICT;
alter table public.ciclos_cultivo add constraint ciclos_cultivo_id_lote_fkey FOREIGN KEY (id_lote) REFERENCES lotes(id_lote) ON DELETE CASCADE;
alter table public.cosechas_eventos add constraint cosechas_eventos_id_ciclo_fkey FOREIGN KEY (id_ciclo) REFERENCES ciclos_cultivo(id_ciclo) ON DELETE CASCADE;
alter table public.detalle_parametros_suelo add constraint detalle_parametros_suelo_id_analisis_fkey FOREIGN KEY (id_analisis) REFERENCES analisis_suelo(id_analisis) ON DELETE CASCADE;
alter table public.lotes_bioinsumo add constraint lotes_bioinsumo_id_bioinsumo_fkey FOREIGN KEY (id_bioinsumo) REFERENCES bioinsumos(id_bioinsumo) ON DELETE RESTRICT;
alter table public.lotes_bioinsumo add constraint lotes_bioinsumo_id_finca_fkey FOREIGN KEY (id_finca) REFERENCES fincas(id_finca) ON DELETE CASCADE;
alter table public.lotes_bioinsumo add constraint lotes_bioinsumo_id_receta_fkey FOREIGN KEY (id_receta) REFERENCES recetas_bioinsumo(id_receta) ON DELETE SET NULL;
alter table public.analisis_suelo add constraint analisis_suelo_id_finca_fkey FOREIGN KEY (id_finca) REFERENCES fincas(id_finca) ON DELETE CASCADE;
alter table public.receta_ingredientes add constraint receta_ingredientes_id_bioinsumo_fkey FOREIGN KEY (id_bioinsumo) REFERENCES bioinsumos(id_bioinsumo) ON DELETE RESTRICT;
alter table public.receta_ingredientes add constraint receta_ingredientes_id_receta_fkey FOREIGN KEY (id_receta) REFERENCES recetas_bioinsumo(id_receta) ON DELETE CASCADE;
alter table public.receta_plagas_objetivo add constraint receta_plagas_objetivo_id_receta_fkey FOREIGN KEY (id_receta) REFERENCES recetas_bioinsumo(id_receta) ON DELETE CASCADE;
alter table public.recetas_bioinsumo add constraint recetas_bioinsumo_id_bioinsumo_fkey FOREIGN KEY (id_bioinsumo) REFERENCES bioinsumos(id_bioinsumo) ON DELETE CASCADE;
