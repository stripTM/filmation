'use strict';
/* ===========================================================================
   LECCIÓN 2 · sprites.js — Sprites de 1 bit, máscaras y anclaje a la caja
   ===========================================================================

   Un sprite Filmation es un dibujo de DOS tonos más transparencia:

        VACIO  → no se toca el fondo
        NEGRO  → se pinta negro (tapa el fondo)
        TINTA  → se pinta del color de la sala

   En el Spectrum eso eran dos bitmaps: el dibujo y su MÁSCARA, y se pintaba
        pantalla = (pantalla AND máscara) OR dibujo
   En canvas el canal alfa hace ese trabajo, pero la idea es la misma: la
   máscara es más grande que el dibujo (lleva un reborde negro de 1 píxel)
   para que la figura no se funda con lo que tiene detrás.

   Cada sprite lleva un ANCLA (ax, ay): el píxel del sprite que coincide con
   la proyección de la esquina (x, y, z) de su caja, la esquina trasera-baja.
   Pintar es siempre:   proyectar(x,y,z) - ancla.
*/

const VACIO = 0, NEGRO = 1, TINTA = 2;

const COLORES = {
  azul: '#2222ff', rojo: '#ff3030', magenta: '#ff40ff', verde: '#30e030',
  cian: '#30e0e0', amarillo: '#e8e830', blanco: '#f0f0f0',
};

function crearSprite(w, h, ax, ay) {
  return { w, h, ax, ay, pix: new Uint8Array(w * h), lienzos: {} };
}

/* Sprite dibujado a mano con texto:  '#' tinta   '.' negro   ' ' transparente */
function spriteDeTexto(filas, ax, ay) {
  const w = filas[0].length;
  const s = crearSprite(w, filas.length, ax, ay);
  filas.forEach((fila, y) => {
    if (fila.length !== w) throw new Error(`Fila ${y} mide ${fila.length}, esperaba ${w}`);
    for (let x = 0; x < w; x++) {
      s.pix[y * w + x] = fila[x] === '#' ? TINTA : fila[x] === '.' ? NEGRO : VACIO;
    }
  });
  return s;
}

/* Genera la máscara: devuelve un sprite 1 píxel mayor por cada lado donde
   todo hueco vecino del dibujo pasa a ser NEGRO. */
function conContorno(s) {
  const r = crearSprite(s.w + 2, s.h + 2, s.ax + 1, s.ay + 1);
  const lleno = (x, y) => x >= 0 && y >= 0 && x < s.w && y < s.h && s.pix[y * s.w + x] !== VACIO;
  for (let y = 0; y < r.h; y++) {
    for (let x = 0; x < r.w; x++) {
      const ox = x - 1, oy = y - 1;
      if (lleno(ox, oy)) r.pix[y * r.w + x] = s.pix[oy * s.w + ox];
      else if (lleno(ox - 1, oy) || lleno(ox + 1, oy) || lleno(ox, oy - 1) || lleno(ox, oy + 1)) {
        r.pix[y * r.w + x] = NEGRO;
      }
    }
  }
  return r;
}

/* Espejo horizontal. En esta proyección reflejar la pantalla equivale a
   intercambiar los ejes x e y: el personaje que mira al este pasa a mirar
   al sur. Por eso solo hace falta dibujar la mitad de las direcciones. */
function espejo(s) {
  const r = crearSprite(s.w, s.h, s.w - s.ax, s.ay);
  for (let y = 0; y < s.h; y++) {
    for (let x = 0; x < s.w; x++) r.pix[y * s.w + x] = s.pix[y * s.w + (s.w - 1 - x)];
  }
  return r;
}

/* --------------------------------------------- Generador de cajas (bloques)

   Una caja w×d×h proyectada es un hexágono de (w+d) píxeles de ancho y
   (w+d)/2 + h de alto. Recorremos cada píxel de ese rectángulo y deshacemos
   la proyección para saber en qué cara cae:

        techo        (z = h)
        cara izq.    (y = d)  la que mira abajo-izquierda
        cara der.    (x = w)  la que mira abajo-derecha

   Cada cara se rellena con una trama distinta: con un solo color de tinta,
   el volumen se consigue solo con el patrón de puntos. */

