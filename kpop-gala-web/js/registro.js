// ============================================================
//  KPOP GALA — REGISTRO.JS · v2.0 Seasons
//  Canciones, Álbumes, Artistas y B-Sides · P1/P2
// ============================================================

let editandoCancionId = null, personaEditando = null;
let editandoAlbumId = null, personaEditandoAlbum = null;
let editandoArtistaId = null, personaEditandoArtista = null;
let editandoBsideId = null, personaEditandoBside = null;

document.addEventListener("DOMContentLoaded", () => {
  const semanaSelect = document.getElementById("semana-global");
  SEMANAS.forEach(s => {
    const opt = document.createElement("option");
    opt.value = s.id;
    opt.textContent = s.label;
    semanaSelect.appendChild(opt);
  });

  // Abre en la semana actual; fuera de temporada usa la más útil.
  const semanaInicial = obtenerSemanaRecomendada();
  if (semanaInicial) semanaSelect.value = semanaInicial.id;

  semanaSelect.addEventListener("change", () => {
    actualizarChipSemana();
    renderHistorial();
    renderHistorialAlbumes();
    renderHistorialArtistas();
    renderHistorialBsides();
  });
  actualizarChipSemana();

  ["p1", "p2"].forEach(pid => {
    const selCancion = document.getElementById(`cancion-${pid}`);
    if (selCancion) coleccionCatalogoActiva("canciones").forEach(c => {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = `${c.nombre} — ${c.artista}`;
      selCancion.appendChild(opt);
    });

    const selAlbum = document.getElementById(`album-${pid}`);
    if (selAlbum) coleccionCatalogoActiva("albumes").forEach(a => {
      const opt = document.createElement("option");
      opt.value = a.id;
      opt.textContent = `${a.nombre} — ${a.artista}`;
      selAlbum.appendChild(opt);
    });

    const catSelect = document.getElementById(`categoria-artista-${pid}`);
    const artSelect = document.getElementById(`artista-${pid}`);
    const poblarArt = () => {
      if (!catSelect || !artSelect) return;
      artSelect.innerHTML = "";
      coleccionCatalogoActiva("artistas").filter(a => a.categoria === catSelect.value).forEach(a => {
        const opt = document.createElement("option");
        opt.value = a.id;
        opt.textContent = a.nombre;
        artSelect.appendChild(opt);
      });
      artSelect.dispatchEvent(new CustomEvent("kg-options-changed"));
    };
    if (catSelect && artSelect) {
      catSelect.addEventListener("change", poblarArt);
      poblarArt();
    }

    const selBside = document.getElementById(`bside-${pid}`);
    if (selBside) coleccionCatalogoActiva("bsides").forEach(b => {
      const opt = document.createElement("option");
      opt.value = b.id;
      opt.textContent = `${b.nombre} — ${b.artista}`;
      selBside.appendChild(opt);
    });

    ["cancion", "pos-spotify", "pos-instafest", "reproducciones"].forEach(c => {
      const el = document.getElementById(`${c}-${pid}`);
      if (el) el.addEventListener("input", () => actualizarPreview(pid));
    });
    ["album", "pos-spotify-album", "pos-instafest-album", "reproducciones-album"].forEach(c => {
      const el = document.getElementById(`${c}-${pid}`);
      if (el) el.addEventListener("input", () => actualizarPreviewAlbum(pid));
    });
    // Las reproducciones de artista también actualizan el preview.
    ["pos-spotify-artista", "pos-instafest-artista", "reproducciones-artista"].forEach(c => {
      const el = document.getElementById(`${c}-${pid}`);
      if (el) el.addEventListener("input", () => actualizarPreviewArtista(pid));
    });
    ["bside", "pos-spotify-bside", "pos-instafest-bside", "reproducciones-bside"].forEach(c => {
      const el = document.getElementById(`${c}-${pid}`);
      if (el) el.addEventListener("input", () => actualizarPreviewBside(pid));
    });

    const formC = document.getElementById(`form-${pid}`);
    if (formC) formC.addEventListener("submit", e => { e.preventDefault(); guardarEntrada(pid); });
    const formA = document.getElementById(`form-album-${pid}`);
    if (formA) formA.addEventListener("submit", e => { e.preventDefault(); guardarEntradaAlbum(pid); });
    const formArt = document.getElementById(`form-artista-${pid}`);
    if (formArt) formArt.addEventListener("submit", e => { e.preventDefault(); guardarEntradaArtista(pid); });
    const formBside = document.getElementById(`form-bside-${pid}`);
    if (formBside) formBside.addEventListener("submit", e => { e.preventDefault(); guardarEntradaBside(pid); });
  });

  renderHistorial();
  renderHistorialAlbumes();
  renderHistorialArtistas();
  renderHistorialBsides();
  configurarBusquedasRegistro();
  aplicarConfiguracionUI();
  aplicarBloqueoTemporadaCerrada();
});

