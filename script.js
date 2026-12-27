// Select the page controls once so each handler can stay small and focused.
const botonColor = document.querySelector(".pausa-orbitas");
const titulo = document.querySelector(".titulo");
const plantillaVentana = document.querySelector("#plantilla-ventana");
const escenario = document.querySelector(".escenario");
const enlaces = [...document.querySelectorAll(".enlace")].filter(node=>!node.hidden);
const navegacion = document.querySelector(".enlaces");

// The whole landing page is a manipulation surface: release can land outside
// the original sphere. Embedded applications retain their own document menus.
document.addEventListener('contextmenu', event => {
  if (event.pointerType !== 'touch') event.preventDefault();
}, {capture:true});

const fondosGif = [
  "img/fondos/fontana/poster.webp?v=2026-12-emergence"
];
const velocidades = ["7s", "2s", "0.5s", "30s"];
let velocidadActual = 0;
let indiceGif = -1;
let zIndexVentana = 10;
const ventanasAbiertas = new Set();
const arrastres = new WeakMap();
const enlacesOrigen = new WeakMap();
const TIEMPOS_FONDO = { oscurecer: 1000, aclarar: 1000, mostrar: 25000, carga: 20000 };
const DURACION_GLITCH = 2400;
const DURACION_INICIO = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? 650 : 1500;
let inicioEnCurso = true;
let colaFondos = [];
let ultimoGifElegido = -1;
let fondoPreparado = null;
let temporizadorFondo;
let versionFondo = 0;
let temporizadorGlitch;
let finGlitch;
let velocidadMaxima = false;
const COLOR_RANGES = { hue: [0, 359], saturation: [70, 89], lightness: [15, 34] };
let ultimoColorFondo = "";

function numeroAleatorio([min, max]) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function cambiarColorFondo() {
  // Manual color mode remains active until the Yin Yang resumes the slideshow.
  versionFondo++;
  clearTimeout(temporizadorFondo);
  botonColor.setAttribute("aria-pressed", "true");
  document.body.classList.remove("fondo-gif", "fondo-oscurecido");
  let color;
  do {
    color = `hsl(${numeroAleatorio(COLOR_RANGES.hue)} ${numeroAleatorio(COLOR_RANGES.saturation)}% ${numeroAleatorio(COLOR_RANGES.lightness)}%)`;
  } while (color === ultimoColorFondo);
  ultimoColorFondo = color;
  document.documentElement.style.setProperty("--page-bg", color);
  window.dispatchEvent(new CustomEvent('jk:wallpaper-color'));
}

