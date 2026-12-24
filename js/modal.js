const modal = document.getElementById("entryModal");
const modalContent = document.getElementById("modalContent");

const ALL_ENTRIES = [
  ...(window.ENTRIES || []),
  ...(window.PERSONAJES || []),
  ...(window.LUGARES || []),
  ...(window.FACCIONES || []),
  ...(window.PERGAMINOS || []),
  ...(window.ARMAS || []),
  ...(window.BESTIARIO || []),
  ...(window.RAZAS || []),
  ...(window.RELIGIONES || []),
  ...(window.OBJETOS || [])
];

function entryTitleById(id) {
  return ALL_ENTRIES.find(e => e.id === id)?.title || id;
}

function relationLink(id) {
  const found = ALL_ENTRIES.find(e => e.id === id);
  if (!found) return id;
  return `<button type="button" class="relation-link" data-id="${id}">${found.title}</button>`;
}

const PLACE_NAME_INDEX = (window.LUGARES || []).map(l => ({ id: l.id, title: l.title.toLowerCase() }));

function relationLinkFuzzy(text) {
  const match = text.match(/^(.*?)\s*\(([^)]*)\)\s*$/);
  const baseName = (match ? match[1] : text).trim().toLowerCase();
  const found = PLACE_NAME_INDEX.find(l => l.title === baseName);
  if (!found) return text;
  return `<button type="button" class="relation-link" data-id="${found.id}">${text}</button>`;
}

function cardMeta(entry) {
  if (entry.category === "Personajes") {
    return [entry.raza, entry.faccion && entryTitleById(entry.faccion)].filter(Boolean).join(" · ");
  }
  if (entry.category === "Lugares" || entry.category === "Razas" || entry.category === "Religión") {
    return entry.region || "";
  }
  if (entry.category === "Facciones") {
    return [entry.tipo, entry.region].filter(Boolean).join(" · ");
  }
  if (entry.category === "Armas") {
    return entry.daño && entry.daño !== "—"
      ? [`${entry.daño} · ${entry.tipoDano}`, entry.escala].filter(Boolean).join(" · ")
      : "Especial";
  }
  if (entry.category === "Bestiario") {
    return [entry.raza, entry.clasificacion].filter(Boolean).join(" · ");
  }
  if (entry.category === "Objetos") {
    return [entry.tipo, entry.precio].filter(Boolean).join(" · ");
  }
  return "";
}

