/* Herramientas del escritorio (PROMPT paso 9, AJUSTES §8): Cifras para discurso y Fuentes.
   No aparecen en el kiosco. Fuentes tampoco en modo visitas. */
(() => {
  "use strict";
  const TB = window.TB, P = TB.p;
  const { esc } = TB;

  const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento: solo esta sesión */ } };
  const VER = "tablero.verificaciones", QUIEN = "tablero.verificador", SEL = "tablero.seleccion";
  const MODULOS = [["emprestito", "Empréstito"], ["proyectos", "Proyectos"], ["compromisos", "Compromisos"], ["concejo", "Concejo"], ["temporal", "Terremoto"], ["general", "Alcaldía 2024–2027"]];

  // ── Cifras para discurso: frases del catálogo, solo con cifras reales o calculadas ──
  let filtro = "todas";
  // Proyectos = las obras que sigue el Secretario (SOB-*). Las frases del módulo «obras» (OBR-F*, todas las obras de SECOP) no salen;
  // las de Empréstito sí, aunque citen obras del crédito (p. ej. EMP-F3 con OBR-03).
  const vigente = (f) => f.modulo !== "prestadores" && f.modulo !== "obras";
  function frases() {
    const visitas = document.body.classList.contains("visitas"), ver = leer(VER, {}), sel = leer(SEL, []);
    const lista = TB.T.frases.filter((f) => vigente(f) && TB.plantilla(f.texto).ok && !(visitas && f.sensible) && (filtro === "todas" || f.modulo === filtro));
    return lista.map((f) => {
      const v = ver[f.id], en = sel.includes(f.id);
      return `<article class="hc-f" data-frase="${esc(f.id)}">
        <p class="hc-t">${TB.frase(f)}</p>
        <div class="hc-m"><span class="src">${TB.lineaFuente(f.cifras)}</span>
          ${v ? `<span class="pill good">Verificada por ${esc(v.por)} · ${esc(TB.fechaCorta(v.el.slice(0, 10)))}</span>` : `<span class="pill warn">Sin verificar</span>`}</div>
        <div class="hc-a"><button type="button" class="btn" data-fi-copiar="${esc(f.id)}">Copiar</button>
          <button type="button" class="btn${en ? " on" : ""}" data-fi-sel="${esc(f.id)}">${en ? "En mi selección ✓" : "Añadir al informe"}</button>
          ${v ? "" : `<button type="button" class="btn" data-hc-verificar="${esc(f.id)}">Marcar verificada</button>`}</div>
      </article>`;
    }).join("") || `<p class="q">No hay cifras para este módulo con los datos disponibles.</p>`;
  }
  function cifras({ encabezado }) {
    const cuenta = (m) => TB.T.frases.filter((f) => f.modulo === m && vigente(f) && TB.plantilla(f.texto).ok).length;
    return encabezado + `<div data-contador="tarjeta"></div>
      <section class="card hc">
        <p class="q">Frases listas para un discurso o un mensaje, con cifras reales o calculadas de las fuentes (nunca estimadas ni de ejemplo).
          Cada una dice de dónde sale y con qué corte. Antes de usarla en público, márquela como verificada.</p>
        <div class="hc-bar"><div class="chips" role="group" aria-label="Filtrar por módulo">
            <button type="button" class="chip${filtro === "todas" ? " on" : ""}" data-hc-mod="todas" aria-pressed="${filtro === "todas"}">Todas</button>
            ${MODULOS.filter(([m]) => cuenta(m)).map(([m, t]) => `<button type="button" class="chip${filtro === m ? " on" : ""}" data-hc-mod="${m}" aria-pressed="${filtro === m}">${esc(t)} · ${TB.entero(cuenta(m))}</button>`).join("")}</div>
          <label class="hc-quien">Quien verifica <input type="text" data-hc-quien value="${esc(leer(QUIEN, ""))}" placeholder="Nombre y cargo" aria-label="Nombre y cargo de quien verifica"></label></div>
        <div class="hc-l" aria-live="polite">${frases()}</div>
        <p class="src">La verificación se guarda en este equipo. Compartirla entre equipos llega en la fase 2.</p>
      </section>`;
  }
  const repintar = () => { const l = document.querySelector(".hc-l"); if (l) { l.innerHTML = frases(); TB.ficha.alcanzables(l); } };
  document.addEventListener("click", (e) => {
    const m = e.target.closest("[data-hc-mod]");
    if (m) { filtro = m.dataset.hcMod; document.querySelectorAll("[data-hc-mod]").forEach((b) => { b.classList.toggle("on", b === m); b.setAttribute("aria-pressed", String(b === m)); }); repintar(); return; }
    const vb = e.target.closest("[data-hc-verificar]");
    if (vb) {
      const campo = document.querySelector("[data-hc-quien]"), por = (campo && campo.value || "").trim();
      if (!por) { if (campo) { campo.focus(); campo.placeholder = "Escriba su nombre para verificar"; } return; }
      guardar(QUIEN, por);
      const ver = leer(VER, {}); ver[vb.dataset.hcVerificar] = { por, el: new Date().toISOString() }; guardar(VER, ver);
      repintar();
    }
  });
  document.addEventListener("change", (e) => { if (e.target.matches && e.target.matches("[data-hc-quien]")) guardar(QUIEN, e.target.value.trim()); });

  // ── Avisos de las obras en seguimiento (SOB-09): matriz y SECOP frente a la ficha del Secretario. Solo escritorio. ──
  const TIPO_AVISO = { matriz: ["warn", "Matriz"], renovacion: ["warn", "Renovación urbana"], secop: ["data", "Cambio en SECOP"],
    etapa: ["warn", "Revisar etapa"], fecha: ["bad", "Fecha vencida"] };
  function avisosObras() {
    const s = TB.serie("SOB-09");
    if (!s) return "";
    const filas = s.filas || [];
    const cuerpo = filas.length
      ? `<div class="tblbox"><table class="tbl hf"><thead><tr><th>Tipo</th><th>Aviso</th></tr></thead>
          <tbody>${filas.map((a) => { const t = TIPO_AVISO[a.tipo] || ["neu", a.tipo]; return `<tr><td><span class="pill ${t[0]}">${esc(t[1])}</span></td><td class="t">${esc(a.texto)}</td></tr>`; }).join("")}</tbody></table></div>`
      : `<p class="q"><span class="pill good">Sin avisos</span></p>`;
    return P.card({ icono: "alerta", titulo: "Avisos de las obras en seguimiento",
      fuente: s.corte ? `revisado al generar los datos · ${esc(TB.fechaCorta(s.corte, true))}` : "revisado al generar los datos",
      q: "La matriz de seguimiento y SECOP comparados con la ficha de las obras que sigue el Secretario. Son sugerencias: la etapa de cada obra se cambia a mano en la ficha.",
      cuerpo });
  }

  // ── Fuentes: de dónde sale cada dato, su corte, su límite y si está al día ──
  function fuentes({ encabezado }) {
    const filas = Object.entries(TB.T.fuentes).map(([k, f]) => {
      const fr = TB.frescura(k), lim = (TB.CFG.sources[k] || {}).maxLagDays;
      const fija = /única/i.test(f.frecuencia || "");   // el acuerdo y el periodo del Alcalde no se actualizan
      const estado = fija ? ["neu", "Fija"] : !f.corte && f.frecuencia && /propuesta/i.test(f.frecuencia) ? ["neu", "Pendiente de fuente"]
        : fr.vieja ? ["warn", `Desactualizada · ${TB.entero(fr.dias)} días`] : f.corte ? ["good", "Al día"] : ["neu", "Sin corte"];
      return { k, f, fr, lim, estado, fija };
    });
    return encabezado + `<div class="visitas-msj">${TB.icono("ojo", 18)}<span>Las fuentes no se muestran en modo visitas</span></div>
      <div class="sensible"><div style="display:flex;flex-direction:column;gap:20px">${avisosObras()}${P.card({ icono: "fuentes", titulo: `Las ${TB.entero(filas.length)} fuentes del tablero`, fuente: `hoy ${esc(TB.fechaCorta(TB.hoyISO()))}`,
        q: "Una fuente se marca en ámbar cuando pasa su límite de días sin actualizar. Las «propuestas» todavía no entregan datos.",
        cuerpo: `<div class="tblbox"><table class="tbl hf">
          <thead><tr><th>Fuente</th><th>Quién la entrega</th><th>Cada cuánto</th><th>Cómo llega</th><th class="num">Corte</th><th class="num">Límite</th><th>Estado</th></tr></thead>
          <tbody>${filas.map(({ f, fr, lim, estado, fija }) => `<tr><td class="t">${esc(f.nombre)}</td><td>${esc(f.responsable || "—")}</td><td>${esc(f.frecuencia || "—")}</td>
            <td>${esc(f.como || "—")}</td><td class="num">${f.corte ? esc(TB.fechaCorta(f.corte, true)) : "—"}${fr.dias != null && !fija ? `<span class="m">${fr.dias <= 0 ? "hoy" : `hace ${TB.entero(fr.dias)} ${fr.dias === 1 ? "día" : "días"}`}</span>` : ""}</td>
            <td class="num">${lim != null ? `${TB.entero(lim)} días` : "—"}</td><td><span class="pill ${estado[0]}">${esc(estado[1])}</span></td></tr>`).join("")}</tbody></table></div>` })}</div></div>`;
  }

  TB.vistas = TB.vistas || {};
  TB.vistas.cifras = cifras;
  TB.vistas.fuentes = fuentes;
})();
