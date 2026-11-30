/* Presentar (mockups-v2/Presentar.dc.html, PROMPT paso 9): modo reunión a pantalla completa, en oscuro y con letra grande.
   Una idea por diapositiva, con su cifra, su gráfico y su fuente. Se pasa con flechas, deslizando o con las miniaturas.
   No lleva datos por sexo ni cifras estimadas, para poder mostrarse a cualquier público. */
(() => {
  "use strict";
  const TB = window.TB, P = TB.p;
  const { esc } = TB;
  const S = (id) => (TB.serie(id) || { filas: [] });
  const v = (id) => (TB.valorDe(id) || {}).valor;
  const titulo = (t) => TB.plantilla(t, "indicador").html;
  const barra = (t, frac, valor, cls = "") => `<div class="pr-b"><span class="pr-b-t">${t}</span><div class="pr-b-w"><i class="${cls}" style="width:${P.pct(Math.max(frac, 0.006))}"></i></div><span class="pr-b-n">${valor}</span></div>`;
  const cifra = (id, t) => `<div class="pr-c"><b>${P.num(id, "indicador", { grande: true })}</b><span>${t}</span></div>`;

  const DIAPOS = [
    { nombre: "Portada", fuentes: [], pinta: () => `<div class="pr-portada"><span class="pr-e">Alcaldía de Santiago de Cali</span><h2>Secretaría de Gobierno</h2>
        <p>Cómo va la gestión, en cuatro temas</p><span class="pr-fecha">Datos al ${esc(TB.fechaLarga(TB.T.corte || TB.hoyISO()))}</span>
        ${TB.frasesDe("general").filter((f) => TB.plantilla(f.texto).ok).slice(0, 1).map((f) => `<p class="pr-frase">${TB.frase(f)}</p>`).join("")}
        ${(() => { const a = (TB.autor || { rol: "Diseño y desarrollo", nombre: "Daniel Gómez Sermeño", cargo: "Científico de Datos · Secretaría de Gobierno" }); return `<span class="pr-firma">${esc(a.rol)} · <b>${esc(a.nombre)}</b> · ${esc(a.cargo)}</span>`; })()}</div>` },
    { nombre: "Resumen", e: "Resumen", t: "La gestión en cuatro cifras", fuentes: ["EMP-02", "SOB-01", "ACU-01", "TEM-01"],
      pinta: () => `<div class="pr-4">${cifra("EMP-02", `del crédito ya firmado: ${P.num("EMP-02.pct")}`)}${cifra("SOB-01", "obras en seguimiento")}${cifra("ACU-01", "proyectos de acuerdo en 2026")}${cifra("TEM-01", "hogares damnificados por el terremoto")}</div>` },
    { nombre: "Empréstito: crédito", e: "Empréstito", t: "Ya está firmado el {EMP-02.pct} del crédito", fuentes: ["EMP-02", "EMP-08", "EMP-01"],
      pinta: () => { const b = S("EMP-08").filas, max = b[0] ? b[0].valor : 1;
        return `<div class="pr-2">${P.anillo({ frac: v("EMP-02.pct"), tam: 340, grosor: 26, centro: P.num("EMP-02.pct", "indicador", { grande: true }), subtexto: "firmado", color: "#6FA8DC", pista: "#26364A", label: "Parte del crédito ya firmada" })}
          <div><p class="pr-gran">${P.num("EMP-02", "indicador", { grande: true })} <span>de ${P.num("EMP-01")} aprobados por el Concejo</span></p>
          ${b.map((x) => barra(esc(x.nombre), x.valor / max, P.dineroDato("EMP-08", x.valor, "real"))).join("")}</div></div>`; } },
    { nombre: "Empréstito: ejecución", e: "Empréstito", t: "Se ha pagado el {EMP-07.pagado_pct} del dinero de 2026", fuentes: ["EMP-05"],
      pinta: () => { const tot = v("EMP-05") || 1, pasos = [["EMP-05", "Presupuesto del año", ""], ["EMP-07.cdp", "Reservado", ""], ["EMP-07.comprometido", "Ya con contrato", ""], ["EMP-07.obligado", "Trabajo recibido", ""], ["EMP-07.pagado", "<b>Ya pagado</b>", "g"]];
        return `<div class="pr-ancho">${pasos.map(([id, t, c]) => barra(t, v(id) / tot, P.num(id), c)).join("")}<p class="pr-nota">Cada paso es una parte del anterior · incluye ${P.num("EMP-05.reservas", "frase")} de reservas de 2025</p></div>`; } },
    { nombre: "¿En qué se invierte?", e: "Empréstito", t: "¿En qué se invierte el crédito?", fuentes: ["EMP-13"],
      pinta: () => { const o = [...S("EMP-07.organismos").filas].sort((a, b) => b.presupuesto - a.presupuesto).slice(0, 6), max = o[0] ? o[0].presupuesto : 1;
        return `<div class="pr-ancho">${o.map((x) => barra(esc(x.corto), x.presupuesto / max, P.dineroDato("EMP-07.organismos", x.presupuesto, "real"))).join("")}<p class="pr-nota">Las 6 secretarías con más recursos del crédito en 2026, de ${TB.entero(S("EMP-07.organismos").filas.length)}</p></div>`; } },
    { nombre: "Proyectos: obras", e: "Proyectos", t: "Seguimos {SOB-01} obras: {SOB-03.obra} en obra", fuentes: ["SOB-01", "SOB-08"],
      pinta: () => { const ET = [["obra", "En obra", "g"], ["licitacion", "Licitación", ""], ["disenos", "Diseños", ""], ["predios", "Predios", ""], ["sin", "Sin obra contratada", "r"]];
        const est = (f) => (f.etapa === "obra" ? "g" : f.etapa === "sin" ? "r" : "neu"), orden = { g: 0, neu: 1, r: 2 }, tot = v("SOB-01") || 1;
        const cuadros = [...S("SOB-08").filas].sort((a, b) => orden[est(a)] - orden[est(b)]).map((f) => `<span class="${est(f)}"></span>`).join("");
        return `<div class="pr-2"><div class="pr-waffle" role="img" aria-label="Un cuadro por obra en seguimiento: verde en obra, gris en diseños, predios o licitación, rojo sin obra contratada">${cuadros}</div>
          <div>${ET.map(([k, t, c]) => barra(t, (v(`SOB-03.${k}`) || 0) / tot, P.num(`SOB-03.${k}`), c)).join("")}
          <p class="pr-nota">${P.num("SOB-01.emprestito")} obras del empréstito y ${P.num("SOB-01.renovacion")} de renovación urbana · ${P.num("SOB-07")} licitaciones abiertas en SECOP</p></div></div>`; } },
    { nombre: "Compromisos", e: "Compromisos", t: "{CMP-01} compromisos en seguimiento", fuentes: ["CMP-01", "CMP-09.abiertos"],
      pinta: () => { const ET = [["finalizado", "Finalizado", "g"], ["en_proceso", "En proceso", ""], ["pendiente", "Pendiente", "r"], ["sin_reporte", "Sin reporte", ""]], tot = v("CMP-01") || 1;
        return `<div class="pr-2"><div>${ET.map(([k, t, c]) => barra(t, (v(`CMP-02.${k}`) || 0) / tot, P.num(`CMP-02.${k}`), c)).join("")}</div>
          <div class="pr-est">${cifra("CMP-01.alcalde", "pedidos del Alcalde a Gobierno")}${cifra("CMP-09.abiertos", "pedidos del Alcalde abiertos")}${cifra("CMP-04", "con la fecha límite vencida")}</div></div>`; } },
    { nombre: "Concejo", e: "Proyectos de acuerdo", t: "{ACU-01} proyectos de la Alcaldía en el Concejo", fuentes: ["ACU-01", "ACU-09.fases"],
      pinta: () => { const f = S("ACU-09.fases").filas, max = Math.max(...f.map((x) => x.proyectos), v("ACU-09.sin_reporte") || 0, 1);
        const mes = S("ACU-01.por_mes").filas, maxm = Math.max(...mes.map((x) => x.proyectos), 1);
        return `<div class="pr-2"><div><h3>Por mes</h3><div class="pr-meses" role="img" aria-label="Proyectos de acuerdo por mes">${mes.map((x) => `<div><b>${P.dato("ACU-01.por_mes", TB.entero(x.proyectos), "derivada")}</b><i style="height:${Math.max(3, (x.proyectos / maxm) * 100).toFixed(0)}%"></i><span>${esc(x.etiqueta)}</span></div>`).join("")}</div></div>
          ${f.length ? `<div><h3>¿En qué fase están?</h3>${f.map((x) => barra(esc(x.etiqueta), x.proyectos / max, P.dato("ACU-09.fases", TB.entero(x.proyectos), "real"), x.fase === "acuerdo" ? "g" : "")).join("")}
            </div>` : ""}</div>`; } },
    { nombre: "Terremoto", e: "Terremoto de Cali", t: "{TEM-05.cobrado} ayudas económicas ya se cobraron", fuentes: ["TEM-01"],
      pinta: () => { const ed = v("TEM-02") || 1; return `<div class="pr-2"><div class="pr-est">${cifra("TEM-01", `hogares damnificados · ${P.num("TEM-01.personas")} personas`)}${cifra("TEM-04", "kits humanitarios entregados")}</div>
        <div><h3>Edificaciones evaluadas: ${P.num("TEM-02")}</h3>${barra("Inspeccionadas", v("TEM-02.inspeccionada") / ed, P.num("TEM-02.inspeccionada"), "g")}${barra("Uso restringido", v("TEM-02.restringido") / ed, P.num("TEM-02.restringido"), "w")}${barra("Inseguras", v("TEM-02.inseguro") / ed, P.num("TEM-02.inseguro"), "neu")}
        <h3>Demoliciones</h3>${barra("Autorizadas", 1, P.num("TEM-03"))}${barra("Ya demolidas", v("TEM-03.hechas") / (v("TEM-03") || 1), P.num("TEM-03.hechas"), "g")}</div></div>`; } },
  ];

  let n = 0, volver = "#resumen";
  window.addEventListener("hashchange", (e) => { if (location.hash.startsWith("#presentar") && !e.oldURL.includes("#presentar")) { const h = e.oldURL.split("#")[1]; volver = h ? `#${h}` : "#resumen"; n = 0; } });

  function diapo() {
    const d = DIAPOS[n];
    return `${d.e ? `<span class="pr-e">${esc(d.e)}</span>` : ""}${d.t ? `<h2 class="pr-t">${titulo(d.t)}</h2>` : ""}<div class="pr-cuerpo">${d.pinta()}</div>
      ${d.fuentes.length ? `<p class="pr-f">Fuente: ${TB.lineaFuente(d.fuentes)}</p>` : ""}`;
  }
  function pintar() {
    const caja = document.querySelector(".pr-d"); if (!caja) return;
    P.limpiarGraficos();
    caja.innerHTML = diapo();
    caja.classList.remove("pr-entra"); void caja.offsetWidth; caja.classList.add("pr-entra");
    document.querySelector(".pr-n").textContent = `Diapositiva ${n + 1} de ${DIAPOS.length}`;
    document.querySelectorAll("[data-pr-ir]").forEach((b, i) => { b.classList.toggle("on", i === n); if (i === n) { b.setAttribute("aria-current", "true"); b.scrollIntoView({ block: "nearest", inline: "nearest" }); } else b.removeAttribute("aria-current"); });
    document.querySelector("[data-pr-ant]").disabled = n === 0;
    document.querySelector("[data-pr-sig]").disabled = n === DIAPOS.length - 1;
  }
  const ir = (k) => { n = Math.min(Math.max(k, 0), DIAPOS.length - 1); pintar(); };
  function salir() { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); location.hash = volver; }

  function vista() {
    return `<section class="pr" aria-label="Modo reunión">
      <header class="pr-top"><span class="pr-vivo">Presentando</span><span class="pr-n" aria-live="polite"></span>
        <span class="pr-acc"><button type="button" class="pr-btn" data-pr-completa>Pantalla completa</button><button type="button" class="pr-btn" data-pr-salir>Salir</button></span></header>
      <div class="pr-esc"><button type="button" class="pr-fl" data-pr-ant aria-label="Diapositiva anterior">‹</button>
        <article class="pr-d"></article>
        <button type="button" class="pr-fl" data-pr-sig aria-label="Diapositiva siguiente">›</button></div>
      <nav class="pr-mini" aria-label="Diapositivas">${DIAPOS.map((d, i) => `<button type="button" data-pr-ir="${i}"><small>${i + 1}</small>${esc(d.nombre)}</button>`).join("")}</nav>
    </section>`;
  }

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".pr")) return;
    if (e.target.closest("[data-pr-ant]")) ir(n - 1);
    else if (e.target.closest("[data-pr-sig]")) ir(n + 1);
    else if (e.target.closest("[data-pr-salir]")) salir();
    else if (e.target.closest("[data-pr-completa]")) { const el = document.documentElement; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); }
    else { const b = e.target.closest("[data-pr-ir]"); if (b) ir(Number(b.dataset.prIr)); }
  });
  document.addEventListener("keydown", (e) => {
    if (!document.querySelector(".pr")) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); ir(n + 1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); ir(n - 1); }
    else if (e.key === "Home") ir(0);
    else if (e.key === "End") ir(DIAPOS.length - 1);
    else if (e.key === "Escape" && !document.fullscreenElement) salir();
  });
  // Deslizar con el dedo
  let x0 = null;
  document.addEventListener("pointerdown", (e) => { x0 = e.target.closest && e.target.closest(".pr-esc") ? e.clientX : null; });
  document.addEventListener("pointerup", (e) => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 60) ir(n + (dx < 0 ? 1 : -1)); });

  TB.vistas = TB.vistas || {};
  TB.vistas.presentar = vista;
  TB.vistas.presentar.despues = pintar;
})();