function aplicarBloqueoTemporadaCerrada() {
  if (!temporadaEstaCerrada()) return;
  document.querySelectorAll("form input, form select, form button[type='submit']").forEach(el => el.disabled = true);
  const selector = document.getElementById("semana-global");
  if (selector) selector.disabled = false;
  const aviso = document.createElement("div");
  aviso.className = "card";
  aviso.style.cssText = "margin:0 0 1rem;padding:.85rem 1rem;border-color:rgba(167,139,250,.4);background:rgba(167,139,250,.08);color:var(--text-soft);font-weight:700;";
  aviso.innerHTML = `🔒 <strong>${escaparHTML(obtenerTemporadaActiva().nombre)}</strong> está cerrada. Puedes consultar y editar tu catálogo, pero no añadir ni modificar registros semanales.`;
  document.querySelector(".semana-selector")?.insertAdjacentElement("beforebegin", aviso);
}

function num(id) {
  return parseInt(document.getElementById(id)?.value, 10) || 0;
}

function actualizarChipSemana() {
  const s = SEMANAS.find(x => x.id === document.getElementById("semana-global").value);
  const chip = document.getElementById("semana-chip");
  if (chip) chip.textContent = s ? s.label : "—";
}

function actualizarPreview(pid) {
  document.getElementById(`pts-preview-${pid}`).textContent = calcularPuntajeEntrada(
    num(`pos-spotify-${pid}`), num(`pos-instafest-${pid}`), num(`reproducciones-${pid}`)
  );
}
function actualizarPreviewAlbum(pid) {
  document.getElementById(`pts-preview-album-${pid}`).textContent = calcularPuntajeEntrada(
    num(`pos-spotify-album-${pid}`), num(`pos-instafest-album-${pid}`), num(`reproducciones-album-${pid}`)
  );
}
function actualizarPreviewArtista(pid) {
  const preview = document.getElementById(`pts-preview-artista-${pid}`);
  if (!preview) return;
  preview.textContent = calcularPuntajeEntrada(
    num(`pos-spotify-artista-${pid}`), num(`pos-instafest-artista-${pid}`), num(`reproducciones-artista-${pid}`)
  );
}
function actualizarPreviewBside(pid) {
  const preview = document.getElementById(`pts-preview-bside-${pid}`);
  if (!preview) return;
  preview.textContent = calcularPuntajeEntrada(
    num(`pos-spotify-bside-${pid}`), num(`pos-instafest-bside-${pid}`), num(`reproducciones-bside-${pid}`)
  );
}

function generarIdRegistro() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

function guardarEntrada(pid) {
  const semanaId = document.getElementById("semana-global").value;
  const cancionId = parseInt(document.getElementById(`cancion-${pid}`).value, 10);
  const pS = num(`pos-spotify-${pid}`), pI = num(`pos-instafest-${pid}`), rep = num(`reproducciones-${pid}`);
  if (!semanaId || !cancionId) return;

  if (temporadaEstaCerrada()) return mostrarToast("🔒 Esta temporada está cerrada.", "error");
  const temporadaId = obtenerTemporadaActivaId();
  if (obtenerTemporadaPorId(temporadaId)?.competencia &&
      !coleccionCatalogoActiva("canciones", temporadaId).some(item => String(item.id) === String(cancionId))) {
    return mostrarToast("Este elemento ya no participa en la temporada.", "error");
  }
  const cancionActual = CANCIONES.find(c => c.id === cancionId);
  const registros = cargarRegistros();
  const registrosTemporada = filtrarRegistrosTemporada(registros, temporadaId);
  const chequearDups = ignorarId => {
    if (registrosTemporada.find(r => r.semanaId === semanaId && r.personaId === pid && r.cancionId === cancionId && r.id !== ignorarId)) return "❌ Ya registraste esta canción.";
    if (registrosTemporada.find(r => r.semanaId === semanaId && r.personaId === pid && r.id !== ignorarId && CANCIONES.find(x => x.id === r.cancionId)?.artista === cancionActual.artista)) return `❌ Ya registraste una canción de ${cancionActual.artista}.`;
    return null;
  };

  if (editandoCancionId && personaEditando === pid) {
    const error = chequearDups(editandoCancionId); if (error) return mostrarToast(error, "error");
    const idx = registros.findIndex(r => r.id === editandoCancionId);
    if (idx === -1) return mostrarToast("El registro ya no existe. No se guardaron cambios.", "error");
    registros[idx] = { ...registros[idx], cancionId, posSpotify: pS, posInstafest: pI, reproducciones: rep, puntaje: calcularPuntajeEntrada(pS, pI, rep) };
    if (!guardarConFeedback(guardarRegistros, registros, mostrarToast)) return;
    mostrarToast("✨ Canción actualizada", "success");
    editandoCancionId = null; personaEditando = null;
    document.querySelector(`#form-${pid} button[type="submit"]`).innerHTML = "Guardar entrada";
  } else {
    const error = chequearDups(null); if (error) return mostrarToast(error, "error");
    registros.push({ id: `c_${generarIdRegistro()}`, seasonId: temporadaId, semanaId, personaId: pid, cancionId, posSpotify: pS, posInstafest: pI, reproducciones: rep, puntaje: calcularPuntajeEntrada(pS, pI, rep), timestamp: Date.now() });
    if (!guardarConFeedback(guardarRegistros, registros, mostrarToast)) return;
    mostrarToast("✨ Canción guardada", "success");
  }
  document.getElementById(`form-${pid}`).reset();
  removerBotonCancelarEdicion(`form-${pid}`);
  actualizarPreview(pid);
  renderHistorial();
}

