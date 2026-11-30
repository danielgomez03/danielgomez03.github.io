/* Informes (mockups-v2/Informes.dc.html, PROMPT paso 9): consolidado ejecutivo con vista previa en hojas A4 y «Mi selección».
   «Descargar PDF» usa la impresión del navegador (Guardar como PDF): solo salen las hojas.
   Para «Público» se aplica el modo visitas: sin datos sensibles y solo frases verificadas. */
(() => {
  "use strict";
  const TB = window.TB, P = TB.p;
  const { esc } = TB;
  const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
  const SEL = "tablero.seleccion", VER = "tablero.verificaciones";

  const PARTES = [["resumen", "Resumen: va bien, en riesgo y para decidir"], ["emprestito", "Empréstito"], ["proyectos", "Proyectos (obras en seguimiento)"], ["compromisos", "Compromisos (no va en el informe público)"],
                  ["acuerdos", "Proyectos de acuerdo"], ["temporal", "Terremoto de Cali"], ["seleccion", "Mi selección"], ["fuentes", "Fuentes y cortes al pie de cada hoja"], ["pendientes", "Pendientes de fuente"]];
  const PARA = [["interno", "Interno", "Consolidado ejecutivo"], ["concejo", "Concejo", "Informe al Concejo de Cali"], ["alcalde", "Alcalde", "Informe al Alcalde"], ["publico", "Público", "Informe público"]];
  let incluir = new Set(["resumen", "emprestito", "proyectos", "compromisos", "acuerdos", "temporal", "fuentes"]), para = "interno";

  // Cada módulo: sus 4 cifras, las frases de «Qué decir», la vista de alertas y sus pendientes
  const MOD = {
    emprestito: { t: "Empréstito", frases: "emprestito", alertas: "emprestito", pend: ["EMP-03", "EMP-11"],
      kpis: [["EMP-01", "Aprobado por el Concejo", () => esc(TB.fuente("acuerdo").nombre)], ["EMP-02", "Ya firmado con bancos", () => `${P.num("EMP-02.pct")} de lo aprobado`],
             ["EMP-06", "Ya pagado este año", () => `${P.num("EMP-07.pagado_pct")} del dinero de 2026`], ["EMP-02.falta", "Falta por firmar", () => `${P.num("EMP-02.falta_pct")} de lo aprobado`]] },
    proyectos: { t: "Proyectos (obras en seguimiento)", frases: "proyectos", alertas: "kiosco-proyectos", pend: [],
      kpis: [["SOB-01", "Obras en seguimiento", () => `${P.num("SOB-01.emprestito")} del empréstito`], ["SOB-03.obra", "En obra", () => "con contrato de obra en ejecución"],
             ["SOB-03.en_tramite", "En diseños, predios o licitación", () => `${P.num("SOB-07")} licitaciones abiertas`], ["SOB-03.sin", "Sin obra contratada", () => ""]] },
    compromisos: { t: "Compromisos", frases: "compromisos", alertas: "kiosco-compromisos", pend: [], interno: true,
      kpis: [["CMP-01", "Compromisos en seguimiento", () => `${P.num("CMP-01.alcalde")} pedidos del Alcalde`], ["CMP-01.abiertos", "Abiertos", () => `${P.num("CMP-02.finalizado")} finalizados`],
             ["CMP-04", "Con la fecha vencida", () => `${P.num("CMP-03")} abiertos con riesgo alto`], ["CMP-09.abiertos", "Pedidos del Alcalde abiertos", () => `${P.num("CMP-09.sin_reporte")} sin estado reportado`]] },
    acuerdos: { t: "Proyectos de acuerdo", frases: "concejo", alertas: "acuerdos", pend: ["ACU-09.fechas", "ACU-01.historico"],
      kpis: [["ACU-01", "Presentados en 2026", () => `del N.º ${P.num("ACU-05.primero")} al N.º ${P.num("ACU-05.ultimo")}`], ["ACU-01.ultimos30", "En el último mes", () => "en el sitio del Concejo"],
             ["ACU-01.vigencias_futuras", "Vigencias futuras", () => "piden comprometer años siguientes"], ["ACU-05.ultimo", "Último presentado", () => P.num("ACU-05.ultimo_fecha")]] },
  };

  MOD.temporal = { t: "Terremoto de Cali", frases: "temporal", pend: [],
    kpis: [["TEM-01", "Hogares damnificados", () => `${P.num("TEM-01.personas")} personas`], ["TEM-02", "Edificaciones evaluadas", () => `${P.num("TEM-02.inseguro")} inseguras`],
           ["TEM-05.cobrado", "Ayudas económicas cobradas", () => `de ${P.num("TEM-05")} autorizadas`], ["TEM-07", "Costo del Plan de Acción", () => "Plan de Acción Específico"]] };

  const publico = () => para === "publico";
  const verificada = (f) => !!leer(VER, {})[f.id];
  const sirve = (f) => TB.plantilla(f.texto).ok && !(publico() && (f.sensible || !verificada(f)));
  /** Lo guardado en «Mi selección» puede ser una frase (Cifras para discurso) o una cifra (ficha): se lleva a su frase. */
  function seleccion() {
    const vistos = new Set();
    return leer(SEL, []).map((id) => TB.T.frases.find((f) => f.id === id) || TB.T.frases.find((f) => f.cifras.includes(id) && TB.plantilla(f.texto).ok))
      .filter((f) => f && f.modulo !== "prestadores" && f.modulo !== "obras" && !(publico() && f.modulo === "compromisos") && !vistos.has(f.id) && vistos.add(f.id));
  }

  // ── Hojas ────────────────────────────────────────────────────
  const fecha = () => TB.fechaLarga(TB.T.corte || TB.hoyISO());
  const cabeza = (titulo) => `<div class="ih-cab"><span>Alcaldía de Santiago de Cali · Secretaría de Gobierno</span><h2>${esc(titulo)}</h2><span>Datos al ${esc(fecha())}</span></div>`;
  const firma = (() => { const a = (TB.autor || { rol: "Diseño y desarrollo", nombre: "Daniel Gómez Sermeño", cargo: "Científico de Datos · Secretaría de Gobierno" }); return `${esc(a.rol)}: ${esc(a.nombre)} · ${esc(a.cargo)}`; })();
  const pie = (ids) => `<div class="ih-pie">${incluir.has("fuentes") && ids.length ? `Fuentes: ${TB.lineaFuente(ids)}<br>` : ""}<span class="ih-firma">${firma}</span></div>`;
  const alertasLista = (vista) => { const por = P.alertasDatos(vista, 3);
    return P.GRUPOS.map(([g, cls, t]) => `<div class="ih-al ${cls}"><b>${t}</b>${por[g].length ? por[g].map((a) => `<p>${a.t}<span class="w">${a.p}</span></p>`).join("") : "<p><span class=\"w\">Nada por ahora con los datos disponibles.</span></p>"}</div>`).join(""); };

  function hojaResumen(titulo) {
    const kp = [["EMP-02", "Empréstito firmado", () => `${P.num("EMP-02.pct")} de lo aprobado`], ["SOB-01", "Obras en seguimiento", () => `${P.num("SOB-03.obra")} en obra`],
                ["TEM-01", "Hogares damnificados", () => `${P.num("TEM-02")} edificaciones evaluadas`], ["ACU-01", "Proyectos de acuerdo", () => "publicados en 2026"]];
    return `<article class="ih">${cabeza(titulo)}
      <div class="ih-kpis">${kp.map(([id, t, c]) => `<div><span>${esc(t)}</span><b>${P.num(id, "indicador", { grande: true })}</b><small>${c()}</small></div>`).join("")}</div>
      <div class="ih-als">${alertasLista("resumen")}</div>${pie(["EMP-02", "SOB-01", "TEM-01", "ACU-01"])}</article>`;
  }
  function hojaModulo(k) {
    const m = MOD[k], fs = TB.frasesDe(m.frases).filter(sirve).slice(0, 6);
    const kp = m.kpis.filter(([id]) => !(publico() && /PRE-08/.test(id)));
    return `<article class="ih">${cabeza(m.t)}
      <div class="ih-kpis">${kp.map(([id, t, c]) => `<div><span>${esc(t)}</span><b>${P.num(id, "indicador", { grande: true })}</b><small>${c()}</small></div>`).join("")}</div>
      <h3>Qué decir</h3>${fs.length ? `<ul class="ih-fr">${fs.map((f) => `<li>${TB.frase(f)}</li>`).join("")}</ul>` : `<p class="ih-nada">${publico() ? "Ninguna frase verificada todavía para este módulo." : "Sin frases con los datos disponibles."}</p>`}
      ${m.alertas ? `<h3>Alertas</h3><div class="ih-als">${alertasLista(m.alertas)}</div>` : ""}
      ${incluir.has("pendientes") && m.pend.length ? `<h3>Pendientes de fuente</h3><ul class="ih-pend">${m.pend.map((id) => TB.cifra(id) && TB.cifra(id).pendiente).filter(Boolean).map((p) => `<li>${esc(p.dato)} · lo entrega ${esc(p.quien)}</li>`).join("")}</ul>` : ""}
      ${pie(kp.map(([id]) => id))}</article>`;
  }
  function hojaSeleccion() {
    const fs = seleccion().filter(sirve);
    return `<article class="ih">${cabeza("Mi selección")}
      ${fs.length ? `<ul class="ih-fr">${fs.map((f) => `<li>${TB.frase(f)}<span class="ih-src">${TB.lineaFuente(f.cifras)}</span></li>`).join("")}</ul>` : `<p class="ih-nada">No hay cifras en su selección${publico() ? " verificadas" : ""}. Añádalas desde la ficha de una cifra o desde Cifras para discurso.</p>`}</article>`;
  }
  function hojas() {
    const titulo = PARA.find(([k]) => k === para)[2], out = [];
    if (incluir.has("resumen")) out.push(hojaResumen(titulo));
    for (const k of Object.keys(MOD)) if (incluir.has(k) && !(publico() && MOD[k].interno) && TB.cifra(MOD[k].kpis[0][0])) out.push(hojaModulo(k));
    if (incluir.has("seleccion")) out.push(hojaSeleccion());
    return out.length ? out.join("") : `<p class="ih-nada">Elija al menos una parte para el informe.</p>`;
  }

  // ── Pestaña «Mi selección» ───────────────────────────────────
  function listaSel() {
    const fs = seleccion();
    return fs.length ? `<ul class="is-l">${fs.map((f) => `<li><p>${TB.frase(f)}</p><span class="src">${TB.lineaFuente(f.cifras)} · ${verificada(f) ? `<span class="pill good">Verificada</span>` : `<span class="pill warn">Sin verificar</span>`}</span>
        <button type="button" class="btn" data-is-quitar="${esc(f.id)}">Quitar</button></li>`).join("")}</ul>
      <button type="button" class="btn" data-is-vaciar>Vaciar mi selección</button>`
      : `<p class="q">Todavía no ha añadido cifras. Use «Añadir al informe» en la ficha de cualquier cifra o en <a href="#cifras">Cifras para discurso</a>.</p>`;
  }

  function vista({ encabezado }) {
    const n = seleccion().length;
    const opciones = `<section class="card inf-panel"><h2>Qué incluir</h2>
        <div class="inf-ck">${PARTES.map(([k, t]) => `<label><input type="checkbox" data-inf-parte="${k}"${incluir.has(k) ? " checked" : ""}> ${esc(t)}${k === "seleccion" ? ` (${TB.entero(n)})` : ""}</label>`).join("")}</div>
        <h2>Para quién</h2><div class="chips" role="group" aria-label="Para quién">${PARA.map(([k, t]) => `<button type="button" class="chip${k === para ? " on" : ""}" data-inf-para="${k}" aria-pressed="${k === para}">${esc(t)}</button>`).join("")}</div>
        <p class="src">«Público» aplica el modo visitas: sin datos sensibles y solo frases verificadas.</p>
        <button type="button" class="btn pri" data-inf-pdf>${TB.icono("informes", 18)}Descargar PDF</button>
        <p class="src">Se abre la impresión del navegador: elija «Guardar como PDF». Datos al ${esc(fecha())}.</p></section>`;
    return encabezado + P.pestanas([
      { id: "consolidado", t: "Consolidado ejecutivo", html: `<div class="inf-g">${opciones}<div class="inf-prev" aria-label="Vista previa del informe">${hojas()}</div></div>` },
      { id: "seleccion", t: `Mi selección · ${TB.entero(n)}`, html: `<section class="card"><div class="is-c">${listaSel()}</div></section>` },
    ]);
  }
  const repintar = () => {
    const prev = document.querySelector(".inf-prev"); if (prev) prev.innerHTML = hojas();
    const is = document.querySelector(".is-c"); if (is) is.innerHTML = listaSel();
    const tab = document.querySelector('[data-tab="seleccion"]'); if (tab) tab.textContent = `Mi selección · ${TB.entero(seleccion().length)}`;
  };
  document.addEventListener("change", (e) => {
    const c = e.target.closest && e.target.closest("[data-inf-parte]"); if (!c) return;
    if (c.checked) incluir.add(c.dataset.infParte); else incluir.delete(c.dataset.infParte); repintar();
  });
  document.addEventListener("click", (e) => {
    const p = e.target.closest("[data-inf-para]");
    if (p) { para = p.dataset.infPara; document.querySelectorAll("[data-inf-para]").forEach((b) => { b.classList.toggle("on", b === p); b.setAttribute("aria-pressed", String(b === p)); }); repintar(); return; }
    if (e.target.closest("[data-inf-pdf]")) { document.body.classList.add("imprimiendo"); window.print(); return; }
    const q = e.target.closest("[data-is-quitar]");
    if (q) { const f = TB.T.frases.find((x) => x.id === q.dataset.isQuitar);
      guardar(SEL, leer(SEL, []).filter((id) => id !== f.id && !f.cifras.includes(id))); repintar(); return; }
    if (e.target.closest("[data-is-vaciar]")) { guardar(SEL, []); repintar(); }
  });
  window.addEventListener("afterprint", () => document.body.classList.remove("imprimiendo"));

  TB.vistas = TB.vistas || {};
  TB.vistas.informes = vista;
})();
