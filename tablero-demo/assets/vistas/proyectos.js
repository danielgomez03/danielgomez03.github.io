/* Seguimiento de obras: las obras que sigue el Secretario (SOB-*, matriz de seguimiento), como el kiosco.
   De SECOP solo se toma cómo va cada una (estado, dinero, fechas de sus contratos y procesos).
   Las obras de SECOP de toda la Alcaldía (OBR-*) ya no se muestran aquí (decisión del 10 nov 2026). */
(() => {
  "use strict";
  const TB = window.TB, P = TB.p;
  const { esc } = TB;
  const S = (id) => (TB.serie(id) || { filas: [], tipo: "pendiente" });
  const v = (id) => (TB.valorDe(id) || {}).valor;

  // ── «Seguimiento de obras» (SOB-*) ──
  // Etapas en el orden de la barra (igual que kiosco.js); «sin» = sin obra contratada hoy.
  const ETAPAS = [["sin", "Sin obra contratada", "r"], ["licitacion", "Licitación", "d1"], ["disenos", "Diseños", "d2"],
                  ["predios", "Predios", "d3"], ["obra", "En obra", "g"]];
  const ETAPA_T = Object.fromEntries(ETAPAS.map(([k, t]) => [k, t]));
  const ETAPA_PILL = { obra: "good", licitacion: "warn", sin: "bad" };
  const ORDEN_ETAPA = Object.fromEntries(ETAPAS.map(([k], i) => [k, i]));
  /** «A, B y C» (o «… e IE …»). */
  const yLista = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} ${/^(i|hi(?!e))/i.test(l[l.length - 1].normalize("NFD")) ? "e" : "y"} ${l[l.length - 1]}`);
  const minus = (t) => (t ? t.charAt(0).toLowerCase() + t.slice(1) : "");
  const fISO = (x) => (x && /^\d{4}-\d{2}-\d{2}/.test(x) ? TB.fechaCorta(x, true) : esc(x || ""));
  const sobFilas = () => [...S("SOB-08").filas].sort((a, b) => ORDEN_ETAPA[a.etapa] - ORDEN_ETAPA[b.etapa] || (b.asignado || 0) - (a.asignado || 0));
  const plata = (x) => P.dineroDato("SOB-08", x, "real");
  const pendFuente = `<span class="dsob-pend">Pendiente de fuente</span>`;
  const etapaPill = (o) => `${o.por_confirmar ? `<span class="pill warn" title="${esc(o.por_confirmar)}">por confirmar</span> ` : ""}<span class="pill ${ETAPA_PILL[o.etapa] || "neu"}">${esc(ETAPA_T[o.etapa] || o.etapa)}</span>`;
  const origenT = (o) => (o.origen === "renovacion" ? "Renovación urbana" : "Empréstito");
  /** Asignado del empréstito o, en renovación urbana, los hitos finalizados de la matriz. */
  const asignado = (o) => (o.origen === "renovacion"
    ? (o.hitos ? `${P.dato("SOB-08", `${TB.entero(o.hitos.fin)} de ${TB.entero(o.hitos.total)}`, "real")}<span class="m">hitos finalizados</span>` : pendFuente)
    : (o.asignado != null ? plata(o.asignado) : pendFuente));
  /** Contrato o proceso principal en SECOP (el primero de la ficha): papel, valor y estado. */
  function secop(o) {
    const x = (o.secop || [])[0];
    if (!x) return `<span class="dsob-sin">Sin contratos ni procesos en SECOP</span>`;
    const est = x.tipo === "proceso"
      ? `publicada el ${fISO(x.publicado)} · ${/^s[ií]$/i.test(x.adjudicado || "") ? "adjudicada" : "sin adjudicar"}`
      : `${esc(x.estado || "")}${x.fecha_fin ? ` · hasta el ${fISO(x.fecha_fin)}` : ""}`;
    const ult = o.etapa === "sin" ? "Último contrato: " : "";
    return `<span class="t2">${ult}${esc(ult ? minus(x.papel) : x.papel)}</span>${x.valor ? `<span class="dsob-v">${plata(x.valor)}</span>` : ""}<span class="m">${est}${x.compartido ? ` · ${esc(x.compartido)}` : ""}</span>`;
  }
  const fechas = (o) => {
    const l = [];
    if (o.inicio_previsto) l.push(`Inicio: <span class="n">${fISO(o.inicio_previsto)}</span>`);
    if (o.entrega_prevista) l.push(`Entrega: <span class="n">${fISO(o.entrega_prevista)}</span>`);
    if (o.origen === "renovacion" && o.hitos && o.hitos.siguiente) l.push(`<span class="dsob-sig">Sigue: ${esc(o.hitos.siguiente)}</span>`);
    return l.length ? `${l.map((t) => `<span class="dsob-f">${t}</span>`).join("")}<span class="m">según la matriz</span>` : `<span class="m">Sin fechas en la matriz</span>`;
  };
  const comuna = (o) => (o.comuna ? `${esc(o.comuna)}${o.comuna_tipo === "estimada" ? ` ${P.rotulo("estimada")}` : ""}` : "sin ubicación");

  function sobKpis() {
    const fs = S("SOB-08").filas, nombres = (e) => fs.filter((o) => o.etapa === e).map((o) => o.nombre);
    const sin = nombres("sin"), cole = sin.filter((x) => /^(IE|Colegio) /.test(x)), otras = sin.filter((x) => !cole.includes(x));
    const sinCtx = yLista(cole.length > 1 ? [...otras, `${TB.entero(cole.length)} colegios`] : sin);
    const nLic = v("SOB-07") || 0, mismaFecha = v("SOB-07.desde") === v("SOB-07.hasta");
    const licCtx = nLic ? `${P.num("SOB-07")} ${nLic === 1 ? "licitación publicada" : "licitaciones publicadas"} ${mismaFecha ? "el" : "desde el"} ${P.num("SOB-07.fecha")}` : "ninguna licitación abierta en SECOP";
    const asig = TB.cifra("SOB-02") && v("SOB-02") != null ? ` · ${P.num("SOB-02")} asignados` : "";
    return `<section class="grid4">
      ${P.kpi({ icono: "proyectos", etiqueta: "Seguimiento de obras", id: "SOB-01", ctx: `${P.num("SOB-01.emprestito")} del empréstito${asig}` })}
      ${P.kpi({ icono: "check", etiqueta: "En obra", id: "SOB-03.obra", ctx: esc(yLista(nombres("obra"))) })}
      ${P.kpi({ icono: "reloj", etiqueta: "En diseños, predios o licitación", id: "SOB-03.en_tramite", ctx: licCtx })}
      ${P.kpi({ icono: "pausa", etiqueta: "Sin obra contratada", id: "SOB-03.sin", ctx: esc(sinCtx) })}
    </section>`;
  }
  function sobEtapas() {
    const total = v("SOB-01") || 1;
    const g = ETAPAS.map(([k, t, c]) => ({ k, t, c, n: v(`SOB-03.${k}`) || 0 }));
    return P.card({ icono: "calendario", titulo: "¿En qué etapa van?", fuente: TB.lineaFuente(["SOB-07"]),
      q: `Las ${P.num("SOB-01")} obras según sus contratos y procesos en SECOP`,
      cuerpo: `${P.apilada(g.map((x) => ({ frac: x.n / total, clase: x.c })), 30, "Obras según su etapa")}
        <div class="dsob-cajas">${g.map((x) => `<div class="kpi caja c-${x.c}" data-lista="sob-etapa:${x.k}" role="button" tabindex="0"><span class="lbl">${esc(x.t)}</span>
          <span class="val chica">${P.num(`SOB-03.${x.k}`)}</span></div>`).join("")}</div>
        <p class="nota">${P.num("SOB-01.emprestito")} obras del empréstito y ${P.num("SOB-01.renovacion")} de renovación urbana. Toque una etapa para ver sus obras.</p>` });
  }
  const movil = () => window.matchMedia("(max-width: 760px)").matches;
  const COLOR = { sin: "#9B2C22", licitacion: "#C77D16", disenos: "#3E6E99", predios: "#5A86B3", obra: "#0F6B4F" };   // los del mapa (piezas.js)
  function sobMapa() {
    const fs = S("SOB-08").filas, estimadas = fs.filter((o) => o.comuna && o.comuna_tipo === "estimada").length;
    return P.card({ icono: "meta", titulo: "¿Dónde están las obras?", fuente: "IDESC · SECOP II · fuentes públicas",
      // Celular: el mapa solo con los puntos (la columna de nombres no cabe); la lista de obras va debajo, en tarjetas
      cuerpo: `<div class="dsob-mapa${movil() ? " mini" : ""}">${movil()
          ? `<div class="mo-ley">${ETAPAS.map(([k, t]) => `<span><i class="mo-p" style="--c:${COLOR[k]}"></i>${esc(k === "sin" ? "Sin contratar" : t)}</span>`).join("")}</div>${P.mapaObrasHTML(fs, [], { mini: true })}`
          : P.mapaObrasHTML(fs, ETAPAS.map(([k, t]) => [k, k === "sin" ? "Sin contratar" : t]))}</div>
        <p class="nota">Color: etapa · tamaño: dinero asignado · punto con borde punteado: renovación urbana. Toque un punto o un nombre para ver la obra.</p>` });
  }
  function avisoMatriz() {
    const f = TB.frescura("matriz");
    return f.corte && f.dias > 30 ? `<p class="dsob-aviso">${TB.icono("reloj", 18)}Matriz sin actualizar desde el ${esc(TB.fechaCorta(f.corte))} · hace ${TB.entero(f.dias)} días</p>` : "";
  }
  function sobTabla() {
    const fs = sobFilas();
    const tabla = P.tabla({
      filas: fs, item: (o) => `sob:${o.id}`,
      buscar: (o) => `${o.nombre} ${o.detalle || ""} ${o.organismo || ""} ${origenT(o)} ${ETAPA_T[o.etapa] || ""} ${o.comuna || ""} ${(o.secop || []).map((x) => x.papel).join(" ")}`,
      chips: [...ETAPAS.map(([k, t]) => ({ t, f: (o) => o.etapa === k })), { t: "Empréstito", f: (o) => o.origen !== "renovacion" }, { t: "Renovación urbana", f: (o) => o.origen === "renovacion" }],
      nota: "Ordenadas por etapa y dinero asignado · las fechas previstas son de la matriz de seguimiento",
      columnas: [
        { t: "Obra", f: (o) => `<span class="t">${esc(o.nombre)}</span>${o.detalle ? `<span class="m">${esc(o.detalle)}</span>` : ""}` },
        { t: "Organismo · dónde", f: (o) => `${esc(o.organismo || origenT(o))}<span class="m">${o.organismo ? `${origenT(o)} · ` : ""}${comuna(o)}</span>` },
        { t: "Etapa", f: etapaPill },
        { t: "Asignado", num: true, f: asignado },
        { t: "En SECOP (principal)", f: secop },
        { t: "Inicio · entrega previstos", f: fechas },
      ] });
    // Celular: una tarjeta por obra (la tabla de 7 columnas no cabe)
    const tarjetas = fs.map((o) => `<div class="dsob-t" data-item="sob:${esc(o.id)}" role="button" tabindex="0">
        <div class="dsob-t-h"><b>${esc(o.nombre)}</b>${etapaPill(o)}</div>
        <p class="m">${esc(o.organismo || "")}${o.organismo ? " · " : ""}${origenT(o)} · ${comuna(o)}</p>
        <dl><dt>${o.origen === "renovacion" ? "Hitos" : "Asignado"}</dt><dd>${asignado(o)}</dd><dt>SECOP</dt><dd>${secop(o)}</dd><dt>Previsto</dt><dd>${fechas(o)}</dd></dl></div>`).join("");
    return P.card({ icono: "proyectos", titulo: "Obra por obra", fuente: TB.lineaFuente(["SOB-08"]),
      q: "Toque una obra para ver todos sus contratos y procesos en SECOP",
      cuerpo: `${avisoMatriz()}<div class="solo-escritorio dsob-tabla">${tabla}</div><div class="solo-movil dsob-ts">${tarjetas}</div>` });
  }
  function seguimiento() {
    if (!S("SOB-08").filas.length || v("SOB-01") == null) return P.card({ icono: "proyectos", titulo: "Seguimiento de obras", cuerpo: P.pendiente("SOB-01") || `<div class="pend"><span><b>Pendiente de fuente</b></span></div>` });
    return `<div class="dsob">
      <div class="de-obras">${sobKpis()}</div>
      <section class="dsob-g">${sobEtapas()}${sobMapa()}</section>
      ${P.alertas("kiosco-proyectos", { soloConDatos: true })}
      ${sobTabla()}
      <div class="card say-card">${P.say("proyectos")}</div></div>`;
  }
  TB.vistas = TB.vistas || {};
  TB.vistas.proyectos = ({ encabezado }) => encabezado + seguimiento();
  TB.vistas.proyectos.despues = () => {
    // #proyectos/secop (la pestaña antigua de todas las obras en SECOP) ya no existe: va a #proyectos
    if (location.hash.split("/")[1]) { history.replaceState(null, "", "#proyectos"); }
    // La tabla de las obras en seguimiento se ve completa (son pocas)
    const mas = document.querySelector(".dsob-tabla [data-tabla-mas]"); if (mas) mas.click();
    const el = document.querySelector(".dsob-mapa [data-mapa-obras]");
    if (el) P.mapaObras(el, S("SOB-08").filas, { animar: false, mini: Boolean(el.closest(".dsob-mapa.mini")) });
  };
})();
