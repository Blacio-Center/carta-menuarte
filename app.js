// === FASE 3: ESTADÍSTICAS MENUUARTE ===
const SB_URL = "https://vygyguwcmkujullawvac.supabase.co";
const SB_KEY = "sb_publishable_QCZfM8O6_e3lDnutY5KcdA_uzEGgU9N";

function registrarEvento(clienteId, tipo, detalle = "") {
  if (!SB_URL.startsWith("http") || !clienteId) return;
  const params = new URLSearchParams(window.location.search);
  const origen = params.get("src") || "directo";

  fetch(`${SB_URL}/rest/v1/eventos_carta`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SB_KEY,
      Authorization: `Bearer ${SB_KEY}`,
    },
    body: JSON.stringify({ cliente_id: clienteId, tipo, origen, detalle }),
  }).catch(() => {}); // Si falla, no afecta a la carta
}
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
  const diseno = data.diseno || {};
  const modulos = data.modulos || {};
  const clienteActual = new URLSearchParams(window.location.search).get("c") || "demo";
registrarEvento(clienteActual, "visita");

  // Título y cabecera
  document.title = `${data.negocio.nombre} · Carta Digital`;
  document.documentElement.style.setProperty("--header-bg", diseno.headerFondo || "#ffffff");
  document.documentElement.style.setProperty("--header-texto", diseno.headerTexto || diseno.colorPrimario || "#0d1242");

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
  const boxEventos = document.getElementById("modal-eventos-box");
if (boxEventos) {
  if (data.negocio.infoEventos && data.negocio.infoEventos.trim()) {
    document.getElementById("modal-eventos").textContent = data.negocio.infoEventos;
    boxEventos.classList.remove("oculto");
  } else {
    boxEventos.classList.add("oculto");
  }
}  
  const boxEnlaces = document.getElementById("modal-enlaces-box");
