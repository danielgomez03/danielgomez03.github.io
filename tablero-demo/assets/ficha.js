/* Ficha (paso 5, docs/ux/mockups-v2/Ficha.dc.html): panel lateral al tocar una cifra, una lista o un elemento.
   Un solo panel para kiosco, escritorio y celular:
     - cifra    [data-cifra]  → valor, mini histórico (si existe), lista de lo que suma y «De dónde sale»;
     - serie    [data-serie]  → la serie completa;
     - lista    [data-lista]  → p. ej. "sob-comuna:Comuna 18";
     - elemento [data-item]   → p. ej. "sob:argentina", "acuerdo:115" (con su trazabilidad).
   Tocar un elemento de la lista cambia el panel al detalle; «‹ Volver» regresa.
   En el kiosco (pantalla pública) no van la frase para discurso, Copiar, Añadir al informe ni la verificación. */
(() => {
  "use strict";
  const TB = window.TB, P = TB.p;
  const { esc, icono } = TB;
  const S = (id) => TB.serie(id) || { filas: [], tipo: "pendiente", fuente: [] };
  const v = (id) => (TB.valorDe(id) || {}).valor;
  const kiosco = () => document.body.classList.contains("kiosco");
  const hoy = () => TB.hoyISO();

  const MODULO = { EMP: "Empréstito", OBR: "Empréstito", SOB: "Seguimiento de obras", CMP: "Compromisos", PRE: "Prestadores", ACU: "Concejo", GEN: "Alcaldía 2024–2027", INI: "Empréstito" };
  const TIPO = { real: ["Dato de la fuente", "data"], derivada: ["Calculado con datos de la fuente", "data"], estimada: ["Estimado", "warn"],
                 ejemplo: ["Ejemplo", "neu"], pendiente: ["Pendiente de fuente", "neu"] };

  // ── Listas: qué suma cada cifra ──────────────────────────────
  // Obras de SECOP (OBR-08): solo las del crédito, para el módulo Empréstito (Proyectos muestra solo las de la matriz, SOB-*).
  const obras = () => (TB.serie("OBR-08") || { filas: [] }).filas;
  const estadoObra = (f) => (f.detenido ? "detenido" : f.fin < hoy() ? "pasada" : "plazo");
  const sob = () => (TB.serie("SOB-08") || { filas: [] }).filas;
  const cmp = () => (TB.serie("CMP-08") || { filas: [] }).filas;
  const abierto = (f) => f.estado !== "Finalizado";
  const ETAPA_SOB = { sin: "Sin obra contratada", predios: "Predios", disenos: "Diseños", licitacion: "Licitación", obra: "En obra" };
  const LISTAS = {
    "obras-credito": () => ({ t: "Obras con recursos del crédito", items: obras().filter((f) => f.credito > 0).sort((a, b) => b.credito - a.credito), tipo: "obra" }),
    "acuerdos-todos": () => ({ t: "Proyectos de acuerdo 2026", items: [...S("ACU-05").filas].sort((a, b) => b.numero - a.numero), tipo: "acuerdo" }),
    "acuerdos-tema": (t) => ({ t: `${t} (tema estimado por el título)`, items: S("ACU-05").filas.filter((f) => f.tema === t).sort((a, b) => b.numero - a.numero), tipo: "acuerdo" }),
    "acuerdos-vf": () => { const n = (TB.cifra("ACU-01.vigencias_futuras") || {}).numeros || [];
      return { t: "Piden vigencias futuras", items: S("ACU-05").filas.filter((f) => n.includes(f.numero)).sort((a, b) => b.numero - a.numero), tipo: "acuerdo" }; },
    "acuerdos-fase": (k) => { const s = (S("ACU-09.fases").filas || []).find((x) => x.fase === k) || { etiqueta: k, numeros: [] };
      return { t: s.etiqueta, items: S("ACU-05").filas.filter((f) => s.numeros.includes(f.numero)).sort((a, b) => b.numero - a.numero), tipo: "acuerdo" }; },
    "acuerdos-sin-fase": () => ({ t: "Sin fase reportada", items: S("ACU-05").filas.filter((f) => !f.fase).sort((a, b) => b.numero - a.numero), tipo: "acuerdo" }),
    "acuerdos-30": () => { const desde = new Date(Date.UTC(+hoy().slice(0, 4), +hoy().slice(5, 7) - 1, +hoy().slice(8, 10) - 30)).toISOString().slice(0, 10);
      return { t: "Publicados en los últimos 30 días", items: S("ACU-05").filas.filter((f) => f.publicado && f.publicado >= desde).sort((a, b) => b.numero - a.numero), tipo: "acuerdo" }; },
    // Seguimiento de obras (SOB) y Compromisos (CMP)
    "sob-todas": () => ({ t: "Obras en seguimiento", items: sob(), tipo: "sob" }),
    "sob-etapa": (k) => ({ t: ETAPA_SOB[k] || k, items: sob().filter((f) => f.etapa === k), tipo: "sob" }),
    "sob-tramite": () => ({ t: "En diseños, predios o licitación", items: sob().filter((f) => ["disenos", "predios", "licitacion"].includes(f.etapa)), tipo: "sob" }),
    "sob-licitaciones": () => ({ t: "Con licitación abierta en SECOP", items: sob().filter((f) => (f.secop || []).some((x) => x.tipo === "proceso" && x.adjudicado === "No" && x.estado === "Publicado")), tipo: "sob" }),
    "sob-comuna": (c) => ({ t: `Obras en ${c}`, items: sob().filter((f) => f.comuna === c), tipo: "sob" }),
    "cmp-todos": () => ({ t: "Compromisos en seguimiento", items: cmp(), tipo: "cmp" }),
    "cmp-abiertos": () => ({ t: "Compromisos abiertos", items: cmp().filter(abierto), tipo: "cmp" }),
    "cmp-estado": (e) => ({ t: e, items: cmp().filter((f) => (f.estado || "Sin reporte") === e), tipo: "cmp" }),
    "cmp-alto": () => ({ t: "Abiertos con riesgo alto", items: cmp().filter((f) => abierto(f) && f.riesgo === "Alto"), tipo: "cmp" }),
    "cmp-vencidos": () => ({ t: "Con la fecha límite vencida", items: cmp().filter((f) => abierto(f) && f.vencido), tipo: "cmp" }),
    "cmp-alto-vencido": () => ({ t: "Riesgo alto y fecha vencida", items: cmp().filter((f) => abierto(f) && f.vencido && f.riesgo === "Alto"), tipo: "cmp" }),
    "cmp-sin-fecha": () => ({ t: "Sin fecha límite definida", items: cmp().filter((f) => !f.limite), tipo: "cmp" }),
    "cmp-sin-reporte": () => ({ t: "Sin estado reportado", items: cmp().filter((f) => !f.estado || f.estado === "Sin reporte"), tipo: "cmp" }),
    "cmp-sin-resp": () => ({ t: "Sin responsable asignado", items: cmp().filter((f) => abierto(f) && (!f.responsable || /por asignar/i.test(f.dependencia || ""))), tipo: "cmp" }),
    "cmp-dep": (d) => ({ t: `Abiertos · ${d}`, items: cmp().filter((f) => abierto(f) && f.dep_principal === d), tipo: "cmp" }),
    "cmp-alcalde": () => ({ t: "Pedidos del Alcalde", items: cmp().filter((f) => f.origen === "alcalde"), tipo: "cmp" }),
    "cmp-alcalde-sin-reporte": () => ({ t: "Pedidos del Alcalde sin estado reportado", items: cmp().filter((f) => f.origen === "alcalde" && (!f.estado || f.estado === "Sin reporte")), tipo: "cmp" }),
    "cmp-persona": (n) => { const llave = (p) => p.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), k = llave(n);
      return { t: `Abiertos · ${n}`, items: cmp().filter((f) => abierto(f) && (f.personas || []).some((p) => llave(p) === k)), tipo: "cmp" }; },
    "cmp-sin-persona": () => ({ t: "Abiertos sin persona responsable", items: cmp().filter((f) => abierto(f) && !(f.personas || []).length), tipo: "cmp" }),
    "lineas": () => ({ t: "Líneas de inversión del crédito", items: S("EMP-13").filas, tipo: "linea" }),
    "creditos": () => ({ t: "Créditos firmados", items: S("EMP-09").filas, tipo: "credito" }),
    "prestadores-org": () => ({ t: "Contratos activos por secretaría", items: S("PRE-07").filas, tipo: "org" }),
    "prestadores-vencen": () => ({ t: "Terminan en 30 días, por secretaría", items: S("PRE-04.organismos").filas, tipo: "org30" }),
  };
  const CIFRA_LISTA = {
    "OBR-03": "obras-credito", "OBR-02.credito": "obras-credito",
    "ACU-01": "acuerdos-todos", "ACU-01.vigencias_futuras": "acuerdos-vf", "ACU-01.vigencias_futuras_numeros": "acuerdos-vf",
    "ACU-01.ultimos30": "acuerdos-30", "EMP-13": "lineas", "EMP-02": "creditos", "EMP-02.creditos": "creditos", "EMP-02.bancos": "creditos",
    "SOB-01": "sob-todas", "SOB-01.emprestito": "sob-todas", "SOB-01.renovacion": "sob-todas", "SOB-02": "sob-todas", "SOB-04": "sob-todas",
    "SOB-03.sin": "sob-etapa:sin", "SOB-06": "sob-etapa:sin", "SOB-06.nombres": "sob-etapa:sin", "SOB-03.predios": "sob-etapa:predios", "SOB-03.disenos": "sob-etapa:disenos",
    "SOB-03.licitacion": "sob-etapa:licitacion", "SOB-03.obra": "sob-etapa:obra", "SOB-03.en_tramite": "sob-tramite",
    "SOB-07": "sob-licitaciones", "SOB-07.nombres": "sob-licitaciones", "SOB-07.fecha": "sob-licitaciones", "SOB-07.desde": "sob-licitaciones", "SOB-07.hasta": "sob-licitaciones",
    "CMP-01": "cmp-todos", "CMP-01.matriz": "cmp-todos", "CMP-01.abiertos": "cmp-abiertos", "CMP-01.alcalde": "cmp-alcalde",
    "CMP-02.finalizado": "cmp-estado:Finalizado", "CMP-02.en_proceso": "cmp-estado:En proceso", "CMP-02.pendiente": "cmp-estado:Pendiente", "CMP-02.sin_reporte": "cmp-estado:Sin reporte",
    "CMP-03": "cmp-alto", "CMP-04": "cmp-vencidos", "CMP-05": "cmp-sin-fecha", "CMP-06": "cmp-sin-reporte", "CMP-10": "cmp-alto-vencido", "CMP-11": "cmp-sin-resp",
    "CMP-09.finalizado": "cmp-alcalde", "CMP-09.en_proceso": "cmp-alcalde", "CMP-09.pendiente": "cmp-alcalde", "CMP-09.sin_reporte": "cmp-alcalde-sin-reporte", "CMP-12.sin_persona": "cmp-sin-persona", "CMP-12.personas": "cmp-abiertos", "CMP-09.abiertos": "cmp-alcalde",
    "PRE-01": "prestadores-org", "PRE-02": "prestadores-org", "PRE-04": "prestadores-vencen", "PRE-04.pct": "prestadores-vencen",
  };
  const SERIE_LISTA = { "OBR-08": "obras-credito", "SOB-08": "sob-todas", "SOB-05": "sob-todas", "CMP-08": "cmp-todos", "CMP-07": "cmp-abiertos", "CMP-12": "cmp-abiertos", "ACU-05": "acuerdos-todos", "ACU-01.por_mes": "acuerdos-todos",
    "EMP-13": "lineas", "EMP-09": "creditos", "EMP-08": "creditos", "PRE-07": "prestadores-org", "PRE-04.organismos": "prestadores-vencen" };
  const HISTORICO = { "EMP-06": "EMP-10", "EMP-07.pagado": "EMP-10", "EMP-07.pagado_pct": "EMP-10" };

  /** Una fila de lista: abre el detalle del elemento. */
  function filaLista(tipo, f) {
    const d = (iso) => TB.diasDesdeHoy(iso);
    const cuerpo = {
      obra: () => [`${esc(f.nombre)}`, `${esc(f.organismo_corto)} · fin ${esc(TB.fechaCorta(f.fin, true))}`,
                   `<span class="n">${esc(TB.formatoDinero(f.credito, "frase").texto)}</span>`, `obra:${f.id}`],
      acuerdo: () => [`N.º ${f.numero} · ${esc(f.resumen || f.nombre)}`, `${f.fase_t ? `${esc(f.fase_t)}${f.acuerdo ? ` · Acuerdo ${esc(f.acuerdo)}` : ""} · ` : ""}${esc(f.tema)} (tema estimado)`, f.publicado ? `<span class="n">${esc(TB.fechaCorta(f.publicado))}</span>` : "", `acuerdo:${f.numero}`],
      linea: () => [esc(f.nombre), `${esc(f.organismo_corto)} · ${esc(TB.formatoDinero(f.presupuesto, "frase").texto)}`, `<span class="n">${esc(TB.porcentaje(f.pct_pagado))}</span> pagado`, `linea:${f.bp}`],
      credito: () => [esc(f.banco), `firmado el ${esc(TB.fechaCorta(f.firma, true))} · ${f.destino === "refinanciación" ? "pagar deuda anterior" : "Plan de Desarrollo"}`, `<span class="n">${esc(TB.formatoDinero(f.valor, "frase").texto)}</span>`, ""],
      sob: () => [esc(f.nombre), `${esc(f.organismo || (f.origen === "renovacion" ? "Renovación urbana" : ""))}${f.comuna ? ` · ${esc(f.comuna)}` : ""}`,
                  `${f.por_confirmar ? `<span class="pill warn">por confirmar</span> ` : ""}<span class="pill ${f.etapa === "obra" ? "good" : f.etapa === "sin" ? "bad" : f.etapa === "licitacion" ? "warn" : "neu"}">${esc(ETAPA_SOB[f.etapa] || f.etapa)}</span>`, `sob:${f.id}`],
      cmp: () => [esc(TB.recortar ? TB.recortar(f.desc || f.tema || "", 90) : (f.desc || f.tema || "").slice(0, 90)),
                  `${esc(f.tema || "")}${f.tema ? " · " : ""}${esc(f.dep_principal || f.dependencia || "")}${f.responsable ? ` · ${esc(f.responsable)}` : ""}`,
                  `<span class="pill ${{ "Finalizado": "good", "En proceso": "warn", "Pendiente": "bad" }[f.estado] || "neu"}">${esc(f.estado || "Sin reporte")}</span>`, `cmp:${f.origen}-${f.item}`],
      org: () => [esc(f.corto), esc(f.nombre), `<span class="n">${TB.entero(f.contratos)}</span>`, `org:${f.nombre}`],
      org30: () => [esc(f.corto), esc(f.nombre), `<span class="n">${TB.entero(f.contratos)}</span>`, `org:${f.nombre}`],
    }[tipo]();
    const [t, m, der, item] = cuerpo;
    return `<${item ? "button type=\"button\"" : "div"} class="fi-fila"${item ? ` data-item="${esc(item)}"` : ""}><span class="fi-fila-t"><b>${t}</b><small>${m}</small></span>
      <span class="fi-fila-d">${der}</span>${item ? `<span class="fi-chev" aria-hidden="true">›</span>` : ""}</${item ? "button" : "div"}>`;
  }
  function htmlLista(clave) {
    const [k, arg] = clave.split(/:(.*)/s);
    if (!LISTAS[k]) return "";
    const L = LISTAS[k](arg);
    return `<section class="fi-sec"><h3>${esc(L.t)} <span class="fi-cuenta">${TB.entero(L.items.length)}</span></h3>
      <div class="fi-lista">${L.items.length ? L.items.map((f) => filaLista(L.tipo, f)).join("") : `<p class="q">Ninguno con los datos disponibles.</p>`}</div></section>`;
  }

  // ── De dónde sale ────────────────────────────────────────────
  function deDondeSale(c) {
    const fs = c.fuente || [];
    const filas = [];
    fs.forEach((k) => { const f = TB.fuente(k), fr = TB.frescura(k);
      filas.push(["Fuente", `${esc(f.nombre)}${f.responsable ? ` · ${esc(f.responsable)}` : ""}`]);
      if (fr.corte) filas.push(["Corte", `${esc(TB.fechaCorta(fr.corte, true))}${fr.vieja ? ` <span class="pill warn">sin actualizar hace ${TB.entero(fr.dias)} días</span>` : ""}`]);
      if (f.frecuencia) filas.push(["Frecuencia", esc(f.frecuencia)]);
      if (f.como) filas.push(["Cómo llega", esc(f.como)]); });
    if (c.calculo) filas.push(["Cómo se calcula", esc(c.calculo)]);
    const [tt, tc] = TIPO[c.tipo] || ["", "neu"];
    if (tt) filas.push(["Tipo de cifra", `<span class="pill ${tc}">${tt}</span>`]);
    return `<section class="fi-sec"><h3>De dónde sale</h3><dl class="fi-dl">${filas.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl></section>`;
  }

  /** Mini histórico (solo si existe en los datos), con la fuente de cada punto. */
  function historico(id) {
    const s = HISTORICO[id] && TB.serie(HISTORICO[id]);
    if (!s || s.filas.length < 2) return "";
    const max = Math.max(...s.filas.map((p) => p.pagado), 1);
    return `<div class="fi-hist">${s.filas.map((p, i) => `<div class="fi-hist-c${i === s.filas.length - 1 ? " ult" : ""}"><span class="fi-hist-b" style="height:${((p.pagado / max) * 64).toFixed(0)}px"></span>
      <span class="fi-hist-l">${TB.MESES[+p.periodo.slice(5, 7) - 1]} · <span class="n">${esc(TB.formatoDinero(p.pagado, "frase").num)}</span><small>${p.fuente === "cuipoPub" ? "Contraloría" : "Planeación"}</small></span></div>`).join("")}</div>`;
  }

  // ── Frase para discurso y acciones (solo escritorio y celular) ─────
  const SEL = "tablero.seleccion";
  const leerSel = () => { try { return JSON.parse(localStorage.getItem(SEL) || "[]"); } catch { return []; } };
  const guardarSel = (l) => { try { localStorage.setItem(SEL, JSON.stringify(l)); } catch { /* sin almacenamiento */ } };
  function frase(id) {
    const f = TB.T.frases.find((x) => x.cifras.includes(id) && TB.plantilla(x.texto).ok);
    if (!f || kiosco()) return "";
    const enSel = leerSel().includes(id);
    return `<section class="fi-frase"><span class="fi-e">Frase lista</span><p>${TB.frase(f)}</p>
        <span class="fi-m">${TB.lineaFuente(f.cifras)} · <span class="pill neu">Sin verificar</span></span></section>
      <div class="fi-acciones"><button type="button" class="btn" data-fi-copiar="${esc(f.id)}">Copiar frase</button>
        <button type="button" class="btn${enSel ? " on" : ""}" data-fi-sel="${esc(id)}">${enSel ? "En mi selección ✓" : "Añadir al informe"}</button></div>`;
  }

  // ── Contenidos ───────────────────────────────────────────────
  function encabezado(eyebrow, titulo) {
    return `<div class="fi-h"><div><span class="fi-e">${esc(eyebrow)}</span><h2>${titulo}</h2></div>
      <button type="button" class="fi-x" data-fi-cerrar aria-label="Cerrar">${icono("cerrar", 22)}</button></div>`;
  }
  function deCifra(id) {
    const c = TB.valorDe(id);
    if (!c) return "";
    const mod = MODULO[id.slice(0, 3)] || "";
    const p = c.valor != null ? TB.partesCifra(c) : null;
    const valor = c.tipo === "pendiente"
      ? `<div class="pend">${icono("fuentes", 20)}<span><b>Pendiente de fuente:</b> ${esc(c.pendiente.dato)} · lo entrega ${esc(c.pendiente.quien)}</span></div>`
      : p ? `<div class="fi-v"><span class="n">${esc(p.num)}</span>${p.unidad ? `<span class="u">${esc(p.unidad)}</span>` : ""}</div>` : "";
    return encabezado(`${mod} · cifra`, esc(c.etiqueta)) + valor + (c.nota ? `<p class="fi-nota">${esc(c.nota)}</p>` : "")
      + historico(id) + frase(id) + (CIFRA_LISTA[id] ? htmlLista(CIFRA_LISTA[id]) : "") + deDondeSale(c);
  }
  function deSerie(id) {
    const s = TB.serie(id);
    if (!s) return "";
    return encabezado(`${MODULO[id.slice(0, 3)] || ""} · gráfico`, esc(s.etiqueta)) + (s.nota ? `<p class="fi-nota">${esc(s.nota)}</p>` : "")
      + (SERIE_LISTA[id] ? htmlLista(SERIE_LISTA[id]) : "") + deDondeSale(s);
  }
  function deLista(clave) {
    const [k, arg] = clave.split(/:(.*)/s);
    if (!LISTAS[k]) return "";
    const L = LISTAS[k](arg);
    const base = { obra: "OBR-08", acuerdo: "ACU-05", linea: "EMP-13", credito: "EMP-09", org: "PRE-07", org30: "PRE-04.organismos", sob: "SOB-08", cmp: "CMP-08" }[L.tipo];
    return encabezado(`${MODULO[base.slice(0, 3)]} · lista`, esc(L.t)) + htmlLista(clave) + deDondeSale(TB.serie(base));
  }
  const fila = (a, b) => (b ? `<dt>${a}</dt><dd>${b}</dd>` : "");
  const dinero = (x) => `<span class="n">${esc(TB.formatoDinero(x, "frase").texto)}</span>`;
  function deItem(clave) {
    const [tipo, id] = clave.split(/:(.*)/s);
    if (tipo === "obra") {
      const f = obras().find((x) => x.id === id); if (!f) return "";
      const d = TB.diasDesdeHoy(f.fin), est = estadoObra(f);
      const estado = est === "detenido" ? `<span class="pill bad">Detenido${f.detenido_desde ? ` desde el ${esc(TB.fechaCorta(f.detenido_desde, true))}` : ""}</span>`
        : est === "pasada" ? `<span class="pill neu">Sin fecha final actualizada · pasó hace ${TB.entero(-d)} días</span>` : `<span class="pill good">Dentro del plazo · faltan ${TB.entero(d)} días</span>`;
      const sigue = sob().some((o) => (o.secop || []).some((x) => x.id === f.id)) ? ` <span class="pill neu">Seguimiento del Secretario</span>` : "";
      return encabezado("Empréstito · obra del crédito", esc(f.nombre)) + `<div class="fi-estado">${estado}${sigue}</div>
        <section class="fi-sec"><h3>El contrato</h3><dl class="fi-dl">
          ${fila("Objeto", esc(f.objeto))}${fila("Secretaría", esc(f.organismo))}${fila("Contratista", esc(f.contratista))}
          ${fila("Valor", dinero(f.valor))}${fila("Con crédito", f.credito > 0 ? dinero(f.credito) : "No")}
          ${fila("Inicio", esc(TB.fechaCorta(f.inicio, true)))}${fila("Fecha final", esc(TB.fechaCorta(f.fin, true)))}
          ${fila("Dónde", (f.territorios || []).length ? esc(f.territorios.join(", ")) : "No lo dice el contrato")}
          ${fila("Estado en SECOP", esc(f.estado_secop))}${fila("ID SECOP", `<span class="n">${esc(f.id)}</span>`)}</dl></section>
        <section class="fi-sec"><h3>Avance e hitos</h3>${P.pendiente("OBR-10")}</section>` + deDondeSale(TB.serie("OBR-08"));
    }
    if (tipo === "acuerdo") {
      const f = S("ACU-05").filas.find((x) => String(x.numero) === id); if (!f) return "";
      return encabezado(`Concejo · proyecto de acuerdo N.º ${f.numero}`, esc(f.resumen || f.nombre)) + `
        <section class="fi-sec"><h3>Trazabilidad en el Concejo</h3>${trazabilidad(f)}</section>
        <section class="fi-sec"><h3>El proyecto</h3><dl class="fi-dl">${fila("Título", esc(f.titulo))}${fila("Tema", `${esc(f.tema)} <span class="pill neu">estimado por el título</span>`)}
          ${fila("Publicado", f.publicado ? esc(TB.fechaCorta(f.publicado, true)) : "—")}
          ${kiosco() ? "" : fila("En el Concejo", `<a href="${esc(f.enlace)}" target="_blank" rel="noopener">Ver la lista del Concejo ›</a>`)}</dl></section>` + deDondeSale(TB.serie("ACU-05"));
    }
    if (tipo === "linea") {
      const f = S("EMP-13").filas.find((x) => x.bp === id); if (!f) return "";
      return encabezado("Empréstito · línea de inversión", esc(f.nombre)) + `<div class="fi-v"><span class="n">${esc(TB.porcentaje(f.pct_pagado))}</span><span class="u">pagado</span></div>
        <section class="fi-sec"><dl class="fi-dl">${fila("Nombre oficial", esc(f.oficial))}${fila("Secretaría", esc(f.organismo))}${fila("Proyecto (BP)", `<span class="n">${esc(f.bp)}</span>`)}
          ${fila("Presupuesto 2026", dinero(f.presupuesto))}${fila("Con contrato", `${dinero(f.comprometido)} · ${esc(TB.porcentaje(f.presupuesto ? f.comprometido / f.presupuesto : 0))}`)}
          ${fila("Pagado", dinero(f.pagado))}</dl></section>` + deDondeSale(TB.serie("EMP-13"));
    }
    if (tipo === "sob") {
      const f = sob().find((x) => x.id === id); if (!f) return "";
      const pill = `<span class="pill ${f.etapa === "obra" ? "good" : f.etapa === "sin" ? "bad" : f.etapa === "licitacion" ? "warn" : "neu"}">${esc(ETAPA_SOB[f.etapa] || f.etapa)}</span>`;
      const h = f.hitos;
      const contratos = (f.secop || []).map((x) => `<dt>${esc(x.papel)}</dt><dd>${x.valor ? dinero(x.valor) + " · " : ""}${esc(x.estado || "")}${x.fecha_fin ? ` · hasta el ${esc(TB.fechaCorta(x.fecha_fin, true))}` : x.publicado ? ` · publicado el ${esc(TB.fechaCorta(x.publicado, true))}` : ""}${x.compartido ? ` <span class="pill neu">${esc(x.compartido)}</span>` : ""}<br><span class="n">${esc(x.id)}</span></dd>`).join("");
      return encabezado("Seguimiento de obras · obra", esc(f.nombre)) + `<div class="fi-estado">${pill}${f.por_confirmar ? ` <span class="pill warn">por confirmar</span>` : ""}</div>
        ${f.por_confirmar ? `<p class="q"><b>Por confirmar:</b> ${esc(f.por_confirmar)}.</p>` : ""}${f.nota ? `<p class="q"><b>Nota:</b> ${esc(f.nota)}.</p>` : ""}
        <section class="fi-sec"><dl class="fi-dl">${fila("Detalle", esc(f.detalle || ""))}${fila("Organismo", esc(f.organismo || ""))}
          ${fila("Origen", f.origen === "renovacion" ? "Renovación urbana" : `Empréstito${f.edru ? " · EDRU" : ""}`)}
          ${fila("Asignado del empréstito", f.asignado ? dinero(f.asignado) : "")}
          ${fila("Inicio previsto", f.inicio_previsto ? `${esc(TB.fechaCorta(f.inicio_previsto, true))} · según la matriz` : "")}
          ${fila("Entrega prevista", f.entrega_prevista ? `${esc(TB.fechaCorta(f.entrega_prevista, true))} · según la matriz` : "")}
          ${fila("Hitos", h ? `${TB.entero(h.fin)} de ${TB.entero(h.total)} finalizados${h.siguiente ? ` · sigue: ${esc(h.siguiente)}` : ""}` : "")}
          ${fila("Dónde", f.comuna ? `${esc(f.comuna)}${f.comuna_tipo === "estimada" ? ' <span class="pill neu">ubicación estimada</span>' : ""}` : "Sin ubicación")}</dl></section>
        <section class="fi-sec"><h3>En SECOP</h3>${contratos ? `<dl class="fi-dl">${contratos}</dl>` : `<p class="q">Sin contratos ni procesos en SECOP.</p>`}</section>` + deDondeSale(TB.serie("SOB-08"));
    }
    if (tipo === "cmp") {
      const f = S("CMP-08").filas.find((x) => `${x.origen}-${x.item}` === id); if (!f) return "";
      const est = { "Finalizado": "good", "En proceso": "warn", "Pendiente": "bad" }[f.estado] || "neu";
      const lim = f.limite ? `${esc(TB.fechaCorta(f.limite, true))}${f.vencido ? " · vencida" : ""}` : esc(f.limite_texto || "Por definir");
      return encabezado(f.origen === "alcalde" ? "Compromisos · pedido del Alcalde" : "Compromisos · matriz de seguimiento", esc(f.tema || "Compromiso"))
        + `<div class="fi-estado"><span class="pill ${est}">${esc(f.estado)}</span>${f.avance != null ? ` <span class="pill neu">Avance ${TB.entero(Math.round(f.avance * 100))} %</span>` : ""}</div>
        <section class="fi-sec"><p>${esc(f.desc)}</p><dl class="fi-dl">
          ${fila("Dependencia", esc(f.dependencia))}${fila("Responsable", esc(f.responsable))}${fila("Fecha límite", lim)}
          ${fila(f.origen === "alcalde" ? "Reunión" : "Registrado", (f.fecha_reunion || f.registro) ? esc(TB.fechaCorta(f.fecha_reunion || f.registro, true)) : "")}
          ${fila("Prioridad", esc(f.prioridad || ""))}${fila("Riesgo", esc(f.riesgo || ""))}
          ${fila("Próxima acción", esc(f.proxima || ""))}${fila("Observaciones", esc(f.observaciones || ""))}</dl></section>` + deDondeSale(TB.serie("CMP-08"));
    }
    if (tipo === "org") {
      const f = S("PRE-07").filas.find((x) => x.nombre === id); if (!f) return "";
      const v30 = (S("PRE-04.organismos").filas.find((x) => x.nombre === id) || {}).contratos || 0;
      return encabezado("Prestadores · secretaría", esc(f.corto)) + `<div class="fi-v"><span class="n">${TB.entero(f.contratos)}</span><span class="u">contratos activos</span></div>
        <section class="fi-sec"><dl class="fi-dl">${fila("Nombre", esc(f.nombre))}${fila("Valor de los contratos", dinero(f.valor))}
          ${fila("Terminan en 30 días", `<span class="n">${TB.entero(v30)}</span>`)}</dl>
          <p class="fi-nota">Solo totales por secretaría (Ley 1581): el tablero no muestra personas.</p></section>` + deDondeSale(TB.serie("PRE-07"));
    }
    return "";
  }

  /** Radicado → Comisión → 1.er debate → 2.º debate → Sanción. Se llena cuando llegue la fuente de trámite. */
  const ETAPAS = [["filed", "Radicado"], ["committee", "Comisión"], ["first_debate", "1.er debate"], ["second_debate", "2.º debate"], ["closed", "Sanción"]];
  function trazabilidad(f) {
    const demo = TB.demo() && TB.serie("ACU-09.demo") && TB.serie("ACU-09.demo").filas.find((x) => x.numero === f.numero);
    const hecho = demo ? Object.fromEntries(demo.eventos.map((e) => [e.stage, e.date])) : {};
    if (!demo && f.fase) {
      // Fase reportada, sin fechas: se marca hasta dónde llegó. «En sesiones» no dice el debate: queda en comisión.
      const hasta = { por_abrir: 0, en_sesiones: 1, primer_debate: 2, segundo_debate: 3, acuerdo: 4 }[f.fase];
      const pasos = ETAPAS.map(([, t], i) => `<li class="${i <= hasta ? "si" : ""}"><span class="fi-punto"></span><b>${i === 4 ? "Acuerdo" : t}</b><small>${i === 4 && f.acuerdo ? `<span class="n">N.º ${esc(f.acuerdo)}</span>` : i === hasta ? "aquí va" : ""}</small></li>`).join("");
      return `<ol class="fi-traza">${pasos}</ol><p class="fi-nota">${esc(f.fase_t)}${f.comision ? ` · Comisión de ${esc(f.comision)}` : ""}. Según el reporte de la persona de proyectos de acuerdo.</p>${P.pendiente("ACU-09.fechas")}`;
    }
    const pasos = ETAPAS.map(([k, t]) => `<li class="${hecho[k] ? "si" : ""}"><span class="fi-punto"></span><b>${t}</b><small>${hecho[k] ? `<span class="n">${esc(TB.fechaCorta(hecho[k], true))}</span>` : "—"}</small></li>`).join("");
    return `<ol class="fi-traza${demo ? " demo" : ""}">${pasos}</ol>${demo ? P.eg("Ejemplo · lo entrega la persona de acuerdos") : P.pendiente("ACU-09.fechas")}`;
  }

  // ── Panel ────────────────────────────────────────────────────
  let pila = [];
  function contenedor() {
    let el = document.getElementById("ficha");
    const padre = document.getElementById("k-lienzo") || document.body;
    if (!el || el.parentElement !== padre) {
      if (el) el.remove();
      el = document.createElement("div");
      el.id = "ficha";
      el.className = "fi-capa";
      el.hidden = true;
      el.innerHTML = `<div class="fi-fondo" data-fi-cerrar></div><aside class="fi-panel" role="dialog" aria-modal="true" aria-label="Ficha"><div class="fi-cont"></div></aside>`;
      padre.appendChild(el);
    }
    return el;
  }
  function pintar() {
    const el = contenedor(), [modo, clave] = pila[pila.length - 1];
    const html = { cifra: deCifra, serie: deSerie, lista: deLista, item: deItem }[modo](clave);
    if (!html) { pila.pop(); if (!pila.length) cerrar(); return; }
    const volver = pila.length > 1 ? `<button type="button" class="fi-volver" data-fi-volver>‹ Volver</button>` : "";
    el.querySelector(".fi-cont").innerHTML = volver + html;
    el.querySelector(".fi-panel").scrollTop = 0;
    el.hidden = false;
    document.body.classList.add("con-ficha");
  }
  // Accesibilidad: al abrir, el foco pasa al panel; al cerrar, vuelve a la cifra que la abrió.
  let origen = null;
  function abrir(modo, clave, { nueva = true } = {}) {
    if (nueva) { pila = []; origen = document.activeElement; }
    pila.push([modo, clave]); pintar();
    const panel = document.querySelector("#ficha .fi-panel");
    if (panel) { panel.tabIndex = -1; panel.focus({ preventScroll: true }); }
  }
  function cerrar() {
    const abierta = pila.length > 0;
    pila = []; const el = document.getElementById("ficha"); if (el) el.hidden = true; document.body.classList.remove("con-ficha");
    if (abierta && origen && origen.isConnected && origen.focus) origen.focus({ preventScroll: true });
    origen = null;
  }

  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-fi-cerrar]")) { cerrar(); return; }
    if (t.closest("[data-fi-volver]")) { pila.pop(); pintar(); return; }
    const cop = t.closest("[data-fi-copiar]");
    if (cop) { const f = TB.T.frases.find((x) => x.id === cop.dataset.fiCopiar); copiar(TB.frasePlana(f)).then(() => { cop.textContent = "Copiada ✓"; }); return; }
    if (t.closest(".pr")) return;   // Presentar: las cifras no abren la ficha
    if (t.closest(".mv-t")) return;   // celular: el mosaico entero lleva al módulo (no abre la ficha)
    const sel = t.closest("[data-fi-sel]");
    if (sel) { const l = leerSel(), id = sel.dataset.fiSel, i = l.indexOf(id); if (i >= 0) l.splice(i, 1); else l.push(id); guardarSel(l);
      sel.classList.toggle("on", i < 0); sel.textContent = i < 0 ? "En mi selección ✓" : "Añadir al informe"; return; }
    const dentro = !!t.closest(".fi-panel");
    // Kiosco: el Resumen lleva a cada módulo (data-ir) y las alertas no abren ficha.
    if (!dentro && (t.closest("[data-ir]") || t.closest(".alerts") || t.closest(".k-pie") || t.closest(".k-dlg"))) return;
    const it = t.closest("[data-item]"), li = t.closest("[data-lista]"), ci = t.closest("[data-cifra]"), se = t.closest("[data-serie]");
    if (it && !t.closest("[data-tabla] .chip")) { e.preventDefault(); abrir("item", it.dataset.item, { nueva: !dentro }); }
    else if (li) { e.preventDefault(); abrir("lista", li.dataset.lista, { nueva: !dentro }); }
    else if (ci && !dentro) { e.preventDefault(); abrir("cifra", ci.dataset.cifra); }
    else if (se && !dentro) { e.preventDefault(); abrir("serie", se.dataset.serie); }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { cerrar(); return; }
    // Las cifras, listas y filas que abren la ficha también se abren con Enter o Espacio (llevan role="button")
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("[role=button][data-cifra], [role=button][data-serie], [role=button][data-lista], [role=button][data-item]")) {
      e.preventDefault(); e.target.click();
    }
  });
  /** Deja las cifras, listas y filas con ficha alcanzables con Tab (las que no están dentro de un enlace o botón). */
  function alcanzables(raiz = document) {
    raiz.querySelectorAll("[data-cifra], [data-serie], [data-lista], [data-item]").forEach((el) => {
      if (el.closest("a, button, .k-lienzo, #k-lienzo, .fi-panel, .pr") || el.hasAttribute("tabindex")) return;
      el.tabIndex = 0; el.setAttribute("role", "button");
    });
  }

  function copiar(texto) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(texto).catch(() => copiarViejo(texto));
    return Promise.resolve(copiarViejo(texto));
  }
  function copiarViejo(texto) {
    const a = document.createElement("textarea"); a.value = texto; a.style.position = "fixed"; a.style.opacity = "0";
    document.body.appendChild(a); a.select(); try { document.execCommand("copy"); } catch { /* sin portapapeles */ } a.remove();
  }

  TB.ficha = { abrir, cerrar, LISTAS, alcanzables };
})();
