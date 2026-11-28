// ============================================================
//  KPOP GALA — BACKUP.JS · v2.0 Seasons
// ============================================================

let restaurandoDatos = false;
let guardandoPerfiles = false;
const fotosParaQuitar = new Set();

function bloquearRestauracionUI(bloquear) {
  restaurandoDatos = bloquear;
  ["btn-importar", "btn-restaurar-ultimo", "btn-restaurar-inicial", "btn-exportar", "input-importar"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.disabled = bloquear;
  });
  if (!bloquear) {
    document.getElementById("btn-importar").disabled = !document.getElementById("input-importar").files?.length;
    renderEstadoDatos();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("input-importar");
  const btnImportar = document.getElementById("btn-importar");
  let archivoSeleccionado = null;

  renderEstadoDatos();
  renderPerfiles();

  document.getElementById("btn-guardar-perfiles")?.addEventListener("click", guardarPerfilesDesdeUI);
  for (const pid of ["p1", "p2"]) {
    const foto = document.getElementById(`perfil-${pid}-foto`);
    const quitar = document.getElementById(`perfil-${pid}-quitar`);
    foto?.addEventListener("change", () => {
      if (foto.files?.[0]) fotosParaQuitar.delete(pid);
    });
    quitar?.addEventListener("click", () => {
      fotosParaQuitar.add(pid);
      foto.value = "";
      quitar.hidden = true;
      const persona = obtenerPersonaUI(pid);
      document.getElementById(`perfil-${pid}-preview`).textContent = persona.emoji;
    });
  }
  document.getElementById("btn-exportar").addEventListener("click", exportarDatos);

  input.addEventListener("change", () => {
    archivoSeleccionado = input.files?.[0] || null;
    document.getElementById("import-file-name").textContent = archivoSeleccionado?.name || "Ningún archivo seleccionado";
    btnImportar.disabled = !archivoSeleccionado;
  });

  btnImportar.addEventListener("click", async () => {
    if (!archivoSeleccionado || restaurandoDatos || guardandoPerfiles) return;
    bloquearRestauracionUI(true);
    try {
      const texto = await archivoSeleccionado.text();
      const snapshot = JSON.parse(texto);
      const data = normalizarSnapshotDatos(snapshot); // valida antes de preguntar
      const total = Object.values(data).reduce((s, arr) => s + arr.length, 0);
      if (!confirm(`Se restaurarán ${total} registros desde ${archivoSeleccionado.name}. ¿Continuar?`)) return;
      const restauracion = await restaurarBackupCompleto(snapshot);
      const resultado = restauracion.registros;
      const imagenes = restauracion.imagenes;
      mostrarMensaje(`✅ Restauración completa: ${sumarResultado(resultado)} registros${imagenes ? ` · ${imagenes} imágenes` : ""}. Si cambió la temporada activa, se reflejará al navegar o recargar.`, "success");
      renderEstadoDatos();
      renderPerfiles();
      aplicarConfiguracionUI();
    } catch (error) {
      mostrarMensaje(`⚠️ ${error.message || "No se pudo importar el archivo."}`, "error");
    } finally { bloquearRestauracionUI(false); }
  });

  document.getElementById("btn-restaurar-ultimo").addEventListener("click", () => restaurarBackupLocal("ultimo"));
  document.getElementById("btn-restaurar-inicial").addEventListener("click", () => restaurarBackupLocal("inicial"));
});

function sumarResultado(resultado) {
  return Object.values(resultado).reduce((s, n) => s + Number(n || 0), 0);
}

function renderEstadoDatos() {
  const counts = {
    canciones: cargarRegistros().length,
    artistas: cargarRegistrosArtistas().length,
    albumes: cargarRegistrosAlbumes().length,
    bsides: cargarRegistrosBsides().length,
  };
  document.getElementById("count-canciones").textContent = counts.canciones;
  document.getElementById("count-artistas").textContent = counts.artistas;
  document.getElementById("count-albumes").textContent = counts.albumes;
  document.getElementById("count-bsides").textContent = counts.bsides;

  const inicial = obtenerBackupInicial();
  const ultimo = obtenerUltimoBackupSeguridad();
  const inicialTxt = inicial?.exportedAt ? new Date(inicial.exportedAt).toLocaleString("es-PA") : "no disponible";
  const ultimoTxt = ultimo?.exportedAt ? new Date(ultimo.exportedAt).toLocaleString("es-PA") : "aún no creado";
  document.getElementById("backup-status").textContent = `Temporadas: ${cargarTemporadas().length} · Copia inicial: ${inicialTxt} · Último punto: ${ultimoTxt}`;

  document.getElementById("btn-restaurar-inicial").disabled = !inicial;
  document.getElementById("btn-restaurar-ultimo").disabled = !ultimo;
}

async function exportarDatos() {
  try {
    const snapshot = crearSnapshotDatos("exportacion_manual");
    const imagenes = await exportarImagenesCatalogo();
    snapshot.media = { imagenes };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const ahora = new Date();
    const stamp = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, "0")}-${String(ahora.getDate()).padStart(2, "0")}_${String(ahora.getHours()).padStart(2, "0")}${String(ahora.getMinutes()).padStart(2, "0")}`;
    const a = document.createElement("a");
    a.href = url;
    a.download = `bloomrank-backup-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 500);
    mostrarMensaje(`✅ Copia descargada: ${snapshot.seasons?.length || 1} temporada(s), registros, Hall of Fame, catálogo y ${snapshot.media.imagenes.length} imágenes.`, "success");
  } catch (error) {
    mostrarMensaje("⚠️ No se pudo crear la copia de seguridad.", "error");
  }
}

