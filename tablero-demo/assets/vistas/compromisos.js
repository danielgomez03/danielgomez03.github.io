/* Compromisos del escritorio y el celular (CMP-*), con los criterios del kiosco (kiosco.js · compromisos()).
   Escritorio: anillo de estados, cajas, «¿Quién los tiene?», «Pedidos del Alcalde» y la tabla completa filtrable.
   Celular: lo mismo apilado; la tabla pasa a tarjetas. Es una vista interna: en modo visitas no se muestra. */
(() => {
  "use strict";
  const TB = window.TB, P = TB.p;
  const { esc, icono } = TB;
  const S = (id) => (TB.serie(id) || { filas: [], tipo: "pendiente" });
  const v = (id) => (TB.valorDe(id) || {}).valor;

  const CMP_EST = [["finalizado", "Finalizado", "g"], ["en_proceso", "En proceso", "w"], ["pendiente", "Pendiente", "r"], ["sin_reporte", "Sin reporte", "neu"]];
  const CMP_COLOR = { g: "var(--good)", w: "var(--warn-fill)", r: "var(--bad)", neu: "var(--porcargar)" };
  const PILL = { "Pendiente": "bad", "En proceso": "warn", "Finalizado": "good" };
  const estadoDe = (x) => x.estado || "Sin reporte";
  const cmpId = (x) => `cmp:${x.origen}-${x.item}`;

  // Personas: iniciales en un círculo de color fijo por persona (mismos colores que el kiosco)
  const AV_COLORES = ["#1F4E79", "#0F6B4F", "#5B4B8A", "#3E6E99", "#4A5563", "#7A4A2E"];
  const sinTilde = (t) => (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  function avatar(nombre) {
    const pal = (nombre || "").split(/\s+/).filter((w) => w && !/^(de|del|la|las|los|y)$/i.test(w));
    const ini = pal.slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("") || "?";
    let h = 0; for (const c of sinTilde(nombre)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return `<span class="dcm-av" style="--c:${AV_COLORES[h % AV_COLORES.length]}" aria-hidden="true">${esc(ini)}</span>`;
  }
  function personas(x) {
    const ps = (x.personas || []).filter(Boolean);
    if (!ps.length) {
      const t = x.responsable && x.responsable !== "Por asignar" ? x.responsable : "Responsable por asignar";
      return `<span class="dcm-pc mute"><span class="dcm-av" aria-hidden="true">?</span>${esc(t)}</span>`;
    }
    return ps.map((n) => `<span class="dcm-pc">${avatar(n)}${esc(n)}</span>`).join("");
  }
  /** Fecha límite y días de retraso (o los que faltan) contra la fecha del día. */
  function fecha(x) {
    if (!x.limite) return `<span class="dcm-d mute"><b>Sin fecha</b><small>${/permanente/i.test(x.limite_texto || "") ? "seguimiento permanente" : "por definir"}</small></span>`;
    const d = TB.diasDesdeHoy(x.limite), dias = (n) => `${P.dato("CMP-08", TB.entero(n), "derivada")} ${n === 1 ? "día" : "días"}`;
    if (x.estado === "Finalizado") return `<span class="dcm-d"><b>${esc(TB.fechaCorta(x.limite, true))}</b><small>finalizado</small></span>`;
    if (d < 0) return `<span class="dcm-d bad"><b>+${dias(-d)}</b><small>vencido el ${esc(TB.fechaCorta(x.limite, true))}</small></span>`;
    if (d === 0) return `<span class="dcm-d warn"><b>Vence hoy</b><small>${esc(TB.fechaCorta(x.limite, true))}</small></span>`;
    return `<span class="dcm-d"><b>faltan ${dias(d)}</b><small>hasta el ${esc(TB.fechaCorta(x.limite, true))}</small></span>`;
  }
  const estado = (x) => `<span class="pill ${PILL[x.estado] || "neu"}">${esc(estadoDe(x))}</span>`;
  const avance = (x) => (x.avance != null
    ? `<span class="dcm-av-n">${P.dato("CMP-08", `${TB.entero(Math.round(x.avance * 100))} %`, "real")}</span><span class="bar"><i class="${x.avance >= 1 ? "g" : ""}" style="width:${P.pct(x.avance)}"></i></span>`
    : `<span class="m">Sin dato</span>`);
  const etiqueta = (x) => {
    const dep = x.dep_principal || x.dependencia || "";
    const tema = x.tema && sinTilde(x.tema) !== sinTilde(dep) ? x.tema : "";
    return [x.origen === "alcalde" ? `<span class="dcm-tag-a">Pedido del Alcalde</span>` : "", x.riesgo === "Alto" && x.estado !== "Finalizado" ? `<span class="dcm-tag-r">Riesgo alto</span>` : "",
      tema ? `<span class="dcm-tag-t">${esc(tema)}</span>` : ""].filter(Boolean).join("");
  };
  const dependencia = (x) => { const d = x.dep_principal || x.dependencia || ""; return d && !/^por asignar$/i.test(d) ? esc(d) : `<span class="m">Por asignar</span>`; };
  /** Orden de «Lo más urgente» (kiosco): riesgo alto, luego vencidos, luego por fecha límite; los finalizados al final. */
  const ordenados = () => [...S("CMP-08").filas].sort((a, b) => (a.estado === "Finalizado") - (b.estado === "Finalizado")
    || (a.riesgo !== "Alto") - (b.riesgo !== "Alto") || (!a.vencido) - (!b.vencido) || (a.limite || "9999").localeCompare(b.limite || "9999"));

  function comoVan() {
    const total = v("CMP-01") || 1;
    return P.card({ icono: "check", titulo: "¿Cómo van?", fuente: TB.lineaFuente(["CMP-01"]),
      cuerpo: `<div class="dcm-dona">${P.anillo({ segs: CMP_EST.map(([k, , c]) => ({ frac: (v(`CMP-02.${k}`) || 0) / total, color: CMP_COLOR[c] })), tam: 170, grosor: 24, pista: "var(--track)",
          centro: P.num("CMP-01", "indicador", { grande: true }), subtexto: "compromisos", label: "Compromisos según su estado" })}
        <ul class="dcm-ley">${CMP_EST.map(([k, t, c]) => `<li><i class="cuadro ${c === "w" ? "w" : c}"></i><span>${t}</span>${P.num(`CMP-02.${k}`)}</li>`).join("")}</ul></div>
        <p class="q">${P.num("CMP-01.matriz")} de la matriz · ${P.num("CMP-01.alcalde")} pedidos del Alcalde</p>
        <div class="dcm-cajas">
          <div class="dcm-caja w" data-lista="cmp-alto" role="button" tabindex="0">${P.num("CMP-03")}<span>abiertos con riesgo alto</span></div>
          <div class="dcm-caja r" data-lista="cmp-vencidos" role="button" tabindex="0">${P.num("CMP-04")}<span>con la fecha límite vencida</span></div>
          <div class="dcm-caja" data-lista="cmp-sin-fecha" role="button" tabindex="0">${P.num("CMP-05")}<span>sin fecha definida</span></div>
          <div class="dcm-caja" data-lista="cmp-sin-reporte" role="button" tabindex="0">${P.num("CMP-06")}<span>sin estado reportado</span></div></div>` });
  }
  function quien() {
    const per = S("CMP-12").filas, maxp = Math.max(...per.map((d) => d.compromisos), 1), sinP = v("CMP-12.sin_persona") || 0;
    const fila = (d, i) => `<div class="dcm-per" data-lista="cmp-persona:${esc(d.nombre)}" role="button" tabindex="0">${avatar(d.nombre)}
        <span class="dcm-per-b"><span class="dcm-per-n">${esc(d.nombre)}</span><span class="bar"><i class="${i === 0 ? "" : "d2"}" style="width:${P.pct(Math.max(d.compromisos / maxp, 0.02))}"></i></span></span>
        <span class="dcm-per-c">${P.dato("CMP-12", TB.entero(d.compromisos), "derivada")}</span></div>`;
    const TOP = 7, top = per.slice(0, TOP), resto = per.slice(TOP);
    return P.card({ icono: "persona", titulo: "¿Quién los tiene?", fuente: TB.lineaFuente(["CMP-12"]),
      q: "Compromisos abiertos por persona; uno con varias personas cuenta para cada una. Toque una persona para ver los suyos.",
      cuerpo: `<div class="dcm-pers">${top.map(fila).join("")}</div>
        ${resto.length ? `<details class="dcm-mas"><summary>Ver ${TB.entero(resto.length)} ${resto.length === 1 ? "persona" : "personas"} más</summary><div class="dcm-pers">${resto.map((d, i) => fila(d, i + TOP)).join("")}</div></details>` : ""}
        ${sinP > 0 ? `<p class="dcm-sinp" data-lista="cmp-sin-persona" role="button" tabindex="0"><span>${P.num("CMP-12.sin_persona")} abiertos sin persona responsable ›</span></p>` : ""}` });
  }
  function alcalde() {
    const fs = S("CMP-08").filas, alc = fs.filter((x) => x.origen === "alcalde"), nAlc = v("CMP-01.alcalde") || 1;
    const abiertos = alc.filter((x) => x.estado !== "Finalizado").sort((a, b) => (b.fecha_reunion || "").localeCompare(a.fecha_reunion || "") || b.item - a.item).slice(0, 3);
    return P.card({ icono: "bandera", titulo: "Pedidos del Alcalde", fuente: TB.lineaFuente(["CMP-09.abiertos"]),
      q: `${P.num("CMP-01.alcalde")} de gabinete a cargo de Gobierno · ${P.num("CMP-09.abiertos")} abiertos`,
      cuerpo: `<div class="dcm-alc">${P.anillo({ segs: CMP_EST.map(([k, , c]) => ({ frac: (v(`CMP-09.${k}`) || 0) / nAlc, color: CMP_COLOR[c] })), tam: 120, grosor: 26, pista: "var(--track)",
          centro: P.num("CMP-01.alcalde", "indicador", { grande: true }), subtexto: "pedidos", label: "Pedidos del Alcalde según su estado" })}
        <ul class="dcm-ley">${CMP_EST.map(([k, t, c]) => `<li><i class="cuadro ${c}"></i><span>${t}</span>${P.num(`CMP-09.${k}`)}</li>`).join("")}</ul></div>
        ${v("CMP-09.sin_reporte") > 0 ? `<p class="dcm-sinest" data-lista="cmp-alcalde-sin-reporte" role="button" tabindex="0">${icono("alerta", 18)}<span><b>${P.num("CMP-09.sin_reporte")} de ${P.num("CMP-01.alcalde")}</b> sin estado reportado</span></p>` : ""}
        <div class="dcm-rec">${abiertos.map((x) => `<div class="dcm-ri" data-item="${esc(cmpId(x))}" role="button" tabindex="0"><span><b>${esc(x.tema || "Sin tema")}</b><small>${x.fecha_reunion ? `Reunión del ${esc(TB.fechaCorta(x.fecha_reunion, true))}` : "Fecha de reunión sin dato"}</small></span>${estado(x)}</div>`).join("")}</div>
        <button type="button" class="btn dcm-ver-alc" data-cmp-origen-ir="alcalde">Ver los ${TB.entero(alc.length)} en la tabla</button>` });
  }

  // ── Tabla completa con filtros por estado y por origen ──
  const F_ESTADO = [["", "Todos"], ["Pendiente", "Pendiente"], ["En proceso", "En proceso"], ["Sin reporte", "Sin reporte"], ["Finalizado", "Finalizado"]];
  const F_ORIGEN = [["", "Todos"], ["matriz", "Matriz"], ["alcalde", "Pedidos del Alcalde"]];
  const txt = (x) => esc(sinTilde(`${x.tema || ""} ${x.desc || ""} ${(x.personas || []).join(" ")} ${x.responsable || ""} ${x.dependencia || ""} ${x.proxima || ""}`));
  function tabla() {
    const fs = ordenados();
    const filas = fs.map((x) => `<tr class="click" data-item="${esc(cmpId(x))}" data-est="${esc(estadoDe(x))}" data-org="${esc(x.origen)}" data-txt="${txt(x)}">
        <td><span class="dcm-tags">${etiqueta(x)}</span><span class="t">${esc(x.desc || x.tema || "")}</span>${x.proxima ? `<span class="m"><b>Próxima acción:</b> ${esc(x.proxima)}</span>` : ""}</td>
        <td><span class="dcm-pcs">${personas(x)}</span></td><td>${dependencia(x)}</td><td>${fecha(x)}</td><td>${estado(x)}</td><td class="dcm-avc">${avance(x)}</td></tr>`).join("");
    const tarjetas = fs.map((x) => `<div class="dcm-t ${PILL[x.estado] || "neu"}" data-item="${esc(cmpId(x))}" role="button" tabindex="0" data-est="${esc(estadoDe(x))}" data-org="${esc(x.origen)}" data-txt="${txt(x)}">
        <span class="dcm-tags">${etiqueta(x)}</span><b class="dcm-t-d">${esc(x.desc || x.tema || "")}</b>
        <span class="dcm-pcs">${personas(x)}</span><span class="m">${dependencia(x)}</span>
        <div class="dcm-t-p">${fecha(x)}<span class="dcm-t-e">${estado(x)}${x.avance != null ? ` <span class="dcm-av-n">${P.dato("CMP-08", `${TB.entero(Math.round(x.avance * 100))} %`, "real")}</span>` : ""}</span></div></div>`).join("");
    const grupo = (nombre, l, clave) => `<div class="chips" role="group" aria-label="${esc(nombre)}"><span class="dcm-fl">${esc(nombre)}</span>${l.map(([k, t], i) =>
      `<button type="button" class="chip${i ? "" : " on"}" aria-pressed="${!i}" data-cmp-${clave}="${esc(k)}">${esc(t)}</button>`).join("")}</div>`;
    return `<section class="card dcm-tabla" data-cmp-tabla aria-labelledby="dcm-tabla-h">
      <div class="card-h"><h2 class="h-ico" id="dcm-tabla-h">${P.ico("alerta", "", 18, true)}Todos los compromisos, lo más urgente primero</h2><span class="src">${TB.lineaFuente(["CMP-08"])}</span></div>
      <p class="q">Riesgo alto primero, luego los vencidos y luego por fecha límite; los finalizados al final. Toque uno para ver el detalle.</p>
      <div class="tools"><label class="search">${icono("buscar", 18)}<span class="sr">Buscar</span><input type="search" placeholder="Buscar tema, persona o dependencia…" aria-label="Buscar en los compromisos" data-cmp-buscar></label></div>
      <div class="dcm-filtros">${grupo("Estado", F_ESTADO, "est")}${grupo("Origen", F_ORIGEN, "org")}</div>
      <div class="tblbox solo-escritorio"><table class="tbl dcm-tbl"><thead><tr><th>Compromiso</th><th>Responsables</th><th>Dependencia</th><th>Fecha límite</th><th>Estado</th><th class="num">Avance</th></tr></thead>
        <tbody>${filas}</tbody></table></div>
      <div class="dcm-ts solo-movil">${tarjetas}</div>
      <button type="button" class="btn" data-cmp-mas>Ver los ${TB.entero(fs.length)} compromisos</button>
      <p class="src" data-cmp-cuenta>Se ven ${TB.entero(fs.length)} de ${TB.entero(fs.length)}</p>
      <p class="q" data-cmp-vacio hidden>Ninguno con estos filtros.</p></section>`;
  }
  const CORTA = 15;
  function filtrar(caja) {
    const est = (caja.querySelector("[data-cmp-est].on") || {}).dataset?.cmpEst || "";
    const org = (caja.querySelector("[data-cmp-org].on") || {}).dataset?.cmpOrg || "";
    const q = sinTilde(caja.querySelector("[data-cmp-buscar]").value || "");
    // Sin filtros se ven los primeros CORTA (los más urgentes) hasta tocar «Ver los …»; con filtros, todos los que coinciden
    const todos = Boolean(caja.dataset.abierta || est || org || q);
    let n = 0, tot = 0;
    const pasa = (el) => (!est || el.dataset.est === est) && (!org || el.dataset.org === org) && (!q || el.dataset.txt.includes(q));
    caja.querySelectorAll("tbody tr[data-est]").forEach((el) => { const ver = pasa(el) && (todos || n < CORTA); el.hidden = !ver; n += ver; tot++; });
    let m = 0;
    caja.querySelectorAll(".dcm-t[data-est]").forEach((el) => { const ver = pasa(el) && (todos || m < CORTA); el.hidden = !ver; m += ver; });
    caja.querySelector("[data-cmp-mas]").hidden = todos || tot <= CORTA;
    caja.querySelector("[data-cmp-cuenta]").textContent = `Se ven ${TB.entero(n)} de ${TB.entero(tot)}`;
    caja.querySelector("[data-cmp-vacio]").hidden = n > 0;
  }
  function elegir(b, attr) {
    const caja = b.closest("[data-cmp-tabla]");
    caja.querySelectorAll(`[${attr}]`).forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
    filtrar(caja);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cmp-est], [data-cmp-org]");
    if (b) { elegir(b, b.hasAttribute("data-cmp-est") ? "data-cmp-est" : "data-cmp-org"); return; }
    const mas = e.target.closest("[data-cmp-mas]");
    if (mas) { const caja = mas.closest("[data-cmp-tabla]"); caja.dataset.abierta = "1"; filtrar(caja); return; }
    const ir = e.target.closest("[data-cmp-origen-ir]");
    if (ir) {
      const caja = document.querySelector("[data-cmp-tabla]"), dest = caja && caja.querySelector(`[data-cmp-org="${ir.dataset.cmpOrigenIr}"]`);
      if (dest) { elegir(dest, "data-cmp-org"); caja.scrollIntoView({ behavior: "smooth", block: "start" }); }
    }
  });
  document.addEventListener("input", (e) => { if (e.target.matches("[data-cmp-buscar]")) filtrar(e.target.closest("[data-cmp-tabla]")); });

  function aviso() {
    const f = TB.frescura("matriz");
    return f.corte && f.dias > 30 ? `<p class="dsob-aviso">${icono("reloj", 18)}Matriz sin actualizar desde el ${esc(TB.fechaCorta(f.corte))} · hace ${TB.entero(f.dias)} días</p>` : "";
  }
  function vista({ encabezado }) {
    if (!S("CMP-08").filas.length || v("CMP-01") == null) return encabezado + P.card({ icono: "check", titulo: "Compromisos", cuerpo: P.pendiente("CMP-01") || `<div class="pend"><span><b>Pendiente de fuente</b></span></div>` });
    return encabezado + `<div class="visitas-msj">${icono("prestadores", 20)}Compromisos es una vista interna: no se muestra en modo visitas.</div>
      <div class="dsob sensible">${aviso()}
        <section class="dcm-g">${comoVan()}${quien()}${alcalde()}</section>
        ${P.alertas("kiosco-compromisos", { soloConDatos: true })}
        ${tabla()}
        <div class="card say-card">${P.say("compromisos")}</div></div>`;
  }
  TB.vistas = TB.vistas || {};
  TB.vistas.compromisos = vista;
  TB.vistas.compromisos.despues = () => { const c = document.querySelector("[data-cmp-tabla]"); if (c) filtrar(c); };
})();
