'use strict';
/* ===========================================================================
   LECCIÓN 2 · graficos.js — Los dibujos del juego
   ===========================================================================
   Aquí están todos los sprites. Los del personaje y el cristal se dibujan a
   mano con texto; los bloques salen del generador de cajas.
*/

/* --- El personaje -----------------------------------------------------------
   Su caja de colisión mide 10×10×16. Proyectada ocupa 20 px de ancho y
   10/2+10/2+16 = 26 de alto. El dibujo es de 16×24: se centra en horizontal
   (sobran 2 px por lado → ax = 10-2 = 8) y se apoya abajo (ay = 16-2 = 14).

   Solo se dibuja mirando al ESTE (abajo-derecha). El resto se deriva.        */

const CUERPO = [
  '     ######     ',
  '   ##########   ',
  '  ############  ',
  ' ############## ',
  ' ############## ',
  '################',
  '#######..###..##',
  '#######..###..##',
  '#######..###..##',
  '################',
  '################',
  ' #########....# ',
  ' ############## ',
  '  ############  ',
  '   ##########   ',
  '  ..########..  ',
  ' .############. ',
  ' ############## ',
  ' ############## ',
  '  ############  ',
];
const PIES = [
  [
    '  #####..#####  ',
    '  ####....####  ',
    ' #####.  .##### ',
    ' #####    ##### ',
  ],
  [
    '  #####..#####  ',
    ' #####....####  ',
    ' ####  .. ##### ',
    '          ##### ',
  ],
];

// De espaldas no hay cara: se rellenan de tinta los ojos y la boca.
const sinCara = (filas) => filas.map((fila, i) => (i >= 6 && i <= 11 ? fila.replace(/\./g, '#') : fila));

const JUGADOR = { este: [], sur: [], oeste: [], norte: [] };
for (const pies of PIES) {
  const frente = conContorno(spriteDeTexto([...CUERPO, ...pies], 8, 14));
  const espalda = conContorno(spriteDeTexto([...sinCara(CUERPO), ...pies], 8, 14));
  JUGADOR.este.push(frente);
  JUGADOR.sur.push(espejo(frente));
  JUGADOR.oeste.push(espalda);
  JUGADOR.norte.push(espejo(espalda));
}

function spriteJugador(j) {
  return JUGADOR[j.mira][(j.pasos >> 3) & 1];
}

/* --- El cristal: caja 8×8×8 → 16 px de ancho, 8+8 de alto, ancla (8, 8) --- */

const CRISTAL = conContorno(spriteDeTexto([
  '                ',
  '       ##       ',
  '      ####      ',
  '     ##.###     ',
  '    ##.#####    ',
  '   ##.#######   ',
  '  ##.#########  ',
  ' ############## ',
  '  .##########.  ',
  '   .########.   ',
  '    .######.    ',
  '     .####.     ',
  '      .##.      ',
  '       ..       ',
  '                ',
  '                ',
], 8, 8));

/* --- Piezas generadas ------------------------------------------------------ */

const BALDOSA = cajaSprite(CELDA, CELDA, 0, { techo: 'puntos', bordeFino: true });
const BLOQUE = cajaSprite(16, 16, 16);
const CAJA = cajaSprite(16, 16, 16, { techo: 'trama', izq: 'liso', der: 'puntos' });
const PEDESTAL = cajaSprite(16, 16, 8, { techo: 'liso', izq: 'rayas', der: 'rayas' });
const PINCHOS = cajaSprite(16, 16, 4, { techo: 'trama', izq: 'liso', der: 'liso' });
const GUARDIAN = cajaSprite(12, 12, 12, { techo: 'rayas', izq: 'liso', der: 'trama' });
const MURO_NORTE = cajaSprite(16, 4, 32, { techo: 'liso', izq: 'trama', der: 'negro' });
const MURO_OESTE = cajaSprite(4, 16, 32, { techo: 'liso', izq: 'negro', der: 'puntos' });
const DINTEL_NORTE = cajaSprite(16, 4, 8, { techo: 'liso', izq: 'liso', der: 'negro' });
const DINTEL_OESTE = cajaSprite(4, 16, 8, { techo: 'liso', izq: 'negro', der: 'liso' });
const POSTE = cajaSprite(4, 4, 24, { techo: 'liso', izq: 'liso', der: 'trama' });