function guardarEntradaAlbum(pid) {
  const semanaId = document.getElementById("semana-global").value;
  const albumId = parseInt(document.getElementById(`album-${pid}`).value, 10);
  const pS = num(`pos-spotify-album-${pid}`), pI = num(`pos-instafest-album-${pid}`), rep = num(`reproducciones-album-${pid}`);
  if (!semanaId || !albumId) return;

  if (temporadaEstaCerrada()) return mostrarToast("🔒 Esta temporada está cerrada.", "error");
  const temporadaId = obtenerTemporadaActivaId();
  if (obtenerTemporadaPorId(temporadaId)?.competencia &&
      !coleccionCatalogoActiva("albumes", temporadaId).some(item => String(item.id) === String(albumId))) {
    return mostrarToast("Este elemento ya no participa en la temporada.", "error");
  }
  const albumActual = ALBUMES.find(a => a.id === albumId);
  const registros = cargarRegistrosAlbumes();
  const registrosTemporada = filtrarRegistrosTemporada(registros, temporadaId);
  const chequearDups = ignorarId => {
    if (registrosTemporada.find(r => r.semanaId === semanaId && r.personaId === pid && r.albumId === albumId && r.id !== ignorarId)) return "❌ Ya registraste este álbum.";
    if (registrosTemporada.find(r => r.semanaId === semanaId && r.personaId === pid && r.id !== ignorarId && ALBUMES.find(x => x.id === r.albumId)?.artista === albumActual.artista)) return `❌ Ya registraste un álbum de ${albumActual.artista}.`;
    return null;
  };

  if (editandoAlbumId && personaEditandoAlbum === pid) {
    const error = chequearDups(editandoAlbumId); if (error) return mostrarToast(error, "error");
    const idx = registros.findIndex(r => r.id === editandoAlbumId);
    if (idx === -1) return mostrarToast("El registro ya no existe. No se guardaron cambios.", "error");
    registros[idx] = { ...registros[idx], albumId, posSpotify: pS, posInstafest: pI, reproducciones: rep, puntaje: calcularPuntajeEntrada(pS, pI, rep) };
    if (!guardarConFeedback(guardarRegistrosAlbumes, registros, mostrarToast)) return;
    mostrarToast("💿 Álbum actualizado", "success");
    editandoAlbumId = null; personaEditandoAlbum = null;
    document.querySelector(`#form-album-${pid} button[type="submit"]`).innerHTML = "Guardar Álbum";
  } else {
    const error = chequearDups(null); if (error) return mostrarToast(error, "error");
    registros.push({ id: `a_${generarIdRegistro()}`, seasonId: temporadaId, semanaId, personaId: pid, albumId, posSpotify: pS, posInstafest: pI, reproducciones: rep, puntaje: calcularPuntajeEntrada(pS, pI, rep), timestamp: Date.now() });
    if (!guardarConFeedback(guardarRegistrosAlbumes, registros, mostrarToast)) return;
    mostrarToast("💿 Álbum guardado", "success");
  }
  document.getElementById(`form-album-${pid}`).reset();
  removerBotonCancelarEdicion(`form-album-${pid}`);
  actualizarPreviewAlbum(pid);
  renderHistorialAlbumes();
}

