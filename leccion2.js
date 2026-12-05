'use strict';
// Lección 2: sprites anclados a su caja. La escena está ordenada A MANO.

const ctx = crearPantalla('pantalla');
const info = document.getElementById('info');
centrarSala(96, 96);

const nombresColor = Object.keys(COLORES);
let indiceColor = nombresColor.indexOf('cian');
let verCajas = true;

const jugador = { x: 60, y: 40, z: 0, w: 10, d: 10, h: 16, mira: 'este', pasos: 0, sprite: JUGADOR.este[0] };

// De atrás hacia delante, escrito a ojo. En la lección 3 lo hará el motor.
const escena = [
  { x: 16, y: 16, z: 0, w: 16, d: 16, h: 16, sprite: BLOQUE },
  { x: 16, y: 16, z: 16, w: 16, d: 16, h: 16, sprite: BLOQUE },
  { x: 20, y: 20, z: 32, w: 8, d: 8, h: 8, sprite: CRISTAL, color: 'blanco' },
  { x: 64, y: 16, z: 0, w: 16, d: 16, h: 16, sprite: CAJA },
  jugador,
  { x: 32, y: 64, z: 0, w: 16, d: 16, h: 8, sprite: PEDESTAL },
];

function actualizar() {
  const dir = direccionPulsada();
  if (dir) {
    jugador.mira = dir.mira;
    jugador.pasos++;
    jugador.sprite = spriteJugador(jugador);
  }
  if (recien('KeyC')) indiceColor = (indiceColor + 1) % nombresColor.length;
  if (recien('KeyB')) verCajas = !verCajas;
}

function pintar() {
  const color = nombresColor[indiceColor];
  limpiar(ctx);
  pintarSuelo(ctx, 6, 6, BALDOSA, color);
  pintarCosas(ctx, escena, color);

  if (verCajas) {
    for (const cosa of escena) {
      cajaAlambre(ctx, cosa, '#ffffff');
      const p = proyectar(cosa.x, cosa.y, cosa.z);   // aquí cae el ancla del sprite
      ctx.fillStyle = COLORES.amarillo;
      ctx.fillRect(p.x - 1, p.y - 1, 3, 3);
    }
  }
  const s = jugador.sprite;
  info.textContent =
    `color de la sala: ${color}\n` +
    `jugador mira al ${jugador.mira} · sprite ${s.w}×${s.h} px · ancla (${s.ax}, ${s.ay})`;
  pintarFicha(color);
}

/* ------- La ficha: el mismo sprite ampliado, paso a paso ------------------ */

const ficha = document.getElementById('ficha');
const PX = 6, PANEL = 20, FILAS = 28;
ficha.width = PANEL * PX * 4;
ficha.height = FILAS * PX;
const fx = ficha.getContext('2d');

const crudo = spriteDeTexto([...CUERPO, ...PIES[0]], 8, 14);
const conMascara = conContorno(crudo);
let colorFicha = null;

function pintarFicha(color) {
  if (color === colorFicha) return;
  colorFicha = color;
  const tinta = COLORES[color];

  const panel = (n, sprite, fondo, tono) => {
    const x0 = n * PANEL, margenX = (PANEL - sprite.w) >> 1, margenY = (FILAS - sprite.h) >> 1;
    for (let y = 0; y < FILAS; y++) {
      for (let x = 0; x < PANEL; x++) {
        fx.fillStyle = fondo(x, y);
        fx.fillRect((x0 + x) * PX, y * PX, PX, PX);
        const sx = x - margenX, sy = y - margenY;
        if (sx < 0 || sy < 0 || sx >= sprite.w || sy >= sprite.h) continue;
        const valor = sprite.pix[sy * sprite.w + sx];
        if (valor === VACIO) continue;
        fx.fillStyle = tono(valor);
        fx.fillRect((x0 + x) * PX, y * PX, PX, PX);
      }
    }
  };
  const ajedrez = (x, y) => (((x >> 1) + (y >> 1)) & 1 ? '#2a2a36' : '#1c1c26');
  const escenario = (x, y) => ((x + y) & 1 ? tinta : '#000');   // un fondo "difícil"
  const normal = (valor) => (valor === TINTA ? tinta : '#000');

  panel(0, crudo, ajedrez, (v) => (v === TINTA ? tinta : '#555'));
  panel(1, conMascara, ajedrez, () => '#fff');
  panel(2, crudo, escenario, normal);
  panel(3, conMascara, escenario, normal);
}

bucle(actualizar, pintar);
