/* Piezas visuales comunes (docs/ux/mockups-v2/gen/common.py y parts.py, en JavaScript).
   Reciben IDs del contrato de datos o filas de una serie: nunca cifras escritas a mano. */
(() => {
  "use strict";
  const TB = window.TB;
  const { esc, icono } = TB;
  const pct = (x) => `${Math.max(0, Math.min(100, x * 100)).toFixed(2)}%`;

  /** Cifra del contrato, marcada para la ficha. modo "grande": número en mono + unidad en letra normal. */
  function num(id, modo = "indicador", { grande = false } = {}) {
    const c = TB.valorDe(id);
    if (!c || c.valor == null) return "";
    if (!grande) return TB.cifraHTML(id, c, modo);
    const p = TB.partesCifra(c, modo);
    return TB.marca(id, `<span class="n">${esc(p.num)}</span>${p.unidad ? `<span class="u">${esc(p.unidad)}</span>` : ""}`, c.tipo);
  }
  /** Valor de una fila de serie, marcado con la serie de donde sale (la ficha la abre igual). */
  const dato = (serieId, html, tipo) => `<span class="cifra" data-serie="${esc(serieId)}" data-tipo="${esc(tipo)}"><span class="n">${html}</span></span>`;
  const dinero = (v, modo = "indicador") => esc(TB.formatoDinero(v, modo).texto);
  /** Dinero de una fila de serie: número en mono + unidad en letra normal. */
  const dineroDato = (serieId, v, tipo, modo = "indicador") => { const f = TB.formatoDinero(v, modo);
    return `<span class="cifra" data-serie="${esc(serieId)}" data-tipo="${esc(tipo)}"><span class="n">${esc(f.num)}</span>${f.unidad ? ` <span class="u">${esc(f.unidad)}</span>` : ""}</span>`; };

  const ico = (k, cls = "", size = 22, sm = false) => `<span class="ico${sm ? " sm" : ""}${cls ? " " + cls : ""}">${icono(k, size)}</span>`;
  const sub = (texto, extra = "") => `<div class="sub-t"><span>${texto}</span>${extra}</div>`;
  const eg = (t = "Ejemplo") => `<span class="eg">${esc(t)}</span>`;
  const rotulo = (t) => `<span class="rotulo">${esc(t)}</span>`;

  /** Fila de barra: etiqueta · barra · valor. frac de 0 a 1. */
  const hb = (etiqueta, frac, valor, clase = "", { ancho = 120 } = {}) =>
    `<div class="hb" style="grid-template-columns:${ancho}px minmax(0,1fr) auto"><span class="hb-l">${etiqueta}</span><div class="bar lg"><i class="${clase}" style="width:${pct(frac)}"></i></div><span class="hb-n">${valor}</span></div>`;

  /** Barra apilada: segs = [{ frac, clase }]. */
  const apilada = (segs, alto = 14, label = "") =>
    `<div class="bar apilada" style="height:${alto}px" role="img" aria-label="${esc(label)}">${segs.map((s) => `<i class="${s.clase}" style="width:${pct(s.frac)}"></i>`).join("")}</div>`;
  const leyenda = (items) => `<div class="legend">${items.map((i) => `<span><i class="${i.clase}"></i>${i.texto} ${i.valor}</span>`).join("")}</div>`;

  /** Anillo: frac de 0 a 1, con el centro en mono. */
  function anillo({ frac, segs = null, tam = 110, centro, subtexto = "", label = "", color = "var(--data)", pista = "var(--data4)", grosor = 28 }) {
    let off = 0;
    const arcos = (segs || [{ frac, color }]).map((s) => { const c = `<circle cx="100" cy="100" r="80" fill="none" stroke="${s.color}" stroke-width="${grosor}" pathLength="100" stroke-dasharray="${(s.frac * 100).toFixed(2)} 100" stroke-dashoffset="${(-off * 100).toFixed(2)}" transform="rotate(-90 100 100)"></circle>`; off += s.frac; return c; }).join("");
    return `<div class="ringbox" style="width:${tam}px;height:${tam}px">
      <svg viewBox="0 0 200 200" width="${tam}" height="${tam}" role="img" aria-label="${esc(label)}">
        <circle cx="100" cy="100" r="80" fill="none" stroke="${pista}" stroke-width="${grosor}"></circle>${arcos}
      </svg><div class="c"><span class="v" style="font-size:${Math.max(16, Math.round(tam * 0.2))}px">${centro}</span>${subtexto ? `<span class="s">${subtexto}</span>` : ""}</div></div>`;
  }

  /** Cifra grande centrada con su etiqueta debajo. */
  const hero = (id, etiqueta, tam = 50) =>
    `<div class="hero"><span class="big" style="font-size:${tam}px">${num(id)}</span><span class="hero-l">${esc(etiqueta)}</span></div>`;

  /** «Qué decir»: frases del catálogo (las n primeras del módulo, o la lista de IDs). */
  function say(modulo, n = 4, titulo = "Qué decir") {
    const todas = TB.frasesDe(modulo);
    const fs = Array.isArray(n) ? n.map((id) => todas.find((f) => f.id === id)).filter(Boolean) : todas.slice(0, n);
    if (!fs.length) return "";
    return `<div class="say"><div class="say-h">${icono("cifras", 18)}${titulo}</div><ul>${fs.map((f) => `<li data-frase="${esc(f.id)}"${f.sensible ? ' class="sensible"' : ""}><span>${TB.frase(f)}</span></li>`).join("")}</ul></div>`;
  }

  /** «Pendiente de fuente: <dato> · <quién>» para una cifra de tipo pendiente. */
  function pendiente(id) {
    const c = TB.cifra(id);
    if (!c || !c.pendiente) return "";
    return `<div class="pend">${icono("fuentes", 20)}<span><b>Pendiente de fuente:</b> ${esc(c.pendiente.dato)} · lo entrega ${esc(c.pendiente.quien)}</span></div>`;
  }

  /** Estado de un módulo (palabra + color), según config.estados. */
  function estado(modulo) {
    const reglas = (TB.CFG.estados || {})[modulo] || [];
    const v = (id) => (TB.valorDe(id) || {}).valor;
    for (const r of reglas) {
      if (!r.cuando(v, TB.CFG)) continue;
      const t = TB.plantilla(r.texto, "indicador");
      if (t.ok) return `<span class="pill ${r.clase}">${t.html}</span>`;
    }
    return "";
  }

  /** Franja Va bien · En riesgo · Para decidir, con las reglas de config.alertas para la vista. */
  const GRUPOS = [["bien", "good", "Va bien", "check"], ["riesgo", "warn", "En riesgo", "alerta"], ["decidir", "dec", "Para decidir", "bandera"]];
  /** Alertas que aplican a una vista, por grupo: { bien: [{ id, t, p, m }], riesgo, decidir }. */
  // Prestadores es reservado: solo se ve con PIN, y mientras se está en esa pantalla. Recargar lo vuelve a ocultar.
  let reservadoAbierto = false;
  const reservado = () => reservadoAbierto;
  const abrirReservado = () => { reservadoAbierto = true; };
  const cerrarReservado = () => { reservadoAbierto = false; };
  function alertasDatos(vista, max = 3) {
    const ids = ((TB.CFG.alertasPorVista || {})[vista] || []).filter((id) => reservadoAbierto || !id.startsWith("pre-"));
    const v = (id) => (TB.valorDe(id) || {}).valor;
    const por = { bien: [], riesgo: [], decidir: [] };
    for (const id of ids) {
      const r = TB.CFG.alertas[id];
      if (!r) continue;
      let mostrar = false;
      try { mostrar = r.cuando(v, TB.CFG); } catch { mostrar = false; }
      if (!mostrar || por[r.grupo].length >= max) continue;
      const t = TB.plantilla(r.titulo, "indicador"), p = TB.plantilla(r.porque, "frase");
      if (!t.ok || !p.ok) continue;   // una alerta nunca muestra cifras estimadas, de ejemplo o pendientes
      por[r.grupo].push({ id, t: t.html, p: p.html, m: TB.lineaFuente(TB.idsDe(r.titulo + r.porque)) });
    }
    return por;
  }
  function alertas(vista, { max = 3, soloConDatos = false } = {}) {
    const por = Object.fromEntries(Object.entries(alertasDatos(vista, max)).map(([g, l]) => [g, l.map((a) => `<div class="al-i" data-alerta="${esc(a.id)}"><span class="t">${a.t}</span><span class="w">${a.p}</span>
        <span class="m">${a.m}</span></div>`)]));
    const cols = GRUPOS.filter(([g]) => !soloConDatos || por[g].length).map(([g, cls, titulo, ic]) => `<div class="al ${cls}"><div class="al-h">${icono(ic, 18)}${titulo}</div>
      ${por[g].length ? por[g].join("") : `<div class="al-i vacio"><span class="w">Nada por ahora con los datos disponibles.</span></div>`}</div>`);
    return `<section class="alerts" aria-label="Alertas" style="--cols:${cols.length}">${cols.join("")}</section>`;
  }

  /** Indicador: ícono, etiqueta, cifra grande, barra opcional y contexto. */
  const kpi = ({ icono: ic, cls = "", etiqueta, id, frac = null, barra = "", ctx = "", borde = "" }) =>
    `<div class="kpi${borde ? " " + borde : ""}"><div class="kpi-h">${ico(ic, cls, 20, true)}<span class="lbl">${esc(etiqueta)}</span></div>
      <span class="val">${num(id, "indicador", { grande: true })}</span>
      ${frac != null ? `<div class="bar lg"><i class="${barra}" style="width:${pct(frac)}"></i></div>` : ""}
      ${ctx ? `<span class="ctx">${ctx}</span>` : ""}</div>`;

  /** Tarjeta con encabezado (ícono + título + fuente). */
  const card = ({ icono: ic, cls = "", titulo, fuente = "", extra = "", q = "", cuerpo }) =>
    `<div class="card"><div class="card-h"><h2 class="h-ico">${ico(ic, cls, 18, true)}${titulo}</h2><span class="src">${fuente}${extra}</span></div>
      ${q ? `<p class="q">${q}</p>` : ""}${cuerpo}</div>`;

  /** Tabla con búsqueda y chips de filtro. columnas: [{ t, num, f(fila) }]; chips: [{ t, f(fila) }]. */
  let nTabla = 0;
  function tabla({ columnas, filas, buscar = () => "", chips = [], nota = "", vacio = "Sin filas.", item = null }) {
    const id = `tb${++nTabla}`;
    const fil = filas.map((f) => {
      const ch = chips.map((c, i) => (c.f(f) ? i : -1)).filter((i) => i >= 0).join(" ");
      return `<tr data-txt="${esc(String(buscar(f)).toLowerCase())}" data-ch=" ${ch} "${item ? ` data-item="${esc(item(f))}" class="click"` : ""}>${columnas.map((c) => `<td class="${c.num ? "num" : ""}" data-l="${esc(c.t)}">${c.f(f)}</td>`).join("")}</tr>`;
    }).join("");
    const corta = filas.length > 12;
    return `<div class="tabla${corta ? " corta" : ""}" data-tabla="${id}">
      <div class="tools"><label class="search">${icono("buscar", 18)}<span class="sr">Buscar</span><input type="search" placeholder="Buscar…" aria-label="Buscar en la tabla" data-tabla-buscar></label>
        ${chips.length ? `<div class="chips" role="group" aria-label="Filtros"><button type="button" class="chip on" data-chip="">Todas</button>${chips.map((c, i) => `<button type="button" class="chip" data-chip="${i}">${esc(c.t)}</button>`).join("")}</div>` : ""}
      </div>
      <div class="tblbox"><table class="tbl"><thead><tr>${columnas.map((c) => `<th class="${c.num ? "num" : ""}">${esc(c.t)}</th>`).join("")}</tr></thead><tbody>${fil}</tbody></table></div>
      ${corta ? `<button type="button" class="btn tabla-mas" data-tabla-mas>Ver las ${TB.entero(filas.length)}</button>` : ""}
      <p class="src tabla-pie"><span data-tabla-cuenta>Se ven ${TB.entero(corta ? 10 : filas.length)} de ${TB.entero(filas.length)}</span>${nota ? ` · ${nota}` : ""}</p>
      <p class="q tabla-vacio" hidden>${esc(vacio)}</p></div>`;
  }
  function filtrar(caja) {
    const q = (caja.querySelector("[data-tabla-buscar]").value || "").trim().toLowerCase();
    const on = caja.querySelector(".chip.on");
    const ch = on ? on.dataset.chip : "";
    const filas = [...caja.querySelectorAll("tbody tr")];
    let n = 0;
    filas.forEach((tr) => { const ver = (!q || tr.dataset.txt.includes(q)) && (ch === "" || tr.dataset.ch.includes(` ${ch} `)); tr.hidden = !ver; n += ver; });
    caja.querySelector(".tabla-vacio").hidden = n > 0;
    const filtrada = Boolean(q) || ch !== "";
    const corta = !filtrada && !caja.dataset.abierta && filas.length > 12;
    caja.classList.toggle("corta", corta);
    caja.querySelector("[data-tabla-cuenta]").textContent = `Se ven ${TB.entero(corta ? Math.min(n, 10) : n)} de ${TB.entero(filas.length)}`;
    const mas = caja.querySelector("[data-tabla-mas]");
    if (mas) mas.hidden = filtrada || Boolean(caja.dataset.abierta);
  }
  document.addEventListener("input", (e) => { const c = e.target.closest("[data-tabla]"); if (c && e.target.matches("[data-tabla-buscar]")) filtrar(c); });
  document.addEventListener("click", (e) => {
    const m = e.target.closest("[data-tabla-mas]");
    if (m) { const c = m.closest("[data-tabla]"); c.dataset.abierta = "1"; filtrar(c); return; }
    const b = e.target.closest("[data-chip]"); if (!b) return;
    const c = b.closest("[data-tabla]");
    c.querySelectorAll("[data-chip]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
    filtrar(c);
  });

  // ── Fechas que vienen: obras en seguimiento (SOB-08) y compromisos (CMP-08) ──
  /** Fechas de hoy en adelante (hasta «hasta», si se da): inicio o entrega previstos de la matriz, fin de un contrato o proceso
      en SECOP de cada obra en seguimiento y, con conCompromisos, la fecha límite de los compromisos abiertos.
      Solo las obras de la matriz de seguimiento (SOB-*); las obras de SECOP de toda la Alcaldía (OBR-*) ya no se muestran. */
  function fechasQueVienen({ hasta = null, conCompromisos = false } = {}) {
    const hoy = TB.hoyISO(), dentro = (d) => d && /^\d{4}-\d{2}-\d{2}/.test(d) && d >= hoy && (!hasta || d <= hasta), out = [];
    ((TB.serie("SOB-08") || { filas: [] }).filas).forEach((o) => {
      const base = { tipo: "obra", nombre: o.nombre, org: o.organismo || (o.origen === "renovacion" ? "Renovación urbana" : ""), item: `sob:${o.id}`, serie: "SOB-08" };
      if (dentro(o.inicio_previsto)) out.push({ ...base, d: o.inicio_previsto, t: "Inicio previsto", m: "según la matriz de seguimiento" });
      if (dentro(o.entrega_prevista)) out.push({ ...base, d: o.entrega_prevista, t: "Entrega prevista", m: "según la matriz de seguimiento" });
      (o.secop || []).forEach((x) => { if (dentro(x.fecha_fin)) out.push({ ...base, d: x.fecha_fin, t: `Termina: ${x.papel}`, m: "fecha final en SECOP" }); });
    });
    if (conCompromisos) ((TB.serie("CMP-08") || { filas: [] }).filas).forEach((f) => {
      if (f.estado !== "Finalizado" && dentro(f.limite)) out.push({ tipo: "cmp", d: f.limite, t: "Fecha límite del compromiso", nombre: f.tema || "Compromiso",
        org: f.dep_principal || f.dependencia || "", m: "según la matriz de seguimiento", item: `cmp:${f.origen}-${f.item}`, serie: "CMP-08" });
    });
    return out.sort((a, b) => a.d.localeCompare(b.d) || (a.tipo === b.tipo ? 0 : a.tipo === "obra" ? -1 : 1));
  }
  /** Próximas fechas de las obras en seguimiento: la más cercana de cada obra. */
  function proximos(n = 5) {
    const s = TB.serie("SOB-08") || { filas: [], tipo: "pendiente" }, visto = new Set();
    const filas = fechasQueVienen().filter((e) => !visto.has(e.item) && visto.add(e.item)).slice(0, n);
    const fila = (e) => { const d = TB.diasDesdeHoy(e.d);
      return `<div class="prox" data-item="${esc(e.item)}"><span class="prox-t"><span class="t">${esc(e.nombre)}</span><span class="m">${esc(e.t)}${e.org ? ` · ${esc(e.org)}` : ""} · ${esc(e.m)}</span></span>
        <span class="prox-d">${dato("SOB-08", esc(TB.fechaCorta(e.d)), s.tipo)}</span>
        <span class="pill neu">${d === 0 ? "es hoy" : `faltan <span class="n">${TB.entero(d)}</span> ${d === 1 ? "día" : "días"}`}</span></div>`; };
    return `<div class="card"><div class="card-h"><h3 class="h-ico">${ico("calendario", "", 18, true)}Próximas fechas de las obras</h3><span class="src">${TB.lineaFuente(["SOB-08"])}</span></div>
      <p class="q">La fecha más cercana de cada obra que sigue el Secretario: inicio o entrega previstos en la matriz, o el fin de un contrato en SECOP</p>
      <div>${filas.length ? filas.map(fila).join("") : `<p class="q">Ninguna obra en seguimiento tiene fechas por delante con los datos disponibles.</p>`}</div></div>`;
  }


  /** Pestañas: [{ id, t, html }]. La primera abre por defecto. */
  const pestanas = (lista) => `<div class="tabs" role="tablist">${lista.map((p, i) => `<button type="button" role="tab" class="tab${i ? "" : " on"}" aria-selected="${!i}" data-tab="${esc(p.id)}">${p.t}</button>`).join("")}</div>
    ${lista.map((p, i) => `<div class="tabpanel" role="tabpanel" data-panel="${esc(p.id)}"${i ? " hidden" : ""}>${p.html}</div>`).join("")}`;
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    const raiz = b.closest(".tabs").parentElement;
    raiz.querySelectorAll(":scope > .tabs [data-tab]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", String(x === b)); });
    raiz.querySelectorAll(":scope > [data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== b.dataset.tab));
    document.dispatchEvent(new CustomEvent("tablero:pestana", { detail: b.dataset.tab }));
  });

  /** Gráficos ECharts: se crean con animación corta y se destruyen al cambiar de vista (kiosco: sin animación). */
  const graficos = [], temporizadores = [];
  function grafico(el, opcion) {
    if (!el || !window.echarts) return null;
    const g = echarts.init(el, null, { renderer: "svg" });
    g.setOption({ animationDuration: TB.params.has("kiosk") ? 0 : 300, textStyle: { fontFamily: "Public Sans, Arial, sans-serif", color: "#3F4A57" }, ...opcion });
    graficos.push(g);
    return g;
  }
  function limpiarGraficos() {
    while (temporizadores.length) clearInterval(temporizadores.pop());
    while (graficos.length) { try { graficos.pop().dispose(); } catch { /* ya destruido */ } } }
  window.addEventListener("resize", () => graficos.forEach((g) => g.resize()));

  // ── Modo de la app: escritorio o kiosco, recordado en cada equipo ──
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento: solo esta vez */ } };
  const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  /** ?kiosk o ?escritorio mandan; si no, el último modo que se usó en este equipo. */
  const modoInicial = () => (TB.params.has("kiosk") ? "kiosco" : TB.params.has("escritorio") ? "escritorio" : leer("tablero.modo") === "kiosco" ? "kiosco" : "escritorio");
  /** Cambia de modo en la misma pestaña, conservando la vista (#resumen ↔ #inicio) y las demás opciones de la dirección. */
  function cambiarModo(modo, vista) {
    guardar("tablero.modo", modo);
    const q = new URLSearchParams(location.search);
    q.delete("kiosk"); q.delete("escritorio");
    if (modo === "kiosco") q.set("kiosk", "");
    const kioscos = TB.CFG.kiosk.order;
    const hash = modo === "kiosco" ? (vista === "resumen" || !kioscos.includes(vista) ? "inicio" : vista) : (vista === "inicio" ? "resumen" : vista);
    const base = `${location.pathname}${q.toString() ? "?" + q.toString().replace(/=(&|$)/g, "$1") : ""}`;
    if (base === location.pathname + location.search) { location.hash = hash; location.reload(); }   // solo cambia el #: hay que recargar
    else location.href = `${base}#${hash}`;
  }

  /** Diálogo de PIN para apagar el modo visitas (escritorio y kiosco). El PIN está en config.kiosk.pinVisitas. */
  function pedirPin(alAcertar, { titulo = "PIN para apagar el modo visitas", boton = "Apagar" } = {}) {
    const d = document.createElement("div");
    d.className = "k-dlg";
    d.innerHTML = `<div class="k-dlg-c" role="dialog" aria-modal="true" aria-label="PIN"><h2>${esc(titulo)}</h2>
      <input class="k-pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8" aria-label="PIN">
      <p class="k-pin-msj"></p>
      <div class="k-dlg-b"><button type="button" class="k-btn grande" data-pin-ok>${esc(boton)}</button><button type="button" class="k-btn grande sec" data-pin-no>Cancelar</button></div></div>`;
    document.body.appendChild(d);
    const input = d.querySelector("input");
    const probar = () => {
      if (input.value === String(TB.CFG.kiosk.pinVisitas)) { d.remove(); alAcertar(); }
      else { d.querySelector(".k-pin-msj").textContent = "PIN incorrecto."; input.value = ""; input.focus(); }
    };
    d.addEventListener("click", (e) => { if (e.target.closest("[data-pin-ok]")) probar(); else if (e.target.closest("[data-pin-no]")) d.remove(); });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") probar(); if (e.key === "Escape") d.remove(); });
    setTimeout(() => input.focus(), 50);
  }

  /** Intervalo que se limpia solo al cambiar de pantalla (con los gráficos). */
  const cada = (fn, ms) => { const t = setInterval(fn, ms); temporizadores.push(t); return t; };

  // ── Mapa de obras (SOB-08): un punto por obra en el centro de su comuna, nombres en una columna a la derecha ──
  const COLOR_ETAPA = { sin: "#9B2C22", licitacion: "#C77D16", disenos: "#3E6E99", predios: "#5A86B3", obra: "#0F6B4F" };
  const LATEN = new Set(["sin", "obra"]);   // las que laten: sin obra contratada (rojo) y en obra (verde)
  const CORTOS = { "IE República de Argentina": "IE Argentina", "Colegio Zona de Expansión": "Col. Zona Expansión", "Colegio República de Brasil": "Col. Rep. Brasil",
    "IE Monseñor Ramón Arcila": "IE Ramón Arcila", "Ciudadela de la Justicia": "Ciudadela Justicia", "Terminal Central MIO": "Terminal MIO" };
  const nombreCorto = (n) => CORTOS[n] || n;
  // Con más de ROTAR_DESDE obras ubicadas, los nombres rotan en grupos de hasta POR_GRUPO cada ROTAR_MS; IND_ALTO: pie con el indicador de grupo · 9 s: más que los 8 s de «Obra por obra», así el grupo sigue a la obra activa y no salta dos veces
  const ROTAR_DESDE = 6, POR_GRUPO = 5, ROTAR_MS = 9000, IND_ALTO = 34;
  /** «$115 mil M», «$8,5 mil M» (miles de millones). */
  const milM = (v) => { const x = v / 1e9, t = x >= 10 ? String(Math.round(x)) : x.toFixed(1).replace(/\.0$/, "").replace(".", ","); return `$${t} mil M`; };
  /** Centro de cada comuna: centroide de área del polígono más grande (lon, lat). */
  let centrosComuna = null;
  function centros() {
    if (centrosComuna) return centrosComuna;
    centrosComuna = {};
    (window.GEO_COMUNAS ? window.GEO_COMUNAS.features : []).forEach((f) => {
      const g = f.geometry, polis = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
      let mejor = null;
      polis.forEach((pl) => {
        const r = pl[0]; let a = 0, cx = 0, cy = 0;
        for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const k = r[j][0] * r[i][1] - r[i][0] * r[j][1]; a += k; cx += (r[j][0] + r[i][0]) * k; cy += (r[j][1] + r[i][1]) * k; }
        if (a && (!mejor || Math.abs(a) > Math.abs(mejor.a))) mejor = { a, c: [cx / (3 * a), cy / (3 * a)] };
      });
      if (mejor) centrosComuna[f.properties.name] = mejor.c;
    });
    return centrosComuna;
  }
  const esRenov = (o) => o.asignado == null;
  /** Radio que ocupa un punto en pantalla: con su onda si late (escala 2,2 hasta 40 px; 1,45 los grandes). */
  const borde = (p) => (LATEN.has(p.o.etapa) ? (p.s <= 40 ? 1.1 : 0.725) * p.s : p.s / 2 + 3);
  /** Obras con punto en el mapa (comuna conocida), de mayor a menor dinero; las de renovación (sin dinero) al final. */
  const obrasConPunto = (filas) => { const c = centros(); return filas.filter((o) => o.comuna && c[o.comuna]).sort((a, b) => (b.asignado || 0) - (a.asignado || 0)); };
  /** HTML de la pieza: leyenda de etapas en una línea, zona del mapa con la columna de nombres y la lista «Sin ubicación».
      { mini: true }: solo el mapa (sin leyenda, sin nombres, sin «Sin ubicación»), para el mosaico del Resumen del kiosco. */
  function mapaObrasHTML(filas, etapas, { mini = false } = {}) {
    const c = centros(), con = filas.filter((o) => o.comuna && c[o.comuna]), sin = filas.filter((o) => !(o.comuna && c[o.comuna]));
    if (mini) return `<div class="mo mini" data-mapa-obras><div class="mo-zona" role="img" aria-label="Mapa de Cali con ${con.length} obras ubicadas por comuna"><div class="mo-mapa"></div></div></div>`;
    const punto = (o) => `<i class="mo-p${esRenov(o) ? " renov" : ""}" style="--c:${COLOR_ETAPA[o.etapa] || "#5B6470"}"></i>`;
    return `<div class="mo" data-mapa-obras>
      <div class="mo-ley">${etapas.map(([k, t]) => `<span><i class="mo-p" style="--c:${COLOR_ETAPA[k]}"></i>${esc(t)}</span>`).join("")}</div>
      <div class="mo-zona" role="img" aria-label="Mapa de Cali con ${con.length} obras ubicadas por comuna">
        <div class="mo-mapa"></div>
        ${con.length > ROTAR_DESDE ? `<div class="mo-ind" aria-hidden="true" hidden>${"<i></i>".repeat(Math.ceil(con.length / POR_GRUPO))}</div>` : ""}
        <div class="mo-etqs">${con.map((o) => `<div class="mo-e" data-item="sob:${esc(o.id)}" data-mo="${esc(o.id)}"><b>${esc(nombreCorto(o.nombre))}</b>${esRenov(o)
          ? `<span class="mo-m">renovación</span>` : `<span class="mo-m" data-serie="SOB-08" data-tipo="real">${esc(milM(o.asignado))}</span>`}</div>`).join("")}</div>
      </div>
      ${sin.length ? `<p class="mo-sin"><b>Sin ubicación (${sin.length}):</b> ${sin.map((o) => `<span class="mo-s" data-item="sob:${esc(o.id)}" data-mo="${esc(o.id)}">${punto(o)}<span class="mo-sn">${esc(nombreCorto(o.nombre))}</span></span>`).join(" ")}</p>` : ""}
    </div>`;
  }
  /** Monta el mapa en el elemento de mapaObrasHTML. animar: los puntos aparecen uno a uno (de mayor a menor dinero) y luego laten.
      Devuelve { resaltar(id) } para sincronizar con «Obra por obra». */
  function mapaObras(el, filas, { animar = false, mini = false } = {}) {
    const nada = { resaltar() {} };
    if (!el || !window.echarts || !window.GEO_COMUNAS) return nada;
    if (!echarts.getMap("cali-comunas")) echarts.registerMap("cali-comunas", window.GEO_COMUNAS);
    const zona = el.querySelector(".mo-zona"), caja = el.querySelector(".mo-mapa");
    el.classList.toggle("fijo", !animar);
    const C = centros(), con = filas.filter((o) => o.comuna && C[o.comuna]);
    const max = Math.max(...filas.map((o) => o.asignado || 0), 1);
    const f = mini ? 0.56 : 1;   // mini: puntos más chicos (mismas proporciones)
    const tam = (o) => f * (esRenov(o) ? 30 : Math.max(22, 58 * Math.sqrt(o.asignado / max)));
    const comunas = [...new Set(con.map((o) => o.comuna))];
    const g = grafico(caja, { animation: false, tooltip: { show: false },
      geo: { map: "cali-comunas", roam: false, silent: true, layoutCenter: ["50%", "50%"], layoutSize: "100%",
        itemStyle: { areaColor: "#D9D3C8", borderColor: "#FFFFFF", borderWidth: 1.5 }, label: { show: false },
        emphasis: { disabled: true }, select: { disabled: true }, regions: comunas.map((n) => ({ name: n, itemStyle: { areaColor: "#BFD0E2" } })) },
      series: [] });
    if (!g) return nada;
    const etq = Object.fromEntries([...el.querySelectorAll(".mo-e")].map((e) => [e.dataset.mo, e]));
    let lin = {}, velo = null;   // líneas guía (geo) y el velo blanco bajo la columna de nombres
    const orden = [...con].sort((a, b) => (b.asignado || 0) - (a.asignado || 0));   // entrada: de mayor a menor dinero
    let pos = {}, vistos = animar ? 0 : orden.length, actual = null;
    // Grupos de nombres que rotan (más de ROTAR_DESDE obras con punto): grupo visible, indicador y opacidad de las líneas (fundido)
    let grupos = [], grupoDe = {}, gVis = 0, destino = null, opLin = 1, tGrupo = null, tFundido = 0;
    const ind = el.querySelector(".mo-ind");

    // 1 · Ancho del mapa según la etiqueta más larga; zoom y centro para que los puntos llenen ese espacio.
    function armar() {
      const W = zona.clientWidth, H = zona.clientHeight;
      if (!W || !H) return;
      const anchoE = Math.max(0, ...Object.values(etq).map((e) => e.offsetWidth));
      const mapW = mini ? W : Math.max(W * 0.42, Math.min(W * 0.62, W - anchoE - 40)), colX = mapW + 30;
      g.resize();
      const base = comunas.map((n) => C[n]);
      const lon = base.map((p) => p[0]), lat = base.map((p) => p[1]);
      const centro = [(Math.min(...lon) + Math.max(...lon)) / 2, (Math.min(...lat) + Math.max(...lat)) / 2];
      g.setOption({ geo: { center: centro, zoom: 1 } });
      const px = base.map((p) => g.convertToPixel({ geoIndex: 0 }, p));
      const dx = Math.max(...px.map((p) => p[0])) - Math.min(...px.map((p) => p[0])) || 1, dy = Math.max(...px.map((p) => p[1])) - Math.min(...px.map((p) => p[1])) || 1;
      const mx = mini ? 38 : 50, my = mini ? 38 : 40;   // mini: deja sitio al anillo de «ahora» con su onda   // radio del punto más grande (con su onda) y el reparto dentro de la comuna
      const zoom = Math.max(1, Math.min(9, (mapW - 2 * mx) / dx, (H - 2 * my) / dy));
      g.setOption({ geo: { zoom } });
      // corre el mapa a la izquierda: el centro de los puntos queda en la mitad de la zona del mapa
      g.setOption({ geo: { center: g.convertFromPixel({ geoIndex: 0 }, [W - mapW / 2, H / 2]) } });
      // 2 · Puntos: centro de la comuna; varias obras en la misma comuna, en un circulito sin taparse.
      const ps = con.map((o) => ({ o, s: tam(o), c: g.convertToPixel({ geoIndex: 0 }, C[o.comuna]) }));
      comunas.forEach((n) => {
        const grupo = ps.filter((p) => p.o.comuna === n).sort((a, b) => b.s - a.s);
        if (grupo.length < 2) { grupo.forEach((p) => (p.p = [...p.c])); return; }
        const paso = (2 * Math.PI) / grupo.length, sen = Math.sin(Math.PI / grupo.length);
        const r = Math.max(...grupo.map((p, i) => (p.s + grupo[(i + 1) % grupo.length].s) / 2 + 8)) / (2 * sen);
        grupo.forEach((p, i) => { const a = -Math.PI / 2 + i * paso; p.p = [p.c[0] + r * Math.cos(a), p.c[1] + r * Math.sin(a)]; });
      });
      for (let it = 0; it < 60; it++) {   // obras de comunas vecinas: se apartan lo justo
        for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
          const a = ps[i], b = ps[j], ex = b.p[0] - a.p[0], ey = b.p[1] - a.p[1], d = Math.hypot(ex, ey) || 0.01, min = (a.s + b.s) / 2 + 8;
          if (d < min) { const k = (min - d) / 2 / d; a.p[0] -= ex * k; a.p[1] -= ey * k; b.p[0] += ex * k; b.p[1] += ey * k; }
        }
      }
      ps.forEach((p) => { const m = Math.max(borde(p), mini ? 0.8 * (p.s + 12) : 0) + 2;   // el punto con su onda, siempre dentro del recuadro
        p.p[0] = Math.max(m, Math.min(mini ? W - m : mapW - p.s / 2, p.p[0])); p.p[1] = Math.max(m, Math.min(H - m, p.p[1])); });
      if (mini) {   // sin columna de nombres, sin líneas guía ni velo
        pos = {}; ps.forEach((p) => (pos[p.o.id] = { o: p.o, s: p.s, x: p.p[0], y: p.p[1], geo: g.convertFromPixel({ geoIndex: 0 }, p.p) }));
        velo = null; pintar(); return;
      }
      // 3 · Columna de nombres: en el orden vertical de los puntos, repartidos sin montarse.
      //     Más de ROTAR_DESDE obras: grupos parejos (5/4/4…) de arriba a abajo; cada grupo se reparte el alto (≥ 40 px entre etiquetas si cabe).
      const alto = Math.max(26, ...ps.map((p) => etq[p.o.id].offsetHeight || 26));
      const col = [...ps].sort((a, b) => a.p[1] - b.p[1]);
      const nG = col.length > ROTAR_DESDE ? Math.ceil(col.length / POR_GRUPO) : 1;
      grupos = [];
      for (let k = 0, i = 0; k < nG; k++) { const n = Math.floor(col.length / nG) + (k < col.length % nG ? 1 : 0); grupos.push(col.slice(i, i + n).map((p) => p.o.id)); i += n; }
      grupoDe = {}; grupos.forEach((ids, k) => ids.forEach((id) => (grupoDe[id] = k)));
      if (gVis >= grupos.length) gVis = 0;
      const H2 = nG > 1 ? H - IND_ALTO : H;   // con grupos, el indicador «1/3» ocupa el pie de la columna
      grupos.forEach((ids) => {
        const fila = ids.map((id) => col.find((p) => p.o.id === id));
        const paso = nG > 1 ? alto + 40 : alto + 8;
        const sep = Math.max(alto, Math.min(paso, (H2 - alto) / Math.max(1, fila.length - 1)));
        if (nG === 1) zona.classList.toggle("apretada", sep < paso);
        fila.forEach((p) => (p.y = Math.max(alto / 2, Math.min(H2 - alto / 2, p.p[1]))));
        for (let i = 1; i < fila.length; i++) fila[i].y = Math.max(fila[i].y, fila[i - 1].y + sep);
        if (fila.length) fila[fila.length - 1].y = Math.min(fila[fila.length - 1].y, H2 - alto / 2);
        for (let i = fila.length - 2; i >= 0; i--) fila[i].y = Math.min(fila[i].y, fila[i + 1].y - sep);
      });
      if (ind) { ind.hidden = nG < 2; ind.style.left = `${colX}px`; }
      pos = {};
      ps.forEach((p) => {
        pos[p.o.id] = { o: p.o, s: p.s, x: p.p[0], y: p.p[1], geo: g.convertFromPixel({ geoIndex: 0 }, p.p) };
        const e = etq[p.o.id]; e.style.left = `${colX}px`; e.style.top = `${p.y - e.offsetHeight / 2}px`;
        lin[p.o.id] = [[p.p[0], p.p[1]], [colX - 18, p.y], [colX - 4, p.y]].map((q) => g.convertFromPixel({ geoIndex: 0 }, q));
      });
      // Velo: tapa el mapa bajo la columna de nombres con un degradado (encima del mapa, debajo de líneas y puntos)
      velo = { type: "rect", id: "velo", z: 1, silent: true, shape: { x: mapW, y: 0, width: W - mapW, height: H },
        style: { fill: new echarts.graphic.LinearGradient(0, 0, 1, 0, [{ offset: 0, color: "rgba(255,255,255,0)" }, { offset: Math.min(1, 46 / (W - mapW)), color: "#FFFFFF" }, { offset: 1, color: "#FFFFFF" }]) } };
      pintar();
    }
    // 4 · Series: quietas, las que laten (ondas solo cuando ya entraron todas) y el anillo de «ahora».
    const enGrupo = (id) => grupos.length < 2 || grupoDe[id] === gVis;
    const visiblesYa = () => new Set(orden.slice(0, vistos).map((o) => o.id));
    /** Líneas guía: solo las del grupo visible, con la opacidad del fundido. */
    const lineas = (visibles = visiblesYa()) => mini ? [] : Object.values(pos).filter((p) => visibles.has(p.o.id) && enGrupo(p.o.id))
      .map((p) => ({ coords: lin[p.o.id], lineStyle: p.o.id === actual ? { color: "#16202B", width: 2.5, opacity: opLin } : { color: "#8A939E", width: 1.5, opacity: opLin } }));
    function pintar() {
      const visibles = visiblesYa(), listo = vistos >= orden.length;
      // los puntos fuera del grupo visible quedan atenuados (sus ondas siguen)
      const dato = (p) => ({ name: nombreCorto(p.o.nombre), id: p.o.id, value: p.geo, symbolSize: p.s,
        itemStyle: { ...(esRenov(p.o) ? { color: "#FFFFFF", borderColor: COLOR_ETAPA[p.o.etapa], borderWidth: 4, borderType: [5, 3] }
                                      : { color: COLOR_ETAPA[p.o.etapa], borderColor: "#FFFFFF", borderWidth: 3, shadowColor: "rgba(22,32,43,.25)", shadowBlur: 6 }),
                     opacity: enGrupo(p.o.id) ? 1 : 0.45 } });
      const P0 = Object.values(pos).filter((p) => visibles.has(p.o.id));
      const ondas = animar && listo;
      const act = actual && pos[actual] && visibles.has(actual) ? pos[actual] : null;
      g.setOption({ graphic: velo ? [velo] : [], series: [
        { id: "guias", type: "lines", coordinateSystem: "geo", polyline: true, z: 2, silent: true, animation: false, data: lineas(visibles) },
        { id: "quietas", type: "scatter", coordinateSystem: "geo", z: 3, data: P0.filter((p) => !(ondas && LATEN.has(p.o.etapa))).map(dato), cursor: "pointer" },
        // ondas más cortas en los puntos grandes, para que no se salgan del recuadro
        { id: "laten", type: "effectScatter", coordinateSystem: "geo", z: 4, data: ondas ? P0.filter((p) => LATEN.has(p.o.etapa) && p.s <= 40).map(dato) : [],
          rippleEffect: { scale: 2.2, brushType: "stroke", period: 2.4, number: 2 }, cursor: "pointer" },
        { id: "latenG", type: "effectScatter", coordinateSystem: "geo", z: 4, data: ondas ? P0.filter((p) => LATEN.has(p.o.etapa) && p.s > 40).map(dato) : [],
          rippleEffect: { scale: 1.45, brushType: "stroke", period: 2.4, number: 2 }, cursor: "pointer" },
        { id: "ahora", type: animar ? "effectScatter" : "scatter", coordinateSystem: "geo", z: 5, silent: true,
          data: act ? [{ value: act.geo, symbolSize: act.s + (mini ? 12 : 16), itemStyle: { color: "rgba(0,0,0,0)", borderColor: "#16202B", borderWidth: mini ? 3.5 : 4 } }] : [],
          rippleEffect: { scale: 1.6, brushType: "stroke", period: 1.6, color: "#16202B", number: 2 } },
      ] }, { replaceMerge: ["series", "graphic"] });
      Object.entries(etq).forEach(([id, e]) => e.classList.toggle("vis", visibles.has(id) && enGrupo(id)));
      if (ind) [...ind.children].forEach((d, k) => d.classList.toggle("on", k === gVis));
    }
    /** Pasa al grupo k: fundido (~300 ms: salen etiquetas y líneas, cambian los puntos, entran las nuevas). ?sinanim: directo. */
    function irAGrupo(k, suave = animar) {
      if (k === gVis || k == null || grupos.length < 2) return;
      const yo = ++tFundido;
      destino = null;
      if (!suave) { gVis = k; opLin = 1; pintar(); return; }
      destino = k;
      const rampa = (de, a, ms, fin) => { const t0 = performance.now();
        const paso = (t) => { if (yo !== tFundido || !zona.isConnected) return;
          const f = Math.min(1, (t - t0) / ms); opLin = de + (a - de) * f;
          g.setOption({ series: [{ id: "guias", data: lineas() }] });
          if (f < 1) requestAnimationFrame(paso); else if (fin) fin(); };
        requestAnimationFrame(paso); };
      Object.values(etq).forEach((e) => e.classList.remove("vis"));
      rampa(1, 0, 150, () => { gVis = k; destino = null; opLin = 0; pintar(); rampa(0, 1, 150); });
    }
    /** Rotación propia del grupo (cada 6 s); se reinicia cuando cambia la obra activa. ?quieto: sin rotación. */
    function reiniciar() {
      if (tGrupo) clearInterval(tGrupo);
      tGrupo = null;
      if (grupos.length < 2 || TB.params.has("quieto")) return;
      tGrupo = cada(() => { if (!zona.isConnected) { clearInterval(tGrupo); return; } irAGrupo((gVis + 1) % grupos.length); }, ROTAR_MS);
    }
    if (!mini) g.on("click", (p) => { if (p.data && p.data.id && TB.ficha) TB.ficha.abrir("item", `sob:${p.data.id}`); });
    armar();
    if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(() => { if (zona.isConnected) armar(); });
    // El dibujo nunca se sale de su caja: si la zona cambia de alto o de ancho, se vuelve a armar con la medida nueva.
    if (window.ResizeObserver) {
      let w0 = zona.clientWidth, h0 = zona.clientHeight, pend = 0;
      const ro = new ResizeObserver(() => {
        if (!zona.isConnected) { ro.disconnect(); return; }
        if (zona.clientWidth === w0 && zona.clientHeight === h0) return;
        w0 = zona.clientWidth; h0 = zona.clientHeight;
        cancelAnimationFrame(pend); pend = requestAnimationFrame(armar);
      });
      ro.observe(zona);
    }
    if (animar && orden.length) {
      const t = cada(() => { vistos++; pintar(); if (vistos >= orden.length) clearInterval(t); }, 120);
    }
    reiniciar();
    return {
      /** Obra activa de «Obra por obra»: el mapa salta a su grupo (si no está a la vista) y su temporizador vuelve a empezar. */
      resaltar(id) {
        const primera = actual == null, cambia = id !== actual;
        actual = id;
        el.querySelectorAll("[data-mo]").forEach((x) => x.classList.toggle("on", x.dataset.mo === id));
        const k = grupoDe[id];
        if (k != null && k !== (destino ?? gVis)) {
          if (primera) { gVis = k; pintar(); } else irAGrupo(k);
        } else if (destino == null) pintar();   // en pleno fundido, el cambio de grupo ya repinta
        if (cambia) reiniciar();
      },
    };
  }

  TB.p = { obrasConPunto, nombreCorto, milM, COLOR_ETAPA, reservado, abrirReservado, cerrarReservado, alertasDatos, GRUPOS, cada, mapaObrasHTML, mapaObras, modoInicial, cambiarModo, pedirPin, fechasQueVienen, proximos, pestanas, grafico, limpiarGraficos, kpi, card, tabla, num, dato, dinero, dineroDato, ico, sub, eg, rotulo, hb, apilada, leyenda, anillo, hero, say, pendiente, estado, alertas, pct };
})();
