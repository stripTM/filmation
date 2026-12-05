'use strict';
// Lección 1: una rejilla, tres ejes y una caja de alambre que puedes mover.

const ctx = crearPantalla('pantalla');
const info = document.getElementById('info');

const CELDAS = 6;
const LADO = CELDAS * CELDA;
centrarSala(LADO, LADO);

const cursor = { x: 32, y: 32, z: 0, w: 16, d: 16, h: 16 };

function limitar(valor, min, max) { return Math.max(min, Math.min(max, valor)); }

function actualizar() {
  const dir = direccionPulsada();
  if (dir) {
    cursor.x = limitar(cursor.x + dir.dx, 0, LADO - cursor.w);
    cursor.y = limitar(cursor.y + dir.dy, 0, LADO - cursor.d);
  }
  if (teclas.KeyQ) cursor.z = limitar(cursor.z + 1, 0, 40);
  if (teclas.KeyA) cursor.z = limitar(cursor.z - 1, 0, 40);
}

function pintar() {
  limpiar(ctx);

  // La rejilla del suelo: líneas de mundo con z = 0.
  for (let i = 0; i <= CELDAS; i++) {
    lineaMundo(ctx, [i * CELDA, 0, 0], [i * CELDA, LADO, 0], '#2a2a55');
    lineaMundo(ctx, [0, i * CELDA, 0], [LADO, i * CELDA, 0], '#2a2a55');
  }
  // Los tres ejes.
  lineaMundo(ctx, [0, 0, 0], [LADO + 12, 0, 0], COLORES.rojo);      // x
  lineaMundo(ctx, [0, 0, 0], [0, LADO + 12, 0], COLORES.verde);     // y
  lineaMundo(ctx, [0, 0, 0], [0, 0, 44], COLORES.azul);             // z

  // La "sombra": la misma caja aplastada contra el suelo.
  cajaAlambre(ctx, { ...cursor, z: 0, h: 0 }, '#666');
  cajaAlambre(ctx, cursor, '#fff');

  // El punto (x, y, z) de la caja: su esquina trasera-baja.
  const p = proyectar(cursor.x, cursor.y, cursor.z);
  ctx.fillStyle = COLORES.amarillo;
  ctx.fillRect(p.x - 1, p.y - 1, 3, 3);

  info.textContent =
    `mundo    x=${cursor.x}  y=${cursor.y}  z=${cursor.z}\n` +
    `pantalla (${p.x}, ${p.y})   =   (${origen.x} + x - y,  ${origen.y} + (x + y)/2 - z)`;
}

bucle(actualizar, pintar);
