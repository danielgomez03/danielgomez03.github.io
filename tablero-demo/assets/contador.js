/* Contador de días de gobierno (GEN-08, AJUSTES §9).
   Día de gobierno = días desde el inicio del periodo, contando hoy (1 ene 2024 = día 1).
   Faltan = días desde mañana hasta el fin del periodo, inclusive (hoy no cuenta) = total − día.
   Se calcula en el navegador con la fecha de Bogotá y se recalcula a medianoche sin recargar. */
(() => {
  "use strict";
  const TB = window.TB;
  const P = TB.CFG.periodo;

  function calcular(hoy = TB.hoyISO()) {
    const total = TB.diasEntre(P.inicio, P.fin) + 1;
    const dia = TB.diasEntre(P.inicio, hoy) + 1;
    const anio = Number(hoy.slice(0, 4));
    const estado = dia < 1 ? "antes" : dia > total ? "terminado" : "durante";
    const anioInicio = Number(P.inicio.slice(0, 4)), anioFin = Number(P.fin.slice(0, 4));
    const anios = [];
    for (let y = anioInicio; y <= anioFin; y++) {
      const desde = Math.max(0, TB.diasEntre(P.inicio, `${y}-01-01`));
      anios.push({ anio: y, desde: desde / total });
    }
    return { total, dia, faltan: total - dia, avance: Math.min(1, Math.max(0, dia / total)), estado, anio,
             faltanAnio: TB.diasEntre(hoy, `${anio}-12-31`), anios, ultimoAnio: anio === anioFin };
  }

  TB.enNavegador["GEN-08"] = () => calcular().faltan;
  TB.enNavegador["GEN-08.dia"] = () => calcular().dia;
  TB.enNavegador["GEN-08.faltan"] = () => calcular().faltan;
  TB.enNavegador["GEN-08.cierre"] = () => calcular().faltanAnio;

  const n = (v) => `<span class="n">${TB.entero(v)}</span>`;
  const barra = (c, marcas) => `<div class="periodo-barra" role="img" aria-label="${TB.porcentaje(c.avance)} del periodo">
      <i style="width:${(c.avance * 100).toFixed(2)}%"></i>
      ${marcas ? c.anios.map((a) => `<span class="marca" style="left:${(a.desde * 100).toFixed(2)}%">${a.anio}</span>`).join("") : ""}
    </div>`;
  const envolver = (variante, html) =>
    `<button type="button" class="contador ${variante}" data-cifra="GEN-08" data-tipo="derivada" aria-label="Contador de días de gobierno: ver fuente y cálculo">${html}</button>`;

  /** variante: "tarjeta" (Resumen del escritorio) · "kiosco" (encabezado) · "menu" (pie del menú) · "movil". */
  function html(variante) {
    const c = calcular();
    if (c.estado === "terminado") return envolver(variante, `<span class="ct-big">Periodo terminado</span><span class="ct-sub">${TB.esc(P.nombre)}</span>`);
    if (c.estado === "antes") return envolver(variante, `<span class="ct-big">Periodo por iniciar</span><span class="ct-sub">${TB.esc(P.nombre)}</span>`);
    const cierre = c.ultimoAnio ? "" : `Faltan ${n(c.faltanAnio)} días para cerrar ${c.anio}`;
    const diaDe = `Día ${n(c.dia)} de ${n(c.total)}`;
    if (variante === "kiosco")
      return envolver(variante, `<span class="ct-big">Faltan ${n(c.faltan)} días</span>
        <span class="ct-sub">${diaDe}</span>${barra(c, false)}`);
    if (variante === "menu")
      return envolver(variante, `<span class="ct-big">Faltan ${n(c.faltan)} días</span><span class="ct-sub">${diaDe}</span>${barra(c, false)}`);
    if (variante === "movil")
      return envolver(variante, `<span class="ct-l1">${TB.icono("calendario", 18)}<span>Faltan ${n(c.faltan)} días de gobierno</span></span>
        <span class="ct-sub">${diaDe} · ${n(Math.floor(c.avance * 100))} % del periodo</span>${barra(c, false)}`);
    return envolver(variante, `<span class="ct-eyebrow">${TB.icono("calendario", 16)}${TB.esc(P.nombre)}</span>
      <span class="ct-big">Faltan ${n(c.faltan)} <span class="u">días</span></span>
      <span class="ct-sub">${diaDe} · ${n(Math.floor(c.avance * 100))} % del periodo</span>
      ${barra(c, true)}
      ${cierre ? `<span class="ct-cierre">${cierre}</span>` : ""}`);
  }

  /** Pinta todos los [data-contador="variante"] y vuelve a pintarlos a medianoche. */
  let reloj = null;
  function montar(raiz = document) {
    raiz.querySelectorAll("[data-contador]").forEach((el) => { el.innerHTML = html(el.dataset.contador); });
    clearTimeout(reloj);
    reloj = setTimeout(() => montar(document), TB.msHastaMedianoche());
  }

  TB.contador = { calcular, html, montar };
})();
