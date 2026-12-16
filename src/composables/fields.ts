import { data as d, find, today, type Row } from "./store";
export const names: Record<string, string> = {
  fincas: "Finca",
  lotes: "Parcela",
  cultivos: "Cultivo",
  ciclos_cultivo: "Ciclo",
  bioinsumos: "Insumo",
  recetas_bioinsumo: "Ficha",
  receta_plagas_objetivo: "Referencia fitosanitaria",
  lotes_bioinsumo: "Lote de inventario",
  aplicaciones: "Aplicación",
  cosechas_eventos: "Evento",
  analisis_suelo: "Muestreo",
  detalle_parametros_suelo: "Resultado",
};
export const fields: Record<string, string> = {
  recetas_bioinsumo:
    "id_bioinsumo nombre_receta categoria rendimiento_base unidad_rendimiento precauciones?",
  receta_plagas_objetivo: "plaga_o_patogeno nombre_cientifico_plaga?",
  fincas: "nombre ubicacion area_total_ha responsable estado",
  lotes:
    "id_finca codigo_lote nombre area_m2 tipo_suelo? estrato_predominante porcentaje_cobertura_arborea etapa_sucesion estado",
  cultivos:
    "nombre_comun nombre_cientifico? variedad? estrato_ecologico rol_sucesional dias_ciclo_estimado?",
  ciclos_cultivo:
    "id_lote id_cultivo fecha_siembra fecha_cosecha_estimada? densidad_siembra? estado_ciclo",
  bioinsumos: "nombre categoria unidad_medida descripcion?",
  lotes_bioinsumo:
    "id_finca id_bioinsumo id_receta? codigo_batch fecha_preparacion fecha_disponible? cantidad_producida costo_materiales_crc costo_labor_crc notas_fermentacion?",
  aplicaciones:
    "id_ciclo id_batch fecha_aplicacion dosis_aplicada volumen_mezcla_litros? equipo_aplicacion? responsable observaciones?",
  cosechas_eventos:
    "id_ciclo tipo_registro fecha_evento cantidad_cosechada_kg calidad destino incidencia_plaga descripcion",
  analisis_suelo:
    "id_finca id_lote? fecha_muestreo profundidad_cm laboratorio? responsable_muestreo observaciones_generales?",
  detalle_parametros_suelo:
    "id_analisis categoria parametro valor_numerico? valor_cualitativo? unidad? interpretacion",
};
const enums: Record<string, string> = {
  estrato_predominante: "DOSEL SOTOBOSQUE HERBACEO TRANSICION_BOSQUE",
  etapa_sucesion: "PIONERA SECUNDARIA_TEMPRANA MADURA_BOSQUE",
  estrato_ecologico: "DOSEL_SUPERIOR MEDIO SOTOBOSQUE RASTRERO_COBERTURA",
  rol_sucesional: "FIJADOR_NITROGENO SOMBRA MADERABLE FRUTAL RAIZ_TUBERCULO",
  estado_ciclo: "ACTIVO COSECHADO FINALIZADO",
  tipo_registro: "COSECHA PLAGA_ENFERMEDAD LABOR_CULTURAL CLIMA",
  incidencia_plaga: "BAJA MEDIA SEVERA",
  interpretacion: "BAJO OPTIMO ALTO PRESENTE AUSENTE",
};
export const cycle = (r: Row) =>
  [
    find("lotes", r.id_lote)?.codigo_lote,
    find("cultivos", r.id_cultivo)?.nombre_comun,
    r.fecha_siembra,
  ].join(" · ");
export const farm = (id: number) =>
  find("lotes", find("ciclos_cultivo", id)?.id_lote)?.id_finca;
export const unit = (r: Row) =>
  find("bioinsumos", r.id_bioinsumo)?.unidad_medida;
