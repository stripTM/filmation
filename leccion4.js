'use strict';
// Lección 4: una sala cerrada con gravedad, salto, escalones y una caja empujable.

const ctx = crearPantalla('pantalla');
const info = document.getElementById('info');

const sala = { ancho: 96, fondo: 96, cosas: [] };
centrarSala(sala.ancho, sala.fondo);

function poner(nombre, sprite, x, y, z, w, d, h, extra) {
  sala.cosas.push({ nombre, sprite, x, y, z, w, d, h, solido: true, vz: 0, restoZ: 0, ...extra });
}

// Una escalera de tres peldaños contra la pared del fondo...
poner('peldaño 1', BLOQUE, 32, 0, 0, 16, 16, 16);
poner('peldaño 2', cajaSprite(16, 16, 32), 48, 0, 0, 16, 16, 32);
poner('peldaño 3', cajaSprite(16, 16, 48), 64, 0, 0, 16, 16, 48);
// ...una repisa demasiado alta para saltar desde el suelo...
poner('repisa', cajaSprite(32, 16, 8, { izq: 'rayas' }), 0, 48, 28, 32, 16, 8);
// ...y una caja que se empuja y que cae si se queda sin suelo.
poner('caja', CAJA, 56, 56, 0, 16, 16, 16, { empujable: true, pesa: true });

const jugador = crearJugador(70, 76, 0);
sala.cosas.push(jugador);

function actualizar() {
  controlarJugador(sala, jugador);
  for (const cosa of sala.cosas) {
    if (cosa.pesa) aplicarGravedad(sala, cosa);
  }
}

function pintar() {
  limpiar(ctx);
  pintarSuelo(ctx, 6, 6, BALDOSA, 'verde');
  pintarCosas(ctx, ordenarParaPintar(sala.cosas), 'verde');
  const apoyo = jugador.apoyo ? jugador.apoyo.nombre : '— (en el aire)';
  info.textContent =
    `x=${jugador.x} y=${jugador.y} z=${jugador.z}   vz=${jugador.vz.toFixed(2)}\n` +
    `apoyado en: ${apoyo}`;
}

bucle(actualizar, pintar);
