const ICONOS_ALERGENOS = {
  "Gluten": "🌾",
  "Lácteos": "🥛",
  "Huevos": "🥚",
  "Pescado": "🐟",
  "Crustáceos": "🦐",
  "Moluscos": "🐚",
  "Cacahuetes": "🥜",
  "Frutos secos": "🌰",
  "Soja": "🫘",
  "Mostaza": "🟡",
  "Apio": "🥬",
  "Sésamo": "⚪",
  "Sulfitos": "🍷",
  "Altramuces": "🌼"
};

let CONFIG_ACTUAL = null;
let categoriaActiva = "Todas";

// 1. Leer el cliente desde la URL (?c=bar-pepe). Si no hay, carga "demo"
const params = new URLSearchParams(window.location.search);
const clienteId = params.get("c") || "demo";

fetch(`clientes/${clienteId}.json?v=${Date.now()}`, { cache: "no-store" })
  .then(res => {
    if (!res.ok) throw new Error("No encontrado");
    return res.json();
  })
  .then(data => {
    CONFIG_ACTUAL = data;
    iniciarCarta(data);
  })
  .catch(() => {
    document.getElementById("negocio-nombre").textContent = "Carta no encontrada";
    document.querySelector(".contenedor").innerHTML =
      `<p style="text-align:center;color:#fff;margin-top:40px;">No se encontró la carta solicitada.</p>`;
  });

function iniciarCarta(data) {
  // Título y cabecera
  document.title = `${data.negocio.nombre} · Carta Digital`;
  // Mostrar la primera sección disponible automáticamente al abrir
  if (data.modulos.menus) {
    mostrarSeccion("seccion-menus");
  } else if (data.modulos.carta) {
    mostrarSeccion("seccion-carta");
  } else if (data.botones && data.botones.length) {
    const primerBtn = data.botones.find(b => b.destino !== "url" && !b.destino.startsWith("http"));
    if (primerBtn) {
      mostrarSeccion(primerBtn.destino === "extra" ? `extra-${primerBtn.id}` : primerBtn.destino);
    }
  }
  document.getElementById("negocio-nombre").textContent = data.negocio.nombre;

  if (data.negocio.logo) {
    document.getElementById("negocio-logo").src = data.negocio.logo;
    document.getElementById("logo-container").classList.remove("oculto");
  }

  if (data.negocio.urlResena) {
    const btnResena = document.getElementById("btn-resena");
    btnResena.href = data.negocio.urlResena;
    btnResena.classList.remove("oculto");
  }

  document.getElementById("texto-alergenos").textContent = data.negocio.textoAlergenos || "";
  document.getElementById("modal-titulo").textContent = data.negocio.nombre;
  document.getElementById("modal-horario").textContent = data.negocio.infoHorario || "Consultar en el local";
  document.getElementById("modal-direccion").textContent = data.negocio.direccion || "";

  // Diseño y fondo (Imagen vs Color)
  const root = document.documentElement;
  root.style.setProperty("--color-primario", data.diseno.colorPrimario || "#0d1242");
  root.style.setProperty("--color-secundario", data.diseno.colorSecundario || "#0066ff");
  root.style.setProperty("--fondo-color", data.diseno.fondoColor || "#f4f6f9");
  root.style.setProperty("--velo-oscuro", data.diseno.veloOscuro ?? 0.72);

  if (data.diseno.modoFondo === "imagen" && data.diseno.fondoImagen) {
    document.body.classList.add("modo-imagen");
    root.style.setProperty("--fondo-imagen", `url("${data.diseno.fondoImagen}")`);
  } else {
    document.body.classList.add("modo-color");
  }

  // Módulos opcionales (Banner y Reserva)
  if (data.modulos.banner && data.modulos.banner.activo) {
    const banner = document.getElementById("banner-superior");
    banner.textContent = data.modulos.banner.texto;
    banner.classList.remove("oculto");
  }

  if (data.modulos.reservaMesa && data.modulos.reservaMesa.activo) {
    const btnReserva = document.getElementById("btn-reserva-flotante");
    btnReserva.href = data.modulos.reservaMesa.url;
    document.getElementById("texto-reserva").textContent = data.modulos.reservaMesa.texto || "Reservar mesa";
    btnReserva.classList.remove("oculto");
  }

  // Pintar botones principales dinámicos
  renderBotones(data.botones);

  // Pintar contenido
  if (data.modulos.menus) renderMenus(data.menus);
  if (data.modulos.carta) {
    renderFiltrosCategorias(data.carta);
    renderCarta(data.carta);
  }

  // Mostrar la primera sección disponible por defecto
 if (data.modulos.carta) {
    if (data.cartaModo === "imagen") {
      document.querySelector(".buscador-box").classList.add("oculto");
      document.getElementById("filtro-categorias").classList.add("oculto");
      document.querySelector(".guia-alergenos").classList.add("oculto");
      const fotos = data.cartaImagenes || [];
      document.getElementById("lista-carta").innerHTML = fotos.length
        ? `<div class="carta-bloque">${fotos.map(src => `<img src="${src}" alt="Carta" class="carta-foto">`).join("")}</div>`
        : `<div class="carta-bloque"><p style="text-align:center;color:#64748b;">No hay fotos de la carta configuradas.</p></div>`;
    } else {
      renderFiltrosCategorias(data.carta);
      renderCarta(data.carta);
    }
  }
  // Eventos de buscador y modal
  document.getElementById("buscador").addEventListener("input", () => renderCarta(data.carta));
  document.getElementById("btn-info").addEventListener("click", () => {
    document.getElementById("modal-info").classList.remove("oculto");
  });
  document.getElementById("cerrar-modal").addEventListener("click", () => {
    document.getElementById("modal-info").classList.add("oculto");
  });
  document.getElementById("modal-info").addEventListener("click", e => {
    if (e.target.id === "modal-info") e.target.classList.add("oculto");
  });
}

