/* Alex Rodríguez — Portfolio
   Idioma ES/EN, índice con vista previa, filtros y vistas. */

(function () {
  const raiz = document.documentElement;

  /* ---------- Sin palabras viudas ----------
     Une las dos últimas palabras de cada texto con un espacio de no separación: así la última línea
     nunca se queda con una sola palabra (respaldo de "text-wrap: pretty" para navegadores que no lo tienen). */
  document.querySelectorAll("p, p > span[lang], h1, h2, h3, dd, blockquote, figcaption, .ficha__entradilla span[lang], li:not(.indice__fila)").forEach(el => {
    if (el.closest("nav, button, .cabecera") || el.textContent.trim().split(/\s+/).length < 3) return;
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodos = []; while (w.nextNode()) nodos.push(w.currentNode);
    for (let i = nodos.length - 1; i >= 0; i--) {
      const t = nodos[i].nodeValue;
      if (!t.trim()) continue;                       // espacios entre etiquetas: no se tocan
      const m = t.match(/^([\s\S]*\S)[ \t\n]+(\S+\s*)$/);
      if (m) nodos[i].nodeValue = m[1] + "\u00A0" + m[2];
      else if (/^\s+\S+\s*$/.test(t)) nodos[i].nodeValue = t.replace(/^\s+/, "\u00A0");   // " palabra" tras una etiqueta: se pega a ella
      break;                                          // solo el último trozo de texto real
    }
  });

  /* ---------- Idioma ---------- */
  function ponerIdioma(lang) {
    raiz.dataset.lang = lang;
    raiz.lang = lang;
    try { localStorage.setItem("idioma", lang); } catch (e) {}
    document.querySelectorAll("[data-title-" + lang + "]").forEach(el => {
      document.title = el.getAttribute("data-title-" + lang);
    });
  }
  let guardado = null;
  try { guardado = localStorage.getItem("idioma"); } catch (e) {}
  ponerIdioma(guardado || "es");
  document.querySelectorAll("[data-set-lang]").forEach(b =>
    b.addEventListener("click", () => ponerIdioma(raiz.dataset.lang === "es" ? "en" : "es")));

  /* ---------- Altura de la cabecera (para la barra fija de filtros) ---------- */
  const cabecera = document.querySelector(".cabecera");
  if (cabecera) {
    const medir = () => raiz.style.setProperty("--alto-cab", cabecera.offsetHeight + "px");
    medir(); addEventListener("resize", medir); addEventListener("load", medir);
    if ("ResizeObserver" in window) new ResizeObserver(medir).observe(cabecera);
  }

  /* ---------- Correo: clic = copiar + aviso «¡Copiado!» ---------- */
  document.querySelectorAll("[data-copiar]").forEach(a => {
    const aviso = a.querySelector(".contacto__aviso");
    let t = null;
    a.addEventListener("click", async e => {
      e.preventDefault();
      const texto = a.dataset.copiar;
      let ok = false;
      try { await navigator.clipboard.writeText(texto); ok = true; }
      catch (err) {
        const ta = document.createElement("textarea");
        ta.value = texto; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { ok = document.execCommand("copy"); } catch (e2) {}
        ta.remove();
      }
      if (!ok) { location.href = a.getAttribute("href"); return; }   // si no se puede copiar, abre el correo
      if (aviso) aviso.textContent = raiz.dataset.lang === "en" ? "Copied!" : "¡Copiado!";
      a.classList.add("copiado");
      clearTimeout(t);
      t = setTimeout(() => a.classList.remove("copiado"), 1800);
    });
  });

  /* ---------- Menú: punto en la sección visible ---------- */
  const enlaces = [...document.querySelectorAll('.cabecera__menu a[href^="#"]')];
  const secciones = enlaces.map(a => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  if (secciones.length && document.querySelector("#trabajo")) {
    const marcar = () => {
      const linea = innerHeight * 0.35;
      let actual = secciones[0];
      secciones.forEach(sec => { if (sec.getBoundingClientRect().top <= linea) actual = sec; });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) actual = secciones[secciones.length - 1];
      enlaces.forEach(a => {
        const si = a.getAttribute("href") === "#" + actual.id;
        a.classList.toggle("activo", si);
        si ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current");
      });
    };
    marcar();
    addEventListener("scroll", marcar, { passive: true });
    addEventListener("resize", marcar);
  }

  /* ---------- Índice: imagen que sigue al cursor ---------- */
  const indice = document.querySelector(".indice");
  const previa = document.querySelector(".vista-previa");
  if (indice && previa && matchMedia("(hover: hover)").matches) {
    const img = previa.querySelector("img");
    let x = innerWidth / 2, y = innerHeight / 2, px = x, py = y, raf = null;
    function mover() {
      px += (x - px) * 0.18; py += (y - py) * 0.18;
      previa.style.left = px + "px"; previa.style.top = py + "px";
      raf = Math.abs(x - px) + Math.abs(y - py) > 0.3 ? requestAnimationFrame(mover) : null;
    }
    addEventListener("mousemove", e => {
      x = e.clientX; y = e.clientY;
      if (!raf) raf = requestAnimationFrame(mover);
    }, { passive: true });
    indice.querySelectorAll(".indice__fila").forEach(fila => {
      fila.addEventListener("mouseenter", () => {
        img.src = fila.dataset.img;
        let v = previa.querySelector("video");
        if (fila.dataset.video) {
          if (!v) { v = document.createElement("video"); v.muted = true; v.loop = true; v.playsInline = true; previa.appendChild(v); }
          if (v.getAttribute("src") !== fila.dataset.video) v.src = fila.dataset.video;
          v.hidden = false; v.play().catch(() => {});
        } else if (v) { v.pause(); v.hidden = true; }
        previa.classList.add("activa");
        indice.classList.add("hay-hover");
      });
      // al pinchar, la imagen flotante es la que «vuela» a la imagen principal del proyecto
      fila.addEventListener("click", () => {
        const m = (fila.querySelector("a[href]")?.getAttribute("href") || "").match(/proyectos\/([a-z0-9-]+)\.html/);
        if (m && previa.classList.contains("activa")) { previa.style.viewTransitionName = "vt-" + m[1]; previa.style.viewTransitionClass = "foto"; }
      });
      fila.addEventListener("mouseleave", () => {
        previa.classList.remove("activa");
        indice.classList.remove("hay-hover");
      });
    });
    // al volver atrás (página guardada en caché), la imagen flotante deja de tener nombre de transición
    addEventListener("pageshow", () => { previa.style.viewTransitionName = ""; previa.classList.remove("activa"); indice.classList.remove("hay-hover"); });
    // Al hacer scroll sin mover el ratón, ocultar la imagen si ya no hay fila debajo
    addEventListener("scroll", () => {
      const bajo = document.elementFromPoint(x, y);
      if (!bajo || !bajo.closest(".indice__fila")) {
        previa.classList.remove("activa");
        indice.classList.remove("hay-hover");
      }
    }, { passive: true });
  }

  /* ---------- Vistas (índice / cuadrícula) ---------- */
  const trabajo = document.querySelector(".trabajo");
  // Siempre empieza en cuadrícula. La lista solo se recuerda durante la visita (p. ej., al volver de un proyecto); en móvil, siempre cuadrícula
  try {
    localStorage.removeItem("vista");   // preferencia antigua guardada para siempre: ya no se usa
    if (trabajo && sessionStorage.getItem("vista") === "indice" && !matchMedia("(hover: none)").matches) trabajo.dataset.vista = "indice";
  } catch (e) {}
  document.querySelectorAll("[data-vista-toggle]").forEach(b =>
    b.addEventListener("click", () => {
      trabajo.dataset.vista = trabajo.dataset.vista === "indice" ? "cuadricula" : "indice";
      try { sessionStorage.setItem("vista", trabajo.dataset.vista); } catch (e) {}
    }));

  /* ---------- Filtros ---------- */
  document.querySelectorAll("[data-filtro]").forEach(b => {
    b.addEventListener("click", () => {
      const f = b.dataset.filtro;
      document.querySelector(".cuadricula")?.classList.toggle("filtrada", f !== "todo");
      document.querySelectorAll("[data-filtro]").forEach(o =>
        o.setAttribute("aria-pressed", String(o === b)));
      document.querySelectorAll("[data-cat]").forEach(el => {
        const ok = f === "todo" || el.dataset.cat.split(" ").includes(f);
        el.classList.toggle("oculto", !ok);
      });
    });
  });

  /* ---------- Ficha de proyecto: fija aunque sea más alta que la pantalla ---------- */
  const ficha = document.querySelector(".ficha");
  if (ficha) {
    const ajustar = () => {
      ficha.style.top = Math.min(0, innerHeight - ficha.offsetHeight) + "px";
    };
    ajustar();
    addEventListener("resize", ajustar);
    addEventListener("load", ajustar);
    ficha.addEventListener("toggle", ajustar, true);   // al abrir o cerrar un bloque cambia la altura
    document.querySelectorAll("[data-set-lang]").forEach(b => b.addEventListener("click", ajustar));
  }

  /* ---------- Vídeo ---------- */
  // Tarjeta con data-video="img/.../vista.mp4": al pasar el ratón se reproduce sobre la foto
  if (matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".tarjeta[data-video]").forEach(t => {
      let v = null;
      t.addEventListener("mouseenter", () => {
        if (!v) {
          v = document.createElement("video");
          Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "auto" });
          v.className = "tarjeta__video"; v.src = t.dataset.video;
          v.addEventListener("playing", () => v.classList.add("lista"));
          t.querySelector(".tarjeta__img").appendChild(v);
        }
        v.play().catch(() => {});
      });
      t.addEventListener("mouseleave", () => { if (v) { v.pause(); v.classList.remove("lista"); } });
    });
  }
  // Tarjeta con data-pase="carpeta/" y data-pase-n="40": al pasar el ratón se suceden las imágenes 01.jpg, 02.jpg… como un gif
  if (matchMedia("(hover: hover)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.querySelectorAll(".tarjeta[data-pase]").forEach(t => {
      const n = +t.dataset.paseN, caja = t.querySelector(".tarjeta__img");
      const rutas = Array.from({ length: n }, (_, k) => t.dataset.pase + String(k + 1).padStart(2, "0") + ".jpg");
      let capa = null, reloj = null, k = 0, cargadas = null;
      const precargar = () => { if (!cargadas) cargadas = rutas.map(r => { const i = new Image(); i.src = r; return i; }); };
      t.addEventListener("pointerenter", precargar, { once: true });
      t.addEventListener("mouseenter", () => {
        precargar();
        if (!capa) { capa = document.createElement("img"); capa.className = "tarjeta__pase"; capa.alt = ""; caja.appendChild(capa); }
        const paso = () => {
          // salta las que aún no han llegado para que no se quede en blanco
          for (let i = 0; i < n; i++) { k = (k + 1) % n; if (cargadas[k].complete && cargadas[k].naturalWidth) break; }
          if (cargadas[k].complete && cargadas[k].naturalWidth) { capa.src = rutas[k]; capa.classList.add("lista"); }
        };
        paso(); clearInterval(reloj); reloj = setInterval(paso, 160);
      });
      t.addEventListener("mouseleave", () => { clearInterval(reloj); if (capa) capa.classList.remove("lista"); });
    });
  }
  // Vídeos de la galería: se reproducen solo cuando están en pantalla
  const videos = document.querySelectorAll(".galeria video");
  if (videos.length && "IntersectionObserver" in window) {
    const ov = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause();
    }), { threshold: 0.2 });
    videos.forEach(v => { v.removeAttribute("autoplay"); v.pause(); ov.observe(v); });
  }

  /* ---------- Visor de galería: clic en una foto del proyecto ---------- */
  if (document.querySelector(".galeria img, .galeria video")) {
    const visor = document.createElement("div");
    visor.className = "visor";
    visor.setAttribute("role", "dialog");
    visor.setAttribute("aria-modal", "true");
    visor.setAttribute("aria-label", "Galería");
    visor.innerHTML =
      '<div class="visor__barra"><span class="etiqueta visor__titulo"></span>' +
      '<button type="button" class="visor__cerrar"><span lang="es">Cerrar</span><span lang="en">Close</span> ✕</button></div>' +
      '<div class="visor__escena">' +
      '<button type="button" class="visor__flecha visor__flecha--ant" aria-label="Anterior / Previous"><span>←</span></button>' +
      '<img class="visor__img" alt="">' +
      '<aside class="visor__ficha" hidden></aside>' +
      '<video class="visor__video" controls loop playsinline hidden></video>' +
      '<button type="button" class="visor__flecha visor__flecha--sig" aria-label="Siguiente / Next"><span>→</span></button></div>' +
      '<div class="visor__pie"><span class="etiqueta etiqueta--gris visor__texto"></span><span class="etiqueta visor__cuenta"></span></div>';
    document.body.appendChild(visor);
    const vImg = visor.querySelector(".visor__img");
    const vVid = visor.querySelector(".visor__video");
    const vTexto = visor.querySelector(".visor__texto");
    const vCuenta = visor.querySelector(".visor__cuenta");
    const vCerrar = visor.querySelector(".visor__cerrar");
    let lista = [], pos = 0, origen = null;

    function pintar() {
      const img = lista[pos];
      const esVideo = img.tagName === "VIDEO";
      vImg.hidden = esVideo; vVid.hidden = !esVideo;
      if (esVideo) {
        vVid.src = img.currentSrc || img.src; vVid.poster = img.poster || "";
        vVid.muted = true; vVid.play().catch(() => {});
        vVid.setAttribute("aria-label", img.getAttribute("aria-label") || "");
      } else {
        vVid.pause(); vVid.removeAttribute("src");
        vImg.src = img.currentSrc || img.src;
        vImg.alt = img.alt;
      }
      const cap = img.closest("figure")?.querySelector("figcaption");
      const textos = cap ? [...cap.children].slice(0, -1).map(s => s.outerHTML).join("") : "";
      vTexto.innerHTML = textos;
      // ficha de película (Cartelería): título, año y dirección junto al cartel
      const fd = img.closest("figure")?.dataset || {};
      const vFicha = visor.querySelector(".visor__ficha");
      if (fd.peliEs) {
        const esc = t => t.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
        vFicha.innerHTML =
          `<p class="visor__peli"><span lang="es">${esc(fd.peliEs)}</span><span lang="en">${esc(fd.peliEn)}</span></p>` +
          (fd.anio ? `<p class="etiqueta">${fd.anio}</p>` : "") +
          `<p class="etiqueta etiqueta--gris"><span lang="es">${esc(fd.credEs)}</span><span lang="en">${esc(fd.credEn)}</span></p>`;
        vFicha.hidden = false;
      } else { vFicha.hidden = true; vFicha.innerHTML = ""; }
      visor.classList.toggle("con-ficha", !!fd.peliEs);
      if (fd.peliEs) { if (vImg.complete && vImg.naturalWidth) colocarFicha(); else vImg.addEventListener("load", colocarFicha, { once: true }); }
      vCuenta.textContent = String(pos + 1).padStart(2, "0") + " / " + String(lista.length).padStart(2, "0");
      const t = img.closest("[data-pagina], body").querySelector(".ficha__titulo");
      visor.querySelector(".visor__titulo").textContent = t ? t.textContent : "";
      // precargar vecinas
      [lista[(pos + 1) % lista.length], lista[(pos - 1 + lista.length) % lista.length]].forEach(i => { if (i.tagName === "IMG") new Image().src = i.currentSrc || i.src; });
    }
    // la ficha de película va a la derecha del cartel, separada y abajo (en móvil va arriba, por CSS)
    function colocarFicha() {
      const f = visor.querySelector(".visor__ficha");
      if (f.hidden || matchMedia("(max-width: 900px)").matches) { f.style.left = f.style.top = f.style.transform = ""; return; }
      const esc = visor.querySelector(".visor__escena").getBoundingClientRect();
      const im = vImg.getBoundingClientRect();
      const margen = parseFloat(getComputedStyle(visor.querySelector(".visor__escena")).paddingLeft) || 24;
      // separada del cartel (160 px, o lo que quepa) y algo por encima de su borde inferior
      const izq = Math.min(im.right + 160, innerWidth - margen - f.offsetWidth);
      f.style.left = (izq - esc.left) + "px";
      f.style.top = (im.bottom - esc.top - f.offsetHeight - Math.round(im.height * 0.12)) + "px";
      f.style.transform = "none";
    }
    addEventListener("resize", () => { if (visor.classList.contains("abierto")) colocarFicha(); });
    function abrir(img) {
      lista = [...img.closest(".galeria").querySelectorAll("img, video")];
      pos = lista.indexOf(img); origen = img;
      pintar();
      visor.classList.add("abierto");
      raiz.classList.add("visor-activo");
      vCerrar.focus({ preventScroll: true });
    }
    function cerrar() {
      visor.classList.remove("abierto");
      vVid.pause();
      raiz.classList.remove("visor-activo");
      if (origen) origen.focus?.({ preventScroll: true });
    }
    const mover = d => { pos = (pos + d + lista.length) % lista.length; pintar(); };

    document.addEventListener("click", e => {
      const img = e.target.closest(".galeria img, .galeria video");
      if (img) abrir(img);
    });
    visor.querySelector(".visor__flecha--ant").addEventListener("click", () => mover(-1));
    visor.querySelector(".visor__flecha--sig").addEventListener("click", () => mover(1));
    vCerrar.addEventListener("click", cerrar);
    vImg.addEventListener("click", cerrar);
    visor.querySelector(".visor__escena").addEventListener("click", e => { if (e.target === e.currentTarget) cerrar(); });
    addEventListener("keydown", e => {
      if (!visor.classList.contains("abierto")) return;
      if (e.key === "Escape") cerrar();
      else if (e.target === vVid && (e.key === "ArrowRight" || e.key === "ArrowLeft")) return;
      else if (e.key === "ArrowRight") mover(1);
      else if (e.key === "ArrowLeft") mover(-1);
      else if (e.key === "Tab") { // mantener el foco dentro del visor
        const f = [...visor.querySelectorAll("button")];
        const i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    // deslizar en móvil
    let x0 = null, y0 = 0;
    visor.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    visor.addEventListener("touchend", e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) mover(dx < 0 ? 1 : -1);
      x0 = null;
    }, { passive: true });
  }

  /* ---------- Aparición al hacer scroll ---------- */
  const io = "IntersectionObserver" in window
    ? new IntersectionObserver(entradas => entradas.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
      }), { rootMargin: "0px 0px -8% 0px" })
    : null;
  document.querySelectorAll(".aparece").forEach(el => io ? io.observe(el) : el.classList.add("visible"));
})();
