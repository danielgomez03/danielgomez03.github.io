/* Proyectos de acuerdo · Concejo (docs/ux/mockups-v2/Acuerdos.dc.html con AJUSTES §2).
   Sin fuente de trámite todavía: fases, encargados y beneficios se reemplazan por datos del sitio del Concejo
   (por tema estimado, los más recientes, tabla real) y «Pendiente de fuente». Con ?demo se ven las fases de ejemplo. */
(() => {
  "use strict";
  const TB = window.TB, P = TB.p;
  const { esc } = TB;
  const S = (id) => (TB.serie(id) || { filas: [], tipo: "pendiente" });
  const v = (id) => (TB.valorDe(id) || {}).valor;

  // 1 · Como el kiosco: el número grande en oscuro y los proyectos por mes
  function arriba() {
    const anio = TB.hoyISO().slice(0, 4), ini = Number(TB.CFG.periodo.inicio.slice(0, 4));
    const porAnio = S("ACU-01.por_anio").filas, completos = porAnio.length === Number(anio) - ini + 1;
    const lineaAnios = porAnio.map((f) => `${f.anio}: ${P.dato("ACU-01.por_anio", TB.entero(f.proyectos), "derivada")}`).join(" · ")
      + (completos ? ` · <b>Alcaldía: ${P.dato("ACU-01.por_anio", TB.entero(porAnio.reduce((a, f) => a + f.proyectos, 0)), "derivada")}</b>` : "");
    const meses = S("ACU-01.por_mes").filas, maxm = Math.max(...meses.map((m) => m.proyectos), 1), actual = TB.hoyISO().slice(0, 7);
    const cols = TB.MESES.map((et, i) => {
      const m = meses.find((x) => x.mes === `${anio}-${String(i + 1).padStart(2, "0")}`);
      if (!m) return `<div class="mc grande fut"><span class="mc-b"></span><span class="mc-l">${et}</span></div>`;
      return `<div class="mc grande${m.mes === actual ? " hoy" : ""}"><span class="mc-n">${P.dato("ACU-01.por_mes", TB.entero(m.proyectos), "derivada")}</span>
        <span class="mc-b" style="height:${Math.max(4, (m.proyectos / maxm) * 150).toFixed(0)}px"></span><span class="mc-l">${et}</span></div>`;
    }).join("");
    return `<section class="dc-f1">
      <div class="dc-hero" data-cifra="ACU-01" data-tipo="real"><span class="dc-hero-n">${P.num("ACU-01")}</span><span class="dc-hero-l">proyectos de acuerdo en ${anio}</span>
        <span class="dc-hero-s">${TB.icono("tendencia", 20)}<b>${P.num("ACU-01.ultimos30")}</b> en los últimos 30 días · del N.º ${P.num("ACU-05.primero")} al N.º ${P.num("ACU-05.ultimo")}</span></div>
      ${P.card({ icono: "calendario", titulo: `Proyectos por mes en ${anio}`, fuente: lineaAnios, cuerpo: `<div class="meses alto" role="img" aria-label="Proyectos de acuerdo por mes">${cols}</div>` })}
    </section>`;
  }

  // 2 · ¿De qué tratan? (bloques del tamaño de cada tema) · más recientes · para tener presente
  function temas() {
    const t = S("ACU-07").filas, grandes = t.filter((x) => x.proyectos >= 3), chicos = t.filter((x) => x.proyectos < 3);
    const COL = ["c1", "c2", "c3", "c4"];
    return P.card({ icono: "martillo", titulo: "¿De qué tratan?", fuente: TB.lineaFuente(["ACU-07"]), extra: ` ${P.rotulo("estimado por el título")}`,
      cuerpo: `<div class="dc-temas">${grandes.map((x, i) => `<div class="dc-t ${COL[i % 4]}" style="flex:${x.proyectos}" data-lista="acuerdos-tema:${esc(x.nombre)}">
          <b>${P.dato("ACU-07", TB.entero(x.proyectos), "estimada")}</b><span>${esc(x.nombre)}</span></div>`).join("")}</div>
        ${chicos.length ? `<p class="src">Además: ${chicos.map((x) => `${esc(x.nombre)} (${P.dato("ACU-07", TB.entero(x.proyectos), "estimada")})`).join(", ")}</p>` : ""}
        ` });
  }
  function recientes() {
    const acu = [...S("ACU-05").filas].sort((a, b) => b.numero - a.numero), ult = acu[0], rec = acu.slice(1, 5);
    return P.card({ icono: "acuerdos", titulo: "Proyectos de acuerdo más recientes", fuente: TB.lineaFuente(["ACU-05"]),
      cuerpo: `${ult ? `<div class="dc-ult" data-item="acuerdo:${ult.numero}"><span class="dc-e">Último proyecto de acuerdo · ${ult.publicado ? esc(TB.fechaCorta(ult.publicado)) : ""}</span>
          <span class="dc-ult-n"><small>N.º</small>${ult.numero}</span><span class="dc-ult-t">${esc(ult.resumen || ult.nombre)}</span></div>` : ""}
        <div class="dc-rec">${rec.map((r) => `<div data-item="acuerdo:${r.numero}"><b><small>N.º</small>${r.numero}</b><span>${esc(r.resumen || r.nombre)}<small>${esc(r.tema)} (tema estimado)</small></span>
          <i>${r.publicado ? esc(TB.fechaCorta(r.publicado)) : ""}</i></div>`).join("")}</div>` });
  }
  function presente() {
    const vf = [...((TB.cifra("ACU-01.vigencias_futuras") || {}).numeros || [])].sort((a, b) => a - b), pres = TB.cifra("ACU-01.presupuesto");
    return P.card({ icono: "bandera", titulo: "Para tener presente", fuente: TB.lineaFuente(["ACU-01"]),
      cuerpo: `${pres ? `<div class="dc-dest a" data-item="acuerdo:${pres.valor}"><span class="dc-e">Presupuesto ${esc(TB.textoCifra(TB.cifra("ACU-01.presupuesto_vigencia")))}</span>
          <span class="dc-dest-n"><small>N.º</small>${P.num("ACU-01.presupuesto")}</span><span class="dc-dest-t">proyecto de acuerdo en el Concejo desde el <b>${P.num("ACU-01.presupuesto_fecha")}</b></span></div>` : ""}
        <div class="dc-dest b" data-lista="acuerdos-vf"><span class="dc-e">Vigencias futuras</span>
          <span class="dc-dest-l"><span class="dc-dest-n">${P.num(TB.cifra("ACU-01.vf_abiertas") ? "ACU-01.vf_abiertas" : "ACU-01.vigencias_futuras")}</span><span class="dc-dest-t">proyectos de acuerdo ${TB.cifra("ACU-01.vf_abiertas") ? "en trámite " : ""}piden comprometer dinero de años siguientes${v("ACU-01.vf_aprobadas") ? ` · ${P.num("ACU-01.vf_aprobadas")} ya es acuerdo` : ""}</span></span>
          <div class="dc-chips"><em>N.º</em>${((TB.cifra("ACU-01.vf_abiertas") || {}).numeros || vf).map((n) => `<span>${n}</span>`).join("")}</div></div>` });
  }

  function fases() {
    const demo = TB.demo() && TB.serie("ACU-09.demo");
    if (demo) {
      const NOM = { filed: "Radicado", committee: "En comisión", first_debate: "Primer debate", second_debate: "Segundo debate", closed: "Terminado" };
      const cnt = Object.keys(NOM).map((k) => [NOM[k], demo.filas.filter((f) => f.fase === k).length]);
      return P.card({ icono: "martillo", titulo: "¿En qué fase están?", extra: ` ${P.eg("Ejemplo · lo entrega la persona de acuerdos")}`,
        cuerpo: `<div class="stage">${cnt.map(([n, c]) => `<div><b class="n" data-tipo="ejemplo">${c}</b><span>${n}</span></div>`).join("")}</div>` });
    }
    const fs = S("ACU-09.fases").filas;
    if (fs.length) return P.card({ icono: "martillo", titulo: "¿En qué fase están?", fuente: TB.lineaFuente(["ACU-09.fases"]),
      q: "Según el reporte de la persona de proyectos de acuerdo",
      cuerpo: `<div class="stage">${fs.map((f) => `<div data-lista="acuerdos-fase:${esc(f.fase)}"><b>${P.dato("ACU-09.fases", TB.entero(f.proyectos), "real")}</b><span>${esc(f.etiqueta)}</span></div>`).join("")}</div>${P.pendiente("ACU-09.fechas")}` });
    const s = S("ACU-07"), max = s.filas[0] ? s.filas[0].proyectos : 1;
    return P.card({ icono: "martillo", titulo: "¿De qué tratan?", fuente: TB.lineaFuente(["ACU-07"]), extra: ` ${P.rotulo(s.rotulo || "estimado")}`,
      q: "Proyectos por tema, asignado según las palabras del título",
      cuerpo: `<div>${s.filas.map((f) => P.hb(esc(f.nombre), f.proyectos / max, P.dato("ACU-07", TB.entero(f.proyectos), s.tipo), "d3", { ancho: 240 })).join("")}</div>
        ${P.pendiente("ACU-09")}` });
  }

  function semestres() {
    const s = S("ACU-01.por_semestre"), reales = Object.fromEntries(s.filas.map((f) => [f.semestre, f.proyectos]));
    const anio = Number(TB.fuente("concejo").corte ? TB.fuente("concejo").corte.slice(0, 4) : TB.hoyISO().slice(0, 4));
    const inicio = Number(TB.CFG.periodo.inicio.slice(0, 4));
    const sems = []; for (let y = inicio; y <= anio; y++) sems.push(`${y}-I`, `${y}-II`);
    const max = Math.max(...Object.values(reales), 1);
    const cols = sems.filter((k) => k in reales || Number(k.slice(0, 4)) < anio).map((k) => k in reales
      ? `<div class="mc grande${k === s.filas[s.filas.length - 1].semestre ? " hoy" : ""}"><span class="mc-n">${P.dato("ACU-01.por_semestre", TB.entero(reales[k]), s.tipo)}</span><span class="mc-b" style="height:${((reales[k] / max) * 150).toFixed(0)}px"></span><span class="mc-l">${k}</span></div>`
      : `<div class="mc grande"><span class="mc-pc">por cargar</span><span class="mc-l">${k}</span></div>`).join("");
    return P.card({ icono: "calendario", titulo: "Proyectos por semestre desde el inicio de la Alcaldía", fuente: TB.lineaFuente(["ACU-01.por_semestre"]),
      cuerpo: `<div class="meses alto" role="img" aria-label="Proyectos de acuerdo por semestre">${cols}</div>
        <p class="src">${anio}: datos del sitio del Concejo (hasta el ${esc(TB.fechaCorta(TB.fuente("concejo").corte || TB.hoyISO()))}).</p>${P.pendiente("ACU-01.historico")}` });
  }

  function tabla() {
    const s = S("ACU-05"), temas = S("ACU-07").filas.map((f) => f.nombre);
    const pend = `<span class="sin-av">pendiente de fuente</span>`;
    return P.card({ icono: "acuerdos", titulo: "Los proyectos de la Alcaldía en 2026", fuente: TB.lineaFuente(["ACU-05"]),
      cuerpo: P.tabla({
        filas: [...s.filas].sort((a, b) => b.numero - a.numero), item: (f) => `acuerdo:${f.numero}`, buscar: (f) => `${f.numero} ${f.nombre} ${f.titulo} ${f.tema}`,
        chips: [...S("ACU-09.fases").filas.map((x) => ({ t: x.etiqueta, f: (f) => f.fase === x.fase })), ...temas.map((t) => ({ t, f: (f) => f.tema === t }))],
        nota: "Tema estimado por el título. Fase y comisión: reporte de la persona de proyectos de acuerdo; sin fechas de cada etapa.",
        columnas: [
          { t: "N.º", num: true, f: (f) => `<span class="n">${f.numero}</span>` },
          { t: "Proyecto", f: (f) => `<span class="t">${esc(f.nombre)}</span><span class="m">${esc(f.tema)} (estimado)</span>` },
          { t: "Publicado", f: (f) => (f.publicado ? `<span class="n">${esc(TB.fechaCorta(f.publicado))}</span>` : "—") },
          { t: "Fase", f: (f) => (f.fase ? `<span class="pill ${f.fase === "acuerdo" ? "good" : f.fase === "por_abrir" ? "warn" : "data"}">${esc(f.fase_t)}</span>${f.acuerdo ? `<span class="m">Acuerdo ${esc(f.acuerdo)}</span>` : ""}` : pend) },
          { t: "Comisión", f: (f) => (f.fase ? esc(f.comision || "—") : pend) },
          { t: "Concejo", f: (f) => `<a class="go" href="${esc(f.enlace)}" target="_blank" rel="noopener">Ver lista ›</a>` },
        ] }) });
  }

  TB.vistas = TB.vistas || {};
  TB.vistas.acuerdos = ({ encabezado }) => encabezado + arriba() +
    `<section class="dc-f2">${temas()}${recientes()}${presente()}</section>
     ${fases()}
     <section class="grid2">${semestres()}<div class="card say-card">${P.say("concejo")}</div></section>
     ${P.alertas("acuerdos")}
     ${tabla()}`;
})();
