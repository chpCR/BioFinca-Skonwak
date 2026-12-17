export const columns: Record<string, string> = {
  analisis_suelo:
    "id_analisis,id_finca,id_lote,fecha_muestreo,profundidad_cm,laboratorio,responsable_muestreo,observaciones_generales,created_at",
  aplicaciones:
    "id_aplicacion,id_ciclo,id_batch,fecha_aplicacion,dosis_aplicada,volumen_mezcla_litros,equipo_aplicacion,responsable,observaciones,created_at,id_finca,costo_crc,area_ha",
  bioinsumos:
    "id_bioinsumo,nombre,categoria,unidad_medida,descripcion,es_preparado_propio,created_at,id_finca",
  ciclos_cultivo:
    "id_ciclo,id_lote,id_cultivo,fecha_siembra,fecha_cosecha_estimada,densidad_siembra,estado_ciclo,created_at,id_finca",
  cosechas_eventos:
    "id_evento,id_ciclo,tipo_registro,fecha_evento,cantidad_cosechada_kg,calidad,incidencia_plaga,descripcion,created_at,id_finca,destino",
  cultivos:
    "id_cultivo,nombre_comun,nombre_cientifico,variedad,estrato_ecologico,rol_sucesional,dias_ciclo_estimado,created_at,id_finca",
  detalle_parametros_suelo:
    "id_parametro_suelo,id_analisis,categoria,parametro,valor_numerico,valor_cualitativo,unidad,interpretacion,id_finca",
  fincas:
    "id_finca,nombre,ubicacion,area_total_ha,responsable,estado,created_at",
  lotes:
    "id_lote,id_finca,codigo_lote,nombre,area_m2,tipo_suelo,estrato_predominante,porcentaje_cobertura_arborea,etapa_sucesion,estado,created_at",
  lotes_bioinsumo:
    "id_batch,id_bioinsumo,id_finca,id_receta,codigo_batch,fecha_preparacion,fecha_disponible,cantidad_producida,cantidad_disponible,estado_batch,notas_fermentacion,created_at,costo_materiales_crc,costo_labor_crc",
  receta_ingredientes:
    "id_detalle_receta,id_receta,id_bioinsumo,cantidad_base,unidad,orden_mezcla,observacion,id_finca",
  receta_plagas_objetivo:
    "id_receta_plaga,id_receta,plaga_o_patogeno,nombre_cientifico_plaga,etapa_aplicacion,nivel_eficacia_esperado,notas_compatibilidad,id_finca",
  recetas_bioinsumo:
    "id_receta,id_bioinsumo,nombre_receta,categoria,rendimiento_base,unidad_rendimiento,dias_fermentacion_incubacion,dosis_recomendada,metodo_aplicacion,protocolo_pasos,precauciones,created_at,id_finca",
};
export function pick(row: Record<string, any>, fields: string) {
  return Object.fromEntries(
    fields
      .split(",")
      .filter(
        (k) =>
          Object.hasOwn(row, k) &&
          (row[k] === null ||
            ["string", "number", "boolean"].includes(typeof row[k])),
      )
      .map((k) => [k, row[k]]),
  );
}
export function reportRow(r: Record<string, any>) {
  if (r.id_analisis != null)
    return {
      ...pick(
        r,
        "id_analisis,id_finca,id_lote,fecha_muestreo,profundidad_cm,laboratorio,observaciones_generales",
      ),
      resultados: (r.resultados || []).map((x: Record<string, any>) =>
        pick(
          x,
          "categoria,parametro,valor_numerico,valor_cualitativo,unidad,interpretacion",
        ),
      ),
    };
  return pick(
    r,
    "date,kind,parcel,where,id_ciclo,id_finca," +
      (r.id_aplicacion != null
        ? "id_aplicacion,id_batch,fecha_aplicacion,dosis_aplicada,volumen_mezcla_litros,equipo_aplicacion,observaciones,costo_crc,area_ha"
        : "id_evento,tipo_registro,fecha_evento,cantidad_cosechada_kg,calidad,incidencia_plaga,descripcion,destino"),
  );
}