export const label = (k: string): string =>
  (
    ({
      id_lote: "Parcela",
      id_finca: "Finca",
      id_cultivo: "Cultivo",
      id_ciclo: "Ciclo",
      id_batch: "Lote disponible",
      id_bioinsumo: "Insumo",
      id_receta: "Ficha de referencia",
      id_analisis: "Muestreo",
      area_total_ha: "Área total (ha)",
      area_m2: "Área (m²)",
      costo_materiales_crc: "Materiales (₡)",
      costo_labor_crc: "Mano de obra (₡)",
      dosis_aplicada: "Cantidad retirada del inventario",
      notas_fermentacion: "Notas del lote",
      fecha_preparacion: "Fecha de origen",
      cantidad_producida: "Cantidad recibida",
      volumen_mezcla_litros: "Volumen de mezcla (L)",
      ubicacion: "Ubicación",
      parametro: "Parámetro",
      codigo_batch: "Código de lote",
      codigo_lote: "Código de parcela",
      categoria: "Categoría",
      nombre_receta: "Nombre de la ficha",
      rendimiento_base: "Contenido por presentación comercial",
      unidad_rendimiento: "Unidad de la presentación",
      plaga_o_patogeno: "Plaga o enfermedad de referencia",
      nombre_cientifico_plaga: "Nombre científico",
      interpretacion: "Interpretación",
    }) as Record<string, string>
  )[k] || k.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
export function options(
  k: string,
  t: string,
  r: Row,
): [any, string][] | undefined {
  const e =
    k === "estado"
      ? t === "fincas"
        ? "ACTIVA INACTIVA"
        : "ACTIVO DESCANSO REGENERACION"
      : k === "categoria"
        ? t === "bioinsumos"
          ? "BIOFERMENTO BIOINSUMO CONTROL_BIOLOGICO MATERIA_PRIMA"
          : t === "recetas_bioinsumo"
            ? "BIOFERMENTO BIOINSUMO CONTROL_BIOLOGICO"
            : "QUIMICO BIOLOGICO FISICO"
        : enums[k];
  if (e) return e.split(" ").map((v) => [v, label(v.toLowerCase())]);
  switch (k) {
    case "id_finca":
      return d.fincas.map((x) => [x.id_finca, x.nombre]);
    case "id_lote":
      return d.lotes
        .filter((x) => !r.id_finca || x.id_finca == r.id_finca)
        .map((x) => [
          x.id_lote,
          x.codigo_lote +
            " · " +
            x.nombre +
            " · " +
            find("fincas", x.id_finca)?.nombre,
        ]);
    case "id_cultivo":
      return d.cultivos.map((x) => [
        x.id_cultivo,
        x.nombre_comun + " · " + (x.variedad || x.estrato_ecologico),
      ]);
    case "id_ciclo":
      return d.ciclos_cultivo
        .filter((x) => x.estado_ciclo === "ACTIVO")
        .map((x) => [x.id_ciclo, cycle(x)]);
    case "id_bioinsumo":
      return d.bioinsumos.map((x) => [
        x.id_bioinsumo,
        x.nombre + " · " + x.unidad_medida,
      ]);
    case "id_receta":
      return d.recetas_bioinsumo
        .filter((x) => x.id_bioinsumo == r.id_bioinsumo)
        .map((x) => [x.id_receta, x.nombre_receta]);
    case "id_batch":
      return d.lotes_bioinsumo
        .filter(
          (x) =>
            x.id_finca == farm(r.id_ciclo) &&
            x.estado_batch === "MADURO_DISPONIBLE" &&
            x.cantidad_disponible > 0 &&
            x.fecha_disponible &&
            x.fecha_disponible <= today(),
        )
        .map((x) => [
          x.id_batch,
          x.codigo_batch +
            " · " +
            find("bioinsumos", x.id_bioinsumo)?.nombre +
            " · " +
            x.cantidad_disponible +
            " " +
            unit(x),
        ]);
    case "id_analisis":
      return d.analisis_suelo.map((x) => [
        x.id_analisis,
        "#" +
          x.id_analisis +
          " · " +
          x.fecha_muestreo +
          " · " +
          (find("lotes", x.id_lote)?.codigo_lote ||
            find("fincas", x.id_finca)?.nombre),
      ]);
  }
}