function renderBotones(botones) {
  const cont = document.getElementById("botones-principales");
  const contExtra = document.getElementById("secciones-extra");
  cont.innerHTML = "";
  if (contExtra) contExtra.innerHTML = "";

  botones.forEach(btn => {
    const el = document.createElement("button");
    el.className = "btn-principal";
    el.textContent = btn.texto;
    el.style.backgroundColor = btn.colorFondo;
    el.style.color = btn.colorTexto;

    const idDestino = btn.destino === "extra" ? `extra-${btn.id}` : btn.destino;
    el.dataset.destino = idDestino;

    // Si el botón tiene su propia sección (Texto o Foto), la creamos
    if (btn.destino === "extra" && contExtra) {
      const sec = document.createElement("section");
      sec.id = idDestino;
      sec.className = "seccion oculto";

      if (btn.tipoExtra === "imagen") {
        const fotos = (btn.imagenesExtra || []).filter(Boolean);
        sec.innerHTML = `<div class="carta-bloque">
          <h2 class="carta-cat-titulo">${btn.texto}</h2>
          ${fotos.length
            ? fotos.map(src => `<img src="${src}" alt="${btn.texto}" class="carta-foto">`).join("")
            : `<p style="text-align:center;color:#64748b;">Sin fotos configuradas.</p>`}
        </div>`;
      } else {
        const lineas = (btn.textoExtra || "").split("\n").map(l => l.trim()).filter(Boolean);
        sec.innerHTML = `<div class="carta-bloque">
          <h2 class="carta-cat-titulo">${btn.texto}</h2>
          ${lineas.length ? lineas.map(linea => {
            const [nombre, precio, desc] = linea.split("|").map(x => x.trim());
            return `
              <div class="plato-item">
                <div class="plato-top">
                  <span class="plato-nombre">${nombre || ""}</span>
                  ${precio ? `<span class="plato-precio">${precio}</span>` : ""}
                </div>
                ${desc ? `<p class="plato-desc">${desc}</p>` : ""}
              </div>`;
          }).join("") : `<p style="text-align:center;color:#64748b;">Sin contenido configurado.</p>`}
        </div>`;
      }
      contExtra.appendChild(sec);
    }

    el.addEventListener("click", () => {
      if (btn.destino === "url" && btn.urlExterna) {
        window.open(btn.urlExterna, "_blank");
      } else if (btn.destino.startsWith("http")) {
        window.open(btn.destino, "_blank");
      } else {
        mostrarSeccion(idDestino);
      }
    });

    cont.appendChild(el);
  });
}

