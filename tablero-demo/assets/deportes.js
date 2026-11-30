/* Deportes para la página de calma del kiosco: resultados de fútbol, F1 y tenis, y titulares.
   Se consultan directo en el navegador (API pública de ESPN, sin clave) cada hora, sin publicar de nuevo.
   No son cifras de la Alcaldía: no pasan por el contrato de datos. Si no hay red se usa la última copia guardada. */
(() => {
  "use strict";
  const TB = window.TB;
  const BASE = "https://site.api.espn.com/apis/site/v2/sports", COPIA = "tablero.deportes2";
  const CFG = () => TB.CFG.deportes || {};
  let datos = null;
  try { datos = JSON.parse(localStorage.getItem(COPIA) || "null"); } catch { datos = null; }

  const leer = async (ruta, extra = "") => {
    const r = await fetch(`${BASE}/${ruta}?lang=es&region=co${extra}`);
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  };
  const dia = (d) => { const f = new Date(Date.now() + d * 864e5);
    return new Intl.DateTimeFormat("en-CA", { timeZone: TB.CFG.periodo.zona, year: "numeric", month: "2-digit", day: "2-digit" }).format(f).replace(/-/g, ""); };
  const nombre = (c) => ({ nombre: c.team.shortDisplayName || c.team.displayName, largo: c.team.displayName, logo: c.team.logo || "", color: c.team.color || "", marcador: c.score ?? "", gano: !!c.winner });

  async function liga({ id, nombre: titulo }) {
    const dias = [-3, -2, -1, 0, 1, 2, 3];
    const res = [];   // uno a la vez: ESPN rechaza ráfagas de consultas
    for (const d of dias) { try { res.push({ status: "fulfilled", value: await leer(`soccer/${id}/scoreboard`, `&dates=${dia(d)}`) }); } catch { res.push({ status: "rejected" }); } }
    const vistos = new Set(), partidos = [];
    res.forEach((r) => { if (r.status !== "fulfilled") return; (r.value.events || []).forEach((e) => {
      if (vistos.has(e.id)) return; vistos.add(e.id);
      const k = e.competitions[0], casa = k.competitors.find((c) => c.homeAway === "home"), fuera = k.competitors.find((c) => c.homeAway === "away");
      if (casa && fuera) partidos.push({ fecha: e.date, estado: e.status.type.state, casa: nombre(casa), fuera: nombre(fuera) });
    }); });
    const fav = (p) => (CFG().favoritos || []).some((n) => p.casa.largo === n || p.fuera.largo === n);
    const orden = (a, b) => fav(b) - fav(a);
    return { nombre: titulo,
      jugados: partidos.filter((p) => p.estado !== "pre").sort((a, b) => b.fecha.localeCompare(a.fecha)).sort(orden).slice(0, 6).map((p) => ({ ...p, fav: fav(p) })),
      proximos: partidos.filter((p) => p.estado === "pre").sort((a, b) => a.fecha.localeCompare(b.fecha)).sort(orden).slice(0, 3).map((p) => ({ ...p, fav: fav(p) })) };
  }

  async function formula1() {
    const d = await leer("racing/f1/scoreboard"), e = (d.events || [])[0];
    const hoy = new Date().toISOString();
    const prox = ((d.leagues || [])[0]?.calendar || []).find((c) => (c.endDate || c.startDate || "") > hoy && (!e || c.label !== e.name));
    const carrera = e && e.competitions.find((k) => (k.type || {}).abbreviation === "Race");
    const hecha = carrera && carrera.status.type.state === "post";
    return { gp: e ? e.name : "", fecha: carrera ? carrera.date : null, hecha,
      podio: hecha ? [...carrera.competitors].sort((a, b) => a.order - b.order).slice(0, 3).map((c) => ({ nombre: c.athlete.displayName, bandera: (c.athlete.flag || {}).href || "" })) : [],
      proximo: prox ? { nombre: prox.label, fecha: prox.startDate } : null };
  }

  async function tenis(tour, rotulo) {
    const d = await leer(`tennis/${tour}/scoreboard`), e = (d.events || [])[0];
    if (!e) return null;
    const g = (e.groupings || []).find((x) => /singles|individual/i.test(x.grouping.displayName || "") || x.grouping.slug === "mens-singles") || (e.groupings || [])[0];
    const partidos = ((g && g.competitions) || []).filter((m) => m.status.type.state === "post" && m.competitors.every((c) => c.athlete && c.athlete.displayName !== "TBD"))
      .sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 3)
      .map((m) => { const [a, b] = [...m.competitors].sort((x, y) => (y.winner ? 1 : 0) - (x.winner ? 1 : 0));
        return { ronda: (m.round || {}).displayName || "", ganador: a.athlete.displayName, bandera: (a.athlete.flag || {}).href || "", perdedor: b.athlete.displayName,
                 sets: (a.linescores || []).map((l, i) => `${l.value}-${(b.linescores || [])[i] ? b.linescores[i].value : ""}`).join(" ") }; });
    return { rotulo, torneo: e.name, partidos };
  }

  async function titulares() {
    const fuentes = ["soccer/col.1", "racing/f1", "tennis/atp", "soccer/eng.1"];
    const res = await Promise.allSettled(fuentes.map((f) => leer(`${f}/news`, "&limit=4")));
    const listas = res.map((r) => (r.status === "fulfilled" ? (r.value.articles || []).filter((a) => a.images && a.images[0]) : []));
    const out = [];   // uno de cada deporte, por turnos
    for (let i = 0; i < 4; i++) listas.forEach((l) => { if (l[i]) out.push({ titulo: l[i].headline, resumen: l[i].description || "", foto: l[i].images[0].url, fecha: l[i].published }); });
    return out.slice(0, 8);
  }

  async function cargar() {
    const [ligas, f1, atp, wta, noticias] = await Promise.allSettled([
      (async () => { const out = []; for (const l of CFG().ligas || []) out.push(await liga(l)); return out; })(), formula1(), tenis("atp", "ATP"), tenis("wta", "WTA"), titulares()]);
    const val = (r) => (r.status === "fulfilled" ? r.value : null);
    const nuevo = { t: new Date().toISOString(), ligas: (val(ligas) || []).filter((l) => l.jugados.length || l.proximos.length), f1: val(f1),
                    tenis: [val(atp), val(wta)].filter((x) => x && x.partidos.length), noticias: val(noticias) || [] };
    if (nuevo.ligas.length || nuevo.f1 || nuevo.tenis.length) {
      datos = nuevo;
      try { localStorage.setItem(COPIA, JSON.stringify(nuevo)); } catch { /* sin almacenamiento: solo esta sesión */ }
    }
    return datos;
  }

  TB.deportes = { cargar, datos: () => datos };
})();
