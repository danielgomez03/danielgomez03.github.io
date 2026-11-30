/* Configuración editable del tablero.
   La fecha de corte de cada fuente NO va aquí: sale de los datos (hora real de descarga o fecha del archivo).
   Todo lo marcado [POR VALIDAR] lo debe confirmar el Secretario de Gobierno. */
window.TABLERO_CONFIG = {
  // maxLagDays: días sin actualizar antes de mostrar "sin dato fresco" (null = no vence).
  sources: {
    secop:    { name: "SECOP II", owner: "Colombia Compra Eficiente", freq: "Diaria", how: "API Socrata (datos.gov.co)", maxLagDays: 3 },
    cuipo:    { name: "CUIPO · Planeación", owner: "Depto. Administrativo de Planeación", freq: "Mensual", how: "Excel enviado por Planeación", maxLagDays: 45 },
    cuipoPub: { name: "CUIPO público · Contraloría", owner: "Contraloría General de la República", freq: "Trimestral", how: "API Socrata (datos.gov.co)", maxLagDays: 120 },
    matriz:   { name: "Matriz de seguimiento", owner: "Equipo de seguimiento, Sec. de Gobierno", freq: "Semanal", how: "Excel del equipo de seguimiento", maxLagDays: 14 },
    concejo:  { name: "Concejo de Cali", owner: "Concejo Distrital", freq: "Al publicar", how: "Página web", maxLagDays: 7 },
    acuerdo:  { name: "Acuerdo 0592 de 2024", owner: "Concejo Distrital", freq: "Única", how: "Documento oficial", maxLagDays: null },
    idesc:    { name: "IDESC · Planeación", owner: "Depto. Administrativo de Planeación", freq: "Por acuerdo", how: "Servicio WFS", maxLagDays: null },
    // Fuentes pendientes: aún no entregan datos.
    infra:    { name: "Avance de obras", owner: "la Secretaría de Infraestructura", freq: "Quincenal (propuesta)", how: "Pendiente de solicitar", maxLagDays: 20 },
    hacienda: { name: "Desembolsos y curva programada", owner: "el Depto. Administrativo de Hacienda", freq: "Mensual (propuesta)", how: "Pendiente de solicitar", maxLagDays: 45 },
    tramite:  { name: "Trámite de proyectos de acuerdo", owner: "la persona asignada a proyectos de acuerdo", freq: "Semanal (propuesta)", how: "Pendiente de primera entrega", maxLagDays: 10 },
    terremoto: { name: "Presentación al Concejo · terremoto", owner: "Gestión del Riesgo, Vivienda y Desarrollo Económico", freq: "Según reporte", how: "Presentación en PowerPoint", maxLagDays: 30 },
    perfil:   { name: "Perfil de contratistas", owner: "la persona asignada a prestadores", freq: "Mensual (propuesta)", how: "Pendiente de primera entrega", maxLagDays: 45 },
    ex:       { name: "Cifra ilustrativa (modo demostración)", owner: "—", freq: "—", how: "Ninguna fuente la entrega todavía", maxLagDays: null },
  },
  // Umbrales [POR VALIDAR]
  thresholds: {
    workDelayPts: 10,        // obra "retrasada" si el físico va más de N puntos por debajo de lo programado (solo ?demo)
    termWarnDays: 7,         // avisar términos de proyectos de acuerdo con N días de anticipación (solo ?demo)
    contractWarnDays: 30,    // horizonte de vencimiento de contratos de prestación
    loanPaidRiskPct: 0.40,   // empréstito "en riesgo" si lo pagado va por debajo de este % del presupuesto
    loanPaidRiskValidado: false,  // true cuando el Secretario valide el umbral anterior (sin curva programada no hay base)
  },
  // Las alertas de todas las obras de SECOP (obr-*, cifras OBR-*) se quitaron el 10 nov 2026: el tablero solo muestra las obras de la matriz (sob-*).
  /* Alertas: Va bien · En riesgo · Para decidir (máximo 3 por grupo). Cada regla tiene:
     grupo ("bien" | "riesgo" | "decidir"), cuando(v) → true para mostrarla (v(id) = valor de la cifra),
     titulo, porque: plantillas con {ID} del contrato de datos y **negrita**. Solo cifras «real» o «derivada».
     {ID.dias_desde} / {ID.dias_hasta}: días desde / hasta una cifra de fecha, contados en el navegador. */
  alertas: {
    "emp-firmado":   { grupo: "bien", cuando: (v) => v("EMP-02") > 0,
                       titulo: "**{EMP-02}** firmados con {EMP-02.bancos} bancos", porque: "{EMP-02.pct} del crédito que aprobó el Concejo" },
    "pre-pico":      { grupo: "riesgo", cuando: (v) => v("PRE-04.pico") > 0 && v("PRE-04.pico_inicio.dias_hasta") >= 0,
                       titulo: "**{PRE-04.pico}** contratos terminan el {PRE-04.pico_fechas}", porque: "{PRE-04.top_nombres} tienen la mayoría" },
    // Pagado del crédito: solo cuando el Secretario valide loanPaidRiskPct (AJUSTES §3); mientras tanto no se muestra.
    "emp-pagado":    { grupo: "riesgo", cuando: (v, cfg) => cfg.thresholds.loanPaidRiskValidado && v("EMP-07.pagado_pct") < cfg.thresholds.loanPaidRiskPct,
                       titulo: "Se ha pagado el **{EMP-07.pagado_pct}** del presupuesto", porque: "faltan {GEN-08.cierre} días para cerrar el año" },
    "pre-prorrogas": { grupo: "decidir", cuando: (v) => v("PRE-04.pico_inicio.dias_hasta") >= 0,
                       titulo: "Prórrogas antes del **{PRE-04.pico_inicio}**", porque: "faltan {PRE-04.pico_inicio.dias_hasta} días · qué dependencias renuevan y cuántos contratos" },
    "emp-sin-usar":  { grupo: "decidir", cuando: (v) => v("EMP-07.sin_usar") > 0,
                       titulo: "**{EMP-07.sin_usar}** del crédito sin usar", porque: "{EMP-07.sin_usar_nombres} no han comprometido recursos" },
    "emp-sector":    { grupo: "bien", cuando: (v) => v("EMP-12.top_pct") > 0,
                       titulo: "{EMP-12.top_nombre} ya pagó el **{EMP-12.top_pct}**", porque: "el sector con más pagos del crédito, frente a lo que tiene asignado" },
    "emp-sin-pagos": { grupo: "riesgo", cuando: (v) => v("EMP-13.sin_pagos") > 0,
                       titulo: "**{EMP-13.sin_pagos}** líneas de inversión sin pagos", porque: "suman {EMP-13.sin_pagos_valor}; las más grandes son de {EMP-13.sin_pagos_nombres}" },
    "emp-quieto1":   { grupo: "decidir", cuando: (v) => v("EMP-07.quieto1") > 0,
                       titulo: "**{EMP-07.quieto1}** sin usar en {EMP-07.quieto1_nombre}", porque: "nada comprometido: contratarlos o pasarlos a otra línea" },
    "emp-quieto2":   { grupo: "decidir", cuando: (v) => v("EMP-07.quieto2") > 0,
                       titulo: "**{EMP-07.quieto2}** sin usar en {EMP-07.quieto2_nombre}", porque: "nada comprometido: contratarlos o pasarlos a otra línea" },
    "emp-quieto3":   { grupo: "decidir", cuando: (v) => v("EMP-07.quieto3") > 0,
                       titulo: "**{EMP-07.quieto3}** sin usar en {EMP-07.quieto3_nombre}", porque: "nada comprometido: contratarlos o pasarlos a otra línea" },
    "pre-prorrogas-org": { grupo: "decidir", cuando: (v) => v("PRE-04.pico_inicio.dias_hasta") >= 0,
                       titulo: "Prórrogas antes del **{PRE-04.pico_inicio}**", porque: "{PRE-04.top1_nombre} {PRE-04.top1} · {PRE-04.top2_nombre} {PRE-04.top2} · {PRE-04.top3_nombre} {PRE-04.top3} · faltan {PRE-04.pico_inicio.dias_hasta} días" },
    "pre-30":        { grupo: "riesgo", cuando: (v) => v("PRE-04") > 0,
                       titulo: "**{PRE-04}** contratos terminan en los próximos 30 días", porque: "de {PRE-01} activos; la fecha de fin de SECOP ya incluye las prórrogas registradas" },
    "acu-mes":       { grupo: "bien", cuando: (v) => v("ACU-01.ultimos30") > 0,
                       titulo: "**{ACU-01.ultimos30}** proyectos publicados en 30 días", porque: "de {ACU-01} en lo que va de 2026" },
    "acu-presupuesto": { grupo: "riesgo", cuando: (v) => v("ACU-01.presupuesto") > 0,
                       titulo: "Presupuesto {ACU-01.presupuesto_vigencia} (**proyecto de acuerdo N.º {ACU-01.presupuesto}**) publicado el {ACU-01.presupuesto_fecha}", porque: "{ACU-01.presupuesto_fase}" },
    "acu-presupuesto-k": { grupo: "riesgo", cuando: (v) => v("ACU-01.presupuesto") > 0,
                       titulo: "Presupuesto {ACU-01.presupuesto_vigencia} (**proyecto de acuerdo N.º {ACU-01.presupuesto}**) publicado el {ACU-01.presupuesto_fecha}", porque: "{ACU-01.presupuesto_fase}" },
    "acu-vigencias": { grupo: "decidir", cuando: (v) => v("ACU-01.vf_abiertas") > 0,
                       titulo: "Revisar **{ACU-01.vf_abiertas}** vigencias futuras en trámite", porque: "{ACU-01.vf_abiertas_numeros}" },
    "acu-vigencias-sf": { grupo: "decidir", cuando: (v) => v("ACU-01.vf_abiertas") == null && v("ACU-01.vigencias_futuras") > 0,
                       titulo: "Revisar **{ACU-01.vigencias_futuras}** vigencias futuras", porque: "{ACU-01.vigencias_futuras_numeros}" },
    // Obras que sigue el Secretario (kiosco · Proyectos)
    "sob-sin":       { grupo: "riesgo", cuando: (v) => v("SOB-06") > 1,
                       titulo: "**{SOB-06}** obras sin obra contratada", porque: "{SOB-06.nombres}" },
    "sob-sin1":      { grupo: "riesgo", cuando: (v) => v("SOB-06") === 1,
                       titulo: "**{SOB-06}** obra sin obra contratada", porque: "{SOB-06.nombres}" },
    "sob-licitaciones": { grupo: "decidir", cuando: (v) => v("SOB-07") > 1,
                       titulo: "**{SOB-07}** licitaciones abiertas desde el {SOB-07.fecha}", porque: "{SOB-07.nombres}" },
    "sob-licitacion1": { grupo: "decidir", cuando: (v) => v("SOB-07") === 1,
                       titulo: "**{SOB-07}** licitación abierta desde el {SOB-07.fecha}", porque: "{SOB-07.nombres}" },
    // Compromisos (kiosco · Compromisos): matriz de seguimiento
    "cmp-vencidos":  { grupo: "riesgo", cuando: (v) => v("CMP-10") > 0,
                       titulo: "**{CMP-10}** compromisos con riesgo alto y la fecha límite vencida", porque: "de {CMP-03} abiertos con riesgo alto, según la matriz de seguimiento" },
    "cmp-sin-resp":  { grupo: "decidir", cuando: (v) => v("CMP-11") > 0,
                       titulo: "Asignar responsable a **{CMP-11}** compromisos", porque: "sin persona o con la dependencia «Por asignar»; además {CMP-05} no tienen fecha límite definida" },
    "cmp-alcalde-sin": { grupo: "decidir", cuando: (v) => v("CMP-09.sin_reporte") > 0,
                       titulo: "**{CMP-09.sin_reporte}** de {CMP-01.alcalde} pedidos del Alcalde sin estado reportado", porque: "la columna Estado está vacía en la hoja NOTAS ALCALDE de la matriz de seguimiento" },
  },
  // Qué alertas va en cada vista, en orden.
  alertasPorVista: {
    acuerdos: ["acu-mes", "acu-presupuesto", "acu-vigencias", "acu-vigencias-sf"],
    // Kiosco: una alerta por grupo en cada módulo (dos en el Resumen).
    "kiosco-resumen": ["emp-firmado", "sob-licitaciones", "sob-licitacion1", "pre-pico", "sob-sin", "sob-sin1", "emp-pagado", "pre-prorrogas", "emp-sin-usar"],
    "kiosco-emprestito": ["emp-firmado", "emp-pagado", "emp-sin-pagos", "emp-sin-usar"],
    "kiosco-proyectos": ["sob-sin", "sob-sin1", "sob-licitaciones", "sob-licitacion1"],
    "kiosco-prestadores": ["pre-pico", "pre-prorrogas-org"],
    "kiosco-compromisos": ["cmp-vencidos", "cmp-sin-resp", "cmp-alcalde-sin"],
    "kiosco-acuerdos": ["acu-mes", "acu-presupuesto-k", "acu-vigencias", "acu-vigencias-sf"],
    prestadores: ["pre-pico", "pre-30", "pre-prorrogas-org"],
    emprestito: ["emp-firmado", "emp-sector", "emp-pagado", "emp-sin-pagos", "emp-quieto1", "emp-quieto2", "emp-quieto3"],
    resumen: ["emp-firmado", "sob-licitaciones", "sob-licitacion1", "pre-pico", "sob-sin", "sob-sin1", "emp-pagado", "pre-prorrogas", "cmp-vencidos", "emp-sin-usar"],
  },
  // Estado de cada tarjeta del Resumen (palabra + color). clase: good | warn | bad | neu | data.
  estados: {
    emprestito:  [{ cuando: () => true, clase: "neu", texto: "Pagado {EMP-07.pagado_pct}" }],
    // Tarjeta «Proyectos» del Resumen (escritorio y celular): las obras que sigue el Secretario
    proyectos:   [{ cuando: (v) => v("SOB-06") > 0, clase: "bad", texto: "{SOB-06} sin obra contratada" }],
    // Mosaico «Proyectos» del Resumen del kiosco: las obras que sigue el Secretario
    "kiosco-proyectos": [{ cuando: (v) => v("SOB-06") > 0, clase: "bad", texto: "{SOB-06} sin obra contratada" }],
    prestadores: [{ cuando: (v) => v("PRE-04") > 0, clase: "warn", texto: "Vencen pronto" }],
    acuerdos:    [{ cuando: (v) => v("ACU-01.ultimos30") > 0, clase: "data", texto: "{ACU-01.ultimos30} nuevos" }],
    temporal:    [{ cuando: (v) => v("TEM-00.dias_desde") > 0, clase: "neu", texto: "Hace {TEM-00.dias_desde} días" }],
  },
  // pinVisitas: PIN para apagar el modo visitas en el kiosco [POR DEFINIR: cámbielo antes de instalar la pantalla].
  // animaciones: "siempre" · true (respeta «reducir movimiento» del sistema) · false (apagadas, si la pantalla real se pone lenta).
  // resumenCada: el Resumen vuelve cada N módulos. cifraCada: «Cifra destacada» cada N módulos (0 = nunca).
  // noche: horario (Bogotá) en que el kiosco no rota y muestra solo hora, fecha y contador; null = nunca.
  // secretariasSegundos: cada cuánto cambian las 3 secretarías de «Dónde está el dinero del crédito» en el Resumen.
  kiosk: { rotateSeconds: 30, idleBackSeconds: 120, pinVisitas: "2027", animaciones: "siempre", resumenCada: 2, cifraCada: 2, secretariasSegundos: 5, noticias: true, noche: { desde: "19:00", hasta: "07:00" }, order: ["inicio", "emprestito", "credito", "proyectos", "compromisos", "acuerdos", "temporal"] },
  // Página de calma del kiosco. favoritos: salen primero. Nombres como los escribe ESPN.
  deportes: { favoritos: ["Deportivo Cali", "América de Cali"], ligas: [{ id: "col.1", nombre: "Liga colombiana" }, { id: "eng.1", nombre: "Premier League" }, { id: "esp.1", nombre: "LaLiga" }, { id: "uefa.champions", nombre: "Champions League" }] },
  // Periodo de gobierno para el contador de días (GEN-08). Se calcula en el navegador con la fecha de Bogotá.
  periodo: { nombre: "Alcaldía 2024–2027", inicio: "2024-01-01", fin: "2027-12-31", zona: "America/Bogota",
             fuente: "Periodo constitucional del Alcalde: 1 ene 2024 – 31 dic 2027 (posesión del 1 ene 2024)" },
};
