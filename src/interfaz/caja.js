import { acomodo } from "./acomodo.js";
const CLAVE = "trompo.tesoros.1",
  UMBRAL = 8,
  VUELTA = 2 * Math.PI;
/** @typedef {{pinta:(l:HTMLCanvasElement,g:number,a:number)=>void,libera:()=>void}} Vista */
/** @param {()=>{grande:number,prepara:(id:number)=>Vista,datos:{nombre:string,piezas:string,foto:()=>HTMLCanvasElement}[]}} crea */
export function caja(crea) {
  const d = document.createElement("dialog");
  d.id = "joyero";
  d.setAttribute("aria-label", "Tesoros");
  d.innerHTML = `<div class="coleccion"><div class="cab"><h2>Tesoros</h2><button>Volver</button></div>
<div class="madera"><div class="paño"></div><div class="pie" aria-hidden="true"><i>★</i><b>ϟ</b><span></span><em>Ⅲ╱</em></div></div>
<div role="status">Toca para ver · Arrastra para acomodar</div></div>`;
  document.body.append(d);
  const salir = d.querySelector("button");
  const panel = /** @type {HTMLElement} */ (d.querySelector(".paño"));
  const aviso = /** @type {HTMLElement} */ (d.querySelector("[role=status]"));
  const pista = aviso.textContent;
  const detalle = document.createElement("dialog");
  detalle.id = "pieza";
  detalle.innerHTML = `<h2></h2><p></p><canvas></canvas><div>Desliza para girar</div><button>Acomodar</button> <button>Guardar</button>`;
  d.append(detalle);
  const l = /** @type {HTMLCanvasElement} */ (detalle.querySelector("canvas"));
  const [mover, volver] = detalle.querySelectorAll("button");
  volver.onclick = () => detalle.close();
  if (salir) salir.onclick = () => d.close();
  let elegido = -1;
  /** @type {ReturnType<typeof crea>} */
  let serie;
  /** @type {number[]} */
  let orden;
  /** @type {HTMLCanvasElement[]} */
  let fotos = [];
  /** @type {Vista|undefined} */
  let vista;
  detalle.onclose = () => {
    vista?.libera();
    vista = undefined;
  };
  let angulo = 0,
    ultimo = 0;
  l.onpointerdown = (e) => {
    l.setPointerCapture(e.pointerId);
    ultimo = e.clientX;
  };
  l.onpointermove = (e) => {
    if (l.hasPointerCapture(e.pointerId)) {
      angulo += ((e.clientX - ultimo) * VUELTA) / l.clientWidth;
      ultimo = e.clientX;
      vista?.pinta(l, angulo, 0);
    }
  };
  function dibuja() {
    panel.replaceChildren();
    orden.forEach((id, i) => {
      const boton = document.createElement("button");
      boton.setAttribute(
        "aria-label",
        id < 0 ? "Hueco " + (i + 1) : serie.datos[id].nombre,
      );
      boton.setAttribute("aria-pressed", String(elegido === i));
      panel.append(boton);
      boton.onclick = () => {
        if (elegido >= 0) {
          cambia(elegido, i);
          return;
        }
        if (id < 0) return;
        const dato = serie.datos[id];
        detalle.querySelector("h2")?.replaceChildren(dato.nombre);
        detalle
          .querySelector("p")
          ?.replaceChildren(
            (id ? "Muestra" : "Tu trompo") + " · " + dato.piezas,
          );
        mover.onclick = () => {
          detalle.close();
          elegido = i;
          aviso.textContent = "Elige dónde colocar " + dato.nombre;
          dibuja();
        };
        l.width = l.height = serie.grande;
        angulo = 0;
        vista = serie.prepara(id);
        vista.pinta(l, 0, 0);
        detalle.showModal();
      };
      if (id < 0) return;
      const foto = (fotos[id] ??= serie.datos[id].foto());
      boton.append(foto);
      boton.onpointerdown = (e) => {
        if (!e.isPrimary || e.button !== 0 || elegido >= 0) return;
        boton.setPointerCapture(e.pointerId);
        let arrastra = false;
        boton.onpointermove = (t) => {
          const x = t.clientX - e.clientX,
            y = t.clientY - e.clientY;
          if (!arrastra && Math.hypot(x, y) < UMBRAL) return;
          arrastra = true;
          foto.style.transform =
            "translate(" + x + "px," + y + "px) scale(1.12)";
          foto.style.zIndex = "2";
        };
        boton.onlostpointercapture = (t) => {
          boton.onpointermove = null;
          foto.removeAttribute("style");
          if (!arrastra) return;
          const destino = document
            .elementFromPoint(t.clientX, t.clientY)
            ?.closest("button");
          const j = Array.from(panel.children).findIndex((b) => b === destino);
          cambia(i, j < 0 ? i : j);
        };
      };
    });
  }
  /** @param {number} i @param {number} j */
  function cambia(i, j) {
    [orden[i], orden[j]] = [orden[j], orden[i]];
    elegido = -1;
    aviso.textContent = pista;
    try {
      localStorage.setItem(CLAVE, JSON.stringify(orden));
    } catch {
      aviso.textContent = "Acomodo temporal";
    }
    dibuja();
  }
  document.getElementById("tesoros")?.addEventListener("click", () => {
    d.showModal();
    elegido = -1;
    aviso.textContent = pista;
    let valor = null;
    try {
      valor = localStorage.getItem(CLAVE);
    } catch {}
    orden = acomodo(valor);
    serie = crea();
    delete fotos[0];
    dibuja();
  });
  return () => d.open;
}
