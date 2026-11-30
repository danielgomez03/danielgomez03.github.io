/* Seguimiento temporal del escritorio y el celular: hoy, la recuperación tras el terremoto del 10 de agosto de 2026.
   Mismo diseño que el kiosco (kiosco.js · temporal()): línea de tiempo, demoliciones como protagonistas, evaluación de
   edificaciones, ayudas y los tres paneles (Plan de Acción, vivienda y economía), aquí todos visibles y sin rotación.
   Fuente: presentación al Concejo del 27 de octubre (data/raw/temporal/terremoto.json). */
(() => {
  "use strict";
  const TB = window.TB, P = TB.p;
  const { esc } = TB;
  const S = (id) => (TB.serie(id) || { filas: [] });
  const v = (id) => (TB.valorDe(id) || {}).valor;

  function vista({ encabezado }) {
    const ed = v("TEM-02") || 1, tons = S("TEM-04.tipos").filas.slice(0, 6), maxt = tons[0] ? tons[0].toneladas : 1, hoy = TB.hoyISO();
    const viv = S("TEM-09.lineas").filas, maxv = Math.max(...viv.map((l) => l.valor), 1);
    const f = (ids) => TB.lineaFuente(ids);
    const tile = (id, t) => `<div class="dtem-t"><b>${P.num(id, "indicador", { grande: true })}</b><span>${t}</span></div>`;
    // Línea de tiempo: los hitos ya ocurridos llenos; el último ocurrido, resaltado; las proyecciones, huecas
    const hitos = S("TEM-00.hitos").filas, nHechos = hitos.filter((h) => h.fecha <= hoy).length;
    const linea = hitos.length ? `<section class="card dtem-tl-c" aria-label="Línea de tiempo"><div class="dtem-tl" style="--n:${hitos.length};--av:${hitos.length > 1 ? (Math.max(nHechos - 1, 0) / (hitos.length - 1)) * 100 : 0}%">${hitos.map((h, i) =>
      `<div class="dtem-h${h.fecha <= hoy ? " si" : ""}${i === nHechos - 1 ? " ult" : ""}"><i></i><b>${esc(h.etiqueta)}</b><span>${esc(h.texto)}</span></div>`).join("")}</div>
      <p class="src">${f(["TEM-00"])} · los hitos con círculo vacío son proyecciones</p></section>` : "";
    const dem = v("TEM-03") || 1, cob = v("TEM-05.cobrado_pct") || 0, rec = (v("TEM-07.rehabilitacion") || 0) / (v("TEM-07") || 1);
    const apr = v("TEM-09.apropiado") || 0, cos = v("TEM-09") || 1, cen = v("TEM-08.censo") || 1;

    const demoliciones = P.card({ icono: "proyectos", titulo: "Demoliciones y edificaciones", fuente: f(["TEM-02"]),
      cuerpo: `<div class="dtem-demo">
          <span class="dtem-e">Edificios demolidos</span>
          <div class="dtem-demo-g">${P.num("TEM-03.hechas", "indicador", { grande: true })}<span>de <strong>${P.num("TEM-03")}</strong> autorizados</span></div>
          <div class="dtem-duo" role="img" aria-label="Demoliciones: demolidos, en proceso y por demoler"><i class="g" style="width:${P.pct(v("TEM-03.hechas") / dem)}"></i><i class="w" style="width:${P.pct(v("TEM-03.proceso") / dem)}"></i></div>
          <div class="dtem-demo-l"><span><i class="dtem-c g"></i>Demolidos ${P.num("TEM-03.hechas")}</span><span><i class="dtem-c w"></i>En proceso ${P.num("TEM-03.proceso")}</span><span><i class="dtem-c"></i>Por demoler ${P.num("TEM-03.faltan")} <span class="dtem-rot">calculado</span></span></div>
        </div>
        <div class="dtem-ev"><span class="dtem-ev-h">Evaluación de ${P.num("TEM-02")} edificaciones · fase 1: ${P.num("TEM-02.fase1")} · fase 2: ${P.num("TEM-02.fase2")}</span>
          ${[["TEM-02.inspeccionada", "Inspeccionadas", "g"], ["TEM-02.restringido", "Uso restringido", "w"], ["TEM-02.inseguro", "Inseguras", "r"]].map(([id, t, c]) =>
            `<div class="dtem-ev-f ${c}"><span>${t}</span><div class="bar lg"><i class="${c}" style="width:${P.pct(v(id) / ed)}"></i></div><b>${P.num(id)}</b><em>${esc(TB.porcentaje(v(id) / ed))}</em></div>`).join("")}
        </div>` });

    const ayuda = P.card({ icono: "dinero", titulo: "¿Qué ayuda ha llegado?", fuente: f(["TEM-05"]),
      cuerpo: `<div class="dtem-anillo">${P.anillo({ frac: cob, tam: 124, grosor: 26, centro: P.num("TEM-05.cobrado_pct", "indicador", { grande: true }), color: "var(--good)", pista: "var(--track)", label: "Ayudas económicas cobradas" })}
          <span>de las ayudas económicas del primer corte <b>ya se cobraron</b>: ${P.num("TEM-05.cobrado")} de ${P.num("TEM-05")}</span></div>
        <div class="blk">${P.sub(`Donaciones · toneladas (${P.num("TEM-04.toneladas")} en total)`)}${tons.map((x) => P.hb(esc(x.nombre), x.toneladas / maxt, P.dato("TEM-04.tipos", esc(TB.nf(x.toneladas, 1)), "real"), "", { ancho: 190 })).join("")}</div>
        <p class="q">${P.num("TEM-04")} kits humanitarios: ${P.num("TEM-04.urbana")} en la zona urbana y ${P.num("TEM-04.rural")} en la rural</p>
        <div class="dtem-aloj"><div><b>${P.num("TEM-06.personas")}</b><span>personas (${P.num("TEM-06.familias")} familias) en ${P.num("TEM-06.hoteles")} hoteles</span></div>
          <div><b>${P.num("TEM-06.albergues")}</b><span>albergues activos de ${P.num("TEM-06.albergues_total")}</span></div></div>` });

    const pae = `<div class="dtem-p"><span class="dtem-e">Plan de Acción Específico</span><span class="dtem-g">${P.num("TEM-07", "indicador", { grande: true })}</span><span class="dtem-q">cuesta recuperar la ciudad · ${P.num("TEM-07.actividades")} actividades</span>
        <div class="dtem-duo"><i class="g" style="width:${P.pct(rec)}"></i><i class="b" style="width:${P.pct(1 - rec)}"></i></div>
        <p><i class="dtem-c g"></i>Recuperación temprana <b>${P.num("TEM-07.rehabilitacion")}</b></p><p><i class="dtem-c b"></i>Reconstrucción <b>${P.num("TEM-07.reconstruccion")}</b></p>
        <p class="src">${f(["TEM-07"])}</p></div>`;
    const vivienda = `<div class="dtem-p"><span class="dtem-e">Vivienda <span class="dtem-rot">estimado</span></span><span class="dtem-g">${P.num("TEM-09", "indicador", { grande: true })}</span><span class="dtem-q">es lo que se necesita</span>
        <div class="dtem-duo"><i class="w" style="width:${P.pct(Math.max(apr / cos, 0.012))}"></i></div>
        <p>Disponible hoy: <b>${P.num("TEM-09.apropiado")}</b></p><p>Falta: <b>${P.num("TEM-09.brecha")}</b> <span class="dtem-rot">estimado</span></p>
        <div class="dtem-viv">${viv.map((l) => `<p><span>${esc(l.nombre)}</span><b>${P.dineroDato("TEM-09.lineas", l.valor, "estimada")}</b></p>`).join("")}</div>
        <p class="src">${f(["TEM-09"])}</p></div>`;
    const economia = `<div class="dtem-p"><span class="dtem-e">Economía</span><span class="dtem-g">${P.num("TEM-08", "indicador", { grande: true })}</span><span class="dtem-q">negocios afectados, de ${P.num("TEM-08.censo")} censados</span>
        <div class="dtem-duo"><i class="r" style="width:${P.pct(v("TEM-08.no_operan") / cen)}"></i><i class="w" style="width:${P.pct(v("TEM-08.parcial") / cen)}"></i></div>
        <p><i class="dtem-c r"></i>No operan <b>${P.num("TEM-08.no_operan")}</b></p><p><i class="dtem-c w"></i>Operan a medias <b>${P.num("TEM-08.parcial")}</b></p>
        <p>Pérdidas: <b>${P.num("TEM-08.perdidas")}</b> <span class="dtem-rot">estimado</span></p>
        <p class="src">${f(["TEM-08"])}</p></div>`;

    return encabezado + `<div class="dtem">
      <section class="dtem-f1">
        <div class="dtem-dias"><b>${P.num("TEM-00.dias_desde", "indicador", { grande: true })}</b><span>días desde el terremoto · ${P.num("TEM-00")}</span></div>
        ${tile("TEM-01", `hogares damnificados · ${P.num("TEM-01.personas")} personas`)}${tile("TEM-05.cobrado", `ayudas económicas cobradas, de ${P.num("TEM-05")}`)}${tile("TEM-04", `kits entregados · ${P.num("TEM-04.toneladas")} toneladas`)}
      </section>
      ${linea}
      <section class="dtem-f2">${demoliciones}${ayuda}</section>
      <section class="dtem-f3" aria-label="Plan de Acción, vivienda y economía">${pae}${vivienda}${economia}</section>
      ${P.card({ icono: "check", titulo: "Registro de damnificados · correcciones", fuente: f(["TEM-01"]),
        cuerpo: `${P.hb("Resueltas", v("TEM-01.resueltas_pct"), P.num("TEM-01.resueltas"), "g", { ancho: 120 })}<p class="src">de ${P.num("TEM-01.gestionadas")} solicitudes gestionadas</p>` })}
      <div class="card say-card">${P.say("temporal", 4)}</div></div>`;
  }
  TB.vistas = TB.vistas || {};
  TB.vistas.temporal = vista;
})();
