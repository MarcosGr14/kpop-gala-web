(() => {
  const KEY = "bloomrank_sync_key";
  const BASE = "bloomrank_sync_base";
  const api = new URL("../api/sync", document.currentScript.src);
  const form = document.getElementById("sync-form");
  let running = false;
  let reloadRequired = false;

  function setStatus(message, { conflict = false, reload = false } = {}) {
    const status = document.getElementById("sync-status");
    if (status) {
      status.textContent = message;
      form.querySelector("[data-sync-conflicts]").hidden = !conflict;
      form.querySelector("[data-sync-reload]").hidden = !reload;
    } else if (conflict || reload) {
      let link = document.querySelector(".sync-notice");
      if (!link) {
        link = document.createElement("a");
        link.className = "sync-notice";
        link.href = "datos.html";
        document.body.append(link);
      }
      link.textContent = conflict ? "Conflicto de sincronización · Ver en Datos" : "Cambios descargados · Actualizar vista";
      link.href = conflict ? "datos.html" : location.href;
    } else {
      document.querySelector(".sync-notice")?.remove();
    }
  }

  function snapshot() {
    const current = crearSnapshotDatos();
    return Object.fromEntries(["data", ...BLOOMRANK_SYNC_SECTIONS].map(key => [key, current[key]]));
  }

  async function request(key, body) {
    const response = await fetch(api, {
      method: body ? "PUT" : "GET",
      headers: {
        Authorization: `Bearer ${key}`,
        "X-BloomRank-Sync-Version": "2",
        ...(body && { "Content-Type": "application/json" }),
      },
      body: body && JSON.stringify(body),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(12_000),
    });
    if (response.status === 409) return null;
    if (response.status === 426) throw new Error("Cierra todas las ventanas de BloomRank y vuelve a abrir la app con conexión para actualizarla.");
    if (response.status === 401) throw new Error("La clave de sincronización es incorrecta.");
    if (response.status === 400) throw new Error("Los datos no tienen un formato compatible o superan el límite de sincronización.");
    if (!response.ok || !response.headers.get("Content-Type")?.includes("application/json")) {
      throw new Error("La sincronización no está disponible en este sitio.");
    }
    return response.json();
  }

  function apply(local, remote) {
    const changed = !bloomrankEqual(local, remote);
    const previous = capturarEstadoLocal();
    previous.set(BASE, localStorage.getItem(BASE));
    if (changed && !previous.get(BASE)) exigirBackupSeguridad("antes_de_conectar_sync");
    try {
      if (changed) {
        aplicarSnapshotDatos(remote, normalizarSnapshotDatos(remote));
        reconstruirCatalogos();
      }
      const nextBase = JSON.stringify(remote);
      if (nextBase !== previous.get(BASE)) localStorage.setItem(BASE, nextBase);
    } catch (error) {
      throw errorRestauracion(error, previous);
    }
    reloadRequired ||= changed;
  }

  async function reconcile(key, { connect = false, preference } = {}) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const remote = await request(key);
      if (kgRestauracionEnCurso || localStorage.getItem(KEY) !== key) return;
      const local = snapshot();
      const base = leerJSONSeguro(BASE, null);
      let merged = local;

      if (remote.snapshot) {
        if (!base) {
          if (!connect) return;
          if (!bloomrankEqual(local, remote.snapshot) && !confirm(
            "Este espacio ya contiene datos. ¿Quieres descargar su historial y sustituir los datos locales? BloomRank guardará un respaldo previo en este navegador."
          )) return;
          merged = remote.snapshot;
        } else {
          const result = bloomrankMerge(base, local, remote.snapshot, preference);
          if (result.conflicts.length && !preference) {
            setStatus("Hay cambios distintos en ambos dispositivos. Elige qué versión usar para los datos en conflicto.", { conflict: true });
            return;
          }
          merged = result.snapshot;
        }
      } else if (base) {
        throw new Error("El espacio remoto está vacío. Se conservaron los datos locales.");
      } else if (!connect) {
        return;
      } else if (!confirm("¿Quieres cargar los datos locales como historial inicial del espacio privado?")) {
        return;
      }

      if (!bloomrankEqual(merged, remote.snapshot)) {
        const write = await request(key, { revision: remote.revision, snapshot: merged });
        if (!write) continue;
      }
      if (kgRestauracionEnCurso || localStorage.getItem(KEY) !== key) return;
      // A local edit made while the upload was in flight stays in localStorage.
      // Retry with the previous base so the new edit is reconciled on the next pass.
      if (!bloomrankEqual(local, snapshot())) continue;
      apply(local, merged);
      setStatus(reloadRequired ? "Cambios descargados. Actualiza la vista para mostrarlos." : "Sincronización al día.", { reload: reloadRequired });
      return;
    }
    setStatus("Hubo cambios durante la sincronización. Se volverá a intentar.");
  }

  async function sync(options = {}) {
    if (running || kgRestauracionEnCurso) return;
    const key = localStorage.getItem(KEY);
    if (!key || (!options.connect && !localStorage.getItem(BASE))) return;
    if (!navigator.onLine) {
      setStatus("Sin conexión. Tus cambios se conservan en este dispositivo.", { reload: reloadRequired });
      return;
    }
    if (!navigator.locks) {
      setStatus("Este navegador no admite la sincronización de BloomRank.");
      return;
    }
    running = true;
    if (options.connect) setStatus("Conectando con el espacio privado…");
    try {
      await navigator.locks.request("bloomrank-data-sync", { ifAvailable: true }, lock => {
        if (lock) return reconcile(key, options);
      });
    } catch (error) {
      setStatus(error instanceof TypeError || error.name === "TimeoutError"
        ? "No se pudo conectar. Se volverá a intentar."
        : error.message, { reload: reloadRequired });
    } finally {
      running = false;
    }
  }

  if (form) {
    const input = form.querySelector("input");
    const control = form.querySelector("[data-sync-disconnect]");
    control.hidden = !localStorage.getItem(KEY);
    form.addEventListener("submit", event => {
      event.preventDefault();
      if (running) return;
      const key = input.value.trim();
      if (!/^[a-f0-9]{64}$/.test(key)) {
        setStatus("Introduce la clave de 64 caracteres.");
        return;
      }
      if (localStorage.getItem(BASE) && localStorage.getItem(KEY) !== key) {
        setStatus("Desconecta este dispositivo antes de configurar otra clave.");
        return;
      }
      localStorage.setItem(KEY, key);
      input.value = "";
      control.hidden = false;
      void sync({ connect: true });
    });
    control.addEventListener("click", () => {
      localStorage.removeItem(KEY);
      localStorage.removeItem(BASE);
      control.hidden = true;
      setStatus("Dispositivo desconectado. Los datos locales siguen disponibles.");
    });
    form.querySelector("[data-sync-now]").addEventListener("click", () => {
      if (!localStorage.getItem(KEY)) setStatus("Primero introduce la clave del espacio privado.");
      else void sync({ connect: true });
    });
    for (const button of form.querySelectorAll("[data-sync-prefer]")) {
      button.addEventListener("click", () => void sync({ preference: button.dataset.syncPrefer }));
    }
    form.querySelector("[data-sync-reload]").addEventListener("click", () => location.reload());
  }

  window.addEventListener("online", () => void sync());
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) void sync();
  });
  setInterval(() => {
    if (!document.hidden) void sync();
  }, 15_000);
  void sync();
})();
