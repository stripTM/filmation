'use strict';
/* ===========================================================================
   LECCIÓN 1 · iso.js — La proyección, la pantalla, el teclado y el bucle
   ===========================================================================

   El mundo es 3D y se mide en "unidades de mundo" enteras:

        x → hacia abajo-derecha de la pantalla
        y → hacia abajo-izquierda de la pantalla
        z → hacia arriba

   La proyección Filmation es una dimétrica 2:1: por cada 2 píxeles en
   horizontal, la línea del suelo baja 1. Se eligió porque en un Z80 se
   calcula con una suma, una resta y un desplazamiento de bits (nada de
   multiplicar ni de senos):

        pantallaX = x - y
        pantallaY = (x + y) / 2 - z
*/

const ANCHO = 256;   // resolución lógica: la del Spectrum
const ALTO = 192;
const ZOOM = 3;      // cada píxel lógico se ve como 3x3 en el navegador
const CELDA = 16;    // lado de una baldosa, en unidades de mundo

// Píxel de pantalla donde cae el punto (0,0,0) del mundo.
const origen = { x: 128, y: 64 };

function proyectar(x, y, z) {
  return {
    x: origen.x + x - y,
    y: origen.y + Math.floor((x + y) / 2) - z,
  };
}

// Mueve el origen para que una sala de ancho×fondo unidades quede centrada.
function centrarSala(ancho, fondo) {
  origen.x = Math.floor(ANCHO / 2 - (ancho - fondo) / 2);
  origen.y = Math.floor(112 - (ancho + fondo) / 4);
}

/* ---------------------------------------------------------------- Pantalla */

function crearPantalla(idCanvas) {
  const canvas = document.getElementById(idCanvas);
  canvas.width = ANCHO;
  canvas.height = ALTO;
  canvas.style.width = ANCHO * ZOOM + 'px';
  canvas.style.height = ALTO * ZOOM + 'px';
  canvas.style.imageRendering = 'pixelated';
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

function limpiar(ctx) {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, ANCHO, ALTO);
}

// Línea de Bresenham: canvas suaviza sus líneas y aquí queremos píxeles puros.
function linea(ctx, x0, y0, x1, y1, color) {
  ctx.fillStyle = color;
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let error = dx + dy;
  for (;;) {
    ctx.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const doble = 2 * error;
    if (doble >= dy) { error += dy; x0 += sx; }
    if (doble <= dx) { error += dx; y0 += sy; }
  }
}

function lineaMundo(ctx, a, b, color) {
  const p = proyectar(a[0], a[1], a[2]);
  const q = proyectar(b[0], b[1], b[2]);
  linea(ctx, p.x, p.y, q.x, q.y, color);
}

// Dibuja las 12 aristas de una caja {x,y,z,w,d,h}.
// w = tamaño en x, d = tamaño en y (fondo), h = tamaño en z (altura).
function cajaAlambre(ctx, c, color) {
  const x0 = c.x, x1 = c.x + c.w, y0 = c.y, y1 = c.y + c.d, z0 = c.z, z1 = c.z + c.h;
  for (const z of [z0, z1]) {
    lineaMundo(ctx, [x0, y0, z], [x1, y0, z], color);
    lineaMundo(ctx, [x1, y0, z], [x1, y1, z], color);
    lineaMundo(ctx, [x1, y1, z], [x0, y1, z], color);
    lineaMundo(ctx, [x0, y1, z], [x0, y0, z], color);
  }
  for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) {
    lineaMundo(ctx, [x, y, z0], [x, y, z1], color);
  }
}

/* ----------------------------------------------------------------- Teclado */

const teclas = {};                 // teclas mantenidas: teclas.ArrowUp, teclas.Space...
const recienPulsadas = new Set();  // teclas pulsadas desde el último tic

addEventListener('keydown', (e) => {
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  if (!teclas[e.code]) recienPulsadas.add(e.code);
  teclas[e.code] = true;
});
addEventListener('keyup', (e) => { teclas[e.code] = false; });

function recien(codigo) { return recienPulsadas.has(codigo); }

// Las flechas siguen los ejes del mundo, por eso se mueven "en diagonal".
function direccionPulsada() {
  if (teclas.ArrowUp) return { dx: 0, dy: -1, mira: 'norte' };
  if (teclas.ArrowDown) return { dx: 0, dy: 1, mira: 'sur' };
  if (teclas.ArrowLeft) return { dx: -1, dy: 0, mira: 'oeste' };
  if (teclas.ArrowRight) return { dx: 1, dy: 0, mira: 'este' };
  return null;
}

/* ------------------------------------------------------------------- Bucle */

/* Paso fijo: la lógica avanza siempre 50 veces por segundo (como el Spectrum
   europeo), pinte lo rápido que pinte el navegador. Así todo el juego puede
   trabajar con enteros: "1 unidad por tic". */
const TICS_POR_SEGUNDO = 50;

function bucle(actualizar, pintar) {
  const paso = 1000 / TICS_POR_SEGUNDO;
  let antes = performance.now();
  let acumulado = 0;
  function cuadro(ahora) {
    acumulado += Math.min(ahora - antes, 200);
    antes = ahora;
    while (acumulado >= paso) {
      actualizar();
      recienPulsadas.clear();
      acumulado -= paso;
    }
    pintar();
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);
}
