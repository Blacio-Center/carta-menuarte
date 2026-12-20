// webp-optimizer.js - Fase 2: Conversor y optimizador automático a WebP
(function () {
  let imgDirHandle = null;

  // Esperar a que exista la barra lateral de admin-panel.js
  const sidebar = document.getElementById("ma-sidebar");
  if (!sidebar) return;

  // 1. Inyectar botón en la barra lateral
  const btnWebp = document.createElement("button");
  btnWebp.id = "ma-btn-webp";
  btnWebp.className = "ma-btn ma-btn-sec";
  btnWebp.textContent = "🖼️ Optimizador WebP";
  const btnGuardar = document.getElementById("ma-btn-guardar");
  sidebar.insertBefore(btnWebp, btnGuardar);

  // 2. Estilos específicos del optimizador
  const style = document.createElement("style");
  style.textContent = `
    .webp-dropzone {
      border: 2px dashed #3eb4a6; border-radius: 10px; padding: 24px 14px;
      text-align: center; background: #f8fafc; cursor: pointer; margin: 12px 0;
      transition: 0.15s; color: #334155; font-size: 0.9rem;
    }
    .webp-dropzone.over { background: #ecfdf5; border-color: #10b981; }
    .webp-lista { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; max-height: 260px; overflow-y: auto; }
    .webp-row {
      display: flex; align-items: center; gap: 10px; padding: 8px;
      background: #f1f5f9; border-radius: 8px; font-size: 0.8rem;
    }
    .webp-row img { width: 44px; height: 44px; object-fit: cover; border-radius: 6px; }
    .webp-info { flex: 1; min-width: 0; }
    .webp-info strong { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .webp-ahorro { color: #16a34a; font-weight: 700; }
    .webp-copy {
      padding: 6px 10px; border: none; border-radius: 6px; background: #0f172a;
      color: #fff; cursor: pointer; font-size: 0.78rem; white-space: nowrap;
    }
  `;
  document.head.appendChild(style);

  // 3. Limpiar nombre de archivo
  function limpiarNombre(nombre) {
    return (
      nombre
        .replace(/\.[^/.]+$/, "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, "-")
        .replace(/^-+|-+$/g, "") + ".webp"
    );
  }

  // 4. Convertir imagen a WebP usando Canvas
  function convertirAWebP(file, maxAncho = 1000, calidad = 0.8) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxAncho) {
          h = Math.round((h * maxAncho) / w);
          w = maxAncho;
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);

        canvas.toBlob(
          (blob) => {
            if (!blob) return reject(new Error("No se pudo convertir a WebP"));
            resolve({
              blob,
              preview: canvas.toDataURL("image/webp", 0.5),
              nombreWebp: limpiarNombre(file.name),
              pesoOriginal: file.size,
              pesoFinal: blob.size,
            });
          },
          "image/webp",
          calidad
        );
      };
      img.onerror = () => reject(new Error("Archivo de imagen no válido"));
      img.src = url;
    });
  }

  const fmtKB = (bytes) => (bytes / 1024).toFixed(0) + " KB";

  // 5. Abrir modal del optimizador
  btnWebp.onclick = () => {
    const modal = document.getElementById("ma-modal");
    const body = document.getElementById("ma-modal-body");

    body.innerHTML = `
      <h3 style="margin-top:0;">🖼️ Optimizador de Fotos a WebP</h3>
      <div style="display:flex; gap:8px; align-items:center; margin-bottom:10px;">
        <button id="webp-btn-dir" class="ma-btn ma-btn-primary" style="width:auto; flex:1;">
          ${imgDirHandle ? "✅ Carpeta img/ conectada" : "📂 Conectar carpeta img/"}
        </button>
        <select id="webp-calidad" style="padding:8px; border-radius:8px; border:1px solid #cbd5e1; font-size:0.82rem;">
          <option value="0.8" selected>Calidad 80% (Recomendado)</option>
          <option value="0.7">Calidad 70% (Ultra ligero)</option>
          <option value="0.9">Calidad 90% (Alta)</option>
        </select>
      </div>

      <div id="webp-drop" class="webp-dropzone">
        <strong>Arrastra tus fotos aquí</strong> o haz clic para seleccionar<br>
        <span style="font-size:0.78rem; color:#64748b;">Convierte JPG/PNG a WebP (máx. 1000px) automáticamente</span>
        <input type="file" id="webp-input" accept="image/*" multiple style="display:none;">
      </div>

      <div id="webp-lista" class="webp-lista"></div>
    `;

    modal.classList.add("abierto");

    // Conectar carpeta img/
    document.getElementById("webp-btn-dir").onclick = async (e) => {
      try {
        imgDirHandle = await window.showDirectoryPicker({ mode: "readwrite" });
        e.target.textContent = `✅ Carpeta: ${imgDirHandle.name}/`;
      } catch (err) {
        if (err.name !== "AbortError") alert("Usa Chrome o Edge para guardar directo en disco.");
      }
    };

    const drop = document.getElementById("webp-drop");
    const input = document.getElementById("webp-input");
    const lista = document.getElementById("webp-lista");

    drop.onclick = () => input.click();
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add("over"); };
    drop.ondragleave = () => drop.classList.remove("over");
    drop.ondrop = (e) => {
      e.preventDefault();
      drop.classList.remove("over");
      procesarArchivos(e.dataTransfer.files);
    };
    input.onchange = () => procesarArchivos(input.files);

    async function procesarArchivos(files) {
      if (!files.length) return;
      const calidad = parseFloat(document.getElementById("webp-calidad").value);

      // Detectar automáticamente el ID del restaurante abierto en el editor
      const inputId = document.getElementById("neg-id") || document.querySelector('input[placeholder*="bar-pepe"]');
      const clienteId = (inputId?.value || "general")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, "");

      const carpetaPrefijo = imgDirHandle ? `${imgDirHandle.name}/${clienteId}/` : `img/${clienteId}/`;

      // Crear o abrir la subcarpeta del restaurante dentro de img/
      let destinoDir = imgDirHandle;
      if (imgDirHandle && clienteId) {
        destinoDir = await imgDirHandle.getDirectoryHandle(clienteId, { create: true });
      }

      for (const file of files) {
        if (!file.type.startsWith("image/")) continue;
        try {
          const res = await convertirAWebP(file, 1000, calidad);
          const ahorro = Math.max(0, Math.round((1 - res.pesoFinal / res.pesoOriginal) * 100));
          const rutaFinal = `${carpetaPrefijo}${res.nombreWebp}`;

          // Guardar directo en img/<clienteId>/ si está conectada; si no, descargar
          if (destinoDir) {
            const fh = await destinoDir.getFileHandle(res.nombreWebp, { create: true });
            const w = await fh.createWritable();
            await w.write(res.blob);
            await w.close();
          } else {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(res.blob);
            a.download = res.nombreWebp;
            a.click();
          }

          const row = document.createElement("div");
          row.className = "webp-row";
          row.innerHTML = `
            <img src="${res.preview}" alt="">
            <div class="webp-info">
              <strong>${clienteId}/${res.nombreWebp}</strong>
              <span>${fmtKB(res.pesoOriginal)} → ${fmtKB(res.pesoFinal)} <span class="webp-ahorro">(-${ahorro}%)</span></span>
            </div>
            <button class="webp-copy">Copiar ruta</button>
          `;
          row.querySelector(".webp-copy").onclick = (ev) => {
            navigator.clipboard.writeText(rutaFinal);
            ev.target.textContent = "✓ Copiado";
            setTimeout(() => (ev.target.textContent = "Copiar ruta"), 1500);
          };
          lista.prepend(row);
        } catch (err) {
          alert(`Error con ${file.name}: ${err.message}`);
        }
      }
      input.value = "";
    }
  };
})();