const contEnlaces = document.getElementById("modal-enlaces");
if (boxEnlaces && contEnlaces) {
  const enlaces = [
    { url: data.negocio.instagram, texto: "📸 Instagram" },
    { url: data.negocio.facebook, texto: "👍 Facebook" },
    { url: data.negocio.tiktok, texto: "🎵 TikTok" },
    { url: data.negocio.web, texto: "🌐 Página Web" }
  ].filter(e => e.url && e.url.trim());

  if (enlaces.length) {
    contEnlaces.innerHTML = enlaces.map(e => `
      <a href="${e.url}" target="_blank" rel="noopener" style="display:inline-block; padding:6px 12px; border-radius:8px; background:#f1f5f9; color:#0f172a; text-decoration:none; font-size:0.85rem; font-weight:600; border:1px solid #cbd5e1;">
        ${e.texto}
      </a>
    `).join("");
    boxEnlaces.classList.remove("oculto");
  } else {
    boxEnlaces.classList.add("oculto");
  }
}
const btnHistoria = document.getElementById("btn-historia");
  const modalHistoria = document.getElementById("modal-historia");
  if (btnHistoria && modalHistoria) {
    const tieneHistoria =
      (data.negocio.historiaTexto && data.negocio.historiaTexto.trim()) ||
      (data.negocio.historiaAnio && data.negocio.historiaAnio.trim()) ||
      (data.negocio.historiaImagen && data.negocio.historiaImagen.trim());

    if (tieneHistoria) {
      btnHistoria.classList.remove("oculto");
      document.getElementById("modal-historia-titulo").textContent = data.negocio.nombre;

      const elAnio = document.getElementById("modal-historia-anio");
      if (data.negocio.historiaAnio && data.negocio.historiaAnio.trim()) {
        elAnio.textContent = data.negocio.historiaAnio;
        elAnio.classList.remove("oculto");
      } else {
        elAnio.classList.add("oculto");
      }

      const elImg = document.getElementById("modal-historia-img");
      if (data.negocio.historiaImagen && data.negocio.historiaImagen.trim()) {
        elImg.src = data.negocio.historiaImagen;
        elImg.classList.remove("oculto");
      } else {
        elImg.classList.add("oculto");
      }

      document.getElementById("modal-historia-texto").textContent = data.negocio.historiaTexto || "";
      document.getElementById("modal-historia-texto").textContent = data.negocio.historiaTexto || "";

    btnHistoria.onclick = () => modalHistoria.classList.remove("oculto");
    document.getElementById("cerrar-modal-historia").onclick = () => modalHistoria.classList.add("oculto");
    modalHistoria.onclick = (e) => {
      if (e.target.id === "modal-historia") modalHistoria.classList.add("oculto");
    };
  } else {

      btnHistoria.classList.add("oculto");
    }
  }

  // Diseño y fondo (Imagen vs Color)
  const root = document.documentElement;
  root.style.setProperty("--color-primario", diseno.colorPrimario || "#0d1242");
  root.style.setProperty("--color-secundario", diseno.colorSecundario || "#0066ff");
  root.style.setProperty("--fondo-color", diseno.fondoColor || "#f4f6f9");
  root.style.setProperty("--velo-oscuro", diseno.veloOscuro ?? 0.72);

  if (diseno.modoFondo === "imagen" && diseno.fondoImagen) {
    document.body.classList.add("modo-imagen");
    root.style.setProperty("--fondo-imagen", `url("${diseno.fondoImagen}")`);
  } else {
    document.body.classList.add("modo-color");
  }

  // Módulos opcionales (Banner superior por día + parpadeo)
  const bannerEl = document.getElementById("banner-superior");
  if (bannerEl) {
    const bannerActivo = typeof modulos.banner === "object"
      ? !!modulos.banner.activo
      : !!modulos.banner;

    if (bannerActivo) {
      const diasSemana = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
      const hoyKey = diasSemana[new Date().getDay()];
      const textoDelDia = data.bannerDias?.[hoyKey]?.trim();
      const textoBannerFinal =
        textoDelDia ||
        modulos.banner?.texto ||
        data.bannerTexto ||
        data.negocio?.bannerTexto ||
        "";

      if (textoBannerFinal) {
        bannerEl.textContent = textoBannerFinal;
        bannerEl.classList.remove("oculto");
        if (modulos.bannerParpadeo !== false) {
          bannerEl.classList.add("banner-parpadeo");
        } else {
          bannerEl.classList.remove("banner-parpadeo");
        }
      } else {
        bannerEl.classList.add("oculto");
      }
    } else {
      bannerEl.classList.add("oculto");
    }
  }

  // Botón flotante Reservar mesa
  if (modulos.reservaMesa && modulos.reservaMesa.activo) {
    const btnReserva = document.getElementById("btn-reserva-flotante");
    btnReserva.href = modulos.reservaMesa.url;
    document.getElementById("texto-reserva").textContent = modulos.reservaMesa.texto || "Reservar mesa";
    btnReserva.classList.remove("oculto");
  }

  // Pintar botones principales dinámicos
  renderBotones(data.botones || []);

  // Pintar contenido
  if (modulos.menus) renderMenus(data.menus || []);
  if (modulos.carta) {
    if (data.cartaModo === "imagen") {
      document.querySelector(".buscador-box").classList.add("oculto");
      document.getElementById("filtro-categorias").classList.add("oculto");
      document.querySelector(".guia-alergenos").classList.add("oculto");
      const fotos = data.cartaImagenes || [];
      document.getElementById("lista-carta").innerHTML = fotos.length
        ? `<div class="carta-bloque">${fotos.map(src => `<img src="${src}" alt="Carta" class="carta-foto">`).join("")}</div>`
        : `<div class="carta-bloque"><p style="text-align:center;color:#64748b;">No hay fotos de la carta configuradas.</p></div>`;
    } else {
      renderFiltrosCategorias(data.carta || []);
      renderCarta(data.carta || []);
    }
  }

  // Mostrar la primera sección disponible automáticamente al abrir
  if (modulos.menus) {
    mostrarSeccion("seccion-menus");
  } else if (modulos.carta) {
    mostrarSeccion("seccion-carta");
  } else if (data.botones && data.botones.length) {
    const primerBtn = data.botones.find(b => b.destino !== "url" && !b.destino.startsWith("http"));
    if (primerBtn) {
      mostrarSeccion(primerBtn.destino === "extra" ? `extra-${primerBtn.id}` : primerBtn.destino);
    }
  }

  // Eventos de buscador y modal
  document.getElementById("buscador").addEventListener("input", () => renderCarta(data.carta || []));
  document.getElementById("btn-info").addEventListener("click", () => {
    document.getElementById("modal-info").classList.remove("oculto");
  });
  document.getElementById("cerrar-modal").addEventListener("click", () => {
    document.getElementById("modal-info").classList.add("oculto");
  });
  document.getElementById("modal-info").addEventListener("click", e => {
    if (e.target.id === "modal-info") e.target.classList.add("oculto");
  });
  if (btnHistoria && modalHistoria) {
    btnHistoria.addEventListener("click", () => {
      modalHistoria.classList.remove("oculto");
    });
    document.getElementById("cerrar-modal-historia").addEventListener("click", () => {
      modalHistoria.classList.add("oculto");
    });
    modalHistoria.addEventListener("click", e => {
      if (e.target.id === "modal-historia") modalHistoria.classList.add("oculto");
    });
  }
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
        ${cat.imagen ? `
          <div class="categoria-collage-box">
            <img src="${cat.imagen}" alt="Platos de ${cat.categoria}" class="categoria-collage-img" loading="lazy">
          </div>
        ` : ""}
      </div>
    `;
  });

  if (html) {
    cont.innerHTML = `<div class="carta-bloque">${html}</div>`;
  } else {
    cont.innerHTML = `<div class="carta-bloque"><p style="text-align:center;color:#64748b;padding:20px 0;">No hay platos que coincidan con tu búsqueda.</p></div>`;
  }
}