const TRAMAS = {
  liso: () => TINTA,
  negro: () => NEGRO,
  trama: (px, py) => ((px + py) & 1 ? TINTA : NEGRO),
  puntos: (px, py) => (px % 4 === 0 && py % 4 === 0 ? TINTA : NEGRO),
  rayas: (px, py) => (py % 3 === 0 ? TINTA : NEGRO),
};

function cajaSprite(w, d, h, estilo = {}) {
  const caras = { techo: 'liso', izq: 'trama', der: 'negro', ...estilo };
  const s = crearSprite(w + d, Math.ceil((w + d) / 2) + h, d, h);

  const tono = (cara, px, py, enBorde) => {
    const nombre = caras[cara];
    if (enBorde && !caras.sinBordes) return nombre === 'liso' ? NEGRO : TINTA;
    return TRAMAS[nombre](px, py);
  };
  const cerca = (v, max) => v < 1 || v > max - 1;

  for (let py = 0; py < s.h; py++) {
    for (let px = 0; px < s.w; px++) {
      const u = px - d + 0.5;   // posición respecto al ancla, centro del píxel
      const v = py - h + 0.5;
      let valor = VACIO;

      // ¿Techo?  u = a - b,  v = (a + b)/2 - h
      const a = v + h + u / 2, b = v + h - u / 2;
      if (a >= 0 && a <= w && b >= 0 && b <= d) {
        const borde = caras.bordeFino ? a < 1 || b < 1 : cerca(a, w) || cerca(b, d);
        valor = tono('techo', px, py, borde);
      } else if (u >= w - d) {
        // ¿Cara derecha (x = w)?  u = w - b,  v = (w + b)/2 - c
        const bb = w - u, c = (w + bb) / 2 - v;
        if (bb >= 0 && bb <= d && c >= 0 && c <= h) valor = tono('der', px, py, cerca(c, h) || cerca(bb, d));
      } else {
        // ¿Cara izquierda (y = d)?  u = a - d,  v = (a + d)/2 - c
        const aa = u + d, c = (aa + d) / 2 - v;
        if (aa >= 0 && aa <= w && c >= 0 && c <= h) valor = tono('izq', px, py, cerca(c, h) || cerca(aa, w));
      }
      s.pix[py * s.w + px] = valor;
    }
  }
  return s;
}

/* ------------------------------------------------------------------ Pintado */

// Convierte el sprite en un canvas teñido de un color (y lo guarda en caché).
function lienzoDe(sprite, color) {
  if (sprite.lienzos[color]) return sprite.lienzos[color];
  const lienzo = document.createElement('canvas');
  lienzo.width = sprite.w;
  lienzo.height = sprite.h;
  const c = lienzo.getContext('2d');
  const imagen = c.createImageData(sprite.w, sprite.h);
  const hex = COLORES[color] || color;
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  for (let i = 0; i < sprite.pix.length; i++) {
    const valor = sprite.pix[i];
    if (valor === VACIO) continue;
    if (valor === TINTA) imagen.data.set(rgb, i * 4);
    imagen.data[i * 4 + 3] = 255;
  }
  c.putImageData(imagen, 0, 0);
  return (sprite.lienzos[color] = lienzo);
}

function dibujar(ctx, sprite, x, y, z, color) {
  const p = proyectar(x, y, z);
  ctx.drawImage(lienzoDe(sprite, color), p.x - sprite.ax, p.y - sprite.ay);
}

// Pinta una lista de cosas {x,y,z,sprite,color?} en el orden en que viene.
function pintarCosas(ctx, cosas, colorSala) {
  for (const cosa of cosas) {
    dibujar(ctx, cosa.sprite, cosa.x, cosa.y, cosa.z, cosa.color || colorSala);
  }
}

function pintarSuelo(ctx, celdasAncho, celdasFondo, baldosa, color) {
  for (let cy = 0; cy < celdasFondo; cy++) {
    for (let cx = 0; cx < celdasAncho; cx++) {
      dibujar(ctx, baldosa, cx * CELDA, cy * CELDA, 0, color);
    }
  }
}
