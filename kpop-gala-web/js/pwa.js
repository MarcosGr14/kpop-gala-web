if (window.isSecureContext && "serviceWorker" in navigator) {
  const workerUrl = new URL("../sw.js", document.currentScript.src);
  navigator.serviceWorker.register(workerUrl).catch(error => {
    console.warn("[BloomRank] No se pudo preparar el acceso sin conexión.", error);
  });
}
