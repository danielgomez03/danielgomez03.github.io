/* Prestadores de servicios (docs/ux/mockups-v2/Prestadores.dc.html con AJUSTES §2–§4).
   El perfil por sexo es sensible (Ley 1581): solo totales, grupos de menos de 5 ocultos y fuera en modo visitas. */
(() => {
  "use strict";
  const TB = window.TB, P = TB.p;
  const { esc } = TB;
  const S = (id) => (TB.serie(id) || { filas: [], tipo: "pendiente" });
  const v = (id) => (TB.valorDe(id) || {}).valor;
  const oculto = `<div class="visitas-msj">${TB.icono("ojo", 18)}<span>Oculto en modo visitas</span></div>`;

  function indicadores() {
    const sexo = TB.cifra("PRE-08.mujeres");
    const persona = (cls) => `<span class="ico sm fig ${cls}">${TB.icono("persona", 20)}</span>`;
    const k = (cls, etiqueta, id, ctx) => `<div class="kpi sensible"><div class="kpi-h">${persona(cls)}<span class="lbl">${etiqueta}</span></div>
        <span class="val">${P.num(id, "indicador", { grande: true })}</span><span class="ctx">${ctx}</span></div>`;
    return `<section class="grid4">
      ${P.kpi({ icono: "prestadores", etiqueta: "Contratos activos", id: "PRE-01", ctx: `${P.num("PRE-08.personas")} personas y ${P.num("PRE-01.empresas")} empresas` })}
      ${sexo ? k("d1", "Mujeres", "PRE-08.mujeres", `${P.num("PRE-08.mujeres_pct")} de quienes reportan sexo`)
        + k("d3", "Hombres", "PRE-08.hombres", `${P.num("PRE-08.hombres_pct")} de quienes reportan sexo`)
        + k("n", "Sin dato de sexo", "PRE-08.sin_dato", `${P.num("PRE-08.sin_dato_pct")} no lo reporta en SECOP`) : ""}
    </section>`;
  }

  function sexo() {
    if (!TB.cifra("PRE-08.mujeres")) return "";
    const tot = v("PRE-08.personas") || 1;
    const partes = [["PRE-08.mujeres", "d1", "Mujeres"], ["PRE-08.hombres", "d3", "Hombres"], ["PRE-08.sin_dato", "sd", "Sin dato"]];
    // 10 figuras: cada una = 10 % de las personas (redondeo por el mayor resto, para que sumen 10)
    const exactos = partes.map(([id]) => (v(id) / tot) * 10), base = exactos.map(Math.floor);
    exactos.map((x, i) => [x - base[i], i]).sort((a, b) => b[0] - a[0]).slice(0, 10 - base.reduce((a, b) => a + b, 0)).forEach(([, i]) => base[i]++);
    const figuras = partes.flatMap(([, cls], i) => Array(base[i]).fill(`<span class="persona ${cls}">${TB.icono("persona", 44)}</span>`)).join("");
    return P.card({ icono: "prestadores", titulo: "Mujeres y hombres", fuente: `personas naturales · ${TB.lineaFuente(["PRE-08.mujeres"])} · Ley 1581: solo totales`,
      q: "De cada 10 personas con contrato",
      cuerpo: `<div class="sensible blk-g"><div class="personas" role="img" aria-label="De cada 10 personas con contrato, por sexo">${figuras}</div>
        ${P.apilada(partes.map(([id, cls]) => ({ frac: v(id) / tot, clase: cls })), 34, "Por sexo")}
        ${P.leyenda(partes.map(([id, cls, t]) => ({ clase: cls, texto: t, valor: P.num(id) })))}</div>${oculto}
        ${P.pendiente("PRE-09")}${P.pendiente("PRE-10")}` });
  }

  function concentran() {
    const s = S("PRE-07"), top = s.filas.slice(0, 5), total = v("PRE-01") || 1, max = top[0] ? top[0].contratos : 1;
    const suma = top.reduce((a, f) => a + f.contratos, 0);
    const filas = top.map((f, i) => `<div class="prog rank de-rank"><span class="pos">${i + 1}</span><span class="t">${esc(f.corto)}<span class="m">${esc(TB.porcentaje(f.contratos / total))} de todos los contratos</span></span>
        <div class="bar lg"><i style="width:${P.pct(f.contratos / max)}"></i></div><span class="n">${P.dato("PRE-07", TB.entero(f.contratos), s.tipo)}</span></div>`).join("");
    return P.card({ icono: "meta", titulo: "Dónde se concentran: las 5 dependencias con más contratos", fuente: TB.lineaFuente(["PRE-07"]),
      cuerpo: `<div>${filas}</div><p class="src">Estas 5 suman ${P.dato("PRE-07", TB.entero(suma), s.tipo)} contratos: el ${esc(TB.porcentaje(suma / total))} del total.</p>` });
  }

  function vencen() {
    const s = S("PRE-05"), max = Math.max(...s.filas.map((m) => m.contratos), 1), actual = TB.hoyISO().slice(0, 7);
    const cols = s.filas.map((m) => `<div class="mc grande${m.mes === actual ? " hoy" : ""}"><span class="mc-n">${P.dato("PRE-05", TB.entero(m.contratos), s.tipo)}</span>
        <span class="mc-b" style="height:${Math.max(3, (m.contratos / max) * 150).toFixed(0)}px"></span><span class="mc-l">${TB.MESES_L[+m.mes.slice(5, 7) - 1]}${m.mes.slice(0, 4) !== actual.slice(0, 4) ? ` ${m.mes.slice(2, 4)}` : ""}</span></div>`).join("");
    const org = S("PRE-04.organismos").filas.filter((o) => o.contratos > 0).slice(0, 6), maxo = org[0] ? org[0].contratos : 1;
    return `<section class="card de-urge" aria-labelledby="de-urge-t">
      <div class="card-h"><h2 class="h-ico" id="de-urge-t">${P.ico("alerta", "", 18, true)}Lo urgente · ¿cuándo terminan los contratos?</h2><span class="src">${TB.lineaFuente(["PRE-05"])}</span></div>
      <div class="de-urge-g">
        <div class="de-urge-a">${P.anillo({ frac: v("PRE-04.pct") || 0, tam: 150, grosor: 30, centro: P.num("PRE-04.pct", "indicador", { grande: true }), color: "var(--warn-fill)", pista: "var(--track)", label: "Contratos que terminan en 30 días" })}
          <p><b>${P.num("PRE-04")}</b> de ${P.num("PRE-01")} contratos terminan en los próximos 30 días${TB.cifra("PRE-04.pico") ? `; ${P.num("PRE-04.pico")} el ${P.num("PRE-04.pico_fechas")}` : ""}.</p></div>
        <div class="blk">${P.sub("Por mes")}<div class="meses alto" role="img" aria-label="Contratos que terminan por mes">${cols}</div></div>
        <div class="blk">${P.sub("Dónde terminan · en 30 días")}${org.map((o) => P.hb(esc(o.corto), o.contratos / maxo, P.dato("PRE-04.organismos", TB.entero(o.contratos), "derivada"), "w", { ancho: 150 })).join("")}</div>
      </div></section>`;
  }

  // ¿Quiénes son y cuánto cuestan? Nivel del contrato (estimado) y valor por secretaría
  function quienes() {
    const nivel = S("PRE-06"), NIV = { "Profesional": ["d1", "profesional"], "Apoyo a la gestión": ["d3", "apoyo a la gestión"], "Técnico": ["d4", "técnico"] };
    const costo = [...S("PRE-07").filas].sort((a, b) => b.valor - a.valor).slice(0, 5), maxv = costo[0] ? costo[0].valor : 1;
    return P.card({ icono: "dinero", titulo: "¿Quiénes son y cuánto cuestan?", fuente: TB.lineaFuente(["PRE-02"]),
      cuerpo: `<div class="blk">${P.sub("Nivel del contrato", P.rotulo(nivel.rotulo || "estimado según el objeto"))}
          <div class="de-nivel">${nivel.filas.map((f) => `<div class="de-niv ${(NIV[f.nombre] || ["d2"])[0]}" style="flex:${f.pct}"><b>${P.dato("PRE-06", esc(TB.porcentaje(f.pct)), nivel.tipo)}</b><span>${esc((NIV[f.nombre] || [0, f.nombre])[1])}</span></div>`).join("")}</div></div>
        <div class="de-costo"><span class="de-costo-e">Cuánto cuestan los contratos activos</span><span class="de-costo-v">${P.num("PRE-02", "indicador", { grande: true })}</span>
          ${costo.map((f) => P.hb(esc(f.corto), f.valor / maxv, P.dineroDato("PRE-07", f.valor, "real"), "", { ancho: 150 })).join("")}</div>` });
  }

  function tabla() {
    const s = S("PRE-07"), en30 = Object.fromEntries(S("PRE-04.organismos").filas.map((f) => [f.nombre, f.contratos]));
    return P.card({ icono: "prestadores", titulo: "Todos los organismos", fuente: TB.lineaFuente(["PRE-07"]),
      cuerpo: P.tabla({
        filas: s.filas, item: (f) => `org:${f.nombre}`, buscar: (f) => `${f.nombre} ${f.corto}`,
        chips: [{ t: "Con vencimientos en 30 días", f: (f) => (en30[f.nombre] || 0) > 0 }, { t: "Más de 500 contratos", f: (f) => f.contratos > 500 }],
        columnas: [
          { t: "Organismo", f: (f) => `<span class="t">${esc(f.corto)}</span><span class="m">${esc(f.nombre)}</span>` },
          { t: "Contratos", num: true, f: (f) => P.dato("PRE-07", TB.entero(f.contratos), s.tipo) },
          { t: "Valor (millones de $)", num: true, f: (f) => P.dato("PRE-07", esc(TB.formatoDinero(f.valor, "tabla").texto), s.tipo) },
          { t: "Terminan en 30 días", num: true, f: (f) => P.dato("PRE-04.organismos", TB.entero(en30[f.nombre] || 0), "derivada") },
        ] }) });
  }

  TB.vistas = TB.vistas || {};
  TB.vistas.prestadores = ({ encabezado }) => encabezado + `<div class="de-prest">${indicadores()}</div>` +
    `${vencen()}
     <section class="grid2">${concentran()}${quienes()}</section>
     <section class="grid2">${sexo()}<div class="card say-card">${P.say("prestadores", ["PRE-F5", "PRE-F3", "PRE-F2", "PRE-F4"])}</div></section>
     ${P.alertas("prestadores")}
     ${tabla()}`;
})();