function luminanciaColor(hex) {
  const rgb = hex.replace("#", "").match(/.{2}/g).map((channel) => parseInt(channel, 16) / 255);
  const linear = rgb.map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

function actualizarColorYinYang(enlace) {
  const acento = enlace.dataset.barColor || "#ffffff";
  const halo = enlace.dataset.glowColor || acento;
  document.documentElement.style.setProperty("--yin-glow", `${halo}b3`);
  document.documentElement.style.setProperty("--yin-glow-soft", `${halo}59`);
  const luminancia = luminanciaColor(acento);
  const acentoClaro = (luminancia + 0.05) / 0.05 >= 1.05 / (luminancia + 0.05);
  document.documentElement.style.setProperty("--yin-color", acentoClaro ? acento : "#ffffff");
  document.documentElement.style.setProperty("--yang-color", acentoClaro ? "#090909" : acento);
  document.documentElement.style.setProperty("--outline-color", "#ffffff");
}

function restaurarColorYinYang() {
  const activo = enlaces.find((enlace) => enlace.matches(":hover, :focus-visible"));
  if (activo) {
    actualizarColorYinYang(activo);
    return;
  }
  document.documentElement.style.removeProperty("--yin-color");
  document.documentElement.style.removeProperty("--yang-color");
  document.documentElement.style.removeProperty("--outline-color");
  document.documentElement.style.removeProperty("--yin-glow");
  document.documentElement.style.removeProperty("--yin-glow-soft");
}

function elegirSiguienteGif() {
  if (!colaFondos.length) {
    colaFondos = fondosGif.map((_, indice) => indice);
    for (let i = colaFondos.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [colaFondos[i], colaFondos[j]] = [colaFondos[j], colaFondos[i]];
    }
    // Visit every background before reshuffling, without adjacent repeats.
    if (colaFondos.length > 1 && colaFondos[0] === ultimoGifElegido) {
      [colaFondos[0], colaFondos[1]] = [colaFondos[1], colaFondos[0]];
    }
  }
  ultimoGifElegido = colaFondos.shift();
  return ultimoGifElegido;
}

function prepararSiguienteGif() {
  const indice = elegirSiguienteGif();
  // The layered scene owns its textures and video backup. Only a missing
  // module needs the static poster loaded here; never download the large GIF.
  if (window.JKDepthWallpaper) return Promise.resolve({ indice });
  return new Promise((resolve) => {
    const imagen = new Image();
    let terminado = false;
    const finalizar = (resultado) => {
      if (terminado) return;
      terminado = true;
      clearTimeout(limite);
      imagen.onload = null;
      imagen.onerror = null;
      resolve(resultado);
    };
    const limite = setTimeout(() => finalizar(null), TIEMPOS_FONDO.carga);
    imagen.onload = async () => {
      try {
        if (imagen.decode) await imagen.decode();
        finalizar({ indice, imagen });
      } catch {
        finalizar(null);
      }
    };
    imagen.onerror = () => finalizar(null);
    imagen.src = fondosGif[indice];
  });
}

function programarFondo(demora) {
  clearTimeout(temporizadorFondo);
  temporizadorFondo = setTimeout(cambiarFondoGif, demora);
}

async function cambiarFondoGif() {
  if (document.hidden) return;
  const version = ++versionFondo;
  document.body.classList.add("fondo-oscurecido");
  // Reveal the unique park over a decoded poster if the module is unavailable.
  fondoPreparado ||= prepararSiguienteGif();
  const [siguiente] = await Promise.all([
    fondoPreparado,
    new Promise((resolve) => setTimeout(resolve, TIEMPOS_FONDO.oscurecer))
  ]);
  if (version !== versionFondo) return;
  fondoPreparado = null;
  if (siguiente) {
    indiceGif = siguiente.indice;
    document.body.style.setProperty("--gif-fondo", `url("${fondosGif[indiceGif]}")`);
    document.body.classList.add("fondo-gif");
    window.dispatchEvent(new CustomEvent('jk:wallpaper', { detail: { index: indiceGif } }));
  }
  // A failed poster must leave the controls usable and permit a later retry.
  document.body.classList.remove("fondo-oscurecido");
  // A single continuous scene must never black out and reload every 25 seconds.
  // Retry a failed initial poster; successful playback loops inside the module.
  if (!siguiente) programarFondo(TIEMPOS_FONDO.aclarar + TIEMPOS_FONDO.mostrar);
}

function enfocarVentana(ventana) {
  ventana.style.zIndex = String(++zIndexVentana);
  actualizarActividadFct();
}
function actualizarActividadFct(){
  const superior=[...ventanasAbiertas].sort((a,b)=>Number(b.style.zIndex)-Number(a.style.zIndex))[0];
  for(const ventana of ventanasAbiertas) if(ventana.classList.contains('ventana-fct')) ventana.querySelector('iframe').contentWindow?.postMessage?.({type:'fct:visibility',active:ventana===superior&&!document.hidden},location.origin);
  window.dispatchEvent(new CustomEvent('jk:app-focus', { detail: { open: ventanasAbiertas.size > 0 } }));
}
document.addEventListener('visibilitychange',actualizarActividadFct);

const transicionesVentana = new WeakMap();
const ventanasCerrando = new Set();
function animarVentana(ventana, entrada) {
  if(typeof ventana.animate !== 'function'||typeof window.getComputedStyle !== 'function')return null;
  const estilo=window.getComputedStyle(ventana),desde={opacity:estilo.opacity,transform:estilo.transform};
  transicionesVentana.get(ventana)?.cancel();
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return null;
  const animation=ventana.animate(entrada?[{opacity:0,transform:'translateY(12px) scale(.975)'},{opacity:1,transform:'none'}]:[desde,{opacity:0,transform:'translateY(8px) scale(.985)'}],{duration:entrada?320:210,easing:'cubic-bezier(.2,.75,.2,1)',fill:'none'});
  transicionesVentana.set(ventana,animation);return animation;
}
function cerrarVentana(ventana) {
  if(ventanasCerrando.has(ventana))return;
  const devolverFoco = document.activeElement === ventana.querySelector('iframe') || ventana.contains(document.activeElement);
  ventanasCerrando.add(ventana);ventana.inert=true;
  const terminar=()=>{
    if(!ventanasCerrando.has(ventana))return;
    ventanasCerrando.delete(ventana);
    ventana.querySelector('iframe').src='about:blank';ventana.remove();
    ventanasAbiertas.delete(ventana);actualizarActividadFct();
    if(devolverFoco&&(document.activeElement===document.body||ventana.contains(document.activeElement)))enlacesOrigen.get(ventana)?.focus({preventScroll:true});
  };
  const animation=animarVentana(ventana,false);
  if(animation)animation.finished.then(terminar).catch(()=>{});else terminar();
}

function idiomaVentanaPaca(ventana, idioma) {
  const espanol = idioma === 'es';
  ventana.dataset.pacaLanguage = espanol ? 'es' : 'en';
  const nombre = espanol ? 'PACA | Paula Daniela · Estudio de belleza' : 'PACA | Paula Daniela · Beauty Studio';
  ventana.querySelector('h2').textContent = nombre;
  ventana.setAttribute('aria-label', nombre);
  ventana.querySelector('iframe').title = nombre;
  ventana.querySelector('.cerrar-ventana').setAttribute('aria-label', espanol ? 'Cerrar ventana PACA' : 'Close PACA window');
}

window.addEventListener('message', evento => {
  if (evento.origin !== location.origin || evento.data?.type !== 'paca:language' || !['en','es'].includes(evento.data.language)) return;
  const ventana = [...ventanasAbiertas].find(item => item.classList.contains('ventana-paca') && item.querySelector('iframe').contentWindow === evento.source);
  if (ventana) idiomaVentanaPaca(ventana, evento.data.language);
});

function centrarVentana(ventana) {
  ventana.style.left = '0px';
  ventana.style.top = '0px';
  ventana.style.transform = 'none';
}

function habilitarArrastre(ventana, encabezado) {
  encabezado.addEventListener("pointerdown", (evento) => {
    if (evento.button !== 0 || evento.target.closest("button, a")) return;

    enfocarVentana(ventana);
    const rect = ventana.getBoundingClientRect();
    arrastres.set(ventana, {
      pointerId: evento.pointerId,
      x: evento.clientX - rect.left,
      y: evento.clientY - rect.top
    });
    ventana.style.left = `${rect.left}px`;
    ventana.style.top = `${rect.top}px`;
    ventana.style.transform = "none";
    encabezado.setPointerCapture(evento.pointerId);
  });

  encabezado.addEventListener("pointermove", (evento) => {
    const arrastre = arrastres.get(ventana);
    if (!arrastre || evento.pointerId !== arrastre.pointerId) return;

    const maxLeft = Math.max(0, window.innerWidth - ventana.offsetWidth);
    const maxTop = Math.max(0, window.innerHeight - ventana.offsetHeight);
    ventana.style.left = `${Math.min(maxLeft, Math.max(0, evento.clientX - arrastre.x))}px`;
    ventana.style.top = `${Math.min(maxTop, Math.max(0, evento.clientY - arrastre.y))}px`;
  });

  const detenerArrastre = (evento) => {
    const arrastre = arrastres.get(ventana);
    if (arrastre && evento.pointerId === arrastre.pointerId) arrastres.delete(ventana);
  };
  encabezado.addEventListener("pointerup", detenerArrastre);
  encabezado.addEventListener("pointercancel", detenerArrastre);
  encabezado.addEventListener("lostpointercapture", detenerArrastre);
}

function crearVentana(enlace) {
  const existente = [...ventanasAbiertas].find((ventana) => enlacesOrigen.get(ventana) === enlace);
  if (existente) {
    if(ventanasCerrando.has(existente)){ventanasCerrando.delete(existente);existente.inert=false;animarVentana(existente,true);}
    centrarVentana(existente);
    enfocarVentana(existente);
    return existente;
  }
  const ventana = plantillaVentana.content.firstElementChild.cloneNode(true);
  const encabezado = ventana.querySelector(".barra-ventana");
  const iframe = ventana.querySelector("iframe");
  const ruta = enlace.getAttribute("href");
  const urlVentana = new URL(ruta, document.baseURI);
  // Refresh the entry document on each new window. Its assets keep their own cache keys.
  if (urlVentana.origin === location.origin) {
    urlVentana.searchParams.set('_bubble', Date.now().toString());
  }

  ventana.querySelector("h2").textContent =
    enlace.dataset.windowTitle || enlace.textContent.trim().replace(/\s+/g, " ");
  const nombreVentana = ventana.querySelector('h2').textContent;
  ventana.setAttribute('aria-label', nombreVentana);
  iframe.title = nombreVentana;
  const abrirPestana = ventana.querySelector('.abrir-pestana');
  const esPaca = ruta === 'pages/paula/index.html';
  const destinoIndependiente = {
    'pages/paula/index.html': 'https://paca-paula-daniela.pages.dev/',
    '/FCT/': 'https://fct-juankmilo.pages.dev/FCT/',
    'pages/cajita/index.html': 'https://jk-juankmilo.pages.dev/cajita/',
    'pages/sura/index.html': 'https://vacata-juankmilo.pages.dev/',
    'pages/admin/index.html': 'https://jk-juankmilo.pages.dev/',
    'pages/unwind/index.html':'https://jk-juankmilo.pages.dev/unwind/',
    'pages/divina-esencia/index.html': 'https://divina-esencia-juankmilo.pages.dev/',
    '/pages/divina-esencia/': 'https://divina-esencia-juankmilo.pages.dev/'
  }[ruta];
  abrirPestana.href = destinoIndependiente || urlVentana.href;
  abrirPestana.setAttribute('aria-label', `Abrir ${nombreVentana} en una pestaña nueva`);
  abrirPestana.addEventListener('click', () => {
    if (destinoIndependiente) return;
    // Prefer the route currently open in the app; cross-origin frames use their entry URL.
    try { const actual = iframe.contentWindow.location.href; if (/^https?:\/\//.test(actual)) abrirPestana.href = actual; } catch { /* Cross-origin app. */ }
  });
  enlacesOrigen.set(ventana, enlace);
  if (ruta === 'pages/sura/index.html') {
    ventana.classList.add('ventana-lbds');
  }
  if (ruta === 'pages/paula/index.html') {
    ventana.classList.add('ventana-paca');
    idiomaVentanaPaca(ventana, 'en');
  }
  if (ruta === 'pages/admin/index.html') ventana.classList.add('ventana-admin');
  if (ruta === '/FCT/') ventana.classList.add('ventana-fct');
  if (enlace.classList.contains('enlace-divina')) ventana.classList.add('ventana-divina');
  iframe.addEventListener('load',actualizarActividadFct);
  iframe.src = urlVentana.href;
  document.body.append(ventana);
  ventanasAbiertas.add(ventana);
  enfocarVentana(ventana);

  centrarVentana(ventana);
  animarVentana(ventana,true);

  ventana.addEventListener("pointerdown", () => enfocarVentana(ventana));
  ventana.querySelector(".cerrar-ventana").addEventListener("click", () => cerrarVentana(ventana));
  // Fullscreen app frames stay anchored to the viewport.
  return ventana;
}

botonColor.addEventListener("click", cambiarColorFondo);
escenario.addEventListener("click", activarYinYang);

enlaces.forEach((enlace) => {
  enlace.addEventListener("pointerenter", () => actualizarColorYinYang(enlace));
  enlace.addEventListener("pointerleave", restaurarColorYinYang);
  enlace.addEventListener("focus", () => actualizarColorYinYang(enlace));
  enlace.addEventListener("blur", restaurarColorYinYang);
  enlace.addEventListener("auxclick", (evento) => {
    if (inicioEnCurso) evento.preventDefault();
  });
  enlace.addEventListener("click", (evento) => {
    if (inicioEnCurso) {
      evento.preventDefault();
      return;
    }
    if (enlace.hasAttribute("data-open-tab")) return;
    evento.preventDefault();
    crearVentana(enlace);
  });
});

function cambiarVelocidad() {
  const velocidad = velocidades[velocidadActual];
  velocidadMaxima = velocidad === '0.5s';
  document.documentElement.style.setProperty("--rotation-speed", velocidad);
  document.documentElement.style.setProperty('--neon-period', `${Math.max(.7, parseFloat(velocidad) * .58)}s`);
  window.dispatchEvent(new CustomEvent('jk:rotation', { detail: { seconds: parseFloat(velocidad) } }));
  escenario.title = `Yin Yang · marcha suave, rápida y parada · ${velocidadMaxima ? 'velocidad máxima' : 'cambiar velocidad'} · arrastra para mover`;
  escenario.setAttribute("aria-label", `Yin Yang · marcha suave, rápida y parada${velocidadMaxima ? ' · velocidad máxima' : ''}`);
  velocidadActual = (velocidadActual + 1) % velocidades.length;
}

function animarTitulo(duracion = DURACION_GLITCH) {
  clearInterval(temporizadorGlitch);
  clearTimeout(finGlitch);
  const fuentes = ['"JK Spray", Impact, sans-serif', '"JK Marker", cursive', 'Impact, "Arial Black", sans-serif', '"JK Spray", Impact, sans-serif', '"JK Spray", Impact, sans-serif', '"JK Spray", Impact, sans-serif'];
  const colores = ["#ff3cbf", "#28f4ff", "#ffe245", "#87ff56", "#b48bff", "#ff824d"];
  const movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let paso = 0;
  const actualizar = () => {
    titulo.style.setProperty("--glitch-font", fuentes[paso % fuentes.length]);
    titulo.style.setProperty("--glitch-color", colores[paso % colores.length]);
    paso++;
  };
  titulo.classList.add("titulo-glitch");
  actualizar();
  temporizadorGlitch = setInterval(actualizar, movimientoReducido ? 600 : 180);
  if (Number.isFinite(duracion)) finGlitch = setTimeout(() => {
    clearInterval(temporizadorGlitch);
    titulo.classList.remove("titulo-glitch");
    titulo.style.removeProperty("--glitch-font");
    titulo.style.removeProperty("--glitch-color");
  }, duracion);
}

function activarYinYang() {
  if (inicioEnCurso) return;
  cambiarVelocidad();
  animarTitulo(velocidadMaxima ? Infinity : DURACION_GLITCH);
  if (botonColor.getAttribute('aria-pressed') === 'true') {
    botonColor.setAttribute('aria-pressed', 'false');
    cambiarFondoGif();
  }
}




document.addEventListener("keydown", (evento) => {
  if (evento.key !== "Escape") return;
  const superior = [...ventanasAbiertas].sort(
    (a, b) => Number(b.style.zIndex) - Number(a.style.zIndex)
  )[0];
  if (superior) cerrarVentana(superior);
});

// Keep every open window inside the visible screen after resizing.
window.addEventListener("resize", () => {
  ventanasAbiertas.forEach((ventana) => {
    centrarVentana(ventana);
  });
});

// Lock shortcuts before the first paint, including native new-tab navigation.
navegacion.setAttribute("inert", "");
navegacion.setAttribute("aria-busy", "true");
escenario.disabled = true;
enlaces.forEach((enlace) => {
  enlace.setAttribute("aria-disabled", "true");
  enlace.setAttribute("tabindex", "-1");
});
titulo.classList.remove("titulo-glitch");
function bloquearBurbujas(){
  inicioEnCurso=true;navegacion.setAttribute('inert','');navegacion.setAttribute('aria-busy','true');
  escenario.disabled=true;botonColor.disabled=true;
  enlaces.forEach(enlace=>{enlace.setAttribute('aria-disabled','true');enlace.setAttribute('tabindex','-1');});
}
window.addEventListener('jk:orbs-lock',bloquearBurbujas);
window.addEventListener('jk:orbits-ready',()=>{
  inicioEnCurso=false;navegacion.removeAttribute('inert');navegacion.removeAttribute('aria-busy');
  escenario.disabled=false;botonColor.disabled=false;
  enlaces.forEach(enlace=>{enlace.removeAttribute('aria-disabled');enlace.removeAttribute('tabindex');});
});
// Readiness starts the presentation; only its completed arrival enables links.
setTimeout(()=>window.dispatchEvent(new CustomEvent('jk:ready')),DURACION_INICIO);
for(const type of ['click','auxclick','pointerdown','dragstart','keydown'])document.addEventListener(type,event=>{
  if(inicioEnCurso&&event.target?.closest?.('.enlace,.red-instagram,.escenario,.pausa-orbitas,.title-trigger')){
    event.preventDefault();event.stopImmediatePropagation();
  }
},{capture:true});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearInterval(temporizadorGlitch);
    // Invalidate any fade in progress, retaining the single prepared image.
    versionFondo++;
    clearTimeout(temporizadorFondo);
    document.body.classList.remove("fondo-oscurecido");
  } else if (botonColor.getAttribute("aria-pressed") !== "true") {
    if (indiceGif < 0) cambiarFondoGif();
    // The unique park resumes in place, without a second fade or download.
  }
  if (!document.hidden && velocidadMaxima) animarTitulo(Infinity);
});