function guardarEntradaArtista(pid) {
  const semanaId = document.getElementById("semana-global").value;
  const artistaId = document.getElementById(`artista-${pid}`).value;
  const pS = num(`pos-spotify-artista-${pid}`), pI = num(`pos-instafest-artista-${pid}`), rep = num(`reproducciones-artista-${pid}`);
  if (!semanaId || !artistaId) return;

  if (temporadaEstaCerrada()) return mostrarToast("🔒 Esta temporada está cerrada.", "error");
  const temporadaId = obtenerTemporadaActivaId();
  if (obtenerTemporadaPorId(temporadaId)?.competencia &&
      !coleccionCatalogoActiva("artistas", temporadaId).some(item => String(item.id) === String(artistaId))) {
    return mostrarToast("Este elemento ya no participa en la temporada.", "error");
  }
  const registros = cargarRegistrosArtistas();
  const registrosTemporada = filtrarRegistrosTemporada(registros, temporadaId);
  const chequearDups = ignorarId => registrosTemporada.find(r => r.semanaId === semanaId && r.personaId === pid && r.artistaId === artistaId && r.id !== ignorarId)
    ? "❌ Ya registraste a este artista." : null;

  if (editandoArtistaId && personaEditandoArtista === pid) {
    const error = chequearDups(editandoArtistaId); if (error) return mostrarToast(error, "error");
    const idx = registros.findIndex(r => r.id === editandoArtistaId);
    if (idx === -1) return mostrarToast("El registro ya no existe. No se guardaron cambios.", "error");
    registros[idx] = { ...registros[idx], artistaId, posSpotify: pS, posInstafest: pI, reproducciones: rep, puntaje: calcularPuntajeEntrada(pS, pI, rep) };
    if (!guardarConFeedback(guardarRegistrosArtistas, registros, mostrarToast)) return;
    mostrarToast("⭐ Artista actualizado", "success");
    editandoArtistaId = null; personaEditandoArtista = null;
    document.querySelector(`#form-artista-${pid} button[type="submit"]`).innerHTML = "Guardar Artista";
  } else {
    const error = chequearDups(null); if (error) return mostrarToast(error, "error");
    registros.push({ id: `art_${generarIdRegistro()}`, seasonId: temporadaId, semanaId, personaId: pid, artistaId, posSpotify: pS, posInstafest: pI, reproducciones: rep, puntaje: calcularPuntajeEntrada(pS, pI, rep), timestamp: Date.now() });
    if (!guardarConFeedback(guardarRegistrosArtistas, registros, mostrarToast)) return;
    mostrarToast("⭐ Artista guardado", "success");
  }
  document.getElementById(`form-artista-${pid}`).reset();
  removerBotonCancelarEdicion(`form-artista-${pid}`);
  actualizarPreviewArtista(pid);
  renderHistorialArtistas();
}

function guardarEntradaBside(pid) {
  const semanaId = document.getElementById("semana-global").value;
  const bsideId = document.getElementById(`bside-${pid}`).value;
  const pS = num(`pos-spotify-bside-${pid}`), pI = num(`pos-instafest-bside-${pid}`), rep = num(`reproducciones-bside-${pid}`);
  if (!semanaId || !bsideId) return;

  if (temporadaEstaCerrada()) return mostrarToast("🔒 Esta temporada está cerrada.", "error");
  const temporadaId = obtenerTemporadaActivaId();
  if (obtenerTemporadaPorId(temporadaId)?.competencia &&
      !coleccionCatalogoActiva("bsides", temporadaId).some(item => String(item.id) === String(bsideId))) {
    return mostrarToast("Este elemento ya no participa en la temporada.", "error");
  }
  const registros = cargarRegistrosBsides();
  const registrosTemporada = filtrarRegistrosTemporada(registros, temporadaId);
  const chequearDups = ignorarId => registrosTemporada.find(r => r.semanaId === semanaId && r.personaId === pid && r.bsideId === bsideId && r.id !== ignorarId)
    ? "❌ Ya registraste este B-Side." : null;

  if (editandoBsideId && personaEditandoBside === pid) {
    const error = chequearDups(editandoBsideId); if (error) return mostrarToast(error, "error");
    const idx = registros.findIndex(r => r.id === editandoBsideId);
    if (idx === -1) return mostrarToast("El registro ya no existe. No se guardaron cambios.", "error");
    registros[idx] = { ...registros[idx], bsideId, posSpotify: pS, posInstafest: pI, reproducciones: rep, puntaje: calcularPuntajeEntrada(pS, pI, rep) };
    if (!guardarConFeedback(guardarRegistrosBsides, registros, mostrarToast)) return;
    mostrarToast("🎧 B-Side actualizado", "success");
    editandoBsideId = null; personaEditandoBside = null;
    document.querySelector(`#form-bside-${pid} button[type="submit"]`).innerHTML = "Guardar B-Side";
  } else {
    const error = chequearDups(null); if (error) return mostrarToast(error, "error");
    registros.push({ id: `bs_${generarIdRegistro()}`, seasonId: temporadaId, semanaId, personaId: pid, bsideId, posSpotify: pS, posInstafest: pI, reproducciones: rep, puntaje: calcularPuntajeEntrada(pS, pI, rep), timestamp: Date.now() });
    if (!guardarConFeedback(guardarRegistrosBsides, registros, mostrarToast)) return;
    mostrarToast("🎧 B-Side guardado", "success");
  }
  document.getElementById(`form-bside-${pid}`).reset();
  removerBotonCancelarEdicion(`form-bside-${pid}`);
  actualizarPreviewBside(pid);
  renderHistorialBsides();
}


