/* Resumen del escritorio (docs/ux/mockups-v2/Inicio.dc.html con AJUSTES §2–§4).
   4 tarjetas con gráfico y «Qué decir», Próximas fechas de las obras, Lo que viene en 14 días y alertas. */
(() => {
  "use strict";
  const TB = window.TB, P = TB.p;
  const { esc } = TB;
  const S = (id) => (TB.serie(id) || { filas: [], tipo: "pendiente" });
  const v = (id) => (TB.valorDe(id) || {}).valor;

  function tarjeta(clave, icono, titulo, pregunta, cuerpo, fuentes) {
    return `<article class="mod" aria-labelledby="t-${clave}">
      <div class="mod-h">${P.ico(icono)}<div><h3 id="t-${clave}"><a href="#${clave}">${esc(titulo)}</a></h3><p class="q">${esc(pregunta)}</p></div>
        <span class="mod-st">${P.estado(clave)}</span></div>
      <div class="mod-c">${cuerpo}</div>
      <div class="mod-f"><span class="src">${TB.lineaFuente(fuentes)}</span><a class="go" href="#${clave}">Ver ${esc(titulo.toLowerCase())} ›</a></div>
    </article>`;
  }

  // ── Empréstito ───────────────────────────────────────────────
  function emprestito() {
    const lineas = S("EMP-13");
    const top = lineas.filas.slice(0, 3);
    const leg = (clase, texto, id) => `<span class="lg-i"><i class="${clase}"></i><span>${texto} ${P.num(id)}</span></span>`;
    const cuerpo = `<div class="emp-ring">${P.anillo({ frac: v("EMP-02.pct"), tam: 110, centro: P.num("EMP-02.pct", "indicador", { grande: true }), subtexto: "firmado",
          label: `${TB.textoCifra(TB.cifra("EMP-02.pct"))} del crédito ya firmado` })}
        <div class="emp-leg">${leg("d1", "Firmado", "EMP-02")}${leg("d4", "Falta firmar", "EMP-02.falta")}
          <span class="lg-de">de ${P.num("EMP-01")} aprobados</span></div></div>
      <div class="blk">${P.sub(`Cómo se ejecuta el dinero de 2026 (${P.num("EMP-05")})`)}
        ${P.hb("Con contrato", v("EMP-07.comprometido_pct"), P.num("EMP-07.comprometido_pct"), "")}
        ${P.hb("Trabajo recibido", v("EMP-07.obligado_pct"), P.num("EMP-07.obligado_pct"), "d2")}
        ${P.hb("<b>Ya pagado</b>", v("EMP-07.pagado_pct"), `<b>${P.num("EMP-07.pagado_pct")}</b>`, "d3")}
        <span class="nota">incluye ${P.num("EMP-05.reservas", "frase")} de reservas de 2025</span></div>
      <div class="blk">${P.sub("Dónde está el dinero del crédito", `<span class="sub-r">% pagado</span>`)}
        ${top.map((l) => P.hb(`<span class="hb-2"><span>${esc(l.nombre)}</span><small>${P.dineroDato("EMP-13", l.presupuesto, lineas.tipo)}</small></span>`,
            l.pct_pagado, P.dato("EMP-13", esc(TB.porcentaje(l.pct_pagado)), lineas.tipo), "", { ancho: 250 })).join("")}</div>
      ${P.say("emprestito")}`;
    return tarjeta("emprestito", "emprestito", "Empréstito", "¿Cómo se está usando el crédito?", cuerpo, ["EMP-02", "EMP-05", "EMP-01"]);
  }

  // ── Proyectos: las obras que sigue el Secretario (SOB-*; la vista completa de Proyectos muestra todas las de SECOP) ──
  const ETAPAS_SOB = [["sin", "Sin obra contratada", "r"], ["licitacion", "Licitación", "d1"], ["disenos", "Diseños", "d2"], ["predios", "Predios", "d3"], ["obra", "En obra", "g"]];
  function proyectos() {
    if (v("SOB-01") == null) return tarjeta("proyectos", "proyectos", "Proyectos", "¿En qué van las obras en seguimiento?", P.pendiente("SOB-01"), ["SOB-01"]);
    const total = v("SOB-01") || 1;
    const caja = (id, texto, cls, ic) => `<div class="stat ${cls}"><span class="stat-n">${TB.icono(ic, 18)}${P.num(id)}</span><span class="stat-l">${esc(texto)}</span></div>`;
    const cuerpo = `${P.hero("SOB-01", "obras en seguimiento")}
      ${P.apilada(ETAPAS_SOB.map(([k, , c]) => ({ frac: (v(`SOB-03.${k}`) || 0) / total, clase: c })), 16, "Obras según su etapa")}
      <div class="stats">${caja("SOB-03.obra", "en obra", "good", "check")}${caja("SOB-03.en_tramite", "en diseños, predios o licitación", "neu", "reloj")}${caja("SOB-03.sin", "sin obra contratada", "bad", "pausa")}</div>
      <div class="blk">${P.sub("Según su etapa")}
        ${ETAPAS_SOB.map(([k, t, c]) => P.hb(esc(t), (v(`SOB-03.${k}`) || 0) / total, P.num(`SOB-03.${k}`), c, { ancho: 150 })).join("")}</div>
      <p class="pie-c">${P.num("SOB-01.emprestito")} del empréstito · ${P.num("SOB-01.renovacion")} de renovación urbana${TB.cifra("SOB-02") && v("SOB-02") != null ? ` · ${P.num("SOB-02")} asignados` : ""}</p>
      ${P.say("proyectos")}`;
    return tarjeta("proyectos", "proyectos", "Proyectos", "¿En qué van las obras en seguimiento?", cuerpo, ["SOB-01", "SOB-08"]);
  }

  // ── Terremoto (seguimiento temporal) ─────────────────────────
  function temporal() {
    if (!TB.cifra("TEM-01")) return "";
    const ed = v("TEM-02") || 1;
    const caja = (id, texto, cls) => `<div class="stat ${cls}"><span class="stat-n">${P.num(id)}</span><span class="stat-l">${esc(texto)}</span></div>`;
    const cuerpo = `${P.hero("TEM-01", "hogares damnificados")}
      <div class="blk">${P.sub("Edificaciones evaluadas", `<span class="sub-r">${P.num("TEM-02")}</span>`)}
        ${P.apilada([{ frac: v("TEM-02.inspeccionada") / ed, clase: "g" }, { frac: v("TEM-02.restringido") / ed, clase: "neu" }, { frac: v("TEM-02.inseguro") / ed, clase: "r" }], 16, "Edificaciones por resultado")}
        <div class="stats">${caja("TEM-02.inspeccionada", "inspeccionadas", "good")}${caja("TEM-02.restringido", "uso restringido", "neu")}${caja("TEM-02.inseguro", "inseguras", "bad")}</div></div>
      <div class="blk">${P.sub("Ayudas")}${P.hb("Económicas cobradas", v("TEM-05.cobrado_pct"), P.num("TEM-05.cobrado"), "g", { ancho: 170 })}
        <span class="nota">de ${P.num("TEM-05")} autorizadas · ${P.num("TEM-04")} kits entregados · ${P.num("TEM-03.hechas")} de ${P.num("TEM-03")} demoliciones hechas</span></div>
      ${P.say("temporal", ["TEM-F2", "TEM-F3", "TEM-F5"])}`;
    return tarjeta("temporal", "temporal", "Terremoto de Cali", "¿Cómo va la recuperación?", cuerpo, ["TEM-01"]);
  }

  // ── Proyectos de acuerdo ─────────────────────────────────────
  function acuerdos() {
    const meses = S("ACU-01.por_mes");
    const max = Math.max(...meses.filas.map((m) => m.proyectos), 1);
    const actual = TB.hoyISO().slice(0, 7);
    const cols = meses.filas.map((m) => `<div class="mc${m.mes === actual ? " hoy" : ""}">
        <span class="mc-n">${P.dato("ACU-01.por_mes", TB.entero(m.proyectos), meses.tipo)}</span>
        <span class="mc-b" style="height:${Math.max(3, (m.proyectos / max) * 96).toFixed(0)}px"></span><span class="mc-l">${esc(m.etiqueta)}</span></div>`).join("");
    const cuerpo = `${P.hero("ACU-01", "proyectos en 2026")}
      <div class="blk">${P.sub("Por mes en 2026", `<span class="sub-r">publicados en el Concejo</span>`)}
        <div class="meses" role="img" aria-label="Proyectos de acuerdo publicados por mes en 2026">${cols}</div></div>
      ${P.say("concejo")}`;
    return tarjeta("acuerdos", "acuerdos", "Proyectos de acuerdo", "¿Qué tenemos en el Concejo?", cuerpo, ["ACU-01"]);
  }

  // ── Lo que viene en 14 días: obras en seguimiento (SOB-08) y compromisos abiertos (CMP-08) ──
  function catorce() {
    const hoy = TB.hoyISO();
    const dias = Array.from({ length: 15 }, (_, i) => { const d = new Date(Date.UTC(+hoy.slice(0, 4), +hoy.slice(5, 7) - 1, +hoy.slice(8, 10) + i)); return d.toISOString().slice(0, 10); });
    // Modo visitas: sin compromisos (pendientes internos)
    const conCmp = !document.body.classList.contains("visitas") && S("CMP-08").filas.length > 0;
    const evs = P.fechasQueVienen({ hasta: dias[14], conCompromisos: conCmp });
    const LETRA = ["D", "L", "M", "X", "J", "V", "S"];
    const marcas = (l, cls) => `${l.slice(0, 3).map(() => `<span class="cd-p${cls}"></span>`).join("")}${l.length > 3 ? `<span class="cd-n">+${l.length - 3}</span>` : ""}`;
    const cols = dias.map((d, i) => { const wd = new Date(d + "T12:00:00Z").getUTCDay(), del = evs.filter((e) => e.d === d);
      const ob = del.filter((e) => e.tipo === "obra"), cm = del.filter((e) => e.tipo === "cmp");
      return `<div class="cd${i === 0 ? " hoy" : ""}${del.length ? " con" : ""}">
        <div class="cd-z" title="${del.length ? esc(`${del.length} ${del.length === 1 ? "fecha" : "fechas"}`) : ""}">${marcas(cm, " cmp")}${marcas(ob, "")}</div>
        <span class="cd-d">${+d.slice(8, 10)}</span><span class="cd-w">${LETRA[wd]}</span></div>`; }).join("");
    const ag = (e) => `<div class="ag" data-item="${esc(e.item)}"><span class="d">${esc(TB.fechaCorta(e.d))}</span><span><span class="t">${esc(e.t)} · ${esc(e.nombre)}</span>
        <span class="m">${e.org ? `${esc(e.org)} · ` : ""}${esc(e.m)}</span></span></div>`;
    let agenda;
    if (evs.length) agenda = evs.slice(0, 5).map(ag).join("") + (evs.length > 5 ? `<p class="q">y ${TB.entero(evs.length - 5)} ${evs.length - 5 === 1 ? "fecha más" : "fechas más"} en estos 14 días</p>` : "");
    else { const prox = P.fechasQueVienen({ conCompromisos: conCmp })[0];
      agenda = `<p class="q">Nada previsto en los próximos 14 días.${prox ? " Lo más cercano:" : ""}</p>${prox ? ag(prox) : ""}`; }
    const fuentes = conCmp ? ["SOB-08", "CMP-08"] : ["SOB-08"];
    return `<div class="card"><div class="card-h"><h3 class="h-ico">${P.ico("calendario", "", 18, true)}Lo que viene en 14 días</h3><span class="src">${TB.lineaFuente(fuentes)}</span></div>
      <div class="cal" role="img" aria-label="Fechas de las obras en seguimiento${conCmp ? " y de los compromisos" : ""} en los próximos 14 días">${cols}</div>
      <div class="legend"><span><i class="pq"></i>fecha de una obra en seguimiento</span>${evs.some((e) => e.tipo === "cmp") ? `<span><i class="pc"></i>fecha límite de un compromiso</span>` : ""}<span><i class="hoy"></i>hoy</span></div>
      <div class="agenda">${agenda}</div></div>`;
  }

  // ── Celular (Movil-Inicio): 4 mosaicos 2×2 con su gráfico y el selector Va bien / En riesgo / Decidir ──
  const MODULO_DE = { emp: "emprestito", sob: "proyectos", cmp: "compromisos", tem: "temporal", acu: "acuerdos" };
  function movil() {
    const hoy = TB.hoyISO(), obras = S("SOB-08").filas;
    // Un cuadro por obra en seguimiento: verde en obra, rojo sin obra contratada, gris en diseños, predios o licitación
    const est = (f) => (f.etapa === "obra" ? "" : f.etapa === "sin" ? "r" : "neu");
    const orden = { "": 0, neu: 1, r: 2 };
    const cuadros = [...obras].sort((a, b) => orden[est(a)] - orden[est(b)]).map((f) => `<span class="${est(f)}"></span>`).join("");
    const meses = S("ACU-01.por_mes"), maxm = Math.max(...meses.filas.map((m) => m.proyectos), 1), actual = hoy.slice(0, 7);
    const t = (clave, cuerpo, extra = "") => `<a class="mv-t" href="#${clave}">${cuerpo}${extra}</a>`;
    const tiles = [
      t("emprestito", `<span class="mv-l">Empréstito</span>
        <div class="mv-ring">${P.anillo({ frac: v("EMP-02.pct"), tam: 112, grosor: 30, centro: P.num("EMP-02.pct", "indicador", { grande: true }), label: "Crédito ya firmado" })}</div>
        <span class="mv-s">firmado · pagado ${P.num("EMP-07.pagado_pct")} del dinero de 2026</span>`),
      t("proyectos", `<span class="mv-l">Proyectos${v("SOB-06") ? ` · <b class="bad">${P.num("SOB-06")} sin obra contratada</b>` : ""}</span>
        <span class="mv-n">${P.num("SOB-01")}</span><div class="mv-waffle" role="img" aria-label="Obras en seguimiento por etapa: verde en obra, gris en diseños, predios o licitación, rojo sin obra contratada">${cuadros}</div>`),
      t("acuerdos", `<span class="mv-l">Concejo</span><span class="mv-n">${P.num("ACU-01")}</span>
        <div class="mv-meses" role="img" aria-label="Proyectos de acuerdo por mes en 2026">${meses.filas.filter((m) => m.mes <= actual).map((m) => `<i class="${m.mes === actual ? "hoy" : ""}" style="height:${Math.max(6, (m.proyectos / maxm) * 100).toFixed(0)}%"></i>`).join("")}</div>
        <span class="mv-s">proyectos de acuerdo en 2026 · ${P.num("ACU-01.ultimos30")} en 30 días</span>`),
      ...(TB.cifra("TEM-01") ? [t("temporal", `<span class="mv-l">Terremoto</span><span class="mv-n">${P.num("TEM-01")}</span>
        <div class="bar lg apilada"><i class="g" style="width:${P.pct(v("TEM-02.inspeccionada") / (v("TEM-02") || 1))}"></i><i class="w" style="width:${P.pct(v("TEM-02.restringido") / (v("TEM-02") || 1))}"></i><i class="r" style="width:${P.pct(v("TEM-02.inseguro") / (v("TEM-02") || 1))}"></i></div>
        <span class="mv-s">hogares damnificados · ${P.num("TEM-02")} edificaciones evaluadas</span>`)] : []),
    ].join("");
    const por = P.alertasDatos("resumen");
    const inicial = por.riesgo.length ? "riesgo" : por.decidir.length ? "decidir" : "bien";
    const sel = P.GRUPOS.map(([g, cls, titulo]) => `<button type="button" class="mv-seg ${cls}${g === inicial ? " on" : ""}" data-mv-grupo="${g}" aria-pressed="${g === inicial}">${esc(titulo)} <b>${TB.entero(por[g].length)}</b></button>`).join("");
    const listas = P.GRUPOS.map(([g]) => `<div class="mv-al" data-mv-lista="${g}"${g === inicial ? "" : " hidden"}>${por[g].length
      ? por[g].map((a) => `<a class="mv-al-i" href="#${MODULO_DE[a.id.split("-")[0]] || "resumen"}"><span><span class="t">${a.t}</span><span class="w">${a.p}</span></span><span class="mv-ch" aria-hidden="true">›</span></a>`).join("")
      : `<p class="mv-vacio">Nada por ahora con los datos disponibles.</p>`}</div>`).join("");
    return `<div class="solo-movil mv">
      <div data-contador="movil"></div>
      <section class="mv-tiles" aria-label="Los cuatro temas">${tiles}</section>
      <section class="mv-alertas" aria-label="Alertas"><div class="mv-segs" role="group" aria-label="Tipo de alerta">${sel}</div>${listas}</section>
      <p class="src">Toque un tema para ver el detalle, o cualquier cifra para ver de dónde sale.</p></div>`;
  }
  // Selector de alertas del celular
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-mv-grupo]");
    if (!b) return;
    const g = b.dataset.mvGrupo, raiz = b.closest(".mv-alertas");
    raiz.querySelectorAll("[data-mv-grupo]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
    raiz.querySelectorAll("[data-mv-lista]").forEach((x) => { x.hidden = x.dataset.mvLista !== g; });
  });

  TB.vistas = TB.vistas || {};
  TB.vistas.resumen = ({ encabezado }) => encabezado + movil() +
    `<div class="solo-escritorio">
    <section class="grid2">${emprestito()}${proyectos()}${acuerdos()}${temporal()}</section>
    <section class="grid2">${P.proximos()}${catorce()}</section>
    ${P.alertas("resumen")}
    <p class="src">Toque cualquier cifra para ver de dónde sale.${TB.demo() ? " «Ejemplo» = diseño listo, el dato llega de la fuente." : ""}</p></div>`;
})();
