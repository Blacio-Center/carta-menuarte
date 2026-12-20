// admin-panel.js - Fase 1 Panel de Administración MenuArte
(function () {
  let dirHandle = null;
  let archivoActual = null; // Ej: "nudo-norte.json"
  let listaClientes = [];

  // 1. Inyectar estilos de la barra lateral y modal QR
  const style = document.createElement("style");
  style.textContent = `
    body { margin-left: 270px !important; transition: margin 0.2s; }
    #ma-sidebar {
      position: fixed; top: 0; left: 0; width: 260px; height: 100vh;
      background: #050814; color: #f8fafc; padding: 16px; box-sizing: border-box;
      display: flex; flex-direction: column; gap: 10px; z-index: 9999;
      font-family: system-ui, sans-serif; border-right: 1px solid #1e293b;
    }
    #ma-sidebar h2 { margin: 0; font-size: 1.1rem; color: #3eb4a6; display: flex; align-items: center; gap: 6px; }
    .ma-btn {
      width: 100%; padding: 9px 10px; border: none; border-radius: 8px;
      font-weight: 600; cursor: pointer; font-size: 0.85rem; transition: 0.15s;
    }
    .ma-btn-primary { background: #3eb4a6; color: #050814; }
    .ma-btn-primary:hover { filter: brightness(1.1); }
    .ma-btn-save { background: #22c55e; color: #052e16; }
    .ma-btn-save:hover { filter: brightness(1.1); }
    .ma-btn-sec { background: #1e293b; color: #e2e8f0; }
    .ma-btn-sec:hover { background: #334155; }
    #ma-buscar {
      width: 100%; padding: 8px; border-radius: 6px; border: 1px solid #334155;
      background: #0f172a; color: #fff; box-sizing: border-box; font-size: 0.85rem;
    }
    #ma-lista {
      flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 6px;
      padding-right: 4px;
    }
    .ma-item {
      padding: 8px 10px; border-radius: 6px; background: #0f172a; cursor: pointer;
      font-size: 0.85rem; border: 1px solid transparent; display: flex; justify-content: space-between;
    }
    .ma-item:hover { border-color: #3eb4a6; }
    .ma-item.activo { background: #1e293b; border-color: #3eb4a6; font-weight: 700; color: #3eb4a6; }
    #ma-estado { font-size: 0.75rem; color: #94a3b8; min-height: 16px; }

    /* Modal QR y Backups */
    #ma-modal {
      position: fixed; inset: 0; background: rgba(0,0,0,0.7); z-index: 10000;
      display: none; align-items: center; justify-content: center; font-family: system-ui, sans-serif;
    }
    #ma-modal.abierto { display: flex; }
    .ma-modal-box {
      background: #fff; color: #0f172a; padding: 22px; border-radius: 14px;
      width: 92%; max-width: 440px; max-height: 90vh; overflow-y: auto; position: relative;
    }
    .ma-cerrar {
      position: absolute; top: 12px; right: 14px; border: none; background: none;
      font-size: 1.3rem; cursor: pointer; color: #64748b;
    }
    .ma-link-row { display: flex; gap: 6px; margin-bottom: 8px; }
    .ma-link-row input {
      flex: 1; padding: 7px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.8rem;
    }
    .ma-link-row button {
      padding: 7px 10px; border: none; border-radius: 6px; background: #0f172a;
      color: #fff; cursor: pointer; font-size: 0.8rem;
    }
    #ma-qr-canvas { display: flex; justify-content: center; margin: 14px 0; }
    .ma-backup-item {
      display: flex; justify-content: space-between; align-items: center;
      padding: 6px 8px; background: #f1f5f9; border-radius: 6px; margin-bottom: 6px; font-size: 0.8rem;
    }
  `;
  document.head.appendChild(style);

  // 2. Crear HTML de la barra lateral y el modal
  const sidebar = document.createElement("aside");
  sidebar.id = "ma-sidebar";
  sidebar.innerHTML = `
    <h2>🍽️ MenuArte Admin</h2>
    <button id="ma-btn-carpeta" class="ma-btn ma-btn-primary">📂 Abrir carpeta JSON</button>
    <input type="search" id="ma-buscar" placeholder="🔍 Buscar restaurante...">
    <div id="ma-lista"><span style="font-size:0.8rem; color:#64748b;">Abre tu carpeta de clientes (JSON) para listar los locales.</span></div>
    <button id="ma-btn-nuevo" class="ma-btn ma-btn-sec">➕ Nuevo restaurante</button>
    <button id="ma-btn-guardar" class="ma-btn ma-btn-save">💾 Guardar + Backup</button>
    <div style="display:flex; gap:6px;">
      <button id="ma-btn-qr" class="ma-btn ma-btn-sec">📱 QR / Enlaces</button>
      <button id="ma-btn-backups" class="ma-btn ma-btn-sec">🕒 Backups</button>
    </div>
    <div id="ma-estado"></div>
  `;
  document.body.prepend(sidebar);

  const modal = document.createElement("div");
  modal.id = "ma-modal";
  modal.innerHTML = `
    <div class="ma-modal-box">
      <button class="ma-cerrar" id="ma-modal-cerrar">✕</button>
      <div id="ma-modal-body"></div>
    </div>
  `;
  document.body.appendChild(modal);

  const setEstado = (msg) => {
    document.getElementById("ma-estado").textContent = msg;
  };

  // 3. Abrir carpeta local con File System Access API
  document.getElementById("ma-btn-carpeta").onclick = async () => {
    try {
      dirHandle = await window.showDirectoryPicker({ mode: "readwrite" });
      await cargarListaClientes();
      setEstado("✅ Carpeta conectada");
    } catch (err) {
      if (err.name !== "AbortError") alert("Usa Chrome o Edge para conectar la carpeta local.");
    }
  };

  async function cargarListaClientes() {
    listaClientes = [];
    for await (const entry of dirHandle.values()) {
      if (entry.kind === "file" && entry.name.endsWith(".json")) {
        listaClientes.push(entry.name);
      }
    }
    listaClientes.sort();
    renderListaClientes();
  }

  function renderListaClientes() {
    const filtro = document.getElementById("ma-buscar").value.toLowerCase();
    const cont = document.getElementById("ma-lista");
    const filtrados = listaClientes.filter((n) => n.toLowerCase().includes(filtro));

    if (!filtrados.length) {
      cont.innerHTML = `<span style="font-size:0.8rem; color:#64748b;">No hay archivos .json</span>`;
      return;
    }

    cont.innerHTML = filtrados
      .map(
        (nombre) => `
      <div class="ma-item ${nombre === archivoActual ? "activo" : ""}" data-file="${nombre}">
        <span>${nombre.replace(".json", "")}</span>
      </div>`
      )
      .join("");

    cont.querySelectorAll(".ma-item").forEach((el) => {
      el.onclick = () => abrirCliente(el.dataset.file);
    });
  }

  document.getElementById("ma-buscar").oninput = renderListaClientes;

  // 4. Cargar JSON en tu editor.html actual
  async function abrirCliente(nombreArchivo) {
    try {
      const fileHandle = await dirHandle.getFileHandle(nombreArchivo);
      const file = await fileHandle.getFile();
      const texto = await file.text();
      window.data = JSON.parse(texto);
      archivoActual = nombreArchivo;

      // Sincronizar ID si existe el input en editor.html
      const inputId = document.getElementById("neg-id") || document.querySelector('input[placeholder*="bar-pepe"]');
      if (inputId) inputId.value = nombreArchivo.replace(".json", "");

      if (typeof window.renderTodo === "function") window.renderTodo();
      renderListaClientes();
      setEstado(`📂 Editando: ${nombreArchivo}`);
    } catch (err) {
      alert("Error al leer el JSON: " + err.message);
    }
  }

  // 5. Crear nuevo restaurante
  document.getElementById("ma-btn-nuevo").onclick = async () => {
    if (!dirHandle) return alert("Primero abre tu carpeta de archivos JSON.");
    const id = prompt("ID del nuevo restaurante (sin espacios, ej: bar-josele):");
    if (!id) return;
    const limpio = id.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "");
    const nombreArchivo = `${limpio}.json`;

    archivoActual = nombreArchivo;
    if (window.data && window.data.negocio) {
      window.data.negocio.nombre = limpio.toUpperCase();
    }
    const inputId = document.getElementById("neg-id") || document.querySelector('input[placeholder*="bar-pepe"]');
    if (inputId) inputId.value = limpio;

    if (typeof window.renderTodo === "function") window.renderTodo();
    await guardarConBackup();
    await cargarListaClientes();
  };

  // 6. Guardar JSON directo en disco + Backup automático con fecha
  async function guardarConBackup() {
    if (!dirHandle) return alert("Primero abre tu carpeta de archivos JSON.");
    if (!archivoActual) {
      const id = prompt("Nombre del archivo para guardar (ej: demo):");
      if (!id) return;
      archivoActual = `${id.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "")}.json`;
    }

    try {
      const jsonTexto = JSON.stringify(window.data, null, 2);

      // Guardar archivo principal
      const fileHandle = await dirHandle.getFileHandle(archivoActual, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(jsonTexto);
      await writable.close();

      // Crear copia de seguridad en carpeta backups/
      const backupsDir = await dirHandle.getDirectoryHandle("backups", { create: true });
      const ahora = new Date();
      const fecha = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, "0")}-${String(ahora.getDate()).padStart(2, "0")}_${String(ahora.getHours()).padStart(2, "0")}-${String(ahora.getMinutes()).padStart(2, "0")}`;
      const backupNombre = `${archivoActual.replace(".json", "")}_${fecha}.json`;

      const backupHandle = await backupsDir.getFileHandle(backupNombre, { create: true });
      const bWritable = await backupHandle.createWritable();
      await bWritable.write(jsonTexto);
      await bWritable.close();

      setEstado(`✅ Guardado + Backup (${fecha})`);
    } catch (err) {
      alert("Error al guardar: " + err.message);
    }
  }

  document.getElementById("ma-btn-guardar").onclick = guardarConBackup;

  // 7. Modal QR y Enlaces (Google Maps, QR, Redes)
  document.getElementById("ma-btn-qr").onclick = () => {
    const inputId = document.getElementById("neg-id") || document.querySelector('input[placeholder*="bar-pepe"]');
    const id = (archivoActual ? archivoActual.replace(".json", "") : inputId?.value || "demo").trim();

    const urlQR = `https://carta.menuarte.es/?c=${id}&src=qr`;
    const urlMaps = `https://carta.menuarte.es/?c=${id}&src=maps`;
    const urlRedes = `https://carta.menuarte.es/?c=${id}&src=social`;

    const body = document.getElementById("ma-modal-body");
    body.innerHTML = `
      <h3 style="margin-top:0;">📱 QR y Enlaces: ${id}</h3>
      <div id="ma-qr-canvas"></div>
      <button id="ma-descargar-qr" class="ma-btn ma-btn-primary" style="margin-bottom:14px;">⬇️ Descargar QR en PNG (Alta calidad)</button>

      <label style="font-size:0.8rem; font-weight:700;">Enlace para Google Maps:</label>
      <div class="ma-link-row">
        <input type="text" value="${urlMaps}" readonly>
        <button onclick="navigator.clipboard.writeText('${urlMaps}'); this.textContent='✓'">Copiar</button>
      </div>

      <label style="font-size:0.8rem; font-weight:700;">Enlace directo del QR:</label>
      <div class="ma-link-row">
        <input type="text" value="${urlQR}" readonly>
        <button onclick="navigator.clipboard.writeText('${urlQR}'); this.textContent='✓'">Copiar</button>
      </div>

      <label style="font-size:0.8rem; font-weight:700;">Enlace para Instagram / Redes:</label>
      <div class="ma-link-row">
        <input type="text" value="${urlRedes}" readonly>
        <button onclick="navigator.clipboard.writeText('${urlRedes}'); this.textContent='✓'">Copiar</button>
      </div>
    `;

    const qrCont = document.getElementById("ma-qr-canvas");
    if (typeof QRCode !== "undefined") {
      new QRCode(qrCont, { text: urlQR, width: 220, height: 220, correctLevel: QRCode.CorrectLevel.H });
      document.getElementById("ma-descargar-qr").onclick = () => {
        const canvas = qrCont.querySelector("canvas");
        const link = document.createElement("a");
        link.download = `QR-${id}.png`;
        link.href = canvas.toDataURL("image/png");
        link.click();
      };
    } else {
      qrCont.innerHTML = `<p style="color:red; font-size:0.85rem;">Falta cargar la librería qrcode.min.js en editor.html</p>`;
    }

    modal.classList.add("abierto");
  };

  // 8. Modal de Copias de Seguridad (Restaurar versión)
  document.getElementById("ma-btn-backups").onclick = async () => {
    if (!dirHandle || !archivoActual) return alert("Abre una carpeta y selecciona un restaurante primero.");
    const prefijo = archivoActual.replace(".json", "") + "_";
    const body = document.getElementById("ma-modal-body");

    try {
      const backupsDir = await dirHandle.getDirectoryHandle("backups");
      const archivos = [];
      for await (const entry of backupsDir.values()) {
        if (entry.kind === "file" && entry.name.startsWith(prefijo)) {
          archivos.push(entry.name);
        }
      }
      archivos.sort().reverse();

      if (!archivos.length) {
        body.innerHTML = `<h3>🕒 Backups</h3><p>Aún no hay copias de seguridad para este restaurante. Se crearán automáticamente al pulsar <strong>Guardar + Backup</strong>.</p>`;
      } else {
        body.innerHTML = `
          <h3 style="margin-top:0;">🕒 Backups de ${archivoActual.replace(".json", "")}</h3>
          ${archivos
            .map(
              (b) => `
            <div class="ma-backup-item">
              <span>${b.replace(prefijo, "").replace(".json", "")}</span>
              <button class="ma-restaurar" data-b="${b}" style="background:#0f172a; color:#fff; border:none; padding:4px 8px; border-radius:4px; cursor:pointer;">Restaurar</button>
            </div>`
            )
            .join("")}
        `;
        body.querySelectorAll(".ma-restaurar").forEach((btn) => {
          btn.onclick = async () => {
            if (!confirm("¿Restaurar esta versión en el editor?")) return;
            const fh = await backupsDir.getFileHandle(btn.dataset.b);
            const txt = await (await fh.getFile()).text();
            window.data = JSON.parse(txt);
            if (typeof window.renderTodo === "function") window.renderTodo();
            modal.classList.remove("abierto");
            setEstado(`♻️ Restaurado: ${btn.dataset.b}`);
          };
        });
      }
    } catch {
      body.innerHTML = `<h3>🕒 Backups</h3><p>Todavía no existe la carpeta <code>backups/</code>. Guarda un restaurante para crearla.</p>`;
    }

    modal.classList.add("abierto");
  };

  document.getElementById("ma-modal-cerrar").onclick = () => modal.classList.remove("abierto");
  modal.onclick = (e) => {
    if (e.target.id === "ma-modal") modal.classList.remove("abierto");
  };
})();