function modalExtraMeta(entry) {
  const rows = [];
  if (entry.category === "Personajes") {
    if (entry.titulo) rows.push(["Título", entry.titulo]);
    if (entry.raza) rows.push(["Raza", entry.raza]);
    if (entry.tipo) rows.push(["Tipo", entry.tipo]);
    if (entry.lugarOrigen) rows.push(["Lugar de origen", relationLink(entry.lugarOrigen)]);
    if (entry.ocupacion) rows.push(["Ocupación", entry.ocupacion]);
    if (entry.faccion) rows.push(["Facción", relationLink(entry.faccion)]);
    if (entry.primeraAparicion) rows.push(["Primera aparición", entry.primeraAparicion]);
    if (entry.relacionesConocidas?.length) {
      rows.push(["Relaciones conocidas", entry.relacionesConocidas
        .map(r => r.nota ? `${relationLink(r.id)} (${r.nota})` : relationLink(r.id))
        .join(", ")]);
    }
  } else if (entry.category === "Lugares" || entry.category === "Razas") {
    if (entry.region) rows.push(["Región", entry.region]);
    if (entry.gobierno) rows.push(["Gobierno", entry.gobierno]);
    if (entry.religionPredominante) rows.push(["Religión predominante", entry.religionPredominante]);
    if (entry.lugaresDestacados?.length) rows.push(["Lugares destacados", entry.lugaresDestacados.map(relationLinkFuzzy).join(", ")]);
  } else if (entry.category === "Facciones") {
    if (entry.tipo) rows.push(["Tipo", entry.tipo]);
    if (entry.region) rows.push(["Región", entry.region]);
    if (entry.ideologia) rows.push(["Ideología", entry.ideologia]);
    if (entry.miembrosConocidos?.length) rows.push(["Miembros conocidos", entry.miembrosConocidos.map(relationLink).join(", ")]);
    if (entry.relaciones?.length) {
      rows.push(["Relaciones", entry.relaciones
        .map(r => `${relationLink(r.id)} (${r.signo})`)
        .join(", ")]);
    }
  } else if (entry.category === "Armas") {
    if (entry.daño && entry.daño !== "—") rows.push(["Daño", entry.daño]);
    if (entry.tipoDano && entry.tipoDano !== "—") rows.push(["Tipo de daño", entry.tipoDano]);
    if (entry.escala) rows.push(["Escala con", entry.escala]);
    if (entry.alcance) rows.push(["Alcance", entry.alcance]);
    if (entry.peso) rows.push(["Peso", entry.peso]);
    if (entry.coste) rows.push(["Coste", entry.coste]);
    if (entry.propiedades?.length) rows.push(["Propiedades", entry.propiedades.join(", ")]);
  } else if (entry.category === "Bestiario") {
    if (entry.raza) rows.push(["Raza", entry.raza]);
    if (entry.clasificacion) rows.push(["Clasificación", entry.clasificacion]);
    if (entry.amenaza) rows.push(["Nivel de amenaza", entry.amenaza]);
    if (entry.region) rows.push(["Región habitual", relationLink(entry.region)]);
  } else if (entry.category === "Objetos") {
    if (entry.tipo) rows.push(["Tipo", entry.tipo]);
    if (entry.precio) rows.push(["Precio", entry.precio + (entry.nota ? ` (${entry.nota})` : "")]);
  } else if (entry.category === "Religión") {
    if (entry.simbolo) rows.push(["Símbolo", entry.simbolo]);
    if (entry.principio) rows.push(["Principio", entry.principio]);
    if (entry.region) rows.push(["Cultura de origen", entry.region]);
    if (entry.muerte) rows.push(["Visión de la muerte", entry.muerte]);
    if (entry.eternos) rows.push(["Visión de los Eternos", entry.eternos]);
  }
  if (!rows.length) return "";
  return `<p class="modal-meta">${rows.map(([k, v]) => `<strong>${k}:</strong> ${v}`).join("<br>")}</p>`;
}

function datosGMBlock(entry) {
  if (!entry.datosGM || typeof esAdmin !== "function" || !esAdmin()) return "";
  return `<div class="modal-gm"><p class="modal-gm-label">🔒 Solo GM</p>${entry.datosGM}</div>`;
}

/* Sitios relevantes de la historia dentro de un lugar grande (entry.subsecciones:
   [{ lado: "A" | "B" | "AB", titulo, texto }]). Cada Side ve solo los suyos; sin Side
   elegido no se muestra ninguno, y el Admin ve todos. No se marca de qué Side es cada una. Van fuera de
   "content" a propósito, para que no salgan en las búsquedas. */
function subseccionesBlock(entry) {
  if (!entry.subsecciones || !entry.subsecciones.length) return "";
  const admin = typeof veAmbosLados === "function" ? veAmbosLados() : (typeof esAdmin === "function" && esAdmin());   // Admin o cuenta con la excepción de Side
  const lado = typeof ladoActual === "function" ? ladoActual() : null;
  const visibles = entry.subsecciones.filter(sub => admin || (lado && sub.lado.includes(lado)));
  if (!visibles.length) return "";
  const items = visibles.map(sub => `
    <div class="modal-subseccion">
      <h4>${sub.titulo}</h4>
      ${sub.texto}
    </div>`).join("");
  return `<div class="modal-subsecciones"><h3>Dentro de ${entry.title}</h3>${items}</div>`;
}

function habilidadesBlock(entry) {
  if (!entry.habilidades || !entry.habilidades.length) return "";
  const items = entry.habilidades
    .map(h => `<p><strong>${h.nombre}:</strong> ${h.descripcion}</p>`)
    .join("");
  return `<div class="modal-habilidades"><h4>Habilidades</h4>${items}</div>`;
}