cambiarFondoGif();

window.addEventListener('message', evento => {
  if (evento.origin !== location.origin || evento.data?.type !== 'paca:theme' || !['light','dark'].includes(evento.data.theme)) return;
  const ventana = [...ventanasAbiertas].find(item => item.classList.contains('ventana-paca') && item.querySelector('iframe').contentWindow === evento.source);
  if (ventana) ventana.dataset.theme = evento.data.theme;
});

window.addEventListener('message', evento => {
  if (evento.origin !== location.origin || evento.data?.type !== 'admin:authenticated' || typeof evento.data.authenticated !== 'boolean') return;
  const ventana = [...ventanasAbiertas].find(item => item.classList.contains('ventana-admin') && item.querySelector('iframe').contentWindow === evento.source);
  if (!ventana) return;
  ventana.classList.toggle('admin-abierto', evento.data.authenticated);
  ventana.querySelector('h2').textContent = 'JK';
  centrarVentana(ventana);
});

window.addEventListener('jk:orb-activate',event=>{
  if(inicioEnCurso||!event.detail?.sourceId)return;
  const source=[botonColor,escenario,...enlaces].find(node=>node.dataset.orbId===event.detail.sourceId);
  if(source===botonColor)cambiarColorFondo();else if(source===escenario)activarYinYang();else if(source)crearVentana(source);
});