function mostrarSeccion(idSeccion) {
  document.querySelectorAll(".seccion").forEach(sec => sec.classList.add("oculto"));
  const destino = document.getElementById(idSeccion);
  if (destino) destino.classList.remove("oculto");

  document.querySelectorAll(".btn-principal").forEach(b => {
    b.classList.toggle("activo", b.dataset.destino === idSeccion);
  });
}

function renderMenus(menus) {
  const cont = document.getElementById("lista-menus");
  cont.innerHTML = menus.map(m => `
    <article class="menu-card">
      <div class="menu-header">
        <div>
          <h2 class="menu-titulo">${m.titulo}</h2>
          ${m.horario ? `<p class="menu-horario">${m.horario}</p>` : ""}
        </div>
        ${m.precio ? `<span class="menu-precio">${m.precio}</span>` : ""}
      </div>
      ${m.tipo === "imagen" && m.imagen
        ? `<img src="${m.imagen}" alt="${m.titulo}" class="menu-foto">`
        : (m.bloques || []).map(b => `
            <h3 class="menu-subtitulo">${b.subtitulo}</h3>
            <ul class="menu-lista">
              ${b.platos.map(p => `<li>${p}</li>`).join("")}
            </ul>
          `).join("")
      }
      ${m.incluye ? `<div class="menu-incluye">${m.incluye}</div>` : ""}
    </article>
  `).join("");
}
function renderFiltrosCategorias(carta) {
  const cont = document.getElementById("filtro-categorias");
  const categorias = ["Todas", ...carta.map(c => c.categoria)];

  cont.innerHTML = "";
  categorias.forEach(cat => {
    const btn = document.createElement("button");
    btn.className = `pill-cat ${cat === categoriaActiva ? "activa" : ""}`;
    btn.textContent = cat;
    btn.addEventListener("click", () => {
      categoriaActiva = cat;
      renderFiltrosCategorias(carta);
      renderCarta(carta);
    });
    cont.appendChild(btn);
  });
}

function renderCarta(carta) {
  const cont = document.getElementById("lista-carta");
  const texto = document.getElementById("buscador").value.toLowerCase().trim();

  let html = "";
  carta.forEach(cat => {
    if (categoriaActiva !== "Todas" && cat.categoria !== categoriaActiva) return;

    const platosFiltrados = cat.platos.filter(p =>
      p.nombre.toLowerCase().includes(texto) ||
      (p.descripcion && p.descripcion.toLowerCase().includes(texto))
    );

    if (platosFiltrados.length === 0) return;

    html += `
      <div class="carta-categoria">
        <h2 class="carta-cat-titulo">${cat.categoria}</h2>
        ${platosFiltrados.map(p => `
          <div class="plato-item">
            <div class="plato-top">
              <span class="plato-nombre">${p.nombre}</span>
              <span class="plato-precio">${p.precio}</span>
            </div>
            ${p.descripcion ? `<p class="plato-desc">${p.descripcion}</p>` : ""}
            <div class="plato-extras">
              ${p.recomendado ? `<span class="badge-recomendado">★ RECOMENDADO</span>` : ""}
              ${p.alergenos && p.alergenos.length ? p.alergenos.map(a => `<span class="tag-alergeno">${ICONOS_ALERGENOS[a] || "⚠️"} ${a}</span>`).join("") : ""}
            </div>
          </div>
        `).join("")}
      </div>
    `;
  });

  if (html) {
    cont.innerHTML = `<div class="carta-bloque">${html}</div>`;
  } else {
    cont.innerHTML = `<div class="carta-bloque"><p style="text-align:center;color:#64748b;padding:20px 0;">No hay platos que coincidan con tu búsqueda.</p></div>`;
  }
}