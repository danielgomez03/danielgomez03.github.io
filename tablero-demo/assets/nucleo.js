/* Núcleo del tablero: formatos es-CO, fecha de Bogotá y lectura del contrato de datos (window.TABLERO).
   Toda cifra que se muestra pasa por aquí: el HTML y las vistas no escriben números a mano. */
(() => {
  "use strict";
  const CFG = window.TABLERO_CONFIG;
  const T = window.TABLERO;
  const params = new URLSearchParams(location.search);

  // ── Números y dinero ─────────────────────────────────────────
  const nf = (n, d = 0) => Number(n).toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });
  const entero = (n) => nf(Math.round(n));
  const porcentaje = (x, d = 0) => `${nf(x * 100, d)} %`;

  /** Única función de dinero (AJUSTES §4). Devuelve { num, unidad, texto }.
      modo "indicador": billones con 2 decimales · "frase": con 1 · "tabla": millones sin unidad. */
  function formatoDinero(valor, modo = "indicador") {
    const a = Math.abs(valor);
    if (modo === "tabla") { const num = entero(valor / 1e6); return { num, unidad: "", texto: num }; }
    let num, unidad;
    if (a >= 1e12) {
      // Frases con 1 decimal («$2,1 billones»), salvo que redondear cambie la cifra más de 1 % («$1,02», no «$1,0»).
      const d = modo === "frase" && Math.abs(Math.round(valor / 1e11) * 1e11 - valor) / a <= 0.01 ? 1 : 2;
      num = "$" + nf(valor / 1e12, d); unidad = "billones";
    }
    else if (a >= 1e9) { num = "$" + nf(valor / 1e9, 1); unidad = "mil millones"; }
    else if (a >= 1e6) { num = "$" + nf(valor / 1e6, a < 1e8 && a % 1e6 ? 1 : 0); unidad = "millones"; }
    else { num = "$" + entero(valor); unidad = ""; }
    return { num, unidad, texto: unidad ? `${num} ${unidad}` : num };
  }

  // ── Fechas (Bogotá) ──────────────────────────────────────────
  const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const MESES_L = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const zona = (CFG.periodo && CFG.periodo.zona) || "America/Bogota";
  const isoEnZona = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: zona, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  /** Hoy en Bogotá como "AAAA-MM-DD". ?hoy=AAAA-MM-DD lo fija para verificar (no cambia ninguna cifra de la foto). */
  const hoyISO = () => (/^\d{4}-\d{2}-\d{2}$/.test(params.get("hoy") || "") ? params.get("hoy") : isoEnZona(new Date()));
  const utc = (iso) => { const [y, m, d] = iso.slice(0, 10).split("-").map(Number); return Date.UTC(y, m - 1, d); };
  /** Días de a → b (b − a), en días calendario. */
  const diasEntre = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
  const diasDesdeHoy = (iso) => diasEntre(hoyISO(), iso);
  const fechaCorta = (iso, conAnio = false) => { const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
    return `${d} ${MESES[m - 1]}${conAnio || y !== Number(hoyISO().slice(0, 4)) ? ` ${y}` : ""}`; };
  const fechaLarga = (iso) => { const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
    return `${DIAS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} de ${MESES_L[m - 1]} de ${y}`; };
  const hora = (iso) => { if (!iso || iso.length < 16) return ""; let [h, mi] = iso.slice(11, 16).split(":").map(Number);
    const pm = h >= 12; h = h % 12 || 12; return `${h}:${String(mi).padStart(2, "0")} ${pm ? "p. m." : "a. m."}`; };
  /** Milisegundos hasta la próxima medianoche de Bogotá (para recalcular sin recargar). */
  function msHastaMedianoche() {
    const ahora = new Date();
    const partes = new Intl.DateTimeFormat("en-GB", { timeZone: zona, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(ahora);
    const v = (t) => Number(partes.find((p) => p.type === t).value);
    return ((24 * 3600) - (v("hour") * 3600 + v("minute") * 60 + v("second"))) * 1000 + 500;
  }

  // ── Contrato de datos ────────────────────────────────────────
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const cifra = (id) => (T && T.cifras[id]) || null;
  const serie = (id) => (T && T.series[id]) || null;
  const demo = () => params.has("demo") && !params.has("kiosk") && !document.body.classList.contains("visitas");

  /** Texto de una cifra según su unidad. modo: "indicador" | "frase" | "tabla". */
  function textoCifra(c, modo = "indicador") {
    if (!c || c.valor == null) return "";
    const v = c.valor;
    switch (c.unidad) {
      case "COP": return formatoDinero(v, modo).texto;
      case "proporción": return porcentaje(v);
      case "fecha": return fechaCorta(v);
      case "texto": return String(v);
      case "número": return String(v);
      default: return entero(v);
    }
  }
  /** Partes para mostrar grande: cifra en mono + unidad en letra normal. */
  function partesCifra(c, modo = "indicador") {
    if (c.unidad === "COP") { const f = formatoDinero(c.valor, modo); return { num: f.num, unidad: f.unidad }; }
    if (c.unidad === "proporción") return { num: nf(c.valor * 100), unidad: "%" };
    if (c.unidad === "número") return { num: String(c.valor), unidad: "" };
    return { num: textoCifra(c, modo), unidad: "" };
  }
  /** Envoltura de una cifra: data-cifra abre la ficha; data-tipo lo revisa check_v1.py. */
  const marca = (id, html, tipo, clase = "cifra") => `<span class="${clase}" data-cifra="${esc(id)}" data-tipo="${esc(tipo)}">${html}</span>`;
  /** Cifra formateada: número en mono sin partir + unidad en letra normal; los textos van en letra normal y se parten. */
  function cifraHTML(id, c, modo) {
    if (c.unidad === "texto") return marca(id, esc(textoCifra(c, modo)), c.tipo, "cifra tx");
    const p = partesCifra(c, modo);
    return marca(id, `<span class="n">${esc(p.num)}</span>${p.unidad ? ` <span class="u">${esc(p.unidad)}</span>` : ""}`, c.tipo);
  }

  /** Valores calculados en el navegador (en_navegador: true), p. ej. GEN-08. Los registra cada componente. */
  const enNavegador = {};
  /** Cifra con su valor; resuelve también las calculadas en el navegador y {ID.dias_desde} / {ID.dias_hasta} de una fecha. */
  function valorDe(id) {
    if (enNavegador[id]) return { ...cifra(id), id, valor: enNavegador[id]() };
    const m = /^(.+)\.(dias_desde|dias_hasta)$/.exec(id);
    if (m && cifra(m[1]) && cifra(m[1]).unidad === "fecha" && cifra(m[1]).valor) {
      const base = cifra(m[1]), d = diasDesdeHoy(base.valor);
      return { ...base, id, unidad: "días", valor: m[2] === "dias_desde" ? -d : d, tipo: base.tipo === "real" ? "derivada" : base.tipo,
               calculo: `${m[2] === "dias_desde" ? "Días desde" : "Días hasta"} el ${fechaCorta(base.valor)}, contados hoy en el navegador.` };
    }
    return cifra(id);
  }
  const FIRMES = ["real", "derivada"];
  const RE_ID = /\{([A-Z]{3}-[\w.-]+)\}/g;

  /** Plantilla con {ID} y **negrita** → { html, ok }. ok = false si cita una cifra que falta o no es firme. */
  function plantilla(texto, modo = "frase") {
    let ok = true;
    const html = esc(texto).replace(RE_ID, (_, id) => {
      const c = valorDe(id);
      if (!c || c.valor == null || !FIRMES.includes(c.tipo)) { ok = false; return ""; }
      return cifraHTML(id, c, modo);
    }).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
    return { html, ok };
  }
  const idsDe = (texto) => [...texto.matchAll(RE_ID)].map((m) => m[1].replace(/\.(dias_desde|dias_hasta)$/, ""));
  /** Frase del catálogo con sus cifras ya formateadas y en negrita donde dice **…**. */
  const frase = (f) => plantilla(f.texto).html;
  const frasesDe = (modulo) => (T ? T.frases.filter((f) => f.modulo === modulo) : []);
  /** Texto plano de una frase (para Copiar). */
  const frasePlana = (f) => f.texto.replace(RE_ID, (_, id) => textoCifra(valorDe(id), "frase")).replace(/\*\*/g, "");

  // ── Fuentes y frescura ───────────────────────────────────────
  const fuente = (k) => (T && T.fuentes[k]) || { nombre: k };
  const limite = (k) => (CFG.sources[k] ? CFG.sources[k].maxLagDays : null);
  /** { corte, dias, vieja } de una fuente contra hoy. */
  function frescura(k) {
    const corte = fuente(k).corte;
    if (!corte) return { corte: null, dias: null, vieja: false };
    const dias = -diasDesdeHoy(corte);
    const max = limite(k);
    return { corte, dias, vieja: max != null && dias > max };
  }
  /** «SECOP II · 19 oct» (ámbar si pasó el límite). */
  function lineaFuente(ids) {
    const ks = [...new Set(ids.flatMap((id) => (cifra(id) || serie(id) || { fuente: [] }).fuente))];
    return ks.map((k) => { const f = frescura(k);
      return `<span class="fte${f.vieja ? " vieja" : ""}">${esc(fuente(k).nombre)}${f.corte ? ` · ${fechaCorta(f.corte)}` : ""}</span>`; }).join(" · ");
  }

  // ── Íconos (trazo, 24×24) ────────────────────────────────────
  const I = {
    resumen: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    emprestito: '<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/>',
    proyectos: '<path d="M9 3h6l3 17H6z"/><path d="M4 20h16M8 12h8M7 16h10"/>',
    prestadores: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.6.8 2.6 2.5 3 5.2"/>',
    acuerdos: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12h6M10 16h6"/>',
    presentar: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
    informes: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h8M9 17h8"/>',
    cifras: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8M8 12h5"/>',
    fuentes: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    ojo: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    mas: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
    buscar: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    martillo: '<path d="M14 4l6 6M11 7l6 6M12.5 5.5l-6 6 3 3 6-6M8 13l-5 5 2 2 5-5M14 20h7"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.6 2.6L16 9.6"/>',
    alerta: '<path d="M12 4l9 15H3z"/><path d="M12 10v4M12 17h.01"/>',
    bandera: '<path d="M5 21V4h12l-2.5 4L17 12H5"/>',
    pausa: '<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>',
    tendencia: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    modulos: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    temporal: '<path d="M2 12h4l3-7 4 14 3-7h6"/>',
    deportes: '<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10z"/><path d="M12 3v4M21 10l-5 0M18 19l-3.5-4M6 19l3.500-4M3 10l5 0"/>',
    persona: '<circle cx="12" cy="6" r="3.2"/><path d="M6.5 21v-6.5a5.5 5.5 0 0 1 11 0V21"/>',
    meta: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
    dinero: '<circle cx="12" cy="12" r="9"/><path d="M15 9.3c-.6-.9-1.7-1.4-3-1.4-1.7 0-3 .9-3 2.1 0 2.9 6 1.5 6 4.4 0 1.2-1.3 2.1-3 2.1-1.4 0-2.6-.6-3.1-1.5M12 6v1.9M12 16.1V18"/>',
  };
  const icono = (k, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k] || ""}</svg>`;

  // ── Sin conexión ─────────────────────────────────────────────
  /** Registra el service worker (solo https o localhost) y muestra «Sin conexión · datos de las HH:MM» cuando cae la red. */
  function conexion() {
    const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
    if ("serviceWorker" in navigator && (location.protocol === "https:" || local)) {
      navigator.serviceWorker.register("sw.js").catch(() => { /* sin service worker la app sigue igual */ });
    }
    const aviso = document.createElement("div");
    aviso.className = "sin-conexion";
    aviso.setAttribute("role", "status");
    aviso.hidden = navigator.onLine;
    const act = T && T.actualizado;
    aviso.textContent = `Sin conexión · datos de las ${act ? hora(act) : ""}${act ? ` del ${fechaCorta(act)}` : ""}`;
    document.body.appendChild(aviso);
    addEventListener("online", () => { aviso.hidden = true; });
    addEventListener("offline", () => { aviso.hidden = false; });
  }

  window.TB = { conexion, CFG, T, params, nf, entero, porcentaje, formatoDinero, MESES, MESES_L, hoyISO, diasEntre, diasDesdeHoy,
    fechaCorta, fechaLarga, hora, msHastaMedianoche, esc, cifra, serie, demo, textoCifra, partesCifra, marca, enNavegador,
    valorDe, cifraHTML, plantilla, idsDe, frase, frasesDe, frasePlana, fuente, frescura, lineaFuente, icono };
})();
