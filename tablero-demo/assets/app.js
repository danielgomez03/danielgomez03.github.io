/* Tablero Ejecutivo · versión 2 (estática). Lee window.TABLERO (contrato de datos) y window.TABLERO_CONFIG.
   Estructura: menú (Resumen · Módulos · Herramientas), enrutador por #vista y una función por vista.
   Las vistas que todavía no están rehechas abren la V1 (v1.html). */
(() => {
  "use strict";
  const TB = window.TB;
  if (!TB.T) return;
  const { esc, icono, params } = TB;
  const $ = (s, el = document) => el.querySelector(s);

  // Una sola app en todos los equipos: escritorio o kiosco (lienzo de 1920×1080, assets/kiosco.js).
  // Se cambia con un botón y cada equipo recuerda el último modo (la pantalla del despacho vuelve a abrir en kiosco).
  if (TB.p.modoInicial() === "kiosco") { TB.kiosco.iniciar(); TB.conexion(); return; }

  // ── Menú ─────────────────────────────────────────────────────
  const MENU = [
    { grupo: null, items: [["resumen", "Resumen"]] },
    { grupo: "Módulos", items: [["emprestito", "Empréstito"], ["proyectos", "Seguimiento de obras"], ["compromisos", "Compromisos"], ["acuerdos", "Concejo"], ...(TB.cifra("TEM-01") ? [["temporal", "Terremoto de Cali"]] : [])] },
    { grupo: "Herramientas", items: [["presentar", "Presentar"], ["informes", "Informes"], ["cifras", "Cifras para discurso"], ["fuentes", "Fuentes"]] },
  ];
  // build_dist.py --sin-fuentes publica sin la vista Fuentes (config.sinFuentes)
  if (window.TABLERO_CONFIG.sinFuentes) MENU[2].items = MENU[2].items.filter(([k]) => k !== "fuentes");
  // Celular: 4 pestañas (Movil-Inicio). «Módulos» se marca también dentro de cada módulo.
  const TABS = [["resumen", "Inicio", "resumen", ["resumen"]], ["modulos", "Módulos", "modulos", ["modulos", "emprestito", "proyectos", "compromisos", "prestadores", "acuerdos", "temporal", "cifras", "fuentes"]],
                ["presentar", "Presentar", "presentar", ["presentar"]], ["informes", "Informes", "informes", ["informes"]]];
  const V1 = { resumen: "inicio", emprestito: "emprestito", proyectos: "obras", prestadores: "prestadores", acuerdos: "acuerdos",
               informes: "consolidado", cifras: "cifras" };

  // Íconos: las vistas sin ícono propio usan uno del juego (nucleo.js)
  const ICO = { compromisos: "check" };
  const ic = (k) => ICO[k] || k;
  // Vistas internas: no se muestran en modo visitas (Compromisos lleva nombres de responsables)
  const INTERNAS = ["compromisos"];

  const actualizado = () => { const g = TB.T.actualizado; return `${TB.fechaCorta(g)} · ${TB.hora(g)}`; };

  function pintarMenu() {
    $("#menu").innerHTML = `<div class="brand"><small>Alcaldía de Santiago de Cali</small><b>Secretaría de Gobierno</b></div>` +
      MENU.map((g) => (g.grupo ? `<div class="nav-sep">${g.grupo}</div>` : "") +
        g.items.map(([k, t]) => `<a class="nav-a${INTERNAS.includes(k) ? " sensible" : ""}" data-nav="${k}" href="#${k}">${icono(ic(k))}<span>${t}</span></a>`).join("")).join("") +
      `<div class="side-foot">
        <div data-contador="menu"></div>
        <button type="button" class="btn-kiosco" data-modo-kiosco>${icono("presentar", 20)}<span>Modo kiosco<small>pantalla del despacho</small></span></button>
        <button type="button" class="btn-reserv" data-reservado>${icono("prestadores", 18)}Prestadores · reservado</button>
        <button type="button" class="toggle" data-visitas aria-pressed="false"><span>Modo visitas</span><span class="sw" aria-hidden="true"></span></button>
        <div class="actualizado">Actualizado el <b>${esc(actualizado())}</b>${TB.T.congelado ? " · foto congelada" : ""}</div>
        ${(() => { const a = (TB.autor || { rol: "Diseño y desarrollo", nombre: "Daniel Gómez Sermeño", cargo: "Científico de Datos · Secretaría de Gobierno" }); return `<div class="firma">${esc(a.rol)}<b>${esc(a.nombre)}</b><span>${esc(a.cargo)}</span></div>`; })()}
      </div>`;
    $("#tabbar").innerHTML = TABS.map(([k, t, ic, de]) => `<a data-tabbar="${de.join(" ")}" href="#${k}">${icono(ic, 22)}<span>${t}</span></a>`).join("");
  }

  // ── Modo visitas (oculta lo sensible; se apaga con PIN) ─────
  const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento: solo esta sesión */ } };
  function visitas(on) {
    document.body.classList.toggle("visitas", on);
    document.querySelectorAll("[data-visitas]").forEach((b) => b.setAttribute("aria-pressed", String(on)));
    guardar("tablero.visitas", on ? "1" : "0");
  }

  // ── Piezas comunes ───────────────────────────────────────────
  function encabezado({ clave, titulo, sub, eyebrow = "", derecha = "" }) {
    return `<header class="vhead"><div class="vhead-t"><span class="ico">${icono(ic(clave), 24)}</span><div>
        ${eyebrow ? `<div class="eyebrow">${esc(eyebrow)}</div>` : ""}<h1>${esc(titulo)}</h1>${sub ? `<p class="sub">${esc(sub)}</p>` : ""}</div></div>
      <div class="vhead-r">${derecha}</div></header>`;
  }
  const enV1 = (vista, titulo) => `<div class="v1-aviso"><h2>${esc(titulo)}: se está rehaciendo</h2>
      <p>Esta vista todavía tiene el diseño de la versión 1. Mientras tanto puede abrirla allí, con los mismos datos.</p>
      ${V1[vista] ? `<p><a class="btn" href="v1.html#${V1[vista]}">Abrir en la versión 1</a></p>` : ""}</div>`;

  // ── Vistas ───────────────────────────────────────────────────
  const VISTAS = {
    resumen: () => TB.vistas.resumen({ encabezado: encabezado({ clave: "resumen", titulo: "Resumen", eyebrow: TB.fechaLarga(TB.hoyISO()),
        sub: "Cómo va la gestión hoy, en cuatro temas",
        derecha: `<div class="actions"><span class="corte">${icono("reloj", 16)}Actualizado el ${esc(actualizado())}</span></div><div data-contador="tarjeta"></div>` }) }),
  };
  // Celular · «Módulos»: los 4 temas con su cifra, las herramientas, el modo visitas y la fecha de los datos (el menú lateral no se ve)
  const v = (id) => (TB.valorDe(id) || {}).valor;
  VISTAS.modulos = () => {
    const fila = (k, t, id, ctx) => `<a class="mvm${INTERNAS.includes(k) ? " sensible" : ""}" href="#${k}"><span class="ico">${icono(ic(k), 22)}</span><span class="mvm-t"><b>${esc(t)}</b><small>${ctx}</small></span>
        <span class="mvm-n">${TB.cifraHTML(id, TB.valorDe(id), "indicador")}</span><span class="mv-ch" aria-hidden="true">›</span></a>`;
    const herr = (k, t) => `<a class="mvm chico" href="#${k}"><span class="ico">${icono(k, 20)}</span><span class="mvm-t"><b>${esc(t)}</b></span><span class="mv-ch" aria-hidden="true">›</span></a>`;
    return encabezado({ clave: "modulos", titulo: "Módulos", sub: "Los temas del tablero" }) +
      `<section class="mvm-l">${fila("emprestito", "Empréstito", "EMP-02.pct", "del crédito ya firmado")}${fila("proyectos", "Seguimiento de obras", "SOB-01", `obras en seguimiento · ${TB.entero(v("SOB-06") || 0)} sin obra contratada`)}
        ${TB.cifra("CMP-01") ? fila("compromisos", "Compromisos", "CMP-01", `${TB.entero(v("CMP-01.abiertos") || 0)} abiertos · ${TB.entero(v("CMP-04") || 0)} con la fecha vencida`) : ""}
        ${fila("acuerdos", "Concejo", "ACU-01", "proyectos de acuerdo en 2026")}${TB.cifra("TEM-01") ? fila("temporal", "Terremoto de Cali", "TEM-01", "hogares damnificados") : ""}</section>
      <h2 class="mvm-h">Herramientas</h2><section class="mvm-l">${herr("cifras", "Cifras para discurso")}${herr("fuentes", "Fuentes")}
        <button type="button" class="mvm chico btn-mv" data-reservado><span class="ico">${icono("prestadores", 20)}</span><span class="mvm-t"><b>Prestadores · reservado</b></span><span class="mv-ch" aria-hidden="true">›</span></button></section>
      <section class="mvm-pie"><button type="button" class="toggle" data-visitas aria-pressed="${document.body.classList.contains("visitas")}"><span>Modo visitas</span><span class="sw" aria-hidden="true"></span></button>
        <p class="src">Actualizado el <b>${esc(actualizado())}</b>${TB.T.congelado ? " · foto congelada" : ""}</p></section>`;
  };
  const TITULOS = { ...Object.fromEntries(MENU.flatMap((g) => g.items)), modulos: "Módulos", prestadores: "Prestadores" };
  const MODULOS = {
    emprestito: ["Empréstito", "El crédito que aprobó el Concejo para financiar el Plan de Desarrollo"],
    proyectos: ["Seguimiento de obras", "Las obras que sigue el Secretario: en qué etapa van, dónde están y sus contratos en SECOP"],
    compromisos: ["Compromisos", "Lo que la Secretaría de Gobierno tiene a cargo o en seguimiento, y lo que pidió el Alcalde"],
    prestadores: ["Prestadores de servicios", "Contratos de prestación de servicios activos en la Alcaldía"],
    acuerdos: ["Proyectos de acuerdo", "Los proyectos en los que participa la Alcaldía, en el Concejo de Cali en 2026"],
    temporal: ["Terremoto de Cali", "Seguimiento temporal de la recuperación tras el terremoto del 10 de agosto de 2026"],
  };
  const HERRAMIENTAS = {
    cifras: ["Cifras para discurso", "Frases listas con cifras verificables, su fuente y su corte"],
    fuentes: ["Fuentes", "De dónde sale cada dato, cada cuánto llega y si está al día"],
    informes: ["Informes", "Arme un documento con las cifras del tablero, cada una con su fuente y su corte"],
  };
  const corteChip = () => `<div class="actions"><span class="corte">${icono("reloj", 16)}Actualizado el ${esc(actualizado())}</span></div>`;
  for (const [k, t] of Object.entries(TITULOS)) {
    if (VISTAS[k]) continue;
    const [titulo, sub] = MODULOS[k] || HERRAMIENTAS[k] || [t, ""];
    VISTAS[k] = () => (TB.vistas && TB.vistas[k]
      ? TB.vistas[k]({ encabezado: encabezado({ clave: k, titulo, sub, eyebrow: MODULOS[k] ? "Módulo" : HERRAMIENTAS[k] ? "Herramienta" : "", derecha: corteChip() }) })
      : encabezado({ clave: k, titulo }) + enV1(k, t));
  }

  // Prestadores es reservado: sin PIN solo se ve este aviso; se vuelve a ocultar al salir de la vista o al recargar.
  const vistaPrestadores = VISTAS.prestadores;
  VISTAS.prestadores = () => (TB.p.reservado()
    ? vistaPrestadores()
    : encabezado({ clave: "prestadores", titulo: "Información reservada" }) + `<div class="v1-aviso"><h2>Esta vista pide PIN</h2><p><button type="button" class="btn pri" data-reservado>Ver con PIN</button></p></div>`);
  function ir() {
    const [vista] = (location.hash.slice(1) || "resumen").split("/");
    const k = VISTAS[vista] ? vista : "resumen";
    if (k !== "prestadores") TB.p.cerrarReservado();
    TB.p.limpiarGraficos();
    if (TB.ficha) TB.ficha.cerrar();   // al cambiar de vista (o volver atrás en el celular) la ficha no queda abierta
    $("#vista").innerHTML = VISTAS[k]();
    if (TB.vistas && TB.vistas[k] && TB.vistas[k].despues) TB.vistas[k].despues();
    if (TB.ficha) TB.ficha.alcanzables($("#vista"));
    document.querySelectorAll("[data-nav]").forEach((a) => a.classList.toggle("on", a.dataset.nav === k));
    document.querySelectorAll("[data-nav]").forEach((a) => (a.dataset.nav === k ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    document.querySelectorAll("[data-tabbar]").forEach((a) => { const on = a.dataset.tabbar.split(" ").includes(k); a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    document.title = `${TITULOS[k] || "Resumen"} · Tablero Ejecutivo`;
    TB.contador.montar();
    window.scrollTo(0, 0);
  }

  pintarMenu();
  TB.conexion();
  visitas(params.has("visitas") || leer("tablero.visitas") === "1");
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-visitas]")) {
      if (document.body.classList.contains("visitas")) TB.p.pedirPin(() => visitas(false)); else visitas(true);
    }
    if (e.target.closest("[data-reservado]")) TB.p.pedirPin(() => { TB.p.abrirReservado(); if (location.hash === "#prestadores") ir(); else location.hash = "#prestadores"; }, { titulo: "PIN para ver Prestadores", boton: "Ver" });
    if (e.target.closest("[data-modo-kiosco]")) TB.p.cambiarModo("kiosco", (location.hash.slice(1) || "resumen").split("/")[0]);
  });
  window.addEventListener("hashchange", ir);
  ir();
})();