/* Convierte cada mención de un personaje/lugar/facción/etc. dentro de un
   bloque de HTML (por ejemplo un capítulo de cronología) en un botón
   .relation-link que abre esa entrada — igual que los links manuales que
   ya usa modalExtraMeta(), pero encontrados automáticamente en el texto
   en vez de tener que marcarlos a mano uno por uno.

   Respeta la visibilidad de lado/admin (entryEsVisible), así que nunca
   ofrece abrir algo que el visitante actual no debería poder ver. Cuando
   dos entradas comparten el mismo título (ej. "Eledar" o "Coach" existen
   una vez por Side), prioriza la que corresponda al lado que se está
   viendo ahora mismo. */
function autoLinkEntidades(html) {
  if (!html) return html;
  const laActual = typeof ladoActual === "function" ? ladoActual() : null;

  const vistos = new Map();
  ALL_ENTRIES.forEach(entry => {
    if (!entry.title || entry.title.length < 3) return;
    if (typeof entryEsVisible === "function" && !entryEsVisible(entry)) return;
    const key = entry.title.toLowerCase();
    const existente = vistos.get(key);
    if (!existente) { vistos.set(key, entry); return; }
    const prefiereNuevo = laActual && entry.lado?.includes(laActual) && !existente.lado?.includes(laActual);
    if (prefiereNuevo) vistos.set(key, entry);
  });
  if (!vistos.size) return html;

  const candidatos = [...vistos.values()].sort((a, b) => b.title.length - a.title.length);
  const escapeRegExp = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Coincidencia sensible a mayúsculas a propósito (si no, "dragón" o
  // "custodia" en minúscula terminan enlazando a entradas como "Dragón" o
  // "Custodia" que no tienen nada que ver con esa mención puntual). La
  // única excepción es el artículo inicial de un título como "La Espesura":
  // en prosa corrida es normal escribirlo en minúscula ("se adentraron en
  // la Espesura") sin que eso deje de ser el mismo lugar.
  function patronDeTitulo(title) {
    const m = title.match(/^(El|La|Los|Las)(\s.+)$/);
    if (!m) return escapeRegExp(title);
    const inicial = m[1][0];
    return `[${inicial}${inicial.toLowerCase()}]${escapeRegExp(m[1].slice(1))}${escapeRegExp(m[2])}`;
  }
  const patron = candidatos.map(c => patronDeTitulo(c.title)).join("|");
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${patron})(?![\\p{L}\\p{N}])`, "gu");

  const wrapper = document.createElement("div");
  wrapper.innerHTML = html;

  const walker = document.createTreeWalker(wrapper, NodeFilter.SHOW_TEXT, null);
  const nodos = [];
  let nodo;
  while ((nodo = walker.nextNode())) {
    if (nodo.parentElement.closest("a, button, script, style")) continue;
    nodos.push(nodo);
  }

  nodos.forEach(textNode => {
    const texto = textNode.nodeValue;
    re.lastIndex = 0;
    if (!re.test(texto)) return;
    re.lastIndex = 0;
    const frag = document.createDocumentFragment();
    let ultimo = 0;
    let m;
    while ((m = re.exec(texto))) {
      if (m.index > ultimo) frag.appendChild(document.createTextNode(texto.slice(ultimo, m.index)));
      const entry = vistos.get(m[0].toLowerCase());
      if (entry) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "relation-link";
        btn.dataset.id = entry.id;
        btn.textContent = m[0];
        frag.appendChild(btn);
      } else {
        frag.appendChild(document.createTextNode(m[0]));
      }
      ultimo = m.index + m[0].length;
    }
    if (ultimo < texto.length) frag.appendChild(document.createTextNode(texto.slice(ultimo)));
    textNode.parentNode.replaceChild(frag, textNode);
  });

  return wrapper.innerHTML;
}

function mapaLinkFor(entry) {
  if (entry.category !== "Lugares" || typeof window.mapaTienePin !== "function") return "";
  if (!window.mapaTienePin(entry.id)) return "";
  return `<button type="button" class="mapa-link" data-mapa-id="${entry.id}">${enlaceInterior(ICONO_MAPA, "Ver en el mapa", "Dónde está en el mundo")}</button>`;
}

/* Botones de la ficha que llevan a un mapa: icono a la izquierda, nombre y una línea de ayuda */
const ICONO_MAPA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/></svg>';
const ICONO_PLANO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M3 21h18"/><path d="M5 21V11l4-2v12"/><path d="M9 21V4h6v17"/><path d="M15 21v-9h4v9"/><path d="M11.5 8h1M11.5 11.5h1M11.5 15h1"/></svg>';
function enlaceInterior(icono, titulo, ayuda) {
  return `<span class="mapa-link-icono" aria-hidden="true">${icono}</span><span class="mapa-link-texto"><b>${titulo}</b><small>${ayuda}</small></span>`;
}

/* Ciudades con plano propio (plano.html, datos en data/planos/<id>.js) */
const ICONO_BOSQUE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M8 21v-4M16 21v-3"/><path d="M8 17 3.5 17 8 10 5.5 10 8 5l2.5 5H8l4.5 7Z"/><path d="M16 18h-4l4-6h-2l2-4 2 4h-2l4 6Z"/></svg>';
const PLANOS_CIUDAD = { kigan: ["Plano de la ciudad", "Calles, barrios y maqueta 3D", "ciudad"], "la-espesura": ["Plano del bosque", "Senderos, claros y maqueta 3D", "bosque"], ostwyn: ["Plano de la ciudad", "Calles, barrios y maqueta 3D", "ciudad"], sepulkrad: ["Plano de la ciudad", "Calles, la fosa y maqueta 3D", "ciudad"], nigrastel: ["Plano de la ciudad", "Calles, murallas y maqueta 3D", "ciudad"] };
function planoLinkFor(entry) {
  const datos = PLANOS_CIUDAD[entry.id]; if (!datos) return "";
  if (/plano\.html$/.test(location.pathname) && new URLSearchParams(location.search).get("lugar") === entry.id) return "";
  return `<a class="mapa-link" href="plano.html?lugar=${encodeURIComponent(entry.id)}">${enlaceInterior(datos[2] === "bosque" ? ICONO_BOSQUE : ICONO_PLANO, datos[0], datos[1])}</a>`;
}

/* Entrada escondida más: llegar al final de una entrada realmente larga
   (Textos sobre todo) revela un punto invisible al pie, mismo truco que
   el resto — nada aparece hasta que de verdad se scrollea hasta el
   fondo. Umbral en caracteres de contenido crudo, no en píxeles, así no
   depende del tamaño de pantalla de quien mira. */
const HUELLA_MODAL_UMBRAL = 4000;
let huellaModalEsLarga = false;
let huellaModalInsertada = false;

/* Enlace propio de cada entrada (#e=id): se puede compartir, y el botón Atrás cierra la entrada en vez de salir de la página. */
const ENTRADA_HASH = /^#e=([^&]+)/;
let ignorarPopstate = false;
const empujesActuales = () => (history.state && history.state.n) || 0;   // cuántos estados de esta ventana hay apilados
let modalEntradaId = null;
const entradaEnHash = () => { const m = location.hash.match(ENTRADA_HASH); return m ? decodeURIComponent(m[1]) : null; };

function enlacesMapa(entry) {
  const html = planoLinkFor(entry) + mapaLinkFor(entry);
  return html ? `<div class="modal-enlaces">${html}</div>` : "";
}

function openEntryModal(entry, desdeHistorial) {
  if (!entry) return;
  modalEntradaId = entry.id;
  huellaModalEsLarga = (entry.content || "").length >= HUELLA_MODAL_UMBRAL;
  huellaModalInsertada = false;
  modalContent.innerHTML = `
    <div class="entry-type">${entry.category}</div>
    <h2>${entry.title}</h2>
    <p class="modal-meta">${entry.tags.join(" · ")}</p>
    <button type="button" class="secondary-button modal-copiar" data-copiar-enlace>Copiar enlace</button>
    ${modalExtraMeta(entry)}
    ${enlacesMapa(entry)}
    <div class="modal-body">${entry.content}</div>
    ${subseccionesBlock(entry)}
    ${habilidadesBlock(entry)}
    ${datosGMBlock(entry)}
  `;
  modal.showModal();
  if (!desdeHistorial && entradaEnHash() !== entry.id) {
    try { history.pushState({ entrada: entry.id, n: empujesActuales() + 1 }, "", `#e=${encodeURIComponent(entry.id)}`); } catch (e) { /* sin historial */ }
  }
}