function mostrarBotonCancelarEdicion(formId, onCancel) {
  const form = document.getElementById(formId);
  if (!form) return;
  let btn = form.querySelector(".btn-cancelar-edicion");
  if (!btn) {
    btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-sm btn-cancelar-edicion";
    btn.style.cssText = "margin-top:0.4rem;background:transparent;border:1px dashed var(--border);color:var(--text-muted);width:100%;font-size:0.78rem;cursor:pointer;";
    btn.textContent = "✕ Cancelar edición";
    form.appendChild(btn);
  }
  btn.onclick = () => {
    btn.remove();
    onCancel();
  };
}

function removerBotonCancelarEdicion(formId) {
  document.getElementById(formId)?.querySelector(".btn-cancelar-edicion")?.remove();
}

function asegurarOpcionSeleccionable(select, value, label) {
  if (!select || value === undefined || value === null) return;
  const existe = [...select.options].some(o => String(o.value) === String(value));
  if (!existe) {
    const opt = document.createElement("option");
    opt.value = value;
    opt.textContent = `${label} · archivado`;
    select.appendChild(opt);
    select.dispatchEvent(new CustomEvent("kg-options-changed"));
  }
}

function cargarEdicion(id) {
  if (temporadaEstaCerrada()) return mostrarToast("🔒 Esta temporada está cerrada.", "error");
  const r = cargarRegistros().find(x => x.id === id); if (!r) return;
  editandoCancionId = id; personaEditando = r.personaId;
  const item = cancionPorId(r.cancionId);
  asegurarOpcionSeleccionable(document.getElementById(`cancion-${r.personaId}`), r.cancionId, item ? `${item.nombre} — ${item.artista}` : "Canción");
  document.getElementById(`cancion-${r.personaId}`).value = r.cancionId;
  document.getElementById(`pos-spotify-${r.personaId}`).value = r.posSpotify ?? r.posicion ?? 0;
  document.getElementById(`pos-instafest-${r.personaId}`).value = r.posInstafest ?? 0;
  document.getElementById(`reproducciones-${r.personaId}`).value = r.reproducciones ?? 0;
  actualizarPreview(r.personaId);
  document.querySelector(`#form-${r.personaId} button[type="submit"]`).innerHTML = "✏️ Actualizar";
  mostrarBotonCancelarEdicion(`form-${r.personaId}`, () => {
    editandoCancionId = null; personaEditando = null;
    document.getElementById(`form-${r.personaId}`).reset();
    document.querySelector(`#form-${r.personaId} button[type="submit"]`).innerHTML = "Guardar entrada";
    actualizarPreview(r.personaId);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cargarEdicionAlbum(id) {
  if (temporadaEstaCerrada()) return mostrarToast("🔒 Esta temporada está cerrada.", "error");
  const r = cargarRegistrosAlbumes().find(x => x.id === id); if (!r) return;
  editandoAlbumId = id; personaEditandoAlbum = r.personaId;
  const item = albumPorId(r.albumId);
  asegurarOpcionSeleccionable(document.getElementById(`album-${r.personaId}`), r.albumId, item ? `${item.nombre} — ${item.artista}` : "Álbum");
  document.getElementById(`album-${r.personaId}`).value = r.albumId;
  document.getElementById(`pos-spotify-album-${r.personaId}`).value = r.posSpotify ?? 0;
  document.getElementById(`pos-instafest-album-${r.personaId}`).value = r.posInstafest ?? 0;
  document.getElementById(`reproducciones-album-${r.personaId}`).value = r.reproducciones ?? 0;
  actualizarPreviewAlbum(r.personaId);
  document.querySelector(`#form-album-${r.personaId} button[type="submit"]`).innerHTML = "✏️ Actualizar";
  mostrarBotonCancelarEdicion(`form-album-${r.personaId}`, () => {
    editandoAlbumId = null; personaEditandoAlbum = null;
    document.getElementById(`form-album-${r.personaId}`).reset();
    document.querySelector(`#form-album-${r.personaId} button[type="submit"]`).innerHTML = "Guardar Álbum";
    actualizarPreviewAlbum(r.personaId);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cargarEdicionArtista(id) {
  if (temporadaEstaCerrada()) return mostrarToast("🔒 Esta temporada está cerrada.", "error");
  const r = cargarRegistrosArtistas().find(x => x.id === id); if (!r) return;
  editandoArtistaId = id; personaEditandoArtista = r.personaId || "p1";
  const a = ARTISTAS.find(x => x.id === r.artistaId);
  if (a) {
    document.getElementById(`categoria-artista-${personaEditandoArtista}`).value = a.categoria;
    document.getElementById(`categoria-artista-${personaEditandoArtista}`).dispatchEvent(new Event("change"));
    asegurarOpcionSeleccionable(document.getElementById(`artista-${personaEditandoArtista}`), r.artistaId, a.nombre);
    document.getElementById(`artista-${personaEditandoArtista}`).value = r.artistaId;
  }
  document.getElementById(`pos-spotify-artista-${personaEditandoArtista}`).value = r.posSpotify ?? 0;
  document.getElementById(`pos-instafest-artista-${personaEditandoArtista}`).value = r.posInstafest ?? 0;
  const repInput = document.getElementById(`reproducciones-artista-${personaEditandoArtista}`);
  if (repInput) repInput.value = r.reproducciones ?? 0;
  actualizarPreviewArtista(personaEditandoArtista);
  document.querySelector(`#form-artista-${personaEditandoArtista} button[type='submit']`).innerHTML = "✏️ Actualizar";
  mostrarBotonCancelarEdicion(`form-artista-${personaEditandoArtista}`, () => {
    editandoArtistaId = null; personaEditandoArtista = null;
    document.getElementById(`form-artista-${personaEditandoArtista}`).reset();
    document.querySelector(`#form-artista-${personaEditandoArtista} button[type="submit"]`).innerHTML = "Guardar Artista";
    actualizarPreviewArtista(personaEditandoArtista);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cargarEdicionBside(id) {
  if (temporadaEstaCerrada()) return mostrarToast("🔒 Esta temporada está cerrada.", "error");
  const r = cargarRegistrosBsides().find(x => x.id === id); if (!r) return;
  editandoBsideId = id; personaEditandoBside = r.personaId;
  const item = BSIDES.find(x => String(x.id) === String(r.bsideId));
  asegurarOpcionSeleccionable(document.getElementById(`bside-${r.personaId}`), r.bsideId, item ? `${item.nombre} — ${item.artista}` : "B-Side");
  document.getElementById(`bside-${r.personaId}`).value = r.bsideId;
  document.getElementById(`pos-spotify-bside-${r.personaId}`).value = r.posSpotify ?? 0;
  document.getElementById(`pos-instafest-bside-${r.personaId}`).value = r.posInstafest ?? 0;
  document.getElementById(`reproducciones-bside-${r.personaId}`).value = r.reproducciones ?? 0;
  actualizarPreviewBside(r.personaId);
  document.querySelector(`#form-bside-${r.personaId} button[type="submit"]`).innerHTML = "✏️ Actualizar";
  mostrarBotonCancelarEdicion(`form-bside-${r.personaId}`, () => {
    editandoBsideId = null; personaEditandoBside = null;
    document.getElementById(`form-bside-${r.personaId}`).reset();
    document.querySelector(`#form-bside-${r.personaId} button[type="submit"]`).innerHTML = "Guardar B-Side";
    actualizarPreviewBside(r.personaId);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function posicionesHTML(r) {
  if (r.posSpotify !== undefined || r.posInstafest !== undefined) return `🟢${escaparHTML(r.posSpotify || 0)}<br>🎪${escaparHTML(r.posInstafest || 0)}`;
  return `📊${escaparHTML(r.posicion || 0)}<br><small>legacy</small>`;
}

function renderHistorial() {
  const registros = filtrarHistorialCatalogo("canciones", filtrarRegistrosTemporada(cargarRegistros()))
    .filter(r => r.semanaId === document.getElementById("semana-global").value)
    .sort((a, b) => obtenerPuntajeRegistro(b) - obtenerPuntajeRegistro(a));
  const container = document.getElementById("historial-list"); if (!container) return;
  conectarAccionesDatos(container, { "editar-cancion": cargarEdicion, "eliminar-cancion": eliminarRegistro });
  container.innerHTML = registros.length ? "" : "<p style='text-align:center;color:var(--text-muted);font-size:0.85rem;'>Vacío</p>";
  registros.forEach(r => {
    const c = CANCIONES.find(x => x.id === r.cancionId); if (!c) return;
    const pid = r.personaId || "p1";
    const div = document.createElement("div"); div.className = `historial-item ${pid === "p2" ? "p2-item" : ""}`;
    div.innerHTML = `<div style="font-size:0.75rem;color:var(--text-muted);">${posicionesHTML(r)}</div><span class="${pid === "p2" ? "badge-p2" : "badge-p1"}">${escaparHTML(String(pid).toUpperCase())}</span><span class="hi-name">${escaparHTML(c.nombre)}<br><span style="font-size:0.7rem;color:var(--text-muted);">${escaparHTML(c.artista)}</span></span><span class="hi-rep">▶ ${escaparHTML(r.reproducciones || 0)}x</span><span class="hi-pts">+${obtenerPuntajeRegistro(r)} pts</span><div class="historial-actions">${htmlBotonAccion("editar-cancion", r.id, "btn-edit", "✏️", "Editar registro")}${htmlBotonAccion("eliminar-cancion", r.id, "btn-delete", "✕", "Eliminar registro")}</div>`;
    container.appendChild(div);
  });
  aplicarConfiguracionUI();
}

function renderHistorialAlbumes() {
  const registros = filtrarHistorialCatalogo("albumes", filtrarRegistrosTemporada(cargarRegistrosAlbumes())).filter(r => r.semanaId === document.getElementById("semana-global").value).sort((a, b) => obtenerPuntajeRegistro(b) - obtenerPuntajeRegistro(a));
  const container = document.getElementById("historial-albumes-list"); if (!container) return;
  conectarAccionesDatos(container, { "editar-album": cargarEdicionAlbum, "eliminar-album": eliminarRegistroAlbum });
  container.innerHTML = registros.length ? "" : "<p style='text-align:center;color:var(--text-muted);font-size:0.85rem;'>Vacío</p>";
  registros.forEach(r => {
    const a = ALBUMES.find(x => x.id === r.albumId); if (!a) return;
    const pid = r.personaId || "p1";
    const div = document.createElement("div"); div.className = `historial-item ${pid === "p2" ? "p2-item" : ""}`;
    div.innerHTML = `<div style="font-size:0.75rem;color:var(--text-muted);">${posicionesHTML(r)}</div><span class="${pid === "p2" ? "badge-p2" : "badge-p1"}">${escaparHTML(String(pid).toUpperCase())}</span><span class="hi-name">💿 ${escaparHTML(a.nombre)}<br><span style="font-size:0.7rem;color:var(--text-muted);">${escaparHTML(a.artista)}</span></span><span class="hi-rep">▶ ${escaparHTML(r.reproducciones || 0)}x</span><span class="hi-pts">+${obtenerPuntajeRegistro(r)} pts</span><div class="historial-actions">${htmlBotonAccion("editar-album", r.id, "btn-edit", "✏️", "Editar registro")}${htmlBotonAccion("eliminar-album", r.id, "btn-delete", "✕", "Eliminar registro")}</div>`;
    container.appendChild(div);
  });
  aplicarConfiguracionUI();
}

function renderHistorialArtistas() {
  const registros = filtrarHistorialCatalogo("artistas", filtrarRegistrosTemporada(cargarRegistrosArtistas())).filter(r => r.semanaId === document.getElementById("semana-global").value).sort((a, b) => obtenerPuntajeRegistro(b) - obtenerPuntajeRegistro(a));
  const container = document.getElementById("historial-artistas-list"); if (!container) return;
  conectarAccionesDatos(container, { "editar-artista": cargarEdicionArtista, "eliminar-artista": eliminarRegistroArtista });
  container.innerHTML = registros.length ? "" : "<p style='text-align:center;color:var(--text-muted);font-size:0.85rem;'>Vacío</p>";
  registros.forEach(r => {
    const a = ARTISTAS.find(x => x.id === r.artistaId); if (!a) return;
    const pid = r.personaId || "p1";
    const div = document.createElement("div"); div.className = `historial-item ${pid === "p2" ? "p2-item" : ""}`;
    div.innerHTML = `<div style="font-size:0.75rem;color:var(--text-muted);">${posicionesHTML(r)}</div><span class="${pid === "p2" ? "badge-p2" : "badge-p1"}">${escaparHTML(String(pid).toUpperCase())}</span><span class="hi-name">${escaparHTML(a.nombre)}<br><span style="font-size:0.7rem;color:var(--text-muted);">${escaparHTML(String(a.categoria || '').replace('_', ' ').toUpperCase())}</span></span><span class="hi-rep">▶ ${escaparHTML(r.reproducciones || 0)}x</span><span class="hi-pts">+${obtenerPuntajeRegistro(r)} pts</span><div class="historial-actions">${htmlBotonAccion("editar-artista", r.id, "btn-edit", "✏️", "Editar registro")}${htmlBotonAccion("eliminar-artista", r.id, "btn-delete", "✕", "Eliminar registro")}</div>`;
    container.appendChild(div);
  });
  aplicarConfiguracionUI();
}

function renderHistorialBsides() {
  const registros = filtrarHistorialCatalogo("bsides", filtrarRegistrosTemporada(cargarRegistrosBsides())).filter(r => r.semanaId === document.getElementById("semana-global").value).sort((a, b) => obtenerPuntajeRegistro(b) - obtenerPuntajeRegistro(a));
  const container = document.getElementById("historial-bsides-list"); if (!container) return;
  conectarAccionesDatos(container, { "editar-bside": cargarEdicionBside, "eliminar-bside": eliminarRegistroBside });
  container.innerHTML = registros.length ? "" : "<p style='text-align:center;color:var(--text-muted);font-size:0.85rem;'>Vacío</p>";
  registros.forEach(r => {
    const b = BSIDES.find(x => x.id === r.bsideId); if (!b) return;
    const pid = r.personaId || "p1";
    const div = document.createElement("div"); div.className = `historial-item ${pid === "p2" ? "p2-item" : ""}`;
    div.innerHTML = `<div style="font-size:0.75rem;color:var(--text-muted);">${posicionesHTML(r)}</div><span class="${pid === "p2" ? "badge-p2" : "badge-p1"}">${escaparHTML(String(pid).toUpperCase())}</span><span class="hi-name">🎧 ${escaparHTML(b.nombre)}<br><span style="font-size:0.7rem;color:var(--text-muted);">${escaparHTML(b.artista)}</span></span><span class="hi-rep">▶ ${escaparHTML(r.reproducciones || 0)}x</span><span class="hi-pts">+${obtenerPuntajeRegistro(r)} pts</span><div class="historial-actions">${htmlBotonAccion("editar-bside", r.id, "btn-edit", "✏️", "Editar registro")}${htmlBotonAccion("eliminar-bside", r.id, "btn-delete", "✕", "Eliminar registro")}</div>`;
    container.appendChild(div);
  });
  aplicarConfiguracionUI();
}

function eliminarConDeshacer(cargar, guardar, render, id, motivo, etiqueta) {
  if (temporadaEstaCerrada()) return mostrarToast("🔒 Esta temporada está cerrada; su historial está protegido.", "error");
  const registros = cargar();
  const index = registros.findIndex(r => r.id === id);
  if (index === -1) return;

  const eliminado = registros[index];
  if (!guardarBackupSeguridad(motivo)) return mostrarToast("No se pudo crear el respaldo previo. No se eliminó el registro.", "error");
  registros.splice(index, 1);
  if (!guardarConFeedback(guardar, registros, mostrarToast)) return;
  render();

  mostrarDeshacer(`${etiqueta} eliminado`, () => {
    const actuales = cargar();
    if (!actuales.some(r => r.id === eliminado.id)) {
      actuales.splice(Math.min(index, actuales.length), 0, eliminado);
      if (!guardarConFeedback(guardar, actuales, mostrarToast)) return false;
    }
    render();
    mostrarToast("↩️ Registro restaurado", "success");
  });
}
function eliminarRegistro(id) { eliminarConDeshacer(cargarRegistros, guardarRegistros, renderHistorial, id, "antes_de_eliminar_cancion", "Canción"); }
function eliminarRegistroAlbum(id) { eliminarConDeshacer(cargarRegistrosAlbumes, guardarRegistrosAlbumes, renderHistorialAlbumes, id, "antes_de_eliminar_album", "Álbum"); }
function eliminarRegistroArtista(id) { eliminarConDeshacer(cargarRegistrosArtistas, guardarRegistrosArtistas, renderHistorialArtistas, id, "antes_de_eliminar_artista", "Artista"); }
function eliminarRegistroBside(id) { eliminarConDeshacer(cargarRegistrosBsides, guardarRegistrosBsides, renderHistorialBsides, id, "antes_de_eliminar_bside", "B-Side"); }

function mostrarToast(msg, tipo = "success") {
  const container = document.getElementById("toast-container"); if (!container) return;
  const toast = document.createElement("div");
  toast.className = `toast ${tipo}`;
  toast.innerHTML = `<span>${tipo === "success" ? "✅" : "⚠️"}</span><span>${escaparHTML(msg)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(20px)";
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}


// ── Búsqueda dentro de selectores · v1.2 ─────────────────────
function instalarBuscadorSelect(selectId, placeholder) {
  const select = document.getElementById(selectId);
  if (!select || select.dataset.kgSearch === "1") return;
  select.dataset.kgSearch = "1";

  const input = document.createElement("input");
  input.type = "search";
  input.autocomplete = "off";
  input.className = "kg-select-search";
  input.placeholder = placeholder;
  input.setAttribute("aria-label", placeholder);
  select.parentNode.insertBefore(input, select);

  let base = [];
  const capturar = () => {
    base = [...select.options].map(o => ({ value: o.value, text: o.textContent, disabled: o.disabled }));
  };

  const filtrar = () => {
    const query = input.value.trim().toLowerCase();
    const seleccionado = select.value;
    const opciones = base.filter((o, idx) => idx === 0 && o.value === "" || !query || o.text.toLowerCase().includes(query));
    select.innerHTML = "";

    if (!opciones.length) {
      const vacia = document.createElement("option");
      vacia.value = "";
      vacia.textContent = "Sin coincidencias";
      vacia.disabled = true;
      vacia.selected = true;
      select.appendChild(vacia);
      return;
    }

    opciones.forEach(o => {
      const opt = document.createElement("option");
      opt.value = o.value;
      opt.textContent = o.text;
      opt.disabled = o.disabled;
      select.appendChild(opt);
    });
    if ([...select.options].some(o => o.value === seleccionado)) select.value = seleccionado;
  };

  capturar();
  input.addEventListener("input", filtrar);
  select.addEventListener("kg-options-changed", () => { capturar(); filtrar(); });
}

function configurarBusquedasRegistro() {
  ["p1", "p2"].forEach(pid => {
    instalarBuscadorSelect(`cancion-${pid}`, "Buscar canción o artista...");
    instalarBuscadorSelect(`album-${pid}`, "Buscar álbum o artista...");
    instalarBuscadorSelect(`bside-${pid}`, "Buscar B-Side o artista...");
    instalarBuscadorSelect(`artista-${pid}`, "Buscar artista...");
  });
}
