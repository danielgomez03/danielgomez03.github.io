/* Empréstito (docs/ux/mockups-v2/Emprestito.dc.html con AJUSTES §2–§4).
   4 indicadores · bancos y créditos firmados · líneas de inversión y obras del crédito (SECOP) · del presupuesto al pago ·
   «Qué decir» · alertas · tablas de líneas de inversión y cartera por financiar. */
(() => {
  "use strict";
  const TB = window.TB, P = TB.p;
  const { esc } = TB;
  const S = (id) => (TB.serie(id) || { filas: [], tipo: "pendiente" });
  const v = (id) => (TB.valorDe(id) || {}).valor;
  const AZULES = ["var(--data)", "var(--data2)", "var(--data3)", "var(--data4)"];
  const CLASES = ["d1", "d2", "d3", "d4"];

  // 1 · El crédito de un vistazo: aprobado · firmado / falta por firmar · pagado este año (como el kiosco)
  function credito() {
    const firm = v("EMP-02.pct") || 0;
    return `<section class="de-cred" aria-label="El crédito">
      <div class="de-apr" data-cifra="EMP-01" data-tipo="real"><span class="de-l">Aprobado por el Concejo</span><span class="de-v">${P.num("EMP-01", "indicador", { grande: true })}</span>
        <span class="de-s">${esc(TB.fuente("acuerdo").nombre)}</span></div>
      <div class="de-barra">
        <div class="de-firm" style="flex:${firm}" data-lista="creditos"><span class="de-l">Ya firmado con ${P.num("EMP-02.bancos")} bancos</span>
          <span class="de-v">${P.num("EMP-02", "indicador", { grande: true })}</span><span class="de-s">${P.num("EMP-02.pct")} de lo aprobado</span></div>
        <div class="de-falta" style="flex:${1 - firm}" data-cifra="EMP-02.falta" data-tipo="derivada"><span class="de-l">Falta por firmar</span>
          <span class="de-v">${P.num("EMP-02.falta", "indicador", { grande: true })}</span><span class="de-s">${P.num("EMP-02.falta_pct")} de lo aprobado</span></div>
      </div>
      <div class="de-pag" data-cifra="EMP-06" data-tipo="real"><span class="de-l">Ya pagado este año</span><span class="de-v">${P.num("EMP-06", "indicador", { grande: true })}</span>
        <span class="de-s">${P.num("EMP-07.pagado_pct")} del dinero de 2026</span></div>
    </section>`;
  }

  function bancos() {
    const s = S("EMP-08");
    const cuerpo = `<div class="de-bancos">${s.filas.map((b, i) => `<div class="de-banco b${i % 4}" style="flex:${b.valor}" data-lista="creditos">
        <span>${esc(b.nombre)}</span>${P.dineroDato("EMP-08", b.valor, s.tipo)}</div>`).join("")}</div>
      <p class="nota">${esc(s.nota || "")}</p>${P.pendiente("EMP-03")}`;
    return P.card({ icono: "emprestito", titulo: "¿Con qué bancos firmamos?", fuente: TB.lineaFuente(["EMP-08"]),
      q: "Del tamaño de lo firmado con cada banco para el Plan de Desarrollo (sin el crédito para pagar deuda anterior)", cuerpo });
  }

  function creditos() {
    const s = S("EMP-09");
    const filas = s.filas.map((c) => `<tr><td class="num">${esc(TB.fechaCorta(c.firma, true))}</td><td class="t">${esc(c.banco)}</td>
      <td class="num">${P.dato("EMP-09", esc(TB.formatoDinero(c.valor, "tabla").texto), s.tipo)}</td><td>${c.destino === "refinanciación" ? "Pagar deuda anterior" : "Plan de Desarrollo"}</td></tr>`).join("");
    return P.card({ icono: "calendario", titulo: "Créditos firmados", fuente: `${TB.entero(s.filas.length)} contratos · ${TB.lineaFuente(["EMP-09"])}`,
      cuerpo: `<div class="tblbox"><table class="tbl compacta"><thead><tr><th>Firma</th><th>Banco</th><th class="num">Millones de $</th><th>Para qué</th></tr></thead><tbody>${filas}</tbody></table></div>` });
  }

  function lineas() {
    const s = S("EMP-13"), top = s.filas.slice(0, 8);
    const filas = top.map((l) => `<div class="prog"><span>${esc(l.nombre)}<span class="m">${esc(l.organismo_corto)} · asignado ${P.dineroDato("EMP-13", l.presupuesto, s.tipo)}</span></span>
        <div class="bar lg"><i style="width:${P.pct(Math.max(l.pct_pagado, 0.01))}"></i></div><span class="n">${P.dato("EMP-13", esc(TB.porcentaje(l.pct_pagado)), s.tipo)}</span></div>`).join("");
    return P.card({ icono: "dinero", titulo: "¿En qué se usa? Líneas de inversión del crédito", fuente: TB.lineaFuente(["EMP-13"]),
      q: `La barra llena = lo que ya se pagó de lo asignado a cada línea · ${top.length} de ${TB.entero(v("EMP-13"))} líneas`, cuerpo: `<div>${filas}</div>` });
  }

  // Obras del crédito: contratos de SECOP con recursos del empréstito (OBR-08 con crédito > 0), las 6 con más crédito.
  // Aquí sí van todas las obras del crédito (la regla «solo las obras de la matriz» es de Proyectos). Si una también
  // está en la matriz del Secretario (mismo id de contrato en SOB-08[].secop[]), lleva el rótulo «Seguimiento del Secretario».
  function obrasCredito() {
    const s = S("OBR-08"), avance = TB.cifra("OBR-10");
    const todas = s.filas.filter((f) => f.credito > 0).sort((a, b) => b.credito - a.credito), filas = todas.slice(0, 6);
    const enSob = new Set(((TB.serie("SOB-08") || { filas: [] }).filas).flatMap((o) => (o.secop || []).map((x) => x.id)));
    const demo = TB.demo() && avance && Array.isArray(avance.demo);
    const av = (id) => (demo ? avance.demo.find((x) => x.id === id) : null);
    const fila = (f) => { const a = av(f.id);
      const sigue = enSob.has(f.id) ? ` <span class="pill neu pill-sm">Seguimiento del Secretario</span>` : "";
      return `<div class="prog ${a ? "prog4" : "prog3"}" data-item="obra:${esc(f.id)}"><span>${esc(f.nombre)}${sigue}<span class="m">${esc(f.organismo_corto)} · fecha final ${esc(TB.fechaCorta(f.fin))}</span></span>
        <span class="n monto">${P.dineroDato("OBR-08", f.credito, s.tipo)}</span>
        ${a ? `<div class="bar lg"><i style="width:${P.pct(a.physical / 100)}"></i></div><span class="n ej" data-tipo="ejemplo">${TB.entero(a.physical)} %</span>` : `<span class="sin-av">avance: pendiente</span>`}</div>`; };
    return P.card({ icono: "proyectos", titulo: "Obras del crédito", fuente: TB.lineaFuente(["OBR-08"]), extra: demo ? ` ${P.eg("Ejemplo · avance")}` : "",
      q: `${P.num("OBR-03")} proyectos tienen recursos del crédito (${P.num("OBR-02.credito", "frase")}) · los 6 con más crédito`,
      cuerpo: todas.length ? `<div>${filas.map(fila).join("")}</div>${demo ? "" : P.pendiente("OBR-10")}<button type="button" class="go" data-lista="obras-credito">Ver las ${TB.entero(todas.length)} obras del crédito ›</button>`
        : (P.pendiente("OBR-03") || `<div class="pend"><span><b>Pendiente de fuente</b></span></div>`) });
  }

  function ejecucion() {
    const tot = v("EMP-05") || 1;
    const pasos = [["EMP-05", "1. Presupuesto del año", "lo que hay para gastar en 2026", ""], ["EMP-07.cdp", "2. Reservado", "apartado para un gasto (CDP)", ""],
                   ["EMP-07.comprometido", "3. Ya con contrato", "firmado con quien hace la obra", ""], ["EMP-07.obligado", "4. Trabajo recibido", "obra o servicio entregado", "d2"],
                   ["EMP-07.pagado", "<b>5. Ya pagado</b>", "dinero que ya se giró", "g"]];
    const filas = pasos.map(([id, t, q, c]) => `<div class="de-paso"><span class="de-paso-t">${t}<small>${esc(q)}</small></span>
        <div class="bar lg"><i class="${c}" style="width:${P.pct(Math.max(v(id) / tot, 0.008))}"></i></div><span class="de-paso-n">${P.num(id)}</span></div>`).join("");
    const curva = S("EMP-10");
    const unidades = [...new Set(curva.filas.map((p) => TB.formatoDinero(p.pagado).unidad))], una = unidades.length === 1 ? unidades[0] : "";
    const tl = curva.filas.map((p) => `<div class="de-tl-p"><i></i><span class="de-tl-m">${esc(TB.MESES_L[+p.periodo.slice(5, 7) - 1])} <small>${p.fuente === "cuipoPub" ? "Contraloría" : "Planeación"}</small></span>
        ${P.dineroDato("EMP-10", p.pagado, curva.tipo)}</div>`).join("");
    return P.card({ icono: "tendencia", titulo: "¿Cómo se ejecuta el dinero de 2026?", fuente: TB.lineaFuente(["EMP-05"]),
      q: `Cada paso es una parte del anterior · el presupuesto incluye ${P.num("EMP-05.reservas", "frase")} de reservas de 2025`,
      cuerpo: `<div class="de-pasos">${filas}</div>
        <div class="blk">${P.sub(`Pagado, sumando cada corte${una ? ` <span class="sub-r">· en ${esc(una)}</span>` : ""}`)}<div class="de-tl${una ? " sin-u" : ""}">${tl}</div></div>
        ${P.pendiente("EMP-11")}` });
  }

  // 4 · ¿En qué se invierte el crédito? Secretarías del tamaño de su presupuesto; al tocar una, sus proyectos y a quién benefician
  let orgSel = null;
  function proyectosDe(org) {
    const lin = S("EMP-13").filas.filter((l) => l.organismo === org).sort((a, b) => b.presupuesto - a.presupuesto);
    const o = S("EMP-07.organismos").filas.find((x) => x.nombre === org) || {};
    return `<div class="de-inv-h"><span class="kx-chip">${esc(o.corto || org)}</span><span class="de-inv-r">${TB.entero(lin.length)} ${lin.length === 1 ? "proyecto" : "proyectos"} · ${P.dineroDato("EMP-07.organismos", o.presupuesto || 0, "real")}</span></div>
      ${lin.map((l) => { const fp = l.presupuesto ? l.pagado / l.presupuesto : 0, fc = l.presupuesto ? (l.comprometido - l.pagado) / l.presupuesto : 0;
        return `<article class="de-proy" data-item="linea:${esc(l.bp)}">
          <h3>${esc(l.oficial || l.nombre)}</h3>
          ${l.beneficia ? `<p class="de-ben">${TB.icono("prestadores", 20)}<span><b>${esc(l.beneficia)}</b><small>a quién beneficia · estimado por el nombre del proyecto</small></span></p>` : ""}
          <div class="de-proy-g"><span class="de-proy-v">${P.dineroDato("EMP-13", l.presupuesto, "real")}<small>para este proyecto en 2026</small></span>
            <div class="de-mini"><div class="kx-barra"><i class="g" style="width:${P.pct(fp)}"></i><i class="d" style="width:${P.pct(Math.max(fc, 0))}"></i></div>
              <span>${P.dato("EMP-13", esc(TB.porcentaje(fp)), "derivada")} pagado · ${P.dato("EMP-13", esc(TB.porcentaje(l.presupuesto ? l.comprometido / l.presupuesto : 0)), "derivada")} con contrato</span></div></div>
        </article>`; }).join("")}`;
  }
  function inversion() {
    const orgs = S("EMP-07.organismos").filas;
    orgSel = orgSel || (orgs[0] || {}).nombre;
    return `<section class="card de-inv" aria-labelledby="de-inv-t">
      <div class="card-h"><h2 class="h-ico" id="de-inv-t">${P.ico("emprestito", "", 18, true)}¿En qué se invierte el crédito?</h2><span class="src">${TB.lineaFuente(["EMP-13"])}</span></div>
      <p class="q">Las ${TB.entero(orgs.length)} secretarías con recursos del crédito, del tamaño de su presupuesto 2026. Toque una para ver sus proyectos y a quién benefician.</p>
      <div class="de-inv-g"><div class="de-tree" role="img" aria-label="Secretarías del tamaño de su presupuesto del crédito"></div>
        <div class="de-inv-p" aria-live="polite">${proyectosDe(orgSel)}</div></div>
      <div class="de-orgs" role="group" aria-label="Elegir secretaría">${orgs.map((o) => `<button type="button" class="chip${o.nombre === orgSel ? " on" : ""}" data-de-org="${esc(o.nombre)}" aria-pressed="${o.nombre === orgSel}">${esc(o.corto)}</button>`).join("")}</div>
    </section>`;
  }
  function montarInversion() {
    const el = document.querySelector(".de-tree"), caja = document.querySelector(".de-inv-p");
    if (!el || !caja) return;
    const orgs = S("EMP-07.organismos").filas, tot = orgs.reduce((a, o) => a + o.presupuesto, 0);
    const COL = ["#1F4E79", "#2A5A87", "#356794", "#4373A0", "#5380AB", "#6890B7"];
    const datos = () => orgs.map((o, i) => ({ name: o.corto, value: o.presupuesto, org: o.nombre, label: { show: o.presupuesto / tot > 0.03 },
      itemStyle: { color: COL[Math.min(i, COL.length - 1)], borderColor: o.nombre === orgSel ? "#C77D16" : "#FBFAF7", borderWidth: o.nombre === orgSel ? 6 : 2 } }));
    const g = P.grafico(el, { series: [{ type: "treemap", roam: false, nodeClick: false, breadcrumb: { show: false }, width: "100%", height: "100%", top: 0, left: 0,
      itemStyle: { gapWidth: 2, borderRadius: 8 }, data: datos(),
      label: { show: true, overflow: "truncate", fontSize: 15, fontWeight: 700, color: "#fff", lineHeight: 19,
               formatter: (p) => `${p.name}\n{v|${TB.formatoDinero(p.value, "frase").texto}}`, rich: { v: { fontSize: 13.5, fontWeight: 500, color: "#DDE6EF" } } } }] });
    const elegir = (org) => {
      orgSel = org; caja.innerHTML = proyectosDe(org);
      document.querySelectorAll("[data-de-org]").forEach((b) => { const on = b.dataset.deOrg === org; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
      if (g) g.setOption({ series: [{ data: datos() }] });
    };
    if (g) g.on("click", (p) => p.data && elegir(p.data.org));
    document.querySelector(".de-orgs").addEventListener("click", (e) => { const b = e.target.closest("[data-de-org]"); if (b) elegir(b.dataset.deOrg); });
  }

  function tablaLineas() {
    const s = S("EMP-13");
    const orgs = [...new Set(s.filas.map((l) => l.organismo_corto))].slice(0, 5);
    return P.card({ icono: "dinero", titulo: `Las ${TB.entero(s.filas.length)} líneas de inversión del crédito`, fuente: TB.lineaFuente(["EMP-13"]),
      cuerpo: P.tabla({
        filas: s.filas, item: (l) => `linea:${l.bp}`, buscar: (l) => `${l.nombre} ${l.oficial} ${l.organismo} ${l.bp} ${l.beneficia || ""}`,
        chips: [{ t: "Sin pagos", f: (l) => l.pagado === 0 }, ...orgs.map((o) => ({ t: o, f: (l) => l.organismo_corto === o }))],
        columnas: [
          { t: "Línea de inversión", f: (l) => `<span class="t">${esc(l.nombre)}</span><span class="m">${esc(l.bp)}</span>` },
          { t: "Organismo", f: (l) => esc(l.organismo_corto) },
          { t: "A quién beneficia (estimado)", f: (l) => (l.beneficia ? `<span class="m">${esc(l.beneficia)}</span>` : "—") },
          { t: "Presupuesto (millones de $)", num: true, f: (l) => P.dato("EMP-13", esc(TB.formatoDinero(l.presupuesto, "tabla").texto), s.tipo) },
          { t: "Con contrato", num: true, f: (l) => P.dato("EMP-13", esc(TB.porcentaje(l.presupuesto ? l.comprometido / l.presupuesto : 0)), s.tipo) },
          { t: "Pagado", num: true, f: (l) => P.dato("EMP-13", esc(TB.porcentaje(l.pct_pagado)), s.tipo) },
        ] }) });
  }

  function tablaCartera() {
    const s = S("EMP-14"), corte = TB.fuente("matriz").corte;
    const hoy = TB.hoyISO();
    return P.card({ icono: "calendario", titulo: `Cartera por financiar · ${TB.entero(s.filas.length)} proyectos`, fuente: TB.lineaFuente(["EMP-14"]),
      q: `Matriz al ${corte ? esc(TB.fechaCorta(corte)) : "—"} · fechas sin actualizar. ${P.num("INI-05")} con la fecha límite de trámite ya pasada.`,
      cuerpo: P.tabla({
        filas: s.filas, buscar: (p) => `${p.nombre} ${p.organismo} ${p.grupo}`,
        chips: [...new Set(s.filas.map((p) => p.grupo))].map((g) => ({ t: g, f: (p) => p.grupo === g })),
        columnas: [
          { t: "Proyecto", f: (p) => `<span class="t">${esc(p.nombre)}</span><span class="m">${esc(p.organismo)}</span>` },
          { t: "Asignado (millones de $)", num: true, f: (p) => P.dato("EMP-14", esc(TB.formatoDinero(p.asignado, "tabla").texto), s.tipo) },
          { t: "Fecha límite", f: (p) => (p.fecha_limite ? `${esc(TB.fechaCorta(p.fecha_limite, true))}${p.fecha_limite < hoy ? ` <span class="pill neu">pasada</span>` : ""}` : "—") },
          { t: "Viabilidad", f: (p) => `<span class="pill ${p.viabilidad === "Viable" ? "good" : "neu"}">${esc(p.viabilidad)}</span>` },
        ] }) });
  }

  TB.vistas = TB.vistas || {};
  TB.vistas.emprestito = ({ encabezado }) => encabezado +
    credito() +
    `<section class="grid2 de-g2">${ejecucion()}<div class="de-col"><div class="card say-card">${P.say("emprestito", ["EMP-F1", "EMP-F5", "EMP-F6", "EMP-F4"])}</div>${bancos()}</div></section>
     ${inversion()}
     ${P.alertas("emprestito")}
     <section class="grid2">${obrasCredito()}${creditos()}</section>
     ${tablaLineas()}
     ${tablaCartera()}`;
  TB.vistas.emprestito.despues = montarInversion;
})();