/* Al cerrar la entrada se deshace lo que se añadió al historial. Se llama desde los botones y desde el evento close
   (Esc); si ya se está volviendo atrás, no hace nada. */
function limpiarEntradaDelHistorial() {
  if (ignorarPopstate || !entradaEnHash()) return;   // ya limpio, o se cerró al volver atrás
  try {
    const n = empujesActuales();
    if (n > 0) { ignorarPopstate = true; history.go(-n); }
    else history.replaceState(null, "", location.pathname + location.search);   // se llegó con el enlace directo
  } catch (e) { /* sin historial */ }
}
modal.addEventListener("close", limpiarEntradaDelHistorial);

window.addEventListener("popstate", () => {
  if (ignorarPopstate) {   // volvimos al punto de partida al cerrar: si era un enlace directo, se limpia la dirección
    ignorarPopstate = false;
    if (entradaEnHash()) history.replaceState(null, "", location.pathname + location.search);
    return;
  }
  const id = entradaEnHash();
  if (id) {
    const e = ALL_ENTRIES.find(x => x.id === id);
    if (e) openEntryModal(e, true);
  } else if (modal.open) {
    modal.close();
  }
});

modalContent.addEventListener("click", async e => {
  const b = e.target.closest("[data-copiar-enlace]");
  if (!b || !modalEntradaId) return;
  const url = new URL("compendio.html", location.href).href.split("#")[0] + `#e=${encodeURIComponent(modalEntradaId)}`;
  try {
    await navigator.clipboard.writeText(url);
    b.textContent = "Enlace copiado";
    setTimeout(() => { b.textContent = "Copiar enlace"; }, 1800);
  } catch (err) {
    if (window.dialogo) window.dialogo.copiar("Copia el enlace a mano:", url);
  }
});

