/* Kiosco de la pantalla del despacho (OneScreen H4, 4K táctil con Android, o un PC con Chrome --kiosk).
   docs/ux/mockups-v2/Main.dc.html y Kiosco-*.dc.html con AJUSTES §2, §4, §5 y §9.
   - Lienzo fijo de 1920×1080 que se escala al viewport real (transform: scale), sin scroll; letra mínima de 18 px.
   - 5 pantallas que rotan cada config.kiosk.rotateSeconds; al tocar se queda; a los idleBackSeconds sin toques vuelve a rotar.
   - Modo visitas desde «Más ⋯» (no con toque largo); se apaga con PIN. Recarga sola a las 5:00 a. m. (Bogotá). */
(() => {
  "use strict";
  const TB = window.TB, P = TB.p;
  const { esc, icono } = TB;
  const K = TB.CFG.kiosk;
  // Autor del tablero: se define una sola vez (o en config, TB.CFG.autor) y queda en TB.autor para el escritorio.
  const AUTOR = Object.assign({ nombre: "Daniel Gómez Sermeño", cargo: "Científico de Datos · Secretaría de Gobierno", rol: "Diseño y desarrollo" }, TB.CFG.autor || {});
  TB.autor = AUTOR;
  const S = (id) => (TB.serie(id) || { filas: [], tipo: "pendiente" });
  const v = (id) => (TB.valorDe(id) || {}).valor;
  const $ = (s, el = document) => el.querySelector(s);

  // ── Piezas del kiosco ────────────────────────────────────────
  const card = (ic, titulo, cuerpo, derecha = "", cls = "") =>
    `<div class="k-card ${cls}"><div class="k-card-h"><h3>${P.ico(ic, "", 20, true)}${titulo}</h3>${/class="(rotulo|eg)/.test(derecha) ? derecha : ""}</div>
      <div class="k-card-b">${cuerpo}</div>${/class="(rotulo|eg)/.test(derecha) ? "" : `<div class="k-card-f">${derecha}</div>`}</div>`;
  const fuente = (ids) => `<span class="src">${TB.lineaFuente(ids)}</span>`;
  const fila = (etiqueta, frac, valor, cls = "", ancho = 210) =>
    `<div class="k-fila" style="grid-template-columns:${ancho}px minmax(0,1fr) auto"><span class="k-fila-l">${etiqueta}</span><div class="bar lg"><i class="${cls}" style="width:${P.pct(Math.max(frac, 0.008))}"></i></div><span class="k-fila-n">${valor}</span></div>`;
  const kpi = (ic, cls, etiqueta, id, ctx = "", { frac = null, barra = "", extra = "" } = {}) =>
    `<div class="k-kpi ${extra}"><div class="kpi-h">${P.ico(ic, cls, 22, true)}<span class="lbl">${esc(etiqueta)}</span></div>
      <span class="val">${P.num(id, "indicador", { grande: true })}</span>${frac != null ? `<div class="bar lg"><i class="${barra}" style="width:${P.pct(frac)}"></i></div>` : ""}<span class="ctx">${ctx}</span></div>`;
  // «Qué decir» NO va en el kiosco: es el guion del Secretario (escritorio y celular). El kiosco lo ven invitados.

  // ── 1. Resumen ───────────────────────────────────────────────
  function tile(clave, ic, titulo, pregunta, cuerpo, estado = clave) {
    return `<button type="button" class="k-tile" data-ir="${clave}">
      <div class="k-tile-h">${P.ico(ic, "", 24)}<div class="k-tile-t"><h3>${esc(titulo)}</h3><p>${esc(pregunta)}</p></div>${P.estado(estado)}</div>
      <div class="k-tile-b">${cuerpo}</div></button>`;
  }
  /** Listas que rotan de 3 en 3 (o de r.tam en r.tam) cada K.secretariasSegundos: [data-rota="clave"] + [data-rota-paso="clave"] («1/5»). */
  const ROTAS = {
    // Empréstito (Resumen): secretarías con crédito, de mayor a menor presupuesto, con su % pagado
    secretarias: {
      filas: () => [...S("EMP-07.organismos").filas].filter((o) => o.presupuesto > 0).sort((a, b) => b.presupuesto - a.presupuesto),
      fila: (o) => fila(esc(o.corto), o.presupuesto ? o.pagado / o.presupuesto : 0,
        P.dato("EMP-07.organismos", esc(TB.porcentaje(o.presupuesto ? o.pagado / o.presupuesto : 0)), "derivada"), "", 210),
    },
    // Empréstito: líneas de inversión de mayor a menor % pagado (las de igual % por dinero), de 6 en 6.
    // Una línea casi pagada (99,96 %) se muestra como 99 %: «100 %» solo si está pagada del todo.
    lineas: {
      tam: 6,
      filas: () => [...S("EMP-13").filas].sort((a, b) => b.pct_pagado - a.pct_pagado || b.presupuesto - a.presupuesto),
      fila: (l) => `<div class="ke-lin${l.pct_pagado > 0 ? "" : " cero"}" data-item="linea:${esc(l.bp)}">
          <span class="ke-lin-p">${P.dato("EMP-13", `${esc(TB.porcentaje(l.pct_pagado < 1 ? Math.min(l.pct_pagado, 0.994) : 1).replace(/\s*%$/, ""))}<span class="pc">%</span>`, "derivada")}</span>
          <span class="ke-lin-t"><span class="nm">${esc(l.nombre)}</span><small>${esc(l.organismo_corto)} · ${P.dineroDato("EMP-13", l.presupuesto, "real")}</small>
            <span class="bar"><i style="width:${P.pct(Math.max(l.pct_pagado, 0.004))}"></i></span></span></div>`,
    },
    // Prestadores: secretarías por valor de sus contratos activos, de mayor a menor (6 grupos = 30 s)
    costo: {
      filas: () => [...S("PRE-07").filas].sort((a, b) => b.valor - a.valor).slice(0, 18),
      fila: (o, max) => fila(esc(o.corto), o.valor / max, P.dineroDato("PRE-07", o.valor, "real"), "", 205),
      escala: (o) => o.valor,
    },
    // Prestadores: secretarías con contratos que terminan en 30 días, de mayor a menor
    vencen: {
      filas: () => S("PRE-04.organismos").filas.filter((o) => o.contratos > 0).slice(0, 18),   // 6 grupos = 30 s
      fila: (o, max) => fila(esc(o.corto), o.contratos / max, P.dato("PRE-04.organismos", TB.entero(o.contratos), "derivada"), "w", 140),
    },
  };
  function grupo(clave, n) {
    const r = ROTAS[clave], tam = r.tam || 3, todas = r.filas(), grupos = Math.max(1, Math.ceil(todas.length / tam)), g = ((n % grupos) + grupos) % grupos;
    const max = Math.max(...todas.map((o) => (r.escala ? r.escala(o) : o.contratos || 0)), 1);   // misma escala en todos los grupos
    // Grupos parejos (32 líneas en 6 grupos: 5 o 6 por grupo, nunca uno final con 2)
    return todas.slice(Math.round((g * todas.length) / grupos), Math.round(((g + 1) * todas.length) / grupos)).map((o) => r.fila(o, max)).join("");
  }
  function rotar(raiz) {
    raiz.querySelectorAll("[data-rota]").forEach((el) => {
      const clave = el.dataset.rota, paso = raiz.querySelector(`[data-rota-paso="${clave}"]`);
      const grupos = Math.ceil(ROTAS[clave].filas().length / (ROTAS[clave].tam || 3));
      let n = 0;
      const marcar = () => { if (paso) paso.textContent = grupos > 1 ? `${n % grupos + 1}/${grupos}` : ""; };
      marcar();
      if (grupos < 2) return;
      P.cada(() => {
        n++;
        el.classList.remove("k-rota-entra"); void el.offsetWidth;   // reinicia la animación de entrada
        el.innerHTML = grupo(clave, n);
        el.classList.add("k-rota-entra");
        marcar();
      }, K.secretariasSegundos * 1000);
    });
  }

  /** [data-desliza]: lista más alta que su ventana; baja despacio hasta el final y vuelve a subir (una ida y vuelta por cada vuelta de la pantalla). */
  function deslizar(raiz) {
    raiz.querySelectorAll("[data-desliza]").forEach((el) => {
      const i = el.firstElementChild, d = i.scrollHeight - el.clientHeight;
      if (!ANIM || d <= 2) return;
      const filas = Math.round(d / (i.scrollHeight / i.children.length));
      i.style.setProperty("--desliza", `-${d}px`);
      // baja y sube dentro de una vuelta de la pantalla, salvo que la lista pida su propia duración (data-desliza="segundos")
      i.style.animationDuration = `${Number(el.dataset.desliza) || Math.max(20, Math.min(K.rotateSeconds || 30, filas * 4))}s`;
      i.classList.add("anda");
    });
  }

  /** [data-giro]: bloques apilados que se turnan cada 5 s. */
  function giro(raiz) {
    raiz.querySelectorAll("[data-giro]").forEach((el) => {
      const hs = [...el.children]; let k = 0;
      if (hs[0]) hs[0].classList.add("on");
      if (hs.length > 1) P.cada(() => { hs[k].classList.remove("on"); k = (k + 1) % hs.length; hs[k].classList.add("on"); }, 5000);
    });
  }
  /** «Obra del momento» del mosaico Proyectos: nombre en negrita; dinero (o «renovación») y la etapa con su color. */
  function obraMomentoHTML(o) {
    if (!o) return "";
    const et = o.etapa === "sin" ? "Sin contratar" : (ETAPA_T[o.etapa] || o.etapa);
    return `<b class="k-om-n">${esc(P.nombreCorto(o.nombre))}</b>
      <span class="k-om-d">${o.asignado == null ? `<span class="k-om-m">renovación</span>` : `<span class="k-om-m" data-serie="SOB-08" data-tipo="real">${esc(P.milM(o.asignado))}</span>`}
        <span class="k-om-et" style="--c:${P.COLOR_ETAPA[o.etapa] || "#5B6470"}">${esc(et)}</span></span>`;
  }
  /** Mapa mini del mosaico Proyectos: puntos como en Proyectos y cada 5 s resalta otra obra (de mayor a menor dinero).
      ?quieto: no rota · ?sinanim: sin fundidos. Tocar el mosaico abre Proyectos en esa misma obra. */
  function obraMomento(raiz) {
    const el = raiz.querySelector(".k-om [data-mapa-obras]"), linea = raiz.querySelector(".k-om-l");
    if (!el || !linea) return;
    const fs = P.obrasConPunto(S("SOB-08").filas);
    const mapa = P.mapaObras(el, fs, { animar: ANIM, mini: true });
    let k = 0, tSale = null;
    const ver = (i, primera = false) => {
      k = i % fs.length;
      const o = fs[k], todas = S("SOB-08").filas;
      mapa.resaltar(o.id);
      if (todas.indexOf(o) >= 0) obraPos = todas.indexOf(o);   // al tocar el mosaico, Proyectos abre en esta obra
      const poner = () => { linea.innerHTML = obraMomentoHTML(o); linea.classList.remove("sale"); };
      clearTimeout(tSale);
      if (!ANIM || primera) return poner();
      linea.classList.add("sale");
      tSale = setTimeout(poner, 260);
    };
    ver(0, true);
    if (fs.length > 1 && !TB.params.has("quieto")) {
      const t = P.cada(() => { if (!linea.isConnected) { clearInterval(t); return; } ver(k + 1); }, 5000);
    }
  }
  /** Cada mosaico: zona de la cifra principal (misma altura en los 4, centrada) y debajo sus gráficas. */
  const cuerpo = (zona, resto) => `<div class="k-zona">${zona}</div><div class="k-resto">${resto}</div>`;
  function resumen() {
    // Empréstito: anillo centrado; cómo se ejecuta, dónde está el dinero y con qué bancos

    const emp = cuerpo(`<div class="emp-ring">${P.anillo({ frac: v("EMP-02.pct"), tam: 165, centro: P.num("EMP-02.pct", "indicador", { grande: true }), subtexto: "firmado", label: "Parte del crédito ya firmada" })}
        <div class="emp-leg"><span class="lg-i"><i class="d1"></i><span>Firmado<br>${P.num("EMP-02")}</span></span><span class="lg-i"><i class="d4"></i><span>Falta<br>${P.num("EMP-02.falta")}</span></span>
        <span class="lg-de">de ${P.num("EMP-01")}</span></div></div>`,
      `<div class="blk">${P.sub("Cómo se ejecuta el dinero de 2026")}
        ${fila("Con contrato", v("EMP-07.comprometido_pct"), P.num("EMP-07.comprometido_pct"), "", 180)}
        ${fila("Trabajo recibido", v("EMP-07.obligado_pct"), P.num("EMP-07.obligado_pct"), "d2", 180)}
        ${fila("<b>Ya pagado</b>", v("EMP-07.pagado_pct"), `<b>${P.num("EMP-07.pagado_pct")}</b>`, "d3", 180)}</div>
      <div class="blk">${P.sub("Dónde está el dinero · % pagado", `<span class="k-sub-r" data-rota-paso="secretarias"></span>`)}
        <div class="k-rota" data-rota="secretarias">${grupo("secretarias", 0)}</div></div>
      <div class="k-alarma">
        <span class="k-alarma-e">${icono("alerta", 20)}Por pagar en 2026</span>
        <span class="k-alarma-v">${P.num("EMP-07.por_pagar", "indicador", { grande: true })}</span>
        <span class="k-alarma-d">≈ <b>${P.num("EMP-07.por_dia", "frase")}</b> por día hasta el 31 dic · quedan ${P.num("GEN-08.cierre")} días</span>
      </div>`);

    // Proyectos: las obras que sigue el Secretario; etapa; mapa mini de obras con la «obra del momento»
    const tot = v("SOB-01") || 1;
    const caja = (id, t, cls, ic) => `<div class="stat ${cls}"><span class="stat-n">${icono(ic, 20)}${P.num(id)}</span><span class="stat-l">${esc(t)}</span></div>`;
    const obrasMapa = P.obrasConPunto(S("SOB-08").filas);
    const obr = v("SOB-01") == null ? cuerpo(P.pendiente("SOB-01"), "") : cuerpo(P.hero("SOB-01", "obras en seguimiento", 88),
      // Una cuadrito por obra, agrupados: en obra · en preparación · sin contratar (cada grupo con su cifra debajo)
      `<div class="k-o14" role="img" aria-label="Obras según su etapa">${[["SOB-03.obra", "en obra", "", "good"], ["SOB-03.en_tramite", "en preparación", "diseños, predios o licitación", "prep"], ["SOB-03.sin", "sin contratar", "", "bad"]]
        .filter(([id]) => (v(id) || 0) > 0).map(([id, t, s, c]) => `<div class="k-o14-g ${c}" style="flex:${Math.max(v(id), 2)}" data-lista="sob-${id === "SOB-03.en_tramite" ? "tramite" : `etapa:${id.split(".")[1]}`}">
          <div class="k-o14-b">${Array.from({ length: v(id) }, () => "<i></i>").join("")}</div>
          <span class="k-o14-n">${P.num(id)}</span><span class="k-o14-t">${esc(t)}</span>${s ? `<span class="k-o14-s">${esc(s)}</span>` : ""}</div>`).join("")}</div>
      ${obrasMapa.length ? `<div class="blk k-om">${P.sub("¿Dónde están?")}
        ${P.mapaObrasHTML(obrasMapa, [], { mini: true })}
        <div class="k-om-l" aria-live="off">${obraMomentoHTML(obrasMapa[0])}</div></div>` : ""}`);

    // Terremoto (seguimiento temporal, de último)
    const edT = v("TEM-02") || 1;
    const demT = v("TEM-03") || 1;
    const tem = TB.cifra("TEM-01") ? cuerpo(`${P.hero("TEM-01", "hogares damnificados", 88)}<span class="kr-per">${P.num("TEM-01.personas")} personas</span>`,
      `<div class="kr-dem" data-ir="temporal"><div class="kr-dem-g"><b>${P.num("TEM-03.hechas")}</b><span>edificios demolidos<small>de ${P.num("TEM-03")} autorizados · ${P.num("TEM-03.proceso")} en proceso</small></span></div>
        <div class="bar lg"><i style="width:${P.pct(v("TEM-03.hechas") / demT)}"></i></div></div>
      <div class="kr-b"><span class="kr-h">${P.num("TEM-02")} edificaciones evaluadas</span>
        ${[["TEM-02.inspeccionada", "Inspeccionadas", "g"], ["TEM-02.restringido", "Uso restringido", "w"], ["TEM-02.inseguro", "Inseguras", "r"]].map(([id, t, c]) => `<div class="kr-f ${c}"><span>${t}</span><div class="bar lg"><i style="width:${P.pct(v(id) / edT)}"></i></div><b>${P.num(id)}</b></div>`).join("")}</div>
      <div class="kr-b"><span class="kr-h">Ayudas entregadas</span>
        <div class="kr-a"><div><b>${P.num("TEM-05.cobrado")}</b><span>cobradas de ${P.num("TEM-05")} económicas</span></div><div><b>${P.num("TEM-04")}</b><span>kits · ${P.num("TEM-04.toneladas")} toneladas</span></div></div></div>
      <div class="k-giro" data-giro>
        <div class="k-g hot"><b>${P.num("TEM-06.personas")}</b><span>Personas en hoteles<small>${P.num("TEM-06.albergues")} albergues siguen activos</small></span></div>
        <div class="k-g eco"><b>${P.num("TEM-08")}</b><span>Negocios afectados<small>${P.num("TEM-08.no_operan")} no operan</small></span></div>
        <div class="k-g pres"><b>${P.num("TEM-07", "indicador", { grande: true })}</b><span>Plan de recuperación</span></div>
      </div>`) : "";

    // Concejo: 37 centrado; por mes; el último presentado, destacado
    const meses = S("ACU-01.por_mes"), maxm = Math.max(...meses.filas.map((m) => m.proyectos), 1), actual = TB.hoyISO().slice(0, 7);
    const ult = [...S("ACU-05").filas].sort((a, b) => b.numero - a.numero)[0];
    const pres = TB.cifra("ACU-01.presupuesto");
    const acu = cuerpo(P.hero("ACU-01", "proyectos de la Alcaldía", 88),
      `<div class="k-giro" data-giro>
        ${S("ACU-09.fases").filas.map((f) => `<div class="k-g ${f.fase}"><b>${P.dato("ACU-09.fases", TB.entero(f.proyectos), "real")}</b><span>${esc(f.etiqueta)}<small>${f.numeros.length ? `N.º ${f.numeros.slice(0, 6).join(", ")}${f.numeros.length > 6 ? "…" : ""}` : "ninguno por ahora"}</small></span></div>`).join("")}
        ${pres ? `<div class="k-g pres"><b>N.º ${P.num("ACU-01.presupuesto")}</b><span>Presupuesto ${esc(TB.textoCifra(TB.cifra("ACU-01.presupuesto_vigencia")))}<small>${esc(TB.textoCifra(TB.cifra("ACU-01.presupuesto_fase")))}</small></span></div>` : ""}
      </div>
      <div class="blk">${P.sub("Por mes en 2026")}<div class="meses k-meses">${meses.filas.map((m) => `<div class="mc${m.mes === actual ? " hoy" : ""}">
        <span class="mc-n">${P.dato("ACU-01.por_mes", TB.entero(m.proyectos), "derivada")}</span><span class="mc-b" style="height:${Math.max(4, (m.proyectos / maxm) * 100).toFixed(0)}px"></span><span class="mc-l">${esc(m.etiqueta)}</span></div>`).join("")}</div></div>
      ${ult ? `<div class="k-ultimo"><span class="k-ultimo-e">Último presentado · ${P.num("ACU-05.ultimo_fecha")}</span>
        <span class="k-ultimo-n"><small>Proyecto de acuerdo</small>N.º ${P.num("ACU-05.ultimo")}</span><span class="k-ultimo-t">${esc(ult.resumen || ult.nombre)}</span></div>` : ""}`);
    return {
      titulo: "Resumen", ic: "resumen", sub: "Secretaría de Gobierno · Alcaldía de Santiago de Cali",
      html: `<section class="k-tiles">
          ${tile("emprestito", "emprestito", "Empréstito", "¿Cómo va el crédito?", emp)}
          ${tile("proyectos", "proyectos", "Proyectos", "¿En qué van las obras?", obr, "kiosco-proyectos")}
          ${tile("acuerdos", "acuerdos", "Concejo", "¿Qué se presentó?", acu)}
          ${tem ? tile("temporal", "temporal", "Terremoto", "¿Cómo va la recuperación?", tem) : ""}
        </section>`,
      montar: (raiz) => {
        giro(raiz);
        obraMomento(raiz);
        // Cada 10 s vuelven a crecer las barras del Concejo y el semáforo del terremoto
        P.cada(() => raiz.querySelectorAll('.k-tile[data-ir="acuerdos"], .k-tile[data-ir="temporal"]').forEach((t) => { t.classList.remove("k-otra"); void t.offsetWidth; t.classList.add("k-otra"); }), 10000);
      },
    };
  }

  // ── 2. Empréstito ────────────────────────────────────────────
  function emprestito() {
    const tot = v("EMP-05") || 1;
    // 1 · El crédito: lo aprobado partido en firmado / falta por firmar, y lo pagado este año
    const firm = v("EMP-02.pct") || 0;
    const credito = `<section class="ke-cred">
        <div class="ke-apr" data-cifra="EMP-01" data-tipo="real">${P.ico("martillo", "", 22, true)}<span class="ke-l">Aprobado por el Concejo</span>
          <span class="ke-apr-v">${P.num("EMP-01", "indicador", { grande: true })}</span><span class="ke-s">${esc(TB.fuente("acuerdo").nombre)}</span></div>
        <div class="ke-barra" role="img" aria-label="Crédito aprobado: firmado y falta por firmar">
          <div class="ke-firm" style="flex:${firm}" data-lista="creditos"><span class="ke-l">Ya firmado con ${P.num("EMP-02.bancos")} bancos</span>
            <span class="ke-v">${P.num("EMP-02", "indicador", { grande: true })}</span><span class="ke-s">${P.num("EMP-02.pct")} de lo aprobado</span></div>
          <div class="ke-falta" style="flex:${1 - firm}" data-cifra="EMP-02.falta" data-tipo="derivada"><span class="ke-l">Falta por firmar</span>
            <span class="ke-v">${P.num("EMP-02.falta", "indicador", { grande: true })}</span><span class="ke-s">${P.num("EMP-02.falta_pct")} de lo aprobado</span></div>
        </div>
        <div class="ke-pag" data-cifra="EMP-06" data-tipo="real">${P.ico("dinero", "", 22, true)}<span class="ke-l">Ya pagado este año</span>
          <span class="ke-apr-v">${P.num("EMP-06", "indicador", { grande: true })}</span><span class="ke-s">${P.num("EMP-07.pagado_pct")} del dinero de 2026</span></div>
      </section>`;
    // 2 · Cómo se ejecuta: los 5 pasos en barras y lo pagado en cada corte
    const pasos = [["EMP-05", "1. Presupuesto del año", "", "lo que hay para gastar en 2026"],
                   ["EMP-07.cdp", "2. Reservado", "", "apartado para un gasto"],
                   ["EMP-07.comprometido", "3. Ya con contrato", "", "firmado con quien hace la obra"],
                   ["EMP-07.obligado", "4. Trabajo recibido", "d2", "obra o servicio entregado"],
                   ["EMP-07.pagado", "<b>5. Ya pagado</b>", "g", "dinero que ya se giró"]];
    const curva = S("EMP-10");
    const MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
    // Si los 3 cortes tienen la misma unidad («mil millones»), se escribe una sola vez en el subtítulo
    const unidades = [...new Set(curva.filas.map((p) => TB.formatoDinero(p.pagado).unidad))], unaUnidad = unidades.length === 1 ? unidades[0] : "";
    const c1 = card("tendencia", "¿Cómo se ejecuta el dinero de 2026?",
      `<div class="ke-pasos">${pasos.map(([id, t, c, q]) => fila(`${t}<small>${esc(q)}</small>`, v(id) / tot, P.num(id), c, 290)).join("")}</div>
       <div class="ke-cortes"><span class="ke-cortes-h">Pagado, sumando cada corte${unaUnidad ? ` <span>· en ${esc(unaUnidad)}</span>` : ""}</span>
         <div class="ke-tl${unaUnidad ? " sin-u" : ""}">${curva.filas.map((p) => `<div class="ke-tl-p"><i></i><span class="ke-tl-m">${MES[+p.periodo.slice(5, 7) - 1]} <small>${p.fuente === "cuipoPub" ? "Contraloría" : "Planeación"}</small></span>
           ${P.dineroDato("EMP-10", p.pagado, "real")}</div>`).join("")}</div></div>`,
      `${fuente(["EMP-05"])}<span class="src ke-res">El presupuesto incluye ${P.num("EMP-05.reservas", "frase")} de reservas de 2025</span>`);
    // 3 · Las líneas de inversión, de mayor a menor % pagado; cambian de 6 en 6 (ROTAS.lineas)
    const c2 = card("dinero", `Las ${TB.entero(ROTAS.lineas.filas().length)} líneas del crédito · de mayor a menor % pagado <span class="k-sub-r" data-rota-paso="lineas"></span>`,
      `<div class="ke-lins k-rota" data-rota="lineas">${grupo("lineas", 0)}</div>`,
      fuente(["EMP-13"]));
    // 4 · Bancos: bloques del tamaño de lo firmado con cada uno
    const bancos = S("EMP-08");
    const c3 = card("emprestito", "¿Con qué bancos firmamos?",
      `<div class="ke-bancos">${bancos.filas.map((b, k) => `<div class="ke-banco b${k}" style="flex:${b.valor}" data-lista="creditos"><span>${esc(b.nombre)}</span>${P.dineroDato("EMP-08", b.valor, "real")}</div>`).join("")}</div>`,
      fuente(["EMP-08"]));
    return {
      titulo: "Empréstito", ic: "emprestito", sub: "¿Cómo se está usando el crédito que aprobó el Concejo?", cls: "pg-emp",
      html: `${credito}<section class="k-cols" style="grid-template-columns:1.12fr 1.3fr 0.62fr">${[c1, c2, c3].map((c) => `<div class="k-col">${c}</div>`).join("")}</section>
        ${P.alertas("kiosco-emprestito", { max: 1, soloConDatos: true })}`,
    };
  }

  // ── 3. Proyectos: las obras que sigue el Secretario (SOB-*) ──
  // Etapas en el orden de la barra; «sin» = sin obra contratada hoy (sin contratos en SECOP, o los que tuvo ya terminaron).
  const ETAPAS = [["sin", "Sin obra contratada", "r"], ["licitacion", "Licitación", "d1"], ["disenos", "Diseños", "d2"],
                  ["predios", "Predios", "d3"], ["obra", "En obra", "g"]];
  const ETAPA_T = Object.fromEntries(ETAPAS.map(([k, t]) => [k, t]));
  /** «A, B y C» (o «… e IE …»). */
  const yLista = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} ${/^(i|hi(?!e))/i.test(l[l.length - 1].normalize("NFD")) ? "e" : "y"} ${l[l.length - 1]}`);
  const minus = (t) => (t ? t.charAt(0).toLowerCase() + t.slice(1) : "");
  let obraPos = 0;   // la tarjeta «Obra por obra» sigue donde quedó al volver a la página
  /** Aviso sobrio cuando la matriz de seguimiento tiene más de 30 días sin actualizar (Compromisos y «Obra por obra»). */
  function avisoMatriz(pie = false) {
    const f = TB.frescura("matriz");
    if (!(f.corte && f.dias > 30)) return "";
    const t = `Matriz sin actualizar desde el ${esc(TB.fechaCorta(f.corte))} · hace ${TB.entero(f.dias)} días`;
    return pie ? `<span class="fte k-aviso-pie">${icono("reloj", 18)}${t}</span>` : `<p class="k-aviso-m">${icono("reloj", 20)}${t}</p>`;
  }
  /** Cuerpo de «Obra por obra» para la obra i de la serie SOB-08. */
  function obraHTML(i) {
    const fs = S("SOB-08").filas, n = fs.length, o = fs[((i % n) + n) % n], hoy = TB.hoyISO();
    const f = (iso) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? TB.fechaCorta(iso) : esc(iso || ""));
    const fAnio = (iso) => TB.fechaCorta(iso, true);
    const plata = (v) => P.dineroDato("SOB-08", v, "real");
    const act = { sin: 0, disenos: 1, predios: 1, licitacion: 2, obra: 3 }[o.etapa] ?? 0;
    const pasos = ["Viabilidad", o.etapa === "predios" ? "Predios" : "Diseños", "Licitación", "En obra", "Entregada"];
    const paso = (t, k) => `<div class="ksb-paso${k < act ? " hecho" : k === act ? " ahora" : ""}"><i></i><span>${t}</span></div>`;
    const comp0 = (x) => (x.compartido ? ` · <span class="ksb-comp">${/^incluye/.test(x.compartido) ? "contrato que " : ""}${esc(x.compartido)}</span>` : "");
    // Un contrato o proceso de SECOP en una línea
    const linea = (x, conComp = true) => {
      const comp = (y) => (conComp ? comp0(y) : "");
      if (x.tipo === "proceso") return `${esc(minus(x.papel))} publicada el ${f(x.publicado)}, ${/^s[ií]$/i.test(x.adjudicado || "") ? "adjudicada" : "sin adjudicar"}${comp(x)}`;
      const fin = x.fecha_fin ? `, hasta el ${f(x.fecha_fin)}` : "";   // fecha final del contrato en SECOP
      return `${esc(minus(x.papel))}${x.valor ? ` (${plata(x.valor)})` : ""}${fin}${comp(x)}`;
    };
    const p0 = o.secop[0], h = o.hitos;
    const caja = (t, v) => `<div class="ksb-c"><span>${t}</span>${v}</div>`;
    const c1 = o.origen === "renovacion"
      ? caja("Hitos finalizados", h ? `<b>${P.dato("SOB-08", `${TB.entero(h.fin)} de ${TB.entero(h.total)}`, "real")}</b>` : `<b class="ksb-pend">Pendiente de fuente</b>`)
      : caja("Asignado del empréstito", o.asignado != null ? `<b>${plata(o.asignado)}</b>` : `<b class="ksb-pend">Pendiente de fuente</b>`);
    const c2 = p0 ? caja(esc(p0.papel), p0.valor ? `<b>${plata(p0.valor)}</b>` : `<b class="ksb-pend">Pendiente de fuente</b>`)
      : caja("SECOP II", `<b class="ksb-sin">Sin contratos ni procesos en SECOP</b>`);
    const r = [];
    if (o.origen === "renovacion") {
      // Siguiente hito de la matriz: «Cerramiento (en proceso, fecha estimada 30 jul)»; si la fecha ya dice «Pendiente …», va sola
      const fh = h && h.siguiente_fecha ? (/^\d{4}-/.test(h.siguiente_fecha) ? `fecha estimada ${f(h.siguiente_fecha)}` : minus(esc(h.siguiente_fecha))) : "";
      r.push(["Siguiente hito", h && h.siguiente ? `${esc(h.siguiente)} (${/^pendiente/i.test(fh) ? fh : [h.siguiente_estado, fh].filter(Boolean).join(", ")})` : "Pendiente de fuente"]);
      if (h && h.proceso) r.push(["En proceso", `${P.dato("SOB-08", TB.entero(h.proceso), "real")} ${h.proceso === 1 ? "hito" : "hitos"}`]);
    } else if (o.etapa === "sin" && p0) {
      // Tuvo contratos, pero ya terminaron: «Último contrato» y la nota de la ficha
      r.push(["Último contrato", linea(p0)]);
      if (o.nota) r.push(["Nota", esc(o.nota)]);
    } else {
      r.push(["Ahora", p0 ? linea(p0) : "sin contratos ni procesos en SECOP"]);
      if (o.secop[1]) r.push(["Antes", linea(o.secop[1], false)]);
    }
    if (o.etapa === "sin" && o.nota) { /* la nota ya ocupa la tercera línea */ }
    else if (o.etapa === "obra" && o.entrega_prevista) r.push(["Entrega prevista", `${fAnio(o.entrega_prevista)} · según la matriz`]);
    else if (o.inicio_previsto) r.push(["Inicio previsto", `${fAnio(o.inicio_previsto)} · según la matriz`]);
    else r.push(["Dónde", o.comuna ? `${esc(o.comuna)}${o.comuna_tipo === "estimada" ? ` <span class="rotulo">estimada</span>` : ""}` : "Pendiente de fuente"]);
    const chip = { obra: "g", licitacion: "w", sin: "r" }[o.etapa] || "d";
    return `<div class="ksb-top"><span class="ksb-pos">Obra ${TB.entero(fs.indexOf(o) + 1)} de ${TB.entero(n)}${o.por_confirmar ? "" : " · cambia cada 8 segundos"}</span><span class="ksb-chips">${o.por_confirmar ? `<span class="ksb-chip pc" title="${esc(o.por_confirmar)}">por confirmar</span>` : ""}<span class="ksb-chip ${chip}">${esc(ETAPA_T[o.etapa] || o.etapa)}</span></span></div>
      <div class="ksb-id"><p class="ksb-org">${o.origen === "emprestito" ? `${o.organismo ? `${esc(o.organismo)} · ` : ""}empréstito` : "Renovación urbana"}</p>
        <h4>${esc(o.nombre)}</h4><p class="ksb-det">${esc(o.detalle || "")}</p></div>
      <div class="ksb-pasos${o.etapa === "obra" ? " obra" : ""}">${pasos.map(paso).join("")}</div>
      <div class="ksb-cs">${c1}${c2}</div>
      <div class="ksb-r">${r.map(([t, x]) => `<p${t === "Antes" ? ' class="una"' : ""}><b>${t}:</b> ${x}</p>`).join("")}</div>
      <div class="ksb-puntos" aria-hidden="true">${fs.map((_, k) => `<i${fs[k] === o ? ' class="on"' : ""}></i>`).join("")}</div>`;
  }
  function proyectos() {
    const s = S("SOB-08"), fs = s.filas;
    if (!fs.length || v("SOB-01") == null) {
      return { titulo: "Proyectos", ic: "proyectos", sub: "¿En qué van las obras en seguimiento?", cls: "pg-obras",
        html: `<section class="k-cols"><div class="k-col">${card("proyectos", "Seguimiento de obras", P.pendiente("SOB-01") || `<div class="pend"><span><b>Pendiente de fuente</b></span></div>`)}</div></section>` };
    }
    const total = fs.length, nombres = (e) => fs.filter((o) => o.etapa === e).map((o) => o.nombre);
    // «Sin obra contratada»: las que no son colegios por su nombre y los colegios contados («y 2 colegios»)
    const sin = nombres("sin"), cole = sin.filter((x) => /^(IE|Colegio) /.test(x)), otras = sin.filter((x) => !cole.includes(x));
    const sinCtx = yLista(cole.length > 1 ? [...otras, `${TB.entero(cole.length)} colegios`] : sin);
    const nLic = v("SOB-07") || 0, mismaFecha = v("SOB-07.desde") === v("SOB-07.hasta");
    const licCtx = nLic ? `${P.num("SOB-07")} ${nLic === 1 ? "licitación publicada" : "licitaciones publicadas"} ${mismaFecha ? "el" : "desde el"} ${P.num("SOB-07.fecha")}` : "ninguna licitación abierta en SECOP";
    const asig = TB.cifra("SOB-02") && v("SOB-02") != null ? ` · ${P.num("SOB-02")} asignados` : "";
    const g = ETAPAS.map(([k, t, c]) => ({ k, t, c, n: v(`SOB-03.${k}`) || 0 }));
    const c1 = card("calendario", "¿En qué etapa van?",
      `<p class="k-q">Las ${P.num("SOB-01")} obras según sus contratos y procesos en SECOP</p>
       ${P.apilada(g.map((x) => ({ frac: x.n / total, clase: x.c })), 30, "Obras según su etapa")}
       <div class="k-cajas">${g.map((x) => `<div class="k-caja" data-lista="sob-etapa:${x.k}"><span class="lbl"><i class="cuadro ${x.c}"></i>${esc(x.t)}</span><span class="n">${P.num(`SOB-03.${x.k}`)}</span></div>`).join("")}</div>`,
      fuente(["SOB-07"]));
    // Mapa de obras: un punto por obra en el centro de su comuna (color = etapa, tamaño = dinero), sincronizado con «Obra por obra»
    const estimadas = fs.filter((o) => o.comuna && o.comuna_tipo === "estimada").length;
    const c2 = card("meta", "¿Dónde están las obras?", P.mapaObrasHTML(fs, ETAPAS.map(([k, t]) => [k, k === "sin" ? "Sin contratar" : t])),
      `<span class="src">IDESC · SECOP II · fuentes públicas</span>`, "k-card-mapa");
    // Si la matriz está vieja, el pie lo dice en lugar de «Matriz de seguimiento · fecha» (no le quita alto a la obra)
    const pieObra = avisoMatriz(true) || TB.lineaFuente(["SOB-08"]);   // SECOP II ya va al pie de «¿En qué etapa van?»
    const c3 = card("meta", "Obra por obra", `<div class="ksb" data-obra>${obraHTML(obraPos)}</div>`,
      `<span class="src">${pieObra}</span>`, "k-card-obra");
    return {
      titulo: "Proyectos", ic: "proyectos", sub: "¿En qué van las obras en seguimiento?",
      kpis: [kpi("proyectos", "", "Seguimiento de obras", "SOB-01", `${P.num("SOB-01.emprestito")} del empréstito${asig}`),
             kpi("check", "g", "En obra", "SOB-03.obra", esc(yLista(nombres("obra")))),
             kpi("reloj", "n", "En diseños, predios o licitación", "SOB-03.en_tramite", licCtx),
             kpi("pausa", "r", "Sin obra contratada", "SOB-03.sin", esc(sinCtx))],
      cols: [c1, c2, c3], anchos: "0.86fr 1.19fr 1.15fr", alertas: "kiosco-proyectos", cls: "pg-obras",
      montar: (raiz) => {
        const el = raiz.querySelector("[data-obra]");
        const mapa = P.mapaObras(raiz.querySelector("[data-mapa-obras]"), fs, { animar: ANIM });
        mapa.resaltar(fs[obraPos % total].id);
        if (!el || total < 2) return;
        let t = null, tSale = null;
        // Cambio suave: la obra que sale se desvanece hacia la izquierda y la nueva entra deslizándose (~400 ms). ?sinanim: directo.
        const mostrar = (k) => {
          obraPos = ((k % total) + total) % total;
          const poner = () => { el.classList.remove("sale", "entra"); el.innerHTML = obraHTML(obraPos); mapa.resaltar(fs[obraPos].id); if (ANIM) { void el.offsetWidth; el.classList.add("entra"); } };
          clearTimeout(tSale);
          if (!ANIM) return poner();
          el.classList.remove("entra"); el.classList.add("sale");
          tSale = setTimeout(poner, 160);
        };
        const andar = () => { if (t) clearInterval(t); if (!TB.params.has("quieto")) t = P.cada(() => mostrar(obraPos + 1), 8000); };
        el.addEventListener("click", (e) => { if (e.target.closest("[data-cifra], [data-serie]")) return; mostrar(obraPos + 1); andar(); });
        andar();
      },
    };
  }

  // ── 4. Prestadores ───────────────────────────────────────────
  function prestadores() {
    const org = S("PRE-07"), total = v("PRE-01") || 1, max = org.filas[0] ? org.filas[0].contratos : 1;
    // Toda la tabla en una ventana que baja despacio: llega al final justo cuando la pantalla cambia (60 s de ida y vuelta)
    const c1 = card("meta", `Dónde se concentran · ${TB.entero(org.filas.length)} dependencias`, `<div class="k-desliza llena" data-desliza="60"><div class="k-desliza-i">${org.filas.map((f, i) => `<div class="k-rank"><span class="pos">${i + 1}</span><span class="t">${esc(f.corto)}<small>${esc(TB.porcentaje(f.contratos / total))} de todos</small></span>
        <div class="bar lg"><i style="width:${P.pct(f.contratos / max)}"></i></div><span class="n">${P.dato("PRE-07", TB.entero(f.contratos), "real")}</span></div>`).join("")}</div></div>`, fuente(["PRE-07"]));
    const nivel = S("PRE-06"), NIV = { "Profesional": ["d1", "profesional"], "Apoyo a la gestión": ["d3", "apoyo"], "Técnico": ["d4", "técnico"] };
    // 2 · Cuánto cuestan: valor total y las 3 secretarías con más dinero en contratos
    const c2 = card("prestadores", "¿Quiénes son?",
      `<div class="blk">${P.sub(`Nivel del contrato <span class="k-sub-r">· según el objeto</span>`)}
         ${P.apilada(nivel.filas.map((f) => ({ frac: f.pct, clase: (NIV[f.nombre] || ["d2"])[0] })), 26, "Nivel estimado")}
         ${P.leyenda(nivel.filas.map((f) => ({ clase: (NIV[f.nombre] || ["d2"])[0], texto: (NIV[f.nombre] || [0, f.nombre])[1], valor: P.dato("PRE-06", esc(TB.porcentaje(f.pct)), "estimada") })))}</div>
       <div class="k-costo">
         <span class="k-costo-e">Cuánto cuestan los contratos activos <span class="k-costo-p" data-rota-paso="costo"></span></span>
         <span class="k-costo-v">${P.num("PRE-02", "indicador", { grande: true })}</span>
         <div class="k-rota" data-rota="costo">${grupo("costo", 0)}</div>
       </div>`,
      `<span class="src">${TB.lineaFuente(["PRE-02"])}</span>`);

    // 1 · Más de la mitad termina en 30 días (anillo) · por mes · 3 · dónde terminan más
    const todos = S("PRE-05").filas, meses = todos.slice(0, 3);
    const maxm = Math.max(...meses.map((m) => m.contratos), 1);
    const MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
    const frac30 = v("PRE-04.pct") || 0;
    const c3 = card("calendario", "¿Cuándo terminan?",
      `<div class="k-anillo30">${P.anillo({ frac: frac30, tam: 124, centro: P.num("PRE-04.pct", "indicador", { grande: true }), color: "var(--warn-fill)", pista: "var(--track)", label: "Contratos que terminan en 30 días" })}
         <span class="k-anillo30-t"><b>${P.num("PRE-04")}</b> de ${P.num("PRE-01")} contratos terminan en los próximos 30 días</span></div>
       <div class="blk">${P.sub("Por mes")}${meses.map((m) => fila(MES[+m.mes.slice(5, 7) - 1], m.contratos / maxm, P.dato("PRE-05", TB.entero(m.contratos), "derivada"), "", 140)).join("")}</div>
       <div class="blk">${P.sub("Dónde terminan · en 30 días", `<span class="k-sub-r" data-rota-paso="vencen"></span>`)}
         <div class="k-rota" data-rota="vencen">${grupo("vencen", 0)}</div></div>`,
      fuente(["PRE-05"]));
    return {
      titulo: "Prestadores de servicios", ic: "prestadores", sub: "¿Cuántas personas trabajan con la Alcaldía por contrato?",
      kpis: [kpi("prestadores", "", "Contratos activos", "PRE-01", `${P.num("PRE-08.personas")} personas y ${P.num("PRE-01.empresas")} empresas`),
             kpi("persona", "", "Mujeres", "PRE-08.mujeres", `${P.num("PRE-08.mujeres_pct")} de quienes reportan sexo`, { extra: "sensible" }),
             kpi("persona", "n", "Hombres", "PRE-08.hombres", `${P.num("PRE-08.hombres_pct")} de quienes reportan sexo`, { extra: "sensible" }),
             kpi("dinero", "", "Valor de los contratos", "PRE-02", "contratos activos", { extra: "solo-visitas" }),
             kpi("calendario", "", "Terminan en 30 días", "PRE-04", "fecha de fin en SECOP", { extra: "solo-visitas" }),
             ],
      cols: [c1, c2, c3], anchos: "1fr 1fr 1fr", alertas: "kiosco-prestadores", cls: "pg-prest",
    };
  }

  // ── Página de proyectos: #credito va en la rotación ──
  // A · ¿En qué se invierte el crédito? Secretarías del tamaño de su presupuesto + un proyecto destacado cada 6 s
  let nCredito = 0;
  function credito() {
    const lin = [...S("EMP-13").filas].sort((a, b) => b.presupuesto - a.presupuesto), orgs = S("EMP-07.organismos").filas;
    const dest = (k) => {
      const l = lin[k % lin.length], sin = Math.max(l.presupuesto - l.comprometido, 0), fp = l.pagado / l.presupuesto, fc = (l.comprometido - l.pagado) / l.presupuesto;
      const otros = lin.filter((x) => x.organismo === l.organismo && x !== l).slice(0, 3);
      return `<div class="kx-dest-h"><span class="kx-chip">${esc(l.organismo_corto)}</span><span class="kx-paso">Proyecto ${TB.entero((k % lin.length) + 1)} de ${TB.entero(lin.length)}</span></div>
        <h2 class="kx-dest-t" data-item="linea:${esc(l.bp)}">${esc(l.oficial || l.nombre)}</h2>
        ${l.beneficia ? `<div class="kx-ben"><span class="kx-ben-i">${icono("prestadores", 44)}</span><div><span class="kx-ben-h">A quién beneficia</span><b>${esc(l.beneficia)}</b>
          <small>estimado por el nombre del proyecto</small></div></div>` : ""}
        <div class="kx-dest-q"><div><span>Quién lo hace</span><b>${esc(l.organismo)}</b></div><div><span>Código del proyecto</span><b class="mono">${esc(l.bp)}</b></div></div>
        <div class="kx-dest-v"><span>Dinero del crédito para <b>este proyecto</b> en 2026</span>${P.dineroDato("EMP-13", l.presupuesto, "real")}
          <small>${esc(TB.porcentaje(l.presupuesto / (v("EMP-05") || 1)))} de todo el dinero del crédito de 2026 (${esc(TB.formatoDinero(v("EMP-05"), "frase").texto)})</small></div>
        <div class="kx-barra"><i class="g" style="width:${P.pct(fp)}"></i><i class="d" style="width:${P.pct(Math.max(fc, 0))}"></i></div>
        <div class="kx-leg"><span class="kx-leg-h">De ese dinero:</span><span><i class="g"></i>Ya pagado <b>${P.dineroDato("EMP-13", l.pagado, "real")}</b> · ${esc(TB.porcentaje(fp))}</span>
          <span><i class="d"></i>Con contrato, sin pagar <b>${P.dineroDato("EMP-13", Math.max(l.comprometido - l.pagado, 0), "derivada")}</b></span>
          <span><i class="t"></i>Sin contratar <b>${P.dineroDato("EMP-13", sin, "derivada")}</b></span></div>
        <div class="kx-otros"><span class="kx-otros-h">Siguen en la lista${otros.length ? ` · ${esc(l.organismo_corto)} tiene ${TB.entero(lin.filter((x) => x.organismo === l.organismo).length - 1)} ${lin.filter((x) => x.organismo === l.organismo).length - 1 === 1 ? "proyecto" : "proyectos"} más` : ""}</span>
          ${[1, 2, 3].map((d) => lin[(k + d) % lin.length]).map((o) => `<div><span>${esc(o.nombre)} <small>· ${esc(o.organismo_corto)}</small></span>${P.dineroDato("EMP-13", o.presupuesto, "real")}</div>`).join("")}</div>`;
    };
    const html = `<section class="kx-cred">
        <div class="kc-card kx-orgs"><div class="kc-h"><h3>Las ${TB.entero(orgs.length)} secretarías con recursos del crédito</h3><span>del tamaño de su presupuesto 2026</span></div>
          <div class="kx-tree" role="img" aria-label="Secretarías del tamaño de su presupuesto del crédito"></div></div>
        <div class="kx-dest" data-entra>${dest(nCredito)}</div>
      </section>`;
    const montar = (raiz) => {
      const el = raiz.querySelector(".kx-tree"), caja = raiz.querySelector(".kx-dest");
      const COL = ["#1F4E79", "#2A5A87", "#356794", "#4373A0", "#5380AB", "#6890B7"];
      const tot = orgs.reduce((a, o) => a + o.presupuesto, 0);
      const datos = (org) => orgs.map((o, i) => ({ name: o.corto, value: o.presupuesto, label: { show: o.presupuesto / tot > 0.035 },
        itemStyle: { color: COL[Math.min(i, COL.length - 1)], borderColor: o.nombre === org ? "#C77D16" : "#FBFAF7", borderWidth: o.nombre === org ? 8 : 3 } }));
      const g = P.grafico(el, { series: [{ type: "treemap", roam: false, nodeClick: false, breadcrumb: { show: false }, width: "100%", height: "100%", top: 0, left: 0,
        itemStyle: { gapWidth: 3, borderRadius: 10 }, data: datos(lin[nCredito % lin.length].organismo),
        label: { show: true, overflow: "truncate", fontSize: 21, fontWeight: 700, color: "#fff", lineHeight: 26,
                 formatter: (p) => `${p.name}\n{v|${TB.formatoDinero(p.value, "frase").texto}}`, rich: { v: { fontSize: 19, fontWeight: 500, color: "#DDE6EF" } } } }] });
      P.cada(() => {
        nCredito++;
        caja.classList.remove("kx-entra"); void caja.offsetWidth;
        caja.innerHTML = dest(nCredito); caja.classList.add("kx-entra");
        if (g) g.setOption({ series: [{ data: datos(lin[nCredito % lin.length].organismo) }] });
      }, 6000);
    };
    return { titulo: "¿En qué se invierte el crédito?", ic: "emprestito", sub: "Los proyectos del empréstito, quién los hace y cómo van", html, montar };
  }

  // ── Compromisos: lo que Gobierno tiene a cargo o en seguimiento y los pedidos del Alcalde (matriz de seguimiento) ──
  // Nombres de responsables: sí se muestran (decisión de Daniel, 4 nov 2026). Sin «Qué decir».
  const CMP_EST = [["finalizado", "Finalizado", "g"], ["en_proceso", "En proceso", "w"], ["pendiente", "Pendiente", "r"], ["sin_reporte", "Sin reporte", "neu"]];
  const CMP_COLOR = { g: "var(--good)", w: "var(--warn-fill)", r: "var(--bad)", neu: "var(--porcargar)" };
  // Personas: iniciales en un círculo de color fijo por persona (el mismo en «Lo más urgente» y en «¿Quién los tiene?»)
  const AV_COLORES = ["#1F4E79", "#0F6B4F", "#5B4B8A", "#3E6E99", "#4A5563", "#7A4A2E"];   // todos con letra blanca AA
  const sinTilde = (t) => (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  function avatar(nombre) {
    const pal = (nombre || "").split(/\s+/).filter((w) => w && !/^(de|del|la|las|los|y)$/i.test(w));
    const ini = pal.slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("") || "?";
    let h = 0; for (const c of sinTilde(nombre)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return `<span class="kcm-av" style="--c:${AV_COLORES[h % AV_COLORES.length]}" aria-hidden="true">${esc(ini)}</span>`;
  }
  /** Chips de persona: hasta 2 (iniciales + nombre completo) y «+N» si hay más. */
  function chipsPersonas(x) {
    const ps = (x.personas || []).filter(Boolean);
    if (!ps.length) {
      const t = x.responsable && x.responsable !== "Por asignar" ? x.responsable : "Responsable por asignar";
      return `<span class="kcm-pc mute"><span class="kcm-av" aria-hidden="true">?</span><b>${esc(t)}</b></span>`;
    }
    return ps.slice(0, 2).map((n) => `<span class="kcm-pc">${avatar(n)}<b>${esc(n)}</b></span>`).join("")
      + (ps.length > 2 ? `<span class="kcm-mas-p" title="${esc(ps.slice(2).join(", "))}">+${TB.entero(ps.length - 2)}</span>` : "");
  }
  const CMP_CHIP = { "Pendiente": "bad", "En proceso": "warn", "Finalizado": "good" };
  /** Riesgo alto primero, luego vencidos, luego por fecha límite (sin fecha al final). Sin los finalizados. */
  const urgentes = () => S("CMP-08").filas.filter((x) => x.estado !== "Finalizado")
    .sort((a, b) => (a.riesgo !== "Alto") - (b.riesgo !== "Alto") || (!a.vencido) - (!b.vencido) || (a.limite || "9999").localeCompare(b.limite || "9999"));
  const cmpId = (x) => `cmp:${x.origen}-${x.item}`;
  /** Días de retraso (o los que faltan) contra la fecha del día: «+99 días / vencido el 28 jul», «faltan 12 días», «Sin fecha». */
  function cmpFecha(x) {
    if (!x.limite) return `<span class="kcm-d mute"><b>Sin fecha</b><small>${/permanente/i.test(x.limite_texto || "") ? "seguimiento permanente" : "por definir"}</small></span>`;
    const d = TB.diasDesdeHoy(x.limite), dias = (n) => `${P.dato("CMP-08", TB.entero(n), "derivada")} ${n === 1 ? "día" : "días"}`;
    if (d < 0) return `<span class="kcm-d bad"><b>+${dias(-d)}</b><small>vencido el ${esc(TB.fechaCorta(x.limite))}</small></span>`;
    if (d === 0) return `<span class="kcm-d warn"><b>Vence hoy</b><small>${esc(TB.fechaCorta(x.limite))}</small></span>`;
    return `<span class="kcm-d"><b>faltan ${dias(d)}</b><small>hasta el ${esc(TB.fechaCorta(x.limite))}</small></span>`;
  }
  const cmpEstado = (x) => `<span class="kcm-chip ${CMP_CHIP[x.estado] || "mute"}">${esc(x.estado)}</span>`;
  /** Una fila de «Lo más urgente»: etiqueta (tema) arriba · qué (1–2 líneas) · persona(s) protagonista(s) y dependencia ·
      a la derecha los días de retraso grandes y el estado con su %. dest (texto, puede ser ""): la destacada del grupo, en tarjeta oscura. */
  function cmpFila(x, dest = null) {
    const av = x.avance, dep = x.dep_principal || x.dependencia || "";
    const tema = x.tema && sinTilde(x.tema) !== sinTilde(dep) ? x.tema : "";
    const tag = [dest ? `<b class="kcm-tag-d">${esc(dest)}</b>` : "", x.origen === "alcalde" ? `<span class="kcm-tag-a">Pedido del Alcalde</span>` : "",
      tema ? `<span class="kcm-tag-t">${esc(tema)}</span>` : ""].filter(Boolean).join(`<span class="kcm-tag-s">·</span>`);
    const est = `${esc(x.estado || "Sin reporte")}${av ? ` · ${P.dato("CMP-08", `${TB.entero(Math.round(av * 100))} %`, "real")}` : ""}`;
    return `<div class="kcm-f ${CMP_CHIP[x.estado] || "mute"}${dest != null ? " dest" : ""}" data-item="${esc(cmpId(x))}" role="button" tabindex="0">
        <div class="kcm-t">${tag ? `<p class="kcm-tag">${tag}</p>` : ""}<h4>${esc(x.desc)}</h4>
          <div class="kcm-pp">${chipsPersonas(x)}${dep && !/^por asignar$/i.test(dep) ? `<span class="kcm-dep">${esc(dep)}</span>` : ""}</div></div>
        <div class="kcm-r">${cmpFecha(x)}<span class="kcm-est ${CMP_CHIP[x.estado] || "mute"}">${est}</span></div></div>`;
  }
  let cmpPos = 0;   // «Lo más urgente» sigue en su grupo al volver a la página
  const CMP_TAM = 4;
  function cmpGrupo(g) {
    const u = urgentes(), n = Math.max(1, Math.ceil(u.length / CMP_TAM)), k = ((g % n) + n) % n;
    const grupo = u.slice(k * CMP_TAM, (k + 1) * CMP_TAM);
    // Destacada: la de más días de retraso del grupo («El más atrasado»); si ninguna está vencida, la primera del orden
    const atraso = (x) => (x.limite ? -TB.diasDesdeHoy(x.limite) : -Infinity);
    const i0 = grupo.reduce((m, x, i) => (atraso(x) > atraso(grupo[m]) ? i : m), 0);
    const d = grupo[i0], resto = grupo.filter((_, i) => i !== i0);
    const dest = !d ? "" : atraso(d) > 0 ? (k === 0 ? "El más atrasado" : "El más atrasado del grupo") : d.riesgo === "Alto" ? "Riesgo alto" : "";
    return `<div class="kcm-l">${d ? cmpFila(d, dest) : ""}${resto.map((x) => cmpFila(x)).join("")}</div>
      <div class="kcm-pie"><span>Grupo ${TB.entero(k + 1)} de ${TB.entero(n)}</span>
        <span class="kcm-puntos" aria-hidden="true">${Array.from({ length: n }, (_, j) => `<i${j === k ? ' class="on"' : ""}></i>`).join("")}</span></div>`;
  }
  function compromisos() {
    const fs = S("CMP-08").filas;
    if (!fs.length || v("CMP-01") == null) {
      return { titulo: "Compromisos", ic: "check", sub: "Lo que la Secretaría de Gobierno tiene a cargo o en seguimiento, y lo que pidió el Alcalde",
        html: `<section class="k-cols"><div class="k-col">${card("check", "Compromisos", P.pendiente("CMP-01") || `<div class="pend"><span><b>Pendiente de fuente</b></span></div>`)}</div></section>` };
    }
    const total = v("CMP-01") || 1;
    // ¿Cómo van?
    const c1 = card("check", "¿Cómo van?",
      `<div class="kcm-dona">${P.anillo({ segs: CMP_EST.map(([k, , c]) => ({ frac: (v(`CMP-02.${k}`) || 0) / total, color: CMP_COLOR[c] })), tam: 232, grosor: 24, pista: "var(--track)",
           centro: P.num("CMP-01", "indicador", { grande: true }), subtexto: "compromisos", label: "Compromisos según su estado" })}
         <ul class="kcm-ley">${CMP_EST.map(([k, t, c]) => `<li><i class="cuadro ${c}"></i><span>${t}</span>${P.num(`CMP-02.${k}`)}</li>`).join("")}</ul></div>
       <p class="kcm-orig">${P.num("CMP-01.matriz")} de la matriz · ${P.num("CMP-01.alcalde")} pedidos del Alcalde</p>
       <div class="kcm-cajas">
         <div class="kcm-caja w" data-lista="cmp-alto">${P.num("CMP-03")}<span>abiertos con riesgo alto</span></div>
         <div class="kcm-caja r" data-lista="cmp-vencidos">${P.num("CMP-04")}<span>con la fecha límite vencida</span></div>
         <div class="kcm-caja" data-lista="cmp-sin-fecha">${P.num("CMP-05")}<span>sin fecha definida</span></div>
         <div class="kcm-caja" data-lista="cmp-sin-reporte">${P.num("CMP-06")}<span>sin estado reportado</span></div></div>`,
      fuente(["CMP-01"]), "kcm-c1");
    // Lo más urgente
    const c2 = card("alerta", "Lo más urgente",
      `${avisoMatriz()}<div class="kcm-urg" data-cmp-urg>${cmpGrupo(cmpPos)}</div>`,
      fuente(["CMP-08"]), "kcm-c2");
    // ¿Quién los tiene? Las 6 personas con más compromisos abiertos (una fila con varias personas cuenta para cada una)
    const per = S("CMP-12").filas, top = per.slice(0, 6), maxp = Math.max(...top.map((d) => d.compromisos), 1);
    const masP = per.length - top.length, sinP = v("CMP-12.sin_persona") || 0;
    const c3 = card("persona", "¿Quién los tiene?",
      `<p class="k-q">Personas con más compromisos abiertos</p>
       <div class="kcm-deps">${top.map((d, i) => `<div class="kcm-per${i === 0 ? " top" : ""}" data-lista="cmp-persona:${esc(d.nombre)}" role="button" tabindex="0">${avatar(d.nombre)}
         <span class="kcm-per-b"><span class="kcm-per-n">${esc(d.nombre)}</span><span class="bar"><i class="${i === 0 ? "" : "d2"}" style="width:${P.pct(Math.max(d.compromisos / maxp, 0.02))}"></i></span></span>
         <span class="kcm-per-c">${P.dato("CMP-12", TB.entero(d.compromisos), "derivada")}</span></div>`).join("")}</div>
       ${masP > 0 || sinP > 0 ? `<p class="kcm-mas">${masP > 0 ? `y ${P.dato("CMP-12", TB.entero(masP), "derivada")} ${masP === 1 ? "persona" : "personas"} más` : ""}${masP > 0 && sinP > 0 ? " · " : ""}${sinP > 0 ? `<span data-lista="cmp-sin-persona">${P.num("CMP-12.sin_persona")} sin responsable</span>` : ""}</p>` : ""}`,
      "", "kcm-c3");   // misma fuente que «Pedidos del Alcalde», que la lleva al pie
    // Pedidos del Alcalde
    const alc = fs.filter((x) => x.origen === "alcalde"), nAlc = v("CMP-01.alcalde") || 1;
    const recientes = alc.filter((x) => x.estado !== "Finalizado").sort((a, b) => (b.fecha_reunion || "").localeCompare(a.fecha_reunion || "") || b.item - a.item).slice(0, 2);
    const c4 = card("bandera", "Pedidos del Alcalde",
      `${v("CMP-09.sin_reporte") > 0 ? `<p class="kcm-alc-q">${P.num("CMP-09.abiertos")} abiertos</p>` : `<p class="k-q">${P.num("CMP-01.alcalde")} de gabinete a cargo de Gobierno · ${P.num("CMP-09.abiertos")} abiertos</p>`}
       ${v("CMP-09.sin_reporte") > 0 ? `<div class="kcm-alc">${P.anillo({ segs: CMP_EST.map(([k, , c]) => ({ frac: (v(`CMP-09.${k}`) || 0) / nAlc, color: CMP_COLOR[c] })), tam: 136, grosor: 26, pista: "var(--track)",
           centro: P.num("CMP-01.alcalde", "indicador", { grande: true }), subtexto: "pedidos", label: "Pedidos del Alcalde según su estado" })}
         <div class="kcm-alc-d"><p class="kcm-sinest" data-lista="cmp-alcalde-sin-reporte">${icono("alerta", 22)}<span class="kcm-sinest-t"><span><b>${P.num("CMP-09.sin_reporte")}</b> de ${P.num("CMP-01.alcalde")}</span><small>sin estado reportado</small></span></p>
           <div class="kcm-alc-n">${CMP_EST.filter(([k]) => k !== "sin_reporte").map(([k, t, c]) => `<span><i class="cuadro ${c}"></i>${P.num(`CMP-09.${k}`)}<small>${t}</small></span>`).join("")}</div></div></div>`
         : `${P.apilada(CMP_EST.map(([k, , c]) => ({ frac: (v(`CMP-09.${k}`) || 0) / nAlc, clase: c })), 22, "Pedidos del Alcalde según su estado")}
       <div class="kcm-alc-n">${CMP_EST.map(([k, t, c]) => `<span><i class="cuadro ${c}"></i>${P.num(`CMP-09.${k}`)}<small>${t}</small></span>`).join("")}</div>`}
       ${v("CMP-09.sin_reporte") > 0 ? "" : `<div class="kcm-rec">${recientes.map((x) => `<div class="kcm-ri" data-item="${esc(cmpId(x))}" role="button" tabindex="0"><span class="kcm-ri-t"><b>${esc(x.tema || "Sin tema")}</b><small>${x.fecha_reunion ? `Reunión del ${esc(TB.fechaCorta(x.fecha_reunion))}` : "Fecha de reunión sin dato"}</small></span>${cmpEstado(x)}</div>`).join("")}</div>`}`,
      fuente(["CMP-09.abiertos"]), "kcm-c4");
    const montar = (raiz) => {
      const el = raiz.querySelector("[data-cmp-urg]"), n = Math.ceil(urgentes().length / CMP_TAM);
      // Si un grupo no cabe (descripciones largas y etiquetas en todas), las no destacadas pasan a una línea de descripción
      const ajustar = () => { if (!el) return; el.classList.remove("apretada"); if (el.scrollHeight > el.clientHeight + 1) el.classList.add("apretada"); };
      ajustar();
      if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(() => { if (el && el.isConnected) ajustar(); });
      if (!el || n < 2 || TB.params.has("quieto")) return;
      P.cada(() => {
        cmpPos = (cmpPos + 1) % n;
        el.classList.remove("k-rota-entra"); void el.offsetWidth;
        el.innerHTML = cmpGrupo(cmpPos);
        ajustar();
        if (ANIM) el.classList.add("k-rota-entra");
      }, 8000);
    };
    const html = `<section class="k-cols kcm">
        <div class="k-col">${c1}</div><div class="k-col">${c2}</div><div class="k-col kcm-der">${c3}${c4}</div></section>
      ${P.alertas("kiosco-compromisos", { max: 1, soloConDatos: true })}`;
    return { titulo: "Compromisos", ic: "check", sub: "Lo que la Secretaría de Gobierno tiene a cargo o en seguimiento, y lo que pidió el Alcalde", cls: "pg-cmp", html, montar };
  }

  // ── 5. Concejo ───────────────────────────────────────────────
  // El 37 grande, proyectos por mes (columnas que se ajustan a cualquier cantidad), temas en bloques, lo más reciente y
  // lo que hay que tener presente. Los años sin fuente no aparecen; el total de la Alcaldía solo cuando estén todos.
  function acuerdos() {
    const acu = [...S("ACU-05").filas].sort((a, b) => b.numero - a.numero), anio = TB.hoyISO().slice(0, 4);
    const ini = Number(TB.CFG.periodo.inicio.slice(0, 4));
    const porAnio = S("ACU-01.por_anio").filas, completos = porAnio.length === Number(anio) - ini + 1;
    const lineaAnios = porAnio.map((f) => `${f.anio}: ${P.dato("ACU-01.por_anio", TB.entero(f.proyectos), "derivada")}`).join(" · ")
      + (completos ? ` · <b>Alcaldía: ${P.dato("ACU-01.por_anio", TB.entero(porAnio.reduce((a, f) => a + f.proyectos, 0)), "derivada")}</b>` : "");

    const meses = S("ACU-01.por_mes").filas, maxm = Math.max(...meses.map((m) => m.proyectos), 1), actual = TB.hoyISO().slice(0, 7);
    const columnas = `<div class="kc-meses">${TB.MESES.map((et, i) => {
        const m = meses.find((x) => x.mes === `${anio}-${String(i + 1).padStart(2, "0")}`);
        if (!m) return `<div class="kc-m fut"><span class="kc-m-b"></span><span class="kc-m-l">${et}</span></div>`;
        return `<div class="kc-m${m.mes === actual ? " hoy" : ""}" style="--i:${i}"><span class="kc-m-n">${P.dato("ACU-01.por_mes", TB.entero(m.proyectos), "derivada")}</span>
          <span class="kc-m-b" style="height:${Math.max(6, (m.proyectos / maxm) * 128).toFixed(0)}px"></span><span class="kc-m-l">${et}</span></div>`;
      }).join("")}</div>`;

    // Temas: todos, en bloques que llenan la tarjeta: el mayor a la izquierda, los demás apilados según su cantidad
    const temas = S("ACU-07").filas, COL = ["c1", "c2", "c3", "c4"];
    const bloque = (t, i, flex) => `<div class="kc-t ${COL[i % 4]}" style="flex:${flex}" data-lista="acuerdos-tema:${esc(t.nombre)}"><b>${P.dato("ACU-07", TB.entero(t.proyectos), "estimada")}</b><span>${esc(t.nombre)}</span></div>`;
    const resto = temas.slice(1), nResto = resto.reduce((a, t) => a + t.proyectos, 0);
    const tree = `<div class="kc-tr">${temas[0] ? bloque(temas[0], 0, temas[0].proyectos) : ""}
        ${resto.length ? `<div class="kc-tr-r" style="flex:${nResto}">${resto.map((t, i) => bloque(t, i + 1, t.proyectos)).join("")}</div>` : ""}</div>`;

    const ult = acu[0], rec = acu.slice(1, 3);
    const vf = [...((TB.cifra("ACU-01.vigencias_futuras") || {}).numeros || [])].sort((a, b) => a - b);
    const pres = TB.cifra("ACU-01.presupuesto");
    // ¿En qué fase están? Un cuadro que cambia de fase cada K.secretariasSegundos. Solo lo reportado: el resto se dice como «sin reporte».
    const fases = [...S("ACU-09.fases").filas.map((f) => ({ c: f.fase, n: f.proyectos, t: f.etiqueta, lista: `acuerdos-fase:${f.fase}`,
        m: f.numeros.length ? `N.º ${f.numeros.join(", ")}` : "ninguno por ahora", tipo: "real" })),
      ...(v("ACU-09.sin_reporte") > 0 ? [{ c: "sin", n: v("ACU-09.sin_reporte") || 0, t: "Sin reporte aún", lista: "acuerdos-sin-fase", m: "fase por confirmar", tipo: "derivada" }] : [])];
    const faseHTML = (f, k) => `<span class="kf-h"><span>¿En qué fase están?</span><em>${k + 1}/${fases.length}</em></span>
        <span class="kf-c">${P.dato("ACU-09.fases", TB.entero(f.n), f.tipo)}<b>${esc(f.t)}</b></span><span class="kf-m">${esc(f.m)}</span>`;
    const fasesCard = () => (fases.length ? `<div class="kf ${fases[0].c}" data-lista="${fases[0].lista}">${faseHTML(fases[0], 0)}</div>` : "");
    const montar = (raiz) => {
      const el = raiz.querySelector(".kf"); if (!el) return;
      let k = 0;
      P.cada(() => { k = (k + 1) % fases.length; const f = fases[k];
        el.className = `kf ${f.c}`; el.dataset.lista = f.lista; el.innerHTML = faseHTML(f, k);
        el.classList.remove("k-rota-entra"); void el.offsetWidth; el.classList.add("k-rota-entra"); }, K.secretariasSegundos * 1000);
    };
    const html = `<section class="kc-f1${S("ACU-09.fases").filas.length ? " con-fases" : ""}">
        <div class="kc-hero" data-cifra="ACU-01" data-tipo="real"><span class="kc-hero-n">${P.num("ACU-01")}</span><span class="kc-hero-l">proyectos de acuerdo de la Alcaldía</span>
          <span class="kc-hero-s">${icono("tendencia", 26)}<b>${P.num("ACU-01.ultimos30")}</b> en los últimos 30 días</span></div>
        <div class="kc-card"><div class="kc-h"><h3>Proyectos por mes en ${anio}</h3><span>${lineaAnios}</span></div>${columnas}</div>
        ${fasesCard()}
      </section>
      <section class="kc-f2">
        <div class="kc-card"><div class="kc-h"><h3>¿De qué tratan?</h3>${P.rotulo("estimado por el título")}</div>${tree}</div>
        <div class="kc-card"><div class="kc-h"><h3>Proyectos de acuerdo más recientes</h3></div>
          ${ult ? `<div class="kc-ult" data-item="acuerdo:${ult.numero}"><span class="kc-e">Último proyecto de acuerdo · ${ult.publicado ? esc(TB.fechaCorta(ult.publicado)) : ""}</span>
            <span class="kc-ult-n"><small>N.º</small>${ult.numero}</span><span class="kc-ult-t">${esc(ult.resumen || ult.nombre)}</span></div>` : ""}
          <div class="kc-rec">${rec.map((r) => `<div data-item="acuerdo:${r.numero}"><b><small>N.º</small>${r.numero}</b><span>${esc(r.resumen || r.nombre)}</span><i>${r.publicado ? esc(TB.fechaCorta(r.publicado)) : ""}</i></div>`).join("")}</div></div>
        <div class="kc-card"><div class="kc-h"><h3>Para tener presente</h3></div>
          ${pres ? `<div class="kc-dest a" data-item="acuerdo:${pres.valor}"><span class="kc-e">Presupuesto ${esc(TB.textoCifra(TB.cifra("ACU-01.presupuesto_vigencia")))}</span>
            <span class="kc-dest-n"><small>N.º</small>${P.num("ACU-01.presupuesto")}</span><span class="kc-dest-t">proyecto de acuerdo en el Concejo desde el <b>${P.num("ACU-01.presupuesto_fecha")}</b></span></div>` : ""}
          <div class="kc-dest b" data-lista="acuerdos-vf"><span class="kc-e">Vigencias futuras</span>
            <span class="kc-dest-l"><span class="kc-dest-n">${P.num(TB.cifra("ACU-01.vf_abiertas") ? "ACU-01.vf_abiertas" : "ACU-01.vigencias_futuras")}</span><span class="kc-dest-t">proyectos de acuerdo ${TB.cifra("ACU-01.vf_abiertas") ? "en trámite " : ""}piden comprometer dinero de años siguientes</span></span>
            <div class="kc-chips"><em>Proyectos de acuerdo N.º</em>${((TB.cifra("ACU-01.vf_abiertas") || {}).numeros || vf).map((n) => `<span>${n}</span>`).join("")}</div></div></div>
      </section>
      ${P.alertas("kiosco-acuerdos", { max: 1, soloConDatos: true })}`;
    return { titulo: "Proyectos de acuerdo", ic: "acuerdos", sub: "¿Qué tenemos en el Concejo?", html, montar };
  }

  // ── 6. Cifra destacada ───────────────────────────────────────
  const MODULO = { emprestito: ["emprestito", "Empréstito"], proyectos: ["proyectos", "Proyectos"], compromisos: ["check", "Compromisos"], temporal: ["temporal", "Terremoto de Cali"],
                   concejo: ["acuerdos", "Concejo"], general: ["calendario", "Alcaldía 2024–2027"] };
  // Alterna módulos (Empréstito → Proyectos → Concejo → Terremoto) y cada día empieza en otro punto,
  // para que en semanas sin actualizar no se repita siempre lo mismo. Sin frases negativas (destacada: false) ni
  // sensibles en modo visitas.
  // Proyectos = las obras que sigue el Secretario (SOB-*); las frases del módulo «obras» (OBR-F*) no van en el kiosco
  // (no está en ORDEN_MOD); las de Empréstito sí, aunque citen obras del crédito (EMP-F3).
  // Compromisos no sale en modo visitas (tampoco su página).
  const ORDEN_MOD = ["emprestito", "proyectos", "concejo", "compromisos", "temporal"];   // el contador de días ya está en el encabezado
  let nFrase = Math.floor(TB.diasEntre(`${TB.hoyISO().slice(0, 4)}-01-01`, TB.hoyISO()) * 3);
  function cifraDelDia() {
    const visitas = document.body.classList.contains("visitas");
    const sirve = (f) => f.destacada !== false && !(visitas && f.sensible) && !(visitas && f.modulo === "compromisos")
      && f.modulo !== "obras" && TB.plantilla(f.texto).ok;
    const porMod = ORDEN_MOD.map((m) => TB.T.frases.filter((f) => f.modulo === m && sirve(f))).filter((l) => l.length);
    const n = nFrase++, lista = porMod[n % porMod.length];
    const f = lista[Math.floor(n / porMod.length) % lista.length];
    const [ic, nombre] = MODULO[f.modulo] || ["cifras", ""];
    return {
      titulo: "Cifra destacada", ic: "cifras", sub: "Una cifra real del tablero",
      html: `<section class="k-cifra"><div class="k-cifra-m">${P.ico(ic, "", 34)}<span>${esc(nombre)}</span></div>
          <p class="k-cifra-f">${TB.frase(f)}</p>
          <p class="k-cifra-s">${TB.lineaFuente(f.cifras.map((id) => id.replace(/\.(dias_desde|dias_hasta)$/, "")))}</p></section>`,
    };
  }

  TB.enNavegador["EMP-07.por_dia"] = () => { const d = (TB.valorDe("GEN-08.cierre") || {}).valor; const f = v("EMP-07.por_pagar"); return d > 0 && f ? f / d : null; };

  // ── 7. Buenas noticias: 2 noticias positivas de la Alcaldía con su foto; cada vez que sale, las 2 siguientes ──
  let nNoticia = 0;
  function noticias() {
    const todas = S("GEN-09").filas;
    const par = [0, 1].map((k) => todas[(nNoticia + k) % todas.length]).filter((x, i, l) => x && l.indexOf(x) === i);
    nNoticia += 2;
    const tarjeta = (n, i) => `<div class="kn-card${i ? "" : " uno"}">
        <span class="kn-foto" style="background-image:url('${esc(n.foto)}')" role="img" aria-label="${esc(n.titulo)}"></span>
        <span class="kn-txt"><span class="kn-fecha">${esc(TB.fechaLarga(n.fecha))}</span><span class="kn-tit">${esc(n.titulo)}</span>
          <span class="kn-res">${esc(n.resumen)}…</span><span class="kn-src">Alcaldía de Santiago de Cali · cali.gov.co</span></span></div>`;
    return {
      titulo: "Buenas noticias", ic: "tendencia", sub: "Lo que avanza en Cali, según las noticias de la Alcaldía",
      html: `<section class="kn-grid">${par.map(tarjeta).join("")}</section>`,
    };
  }

  // ── Seguimiento temporal: el terremoto del 10 de agosto ──
  function temporal() {
    const ed = v("TEM-02") || 1, tons = S("TEM-04.tipos").filas.slice(0, 5), maxt = tons[0] ? tons[0].toneladas : 1, hoy = TB.hoyISO();
    const tile = (id, t) => `<div class="kt-t" data-cifra="${id}" data-tipo="real"><b>${P.num(id, "indicador", { grande: true })}</b><span>${t}</span></div>`;
    // Línea de tiempo: cada hito se enciende en orden; el último ya ocurrido late
    const hitos = S("TEM-00.hitos").filas, nHechos = hitos.filter((h) => h.fecha <= hoy).length;
    const linea = `<div class="kt-tl" style="--av:${hitos.length > 1 ? (Math.max(nHechos - 1, 0) / (hitos.length - 1)) * 100 : 0}%">${hitos.map((h, i) =>
      `<div class="kt-h${h.fecha <= hoy ? " si" : ""}${i === nHechos - 1 ? " ult" : ""}" style="--i:${i}"><i></i><b>${esc(h.etiqueta)}</b><span>${esc(h.texto)}</span></div>`).join("")}</div>`;
    const dem = v("TEM-03") || 1, cob = v("TEM-05.cobrado_pct") || 0, rec = (v("TEM-07.rehabilitacion") || 0) / (v("TEM-07") || 1);
    const apr = v("TEM-09.apropiado") || 0, cos = v("TEM-09") || 1, cen = v("TEM-08.censo") || 1;
    return { titulo: "Terremoto de Cali", ic: "temporal", sub: `Seguimiento de la recuperación · ${TB.fechaLarga(TB.cifra("TEM-00").valor)}`, cls: "pg-tem", montar: giro,
      html: `<section class="kt-f1">
          <div class="kt-dias" data-cifra="TEM-00" data-tipo="real"><b>${P.num("TEM-00.dias_desde")}</b><span>días desde el terremoto</span></div>
          ${tile("TEM-01", `hogares damnificados · ${P.num("TEM-01.personas")} personas`)}${tile("TEM-05.cobrado", `ayudas económicas cobradas, de ${P.num("TEM-05")}`)}${tile("TEM-04", `kits entregados · ${P.num("TEM-04.toneladas")} toneladas`)}
        </section>
        ${linea}
        <section class="kt-f2">
          ${card("proyectos", "Demoliciones y edificaciones", `<div class="kt-demo" data-cifra="TEM-03" data-tipo="real">
              <span class="kt-e">Edificios demolidos</span>
              <div class="kt-demo-g"><b>${P.num("TEM-03.hechas")}</b><span>de <strong>${P.num("TEM-03")}</strong> autorizados</span></div>
              <div class="kt-duo"><i class="g" style="width:${P.pct(v("TEM-03.hechas") / dem)}"></i><i class="w" style="width:${P.pct(v("TEM-03.proceso") / dem)}"></i></div>
              <div class="kt-demo-l"><span><i class="c g"></i>Demolidos ${P.num("TEM-03.hechas")}</span><span><i class="c w"></i>En proceso ${P.num("TEM-03.proceso")}</span><span><i class="c"></i>Por demoler ${P.num("TEM-03.faltan")}</span></div>
            </div>
            <div class="kt-ev"><span class="kt-ev-h">Evaluación de ${P.num("TEM-02")} edificaciones</span>
              ${[["TEM-02.inspeccionada", "Inspeccionadas", "g"], ["TEM-02.restringido", "Uso restringido", "w"], ["TEM-02.inseguro", "Inseguras", "r"]].map(([id, t, c]) =>
                `<div class="kt-ev-f ${c}" data-cifra="${id}" data-tipo="real"><span>${t}</span><div class="bar lg"><i style="width:${P.pct(v(id) / ed)}"></i></div><b>${P.num(id)}</b><em>${esc(TB.porcentaje(v(id) / ed))}</em></div>`).join("")}
            </div>`, fuente(["TEM-02"]))}
          ${card("dinero", "¿Qué ayuda ha llegado?", `<div class="k-anillo30">${P.anillo({ frac: cob, tam: 150, centro: P.num("TEM-05.cobrado_pct", "indicador", { grande: true }), color: "var(--good)", pista: "var(--track)", label: "Ayudas económicas cobradas" })}
              <span class="k-anillo30-t">de las ayudas económicas del primer corte <b>ya se cobraron</b></span></div>
            <div class="blk">${P.sub("Donaciones · toneladas")}${tons.map((x) => fila(esc(x.nombre), x.toneladas / maxt, P.dato("TEM-04.tipos", esc(TB.nf(x.toneladas, 1)), "real"), "", 280)).join("")}</div>
            <div class="kt-aloj"><div><b>${P.num("TEM-06.personas")}</b><span>personas en ${P.num("TEM-06.hoteles")} hoteles</span></div><div><b>${P.num("TEM-06.albergues")}</b><span>albergues activos de ${P.num("TEM-06.albergues_total")}</span></div></div>`, fuente(["TEM-05"]))}
          <div class="k-card kt-giro"><div class="k-giro" data-giro>
            <div class="kt-p pae"><span class="kt-e">Plan de Acción Específico</span><span class="kt-g">${P.num("TEM-07", "indicador", { grande: true })}</span><span class="kt-q">cuesta recuperar la ciudad</span>
              <div class="kt-duo"><i class="g" style="width:${P.pct(rec)}"></i><i style="width:${P.pct(1 - rec)}"></i></div>
              <p><i class="c g"></i>Recuperación temprana <b>${P.num("TEM-07.rehabilitacion")}</b></p><p><i class="c"></i>Reconstrucción <b>${P.num("TEM-07.reconstruccion")}</b></p><p>${P.num("TEM-07.actividades")} actividades</p></div>
            <div class="kt-p viv"><span class="kt-e">Vivienda ${P.rotulo("estimado")}</span><span class="kt-g">${P.num("TEM-09", "indicador", { grande: true })}</span><span class="kt-q">es lo que se necesita</span>
              <div class="kt-duo"><i class="w" style="width:${P.pct(Math.max(apr / cos, 0.012))}"></i></div>
              <p>Disponible hoy: <b>${P.num("TEM-09.apropiado")}</b></p><p>Falta: <b>${P.num("TEM-09.brecha")}</b></p></div>
            <div class="kt-p eco"><span class="kt-e">Economía</span><span class="kt-g">${P.num("TEM-08")}</span><span class="kt-q">negocios afectados, de ${P.num("TEM-08.censo")} censados</span>
              <div class="kt-duo"><i class="r" style="width:${P.pct(v("TEM-08.no_operan") / cen)}"></i><i class="w" style="width:${P.pct(v("TEM-08.parcial") / cen)}"></i></div>
              <p><i class="c r"></i>No operan <b>${P.num("TEM-08.no_operan")}</b></p><p><i class="c w"></i>Operan a medias <b>${P.num("TEM-08.parcial")}</b></p><p>Pérdidas: <b>${P.num("TEM-08.perdidas")}</b> ${P.rotulo("estimado")}</p></div>
          </div><div class="k-card-f">${fuente(["TEM-07"])}</div></div>
        </section>` };
  }

  // ── Deportes: página de calma con resultados y titulares; se consulta en el navegador ──
  const hora = (iso) => new Intl.DateTimeFormat("es-CO", { timeZone: TB.CFG.periodo.zona, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso)).replace(/\.,?/g, "").replace(/\s?a\s?m/i, " a. m.").replace(/\s?p\s?m/i, " p. m.");
  const fechaD = (iso) => new Intl.DateTimeFormat("es-CO", { timeZone: TB.CFG.periodo.zona, weekday: "short", day: "numeric", month: "short" }).format(new Date(iso)).replace(/\.,?/g, "");
  const escudo = (u) => (u ? `<img src="${esc(u)}" alt="" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'">` : "<i></i>");
  const bandera = (u) => (u ? `<img class="kd-ban" src="${esc(u)}" alt="" onerror="this.style.display='none'">` : "");
  const apellido = (n) => n.split(" ").slice(1).join(" ") || n;
  /** Partidos para el gran marcador: primero en vivo, luego los equipos favoritos, luego lo último de cada liga y el próximo favorito. */
  function destacados(D) {
    const todos = D.ligas.flatMap((l) => [...l.jugados, ...l.proximos].map((p) => ({ ...p, liga: l.nombre })));
    const vivos = todos.filter((p) => p.estado === "in"), favs = todos.filter((p) => p.fav && p.estado !== "in");
    const ultimos = D.ligas.flatMap((l) => l.jugados.filter((p) => p.estado === "post" && !p.fav).slice(0, 2).map((p) => ({ ...p, liga: l.nombre })));
    return [...vivos, ...favs, ...ultimos].slice(0, 6);
  }
  const heroHTML = (p) => { const pre = p.estado === "pre", vivo = p.estado === "in";
    const c = (t) => (/^[0-9a-f]{6}$/i.test(t.color || "") ? `#${t.color}` : "#1F4E79");
    const eq = (t) => `<div class="kh-eq${t.gano ? " gano" : ""}"><span class="kh-logo">${escudo(t.logo)}</span><b>${esc(t.nombre)}</b></div>`;
    return `<div class="kh" style="--c1:${c(p.casa)};--c2:${c(p.fuera)}">
      <span class="kh-liga">${esc(p.liga)}${vivo ? ` <em class="kh-vivo">EN VIVO</em>` : ""}</span>
      <div class="kh-g">${eq(p.casa)}<div class="kh-m">${pre ? `<span class="kh-vs">VS</span>` : `<span class="kh-n">${esc(p.casa.marcador)}<i>–</i>${esc(p.fuera.marcador)}</span>`}
        <span class="kh-f">${esc(pre ? hora(p.fecha) : vivo ? "Se está jugando" : `Final · ${fechaD(p.fecha)}`)}</span></div>${eq(p.fuera)}</div></div>`; };
  const ligaHTML = (l, n, tot) => `<div class="kd-lh"><h3>${esc(l.nombre)}</h3><em>${n + 1}/${tot}</em></div>
      ${[...l.jugados.slice(0, 4), ...l.proximos.slice(0, Math.max(0, 4 - l.jugados.length))].map((p) => `<div class="kd-p${p.fav ? " fav" : ""}"><span class="kd-eq der">${esc(p.casa.nombre)}${escudo(p.casa.logo)}</span>
        <b>${p.estado === "pre" ? "vs" : `${esc(p.casa.marcador)}–${esc(p.fuera.marcador)}`}</b><span class="kd-eq">${escudo(p.fuera.logo)}${esc(p.fuera.nombre)}</span></div>`).join("")}`;
  const notaHTML = (a) => `<span class="kd-foto" style="background-image:url('${esc(a.foto)}')" role="img" aria-label="${esc(a.titulo)}"></span>
      <span class="kd-tx"><span class="kd-ch">Noticia</span><span class="kd-tit">${esc(a.titulo)}</span></span>`;
  function deportes() {
    const D = TB.deportes.datos();
    if (!D) return { titulo: "Deportes", ic: "deportes", sub: "Resultados y noticias", cls: "pg-dep", html: `<section class="kd-sin"><p>Sin conexión con los resultados deportivos.</p></section>` };
    const f = D.f1, hs = destacados(D), dias = f && f.proximo ? TB.diasDesdeHoy(f.proximo.fecha.slice(0, 10)) : null;
    const cinta = D.ligas.flatMap((l) => l.jugados.map((p) => `<span class="kd-ci"><em>${esc(l.nombre)}</em>${escudo(p.casa.logo)}${esc(p.casa.nombre)} <b>${esc(p.casa.marcador)}–${esc(p.fuera.marcador)}</b> ${esc(p.fuera.nombre)}${escudo(p.fuera.logo)}</span>`)).join("");
    const html = `<section class="kd2">
        <div class="kd-hero" data-kd-hero>${hs[0] ? heroHTML(hs[0]) : ""}</div>
        <div class="kd-n" data-kd-nota>${D.noticias[0] ? notaHTML(D.noticias[0]) : ""}</div>
        <div class="kd-c kd-fut" data-kd-ligas>${D.ligas[0] ? ligaHTML(D.ligas[0], 0, D.ligas.length) : ""}</div>
        ${f ? `<div class="kd-c kd-f1"><div class="kd-lh"><h3>Fórmula 1</h3><em>${esc(f.gp)}</em></div>
          ${f.podio.length ? `<div class="kd-podio">${[1, 0, 2].map((k) => f.podio[k] ? `<div class="p${k + 1}">${bandera(f.podio[k].bandera)}<b>${esc(apellido(f.podio[k].nombre))}</b><i>${k + 1}</i></div>` : "").join("")}</div>` : ""}
          ${f.proximo ? `<p class="kd-pr">${dias > 0 ? `<b>${TB.entero(dias)}</b> ${dias === 1 ? "día" : "días"} para el ` : ""}${esc(f.proximo.nombre)}</p>` : ""}</div>` : ""}
        ${D.tenis.length ? `<div class="kd-c kd-ten"><div class="kd-lh"><h3>Tenis</h3></div>${D.tenis.map((t) => `<span class="kd-e">${esc(t.rotulo)} · ${esc(t.torneo)}</span>
          ${t.partidos.slice(0, 1).map((m) => `<div class="kd-t">${bandera(m.bandera)}<b>${esc(m.ganador)}</b><span>${esc(m.sets)}</span><small>venció a ${esc(m.perdedor)}</small></div>`).join("")}`).join("")}</div>` : ""}
      </section>
      ${cinta ? `<div class="kd-cinta" aria-hidden="true"><div class="kd-cinta-i">${cinta}${cinta}</div></div>` : ""}
      <p class="kd-src">Resultados y noticias: ESPN · consultado ${esc(hora(D.t))}</p>`;
    const montar = (raiz) => {
      const h = raiz.querySelector("[data-kd-hero]"), l = raiz.querySelector("[data-kd-ligas]"), n = raiz.querySelector("[data-kd-nota]"); let x = 0, a = 0, b = 0;
      if (h && hs.length > 1) P.cada(() => { x = (x + 1) % hs.length; h.innerHTML = heroHTML(hs[x]); }, 6000);
      if (l && D.ligas.length > 1) P.cada(() => { a = (a + 1) % D.ligas.length; l.innerHTML = ligaHTML(D.ligas[a], a, D.ligas.length); l.classList.remove("k-rota-entra"); void l.offsetWidth; l.classList.add("k-rota-entra"); }, Math.floor(segRotar / D.ligas.length) * 1000);
      if (n && D.noticias.length > 1) P.cada(() => { b = (b + 1) % D.noticias.length; n.innerHTML = notaHTML(D.noticias[b]); }, 8000);
    };
    return { titulo: "Deportes", ic: "deportes", sub: "Resultados y noticias", cls: "pg-dep", html, montar };
  }

  // «Obra por obra» se está rediseñando: solo se ve con ?borrador. «¿Qué hay en mi comuna?» la reemplazó «Compromisos».
  const PANTALLAS = { inicio: resumen, emprestito, proyectos, prestadores, acuerdos, compromisos, cifra: cifraDelDia, noticias, credito, deportes, ...(TB.cifra("TEM-01") ? { temporal } : {}) };
  const ORDEN_TODO = K.order.filter((k) => PANTALLAS[k]);
  // Modo visitas: «Compromisos» (nombres de responsables y pendientes internos) no aparece en la rotación ni en los puntos.
  const enVisitas = () => document.body.classList.contains("visitas");
  const SOLO_INTERNAS = ["compromisos"];
  const oculta = (k) => enVisitas() && SOLO_INTERNAS.includes(k);
  const ordenVisible = () => ORDEN_TODO.filter((k) => !oculta(k));
  const ORDEN = ORDEN_TODO;
  /** Secuencia de rotación: el Resumen cada K.resumenCada módulos y la «Cifra destacada» cada K.cifraCada (0 = nunca).
      Con 2 y 2: Resumen · Empréstito · Proyectos · Cifra · Resumen · Prestadores · Concejo · Cifra. */
  const SECUENCIA = (() => {
    const hayNoticias = K.noticias !== false && S("GEN-09").filas.length > 0;
    let alterna = 0;
    const extras = ["cifra", ...(hayNoticias ? ["noticias"] : []), "deportes"];   // páginas de calma, por turnos
    const extra = () => extras[alterna++ % extras.length];
    const mods = ORDEN.filter((k) => k !== "inicio"), cadaR = K.resumenCada || mods.length, out = [];
    mods.forEach((k, i) => {
      if (i % cadaR === 0 && ORDEN.includes("inicio")) out.push("inicio");
      out.push(k);
      if (K.cifraCada && (i + 1) % K.cifraCada === 0) out.push(extra());
    });
    if (K.cifraCada && mods.length % K.cifraCada) out.push(extra());
    return out;
  })();

  // ── Armado del lienzo ────────────────────────────────────────
  function pintar(k) {
    P.limpiarGraficos();
    if (TB.ficha) TB.ficha.cerrar();
    const p = PANTALLAS[k]();
    const orden = ordenVisible(), i = orden.indexOf(k);
    const cuerpo = p.html || `<section class="k-kpis">${p.kpis.join("")}</section>
      <section class="k-cols"${p.anchos ? ` style="grid-template-columns:${p.anchos}"` : ""}>${p.cols.map((c) => `<div class="k-col">${c}</div>`).join("")}</section>
      ${P.alertas(p.alertas, { max: 1, soloConDatos: true })}`;
    $("#k-lienzo").innerHTML = `<div class="k-main${p.cls ? " " + p.cls : ""}${ANIM ? " k-entra" : ""}">
        <header class="k-head"><div class="k-head-t">${P.ico(p.ic, "", 28)}<div><h1>${esc(p.titulo)}</h1><p>${esc(p.sub)}</p></div></div>
          <div class="k-head-r"><div data-contador="kiosco"></div><span class="corte">Actualizado el ${esc(TB.fechaCorta(TB.T.actualizado))} · ${esc(TB.hora(TB.T.actualizado))}</span><span class="k-reloj" id="k-reloj"></span></div></header>
        ${cuerpo}</div>
      <footer class="k-pie">${ANIM ? `<div class="k-progreso" aria-hidden="true"><i style="animation-duration:${segRotar}s"></i></div>` : ""}<span class="k-ayuda${firmaVis ? " firma" : ""}" id="k-ayuda"><span class="k-ayuda-t" id="k-ayuda-t"></span>
          <span class="k-firma" aria-label="${esc(`${AUTOR.rol}: ${AUTOR.nombre}, ${AUTOR.cargo}`)}"><span class="k-firma-1">${esc(AUTOR.rol)} · <b>${esc(AUTOR.nombre)}</b></span><span class="k-firma-2">${esc(AUTOR.cargo)}</span></span></span>
        <div class="k-puntos" role="tablist" aria-label="Pantallas">${orden.map((x, j) => `<button type="button" class="k-punto${j === i ? " on" : ""}" data-ir="${x}" aria-label="Pantalla ${j + 1} de ${orden.length}"><i></i></button>`).join("")}</div>
        <div class="k-btns">${k !== "inicio" ? `<button type="button" class="k-btn pri" data-ir="inicio">${icono("resumen", 20)}Volver al resumen</button>` : ""}
          ${k !== "deportes" && PANTALLAS.deportes ? `<button type="button" class="k-btn" data-ir="deportes">${icono("deportes", 20)}Deportes</button>` : ""}
          <button type="button" class="k-btn" data-mas aria-haspopup="true">Más ⋯</button></div></footer>`;
    TB.contador.montar($("#k-lienzo"));
    rotar($("#k-lienzo"));
    if (p.montar) p.montar($("#k-lienzo"));
    if (ANIM) contar($("#k-lienzo"));
    deslizar($("#k-lienzo"));
    reloj();
    actual = k;
    ayuda();
  }

  // ── 2. Cifras que cuentan desde 0 al aparecer (solo el número; al final queda el texto exacto) ──
  function contar(raiz) {
    const sel = ".kcm-hero .n, .kcm-caja .n, .kcm-ley .n, .kcm-alc-n .n, .kcm-deps .k-fila-n .n, .kcm-sinest .n, .k-main .hero .big .n, .k-kpi .val .n, .stat-n .n, .k-caja .n .n, .ringbox .v .n, .k-cifra-f b .n, .kc-hero-n .n, .kc-hero-s .n,  .kc-m-n .n, .kc-t b .n, .kc-dest.b .kc-dest-n .n, .k-alarma-v .n, .k-costo-v .n, .ke-apr-v .n, .ke-v .n, .kx-dest-v .n, .kx-com-n .n, .kt-t b .n, .kt-dias b .n, .kt-pae-v .n, .kt-demo-g b .n";
    raiz.querySelectorAll(sel).forEach((el) => {
      const txt = el.textContent, m = /^([^\d]*)([\d.]+(?:,\d+)?)(.*)$/.exec(txt);
      if (!m) return;
      const dec = m[2].includes(",") ? m[2].split(",")[1].length : 0;
      const meta = Number(m[2].replace(/\./g, "").replace(",", "."));
      if (!(meta > 0)) return;
      const t0 = performance.now(), dur = 1100;
      const paso = (t) => {
        const x = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - x, 3);
        el.textContent = x < 1 ? `${m[1]}${TB.nf(meta * e, dec)}${m[3]}` : txt;
        if (x < 1 && el.isConnected) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    });
  }

  // ── Escala del lienzo de 1920×1080 al viewport real ──────────
  function escalar() {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    const el = $("#k-lienzo");
    el.style.transform = `translate(-50%, -50%) scale(${s})`;
    const n = $("#k-noche"); if (n) n.style.transform = el.style.transform;
  }

  // ── Rotación, toque y vuelta a rotar ─────────────────────────
  const segRotar = Number(TB.params.get("rotar")) || K.rotateSeconds;
  // animaciones: "siempre" (pantalla de exhibición) · true (respeta «reducir movimiento» del sistema) · false (apagadas). ?sinanim las apaga.
  const ANIM = !TB.params.has("sinanim") && (K.animaciones === "siempre" || (K.animaciones !== false && !matchMedia("(prefers-reduced-motion: reduce)").matches));
  let actual = null, pos = 0, quieto = false, tRotar = null, tVolver = null;
  function ir(k) {
    if (!PANTALLAS[k]) return;
    if (k === "prestadores" && !P.reservado()) k = "inicio";   // reservado: solo con PIN desde «Más ⋯»
    if (oculta(k)) k = "inicio";                                 // modo visitas: sin Compromisos
    if (k !== "prestadores") P.cerrarReservado();
    history.replaceState(null, "", `#${k}`);
    if (SECUENCIA.indexOf(k) >= 0 && SECUENCIA[pos] !== k) pos = SECUENCIA.indexOf(k);
    pintar(k);
    programar();
  }
  /** Cada pantalla dura segRotar segundos (la barra del pie lo muestra); en pausa no cambia. */
  function programar() {
    clearTimeout(tRotar);
    if (quieto || noche || TB.params.has("quieto")) return;   // ?quieto: para capturas y diagnóstico
    tRotar = setTimeout(() => {
      pos = (pos + 1) % SECUENCIA.length;
      if (SECUENCIA[pos] === "deportes" && !TB.deportes.datos()) pos = (pos + 1) % SECUENCIA.length;   // sin datos deportivos, se salta
      while (oculta(SECUENCIA[pos])) pos = (pos + 1) % SECUENCIA.length;                                // modo visitas: se salta Compromisos
      ir(SECUENCIA[pos]);
    }, segRotar * 1000);
  }
  function tocar() {
    quieto = true;
    clearTimeout(tRotar);
    clearTimeout(tVolver);
    tVolver = setTimeout(() => { quieto = false; if (TB.ficha) TB.ficha.cerrar(); ayuda(); programar(); $("#k-lienzo").classList.remove("k-quieto"); revisarNoche(); }, K.idleBackSeconds * 1000);
    $("#k-lienzo").classList.add("k-quieto");
    ayuda();
  }
  // ── Modo noche: de K.noche.desde a K.noche.hasta (hora de Bogotá) no rota; pantalla oscura con hora, fecha y contador.
  //    Un toque la despierta; a los idleBackSeconds sin toques vuelve a dormir. ?noche / ?dia la fuerzan (pruebas).
  let noche = false, despiertoHasta = 0, tMover = null;
  const minutos = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
  function esHoraDeNoche() {
    if (TB.params.has("noche")) return true;
    if (TB.params.has("dia") || !K.noche) return false;
    const p = new Intl.DateTimeFormat("en-GB", { timeZone: TB.CFG.periodo.zona, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    const ahora = Number(p.find((x) => x.type === "hour").value) * 60 + Number(p.find((x) => x.type === "minute").value);
    const d = minutos(K.noche.desde), h = minutos(K.noche.hasta);
    return d > h ? ahora >= d || ahora < h : ahora >= d && ahora < h;
  }
  function pintarNoche() {
    const el = $("#k-noche");
    el.innerHTML = `<div class="kn-c" id="kn-c">
        <span class="kn-hora" id="kn-hora"></span>
        <span class="kn-fecha">${esc(TB.fechaLarga(TB.hoyISO()))}</span>
        <div data-contador="kiosco"></div>
        <span class="kn-pie">Secretaría de Gobierno · Alcaldía de Santiago de Cali</span>
        <span class="kn-toque">Toque la pantalla para ver el tablero</span>
        <span class="kn-firma">${esc(AUTOR.rol)} · ${esc(AUTOR.nombre)} · ${esc(AUTOR.cargo)}</span></div>`;
    TB.contador.montar(el);
    reloj();
  }
  function revisarNoche() {
    const debe = esHoraDeNoche() && Date.now() > despiertoHasta && !quieto;
    if (debe === noche) return;
    noche = debe;
    const el = $("#k-noche");
    if (noche) {
      clearTimeout(tRotar);
      if (TB.ficha) TB.ficha.cerrar();
      pintarNoche();
      el.hidden = false;
      // Evita marcas en la pantalla: el bloque se mueve un poco cada minuto.
      clearInterval(tMover);
      tMover = setInterval(() => { const c = $("#kn-c"); if (c) c.style.transform = `translate(${Math.round(Math.random() * 160 - 80)}px, ${Math.round(Math.random() * 120 - 60)}px)`; }, 60000);
    } else {
      el.hidden = true;
      clearInterval(tMover);
      programar();
    }
  }
  function despertar() {
    if (!noche) return false;
    despiertoHasta = Date.now() + K.idleBackSeconds * 1000;
    noche = false;
    $("#k-noche").hidden = true;
    clearInterval(tMover);
    ir(SECUENCIA[pos] || "inicio");
    return true;
  }

  // Pie: el texto de la izquierda alterna cada FIRMA_MS entre la ayuda («Cambia sola…») y la firma del autor (fundido; ?sinanim: directo).
  const FIRMA_MS = 10000;
  let firmaVis = false;
  function alternarFirma() { firmaVis = !firmaVis; const el = $("#k-ayuda"); if (el) el.classList.toggle("firma", firmaVis); }
  function ayuda() {
    const el = $("#k-ayuda-t"); if (!el) return;
    el.textContent = quieto ? `En pausa · vuelve a cambiar sola a los ${Math.round(K.idleBackSeconds / 60)} minutos sin toques`
      : `Cambia sola cada ${segRotar} segundos · toque la pantalla para quedarse aquí`;
  }
  function reloj() {
    const kn = $("#kn-hora");
    if (kn) {
      const t = new Intl.DateTimeFormat("es-CO", { timeZone: TB.CFG.periodo.zona, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date());
      const m = /^(\d{1,2}:\d{2})\s*(.*)$/.exec(t), pm = m && /p/i.test(m[2]);
      kn.innerHTML = m ? `${m[1]}<span class="kn-ampm">${pm ? "p. m." : "a. m."}</span>` : esc(t);
    }
    const el = $("#k-reloj"); if (!el) return;
    el.textContent = new Intl.DateTimeFormat("es-CO", { timeZone: TB.CFG.periodo.zona, hour: "numeric", minute: "2-digit", hour12: true })
      .format(new Date()).replace(/\s?a\.?\s?m\.?/i, " a. m.").replace(/\s?p\.?\s?m\.?/i, " p. m.");
  }

  // ── «Más ⋯»: modo visitas (se apaga con PIN), modo escritorio, pantalla completa, recargar ──
  function menu() {
    const visitas = document.body.classList.contains("visitas");
    abrirDialogo(`<h2>Opciones</h2>
      <button type="button" class="k-btn grande" data-accion="visitas">${icono("ojo", 22)}${visitas ? "Apagar modo visitas (pide PIN)" : "Encender modo visitas"}</button>
      <button type="button" class="k-btn grande" data-accion="reservado">${icono("prestadores", 22)}Prestadores (reservado · pide PIN)</button>
      <button type="button" class="k-btn grande" data-accion="escritorio">${icono("resumen", 22)}Pasar a modo escritorio</button>
      <button type="button" class="k-btn grande" data-accion="completa">Pantalla completa</button>
      <button type="button" class="k-btn grande" data-accion="recargar">Recargar</button>
      <button type="button" class="k-btn grande sec" data-accion="cerrar">Cerrar</button>
      <p class="k-dlg-autor">${esc(AUTOR.rol)}: <b>${esc(AUTOR.nombre)}</b><br>${esc(AUTOR.cargo)}</p>`);
  }
  function abrirDialogo(html) { const d = $("#k-dlg"); d.innerHTML = `<div class="k-dlg-c" role="dialog" aria-modal="true">${html}</div>`; d.hidden = false; }
  const cerrarDialogo = () => { $("#k-dlg").hidden = true; };
  function visitas(on) {
    document.body.classList.toggle("visitas", on);
    try { localStorage.setItem("tablero.visitas", on ? "1" : "0"); } catch { /* sin almacenamiento */ }
  }

  // ── Inicio ───────────────────────────────────────────────────
  function iniciar() {
    document.body.classList.add("kiosco");
    document.body.innerHTML = `<div class="k-viewport"><div class="k" id="k-lienzo"></div><div class="k k-noche" id="k-noche" hidden></div></div><div class="k-dlg" id="k-dlg" hidden></div>`;
    let guardado = null; try { guardado = localStorage.getItem("tablero.visitas"); } catch { /* nada */ }
    visitas(TB.params.has("visitas") || guardado === "1");
    const inicial = (location.hash.slice(1) || "inicio").split("/")[0];
    $("#k-lienzo").classList.toggle("anim", ANIM);
    ir(PANTALLAS[inicial] ? inicial : "inicio");
    escalar();
    addEventListener("resize", escalar);
    setInterval(reloj, 15000);
    setInterval(alternarFirma, FIRMA_MS);
    revisarNoche();
    setInterval(revisarNoche, 30000);
    const deportesAlDia = () => TB.deportes.cargar().then(() => { if (actual === "deportes") pintar("deportes"); }).catch(() => {});
    deportesAlDia(); setInterval(deportesAlDia, 3600 * 1000);
    // Recarga diaria a las 5:00 a. m. (Bogotá): datos nuevos y memoria limpia.
    setTimeout(() => location.reload(), TB.msHastaMedianoche() + 5 * 3600 * 1000);
    document.addEventListener("contextmenu", (e) => e.preventDefault());
    document.addEventListener("pointerdown", (e) => { if (e.target.closest("#k-noche")) { despertar(); tocar(); return; } if (!e.target.closest(".k-dlg")) tocar(); }, { passive: true });
    // Deslizar con el dedo (o flechas ← →): página siguiente / anterior, en el orden de los puntos del pie.
    // Solo cuenta un gesto claramente horizontal (≥ 140 px, el doble de largo que de alto, en menos de 0,8 s),
    // para no confundirlo con un toque. No actúa sobre diálogos, el PIN, la ficha abierta ni el modo noche.
    let gesto = null, trasGesto = false;
    const bloqueaGesto = (t) => t.closest(".k-dlg, #k-noche, #ficha, input, textarea");
    const pasarPagina = (paso) => {
      const lista = ordenVisible();
      if (!lista.length) return;
      const i = lista.indexOf(actual);
      const k = i < 0 ? (paso > 0 ? lista[0] : lista[lista.length - 1]) : lista[(i + paso + lista.length) % lista.length];
      tocar(); ir(k);
      if (ANIM) { const m = document.querySelector("#k-lienzo .k-main"); if (m) m.classList.add(paso > 0 ? "k-desde-der" : "k-desde-izq"); }
    };
    document.addEventListener("pointerdown", (e) => {
      gesto = noche || bloqueaGesto(e.target) || document.body.classList.contains("con-ficha") ? null
        : { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId };
    }, { passive: true });
    document.addEventListener("pointerup", (e) => {
      const g = gesto; gesto = null;
      if (!g || g.id !== e.pointerId) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (Math.abs(dx) < 140 || Math.abs(dx) < 2 * Math.abs(dy) || Date.now() - g.t > 800) return;
      trasGesto = true; setTimeout(() => (trasGesto = false), 400);   // que el «clic» del final del gesto no abra nada
      pasarPagina(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener("click", (e) => { if (trasGesto) { e.stopPropagation(); e.preventDefault(); } }, true);
    document.addEventListener("keydown", (e) => {
      if (document.querySelector(".k-dlg:not([hidden])") || noche || document.body.classList.contains("con-ficha")) return;
      if (e.key === "ArrowRight") pasarPagina(1); else if (e.key === "ArrowLeft") pasarPagina(-1);
    });
    document.addEventListener("click", (e) => {
      const irA = e.target.closest("[data-ir]"); if (irA) { tocar(); ir(irA.dataset.ir); return; }
      if (e.target.closest("[data-mas]")) { menu(); return; }
      const a = e.target.closest("[data-accion]"); if (!a) return;
      const acc = a.dataset.accion;
      if (acc === "cerrar") cerrarDialogo();
      else if (acc === "visitas") {
        cerrarDialogo();
        if (document.body.classList.contains("visitas")) P.pedirPin(() => { visitas(false); pintar(actual); }); else { visitas(true); ir(actual); }
      }
      else if (acc === "reservado") { cerrarDialogo(); P.pedirPin(() => { P.abrirReservado(); tocar(); ir("prestadores"); }, { titulo: "PIN para ver Prestadores", boton: "Ver" }); }
      else if (acc === "escritorio") P.cambiarModo("escritorio", actual);
      else if (acc === "completa") { const r = document.documentElement.requestFullscreen?.(); if (r) r.catch(() => {}); cerrarDialogo(); }
      else if (acc === "recargar") location.reload();
    });
  }

  TB.kiosco = { iniciar };
})();