async function restaurarBackupLocal(tipo) {
  if (restaurandoDatos || guardandoPerfiles) return;
  bloquearRestauracionUI(true);
  try {
    const snapshot = tipo === "inicial" ? obtenerBackupInicial() : obtenerUltimoBackupSeguridad();
    if (!snapshot) return mostrarMensaje("No hay un respaldo disponible para restaurar.", "error");
    const nombre = tipo === "inicial" ? "la copia automática anterior a v1.1" : "el último punto de restauración";
    if (!confirm(`Vas a restaurar ${nombre}. Antes se guardará el estado actual. ¿Continuar?`)) return;
    const { registros: resultado } = await restaurarBackupCompleto(snapshot);
    mostrarMensaje(`✅ Respaldo restaurado: ${sumarResultado(resultado)} registros. Temporadas y Hall of Fame compatibles si estaban incluidos.`, "success");
    renderEstadoDatos();
    renderPerfiles();
    aplicarConfiguracionUI();
  } catch (error) {
    mostrarMensaje(`⚠️ ${error.message || "No se pudo restaurar el respaldo."}`, "error");
  } finally { bloquearRestauracionUI(false); }
}


function renderPerfiles() {
  const cfg = cargarConfiguracion();
  fotosParaQuitar.clear();
  for (const pid of ["p1", "p2"]) {
    const nombre = document.getElementById(`perfil-${pid}-nombre`);
    const emoji = document.getElementById(`perfil-${pid}-emoji`);
    const foto = document.getElementById(`perfil-${pid}-foto`);
    const preview = document.getElementById(`perfil-${pid}-preview`);
    const quitar = document.getElementById(`perfil-${pid}-quitar`);
    if (nombre) nombre.value = cfg[pid].nombre;
    if (emoji) emoji.value = cfg[pid].emoji;
    if (foto) foto.value = "";
    if (preview) preview.innerHTML = htmlAvatarPerfil(cfg[pid]);
    if (quitar) quitar.hidden = !cfg[pid].foto;
  }
}

async function prepararFotoPerfil(archivo) {
  if (!/^image\/(?:jpeg|png|webp|avif|gif)$/.test(archivo.type) || archivo.size > 15 * 1024 * 1024) {
    throw new Error("Elige una imagen JPG, PNG, WebP, AVIF o GIF de hasta 15 MB.");
  }
  const url = URL.createObjectURL(archivo);
  try {
    const imagen = new Image();
    imagen.src = url;
    await imagen.decode();
    const lado = Math.min(imagen.naturalWidth, imagen.naturalHeight);
    if (!lado) throw new Error("La imagen está vacía.");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(imagen, (imagen.naturalWidth - lado) / 2, (imagen.naturalHeight - lado) / 2,
      lado, lado, 0, 0, canvas.width, canvas.height);
    const webp = canvas.toDataURL("image/webp", .78);
    const foto = fotoPerfilValida(webp) ? webp : canvas.toDataURL("image/jpeg", .65);
    if (!fotoPerfilValida(foto)) throw new Error("La foto resultante es demasiado grande.");
    return foto;
  } catch {
    throw new Error("No se pudo preparar la foto. Prueba con otra imagen.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function guardarPerfilesDesdeUI() {
  if (guardandoPerfiles || restaurandoDatos) return;
  const boton = document.getElementById("btn-guardar-perfiles");
  guardandoPerfiles = true;
  if (boton) boton.disabled = true;
  try {
    const perfiles = await Promise.all(["p1", "p2"].map(async pid => {
      const nombre = document.getElementById(`perfil-${pid}-nombre`)?.value;
      const emoji = document.getElementById(`perfil-${pid}-emoji`)?.value;
      const archivo = document.getElementById(`perfil-${pid}-foto`)?.files?.[0];
      const quitar = fotosParaQuitar.has(pid);
      const perfil = { nombre, emoji };
      if (archivo) perfil.foto = await prepararFotoPerfil(archivo);
      else if (quitar) perfil.foto = null;
      return [pid, perfil];
    }));
    if (!guardarConfiguracion(Object.fromEntries(perfiles))) throw new Error("No se pudieron guardar los perfiles.");
    renderPerfiles();
    aplicarConfiguracionUI();
    mostrarMensaje("Perfiles actualizados.", "success");
  } catch (error) {
    mostrarMensaje(error.message || "No se pudieron guardar los perfiles.", "error");
  } finally {
    guardandoPerfiles = false;
    if (boton) boton.disabled = false;
  }
}

function mostrarMensaje(texto, tipo = "success") {
  const el = document.getElementById("data-message");
  el.textContent = texto;
  el.className = `data-message visible ${tipo}`;
  clearTimeout(mostrarMensaje.timer);
  mostrarMensaje.timer = setTimeout(() => el.classList.remove("visible"), 5500);
}