document.getElementById("closeModal").addEventListener("click", () => { modal.close(); limpiarEntradaDelHistorial(); });
modal.addEventListener("click", e => { if (e.target === modal) { modal.close(); limpiarEntradaDelHistorial(); } });

modal.addEventListener("scroll", () => {
  if (!huellaModalEsLarga || huellaModalInsertada) return;
  if (modal.scrollTop + modal.clientHeight < modal.scrollHeight - 12) return;
  huellaModalInsertada = true;
  const punto = document.createElement("a");
  punto.href = "secreto.html";
  punto.className = "huella-oculta";
  punto.textContent = ".";
  punto.setAttribute("aria-hidden", "true");
  punto.setAttribute("tabindex", "-1");
  modalContent.appendChild(punto);
});

modalContent.addEventListener("click", e => {
  const link = e.target.closest('a[href^="#"]');
  if (!link) return;
  e.preventDefault();
  const target = document.getElementById(link.getAttribute("href").slice(1));
  if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
});

modalContent.addEventListener("click", e => {
  const relLink = e.target.closest(".relation-link");
  if (!relLink) return;
  e.preventDefault();
  const relatedEntry = ALL_ENTRIES.find(item => item.id === relLink.dataset.id);
  if (relatedEntry) openEntryModal(relatedEntry);
});

modalContent.addEventListener("click", e => {
  const mapaLink = e.target.closest("button.mapa-link");
  if (!mapaLink) return;
  e.preventDefault();
  if (typeof window.focusMapaPin === "function") window.focusMapaPin(mapaLink.dataset.mapaId);
});

// Entrada abierta desde un enlace compartido (compendio.html#e=id)
(function () {
  const id = entradaEnHash();
  const e = id && ALL_ENTRIES.find(x => x.id === id);
  if (e) openEntryModal(e, true);
})();
