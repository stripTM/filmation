'use strict';
// Lección 3: el mismo mundo pintado con el orden ingenuo y con el correcto.

const ctx = crearPantalla('pantalla');
const info = document.getElementById('info');
const LADO = 96;
centrarSala(LADO, LADO);

let ordenCorrecto = false;
let verCajas = false;

const jugador = { x: 60, y: 30, z: 0, w: 10, d: 10, h: 16, mira: 'sur', pasos: 0, sprite: JUGADOR.sur[0] };

const cosas = [
  { x: 16, y: 48, z: 0, w: 48, d: 16, h: 16, sprite: cajaSprite(48, 16, 16) },                    // muro largo
  { x: 72, y: 8, z: 0, w: 16, d: 16, h: 32, sprite: cajaSprite(16, 16, 32) },                     // pilar
  { x: 8, y: 8, z: 24, w: 32, d: 24, h: 8, sprite: cajaSprite(32, 24, 8, { izq: 'rayas' }) },     // losa flotante
  { x: 72, y: 72, z: 0, w: 16, d: 16, h: 16, sprite: BLOQUE },
  jugador,
];

// Movimiento provisional: se da el paso solo si el sitio queda libre.
function intentarMover(dx, dy, dz) {
  const sitio = { ...jugador, x: jugador.x + dx, y: jugador.y + dy, z: jugador.z + dz };
  const dentro = sitio.x >= 0 && sitio.y >= 0 && sitio.z >= 0 && sitio.z <= 48 &&
                 sitio.x + sitio.w <= LADO && sitio.y + sitio.d <= LADO;
  if (!dentro) return;
  if (cosas.some((c) => c !== jugador && chocan(sitio, c))) return;
  jugador.x = sitio.x; jugador.y = sitio.y; jugador.z = sitio.z;
}

function actualizar() {
  const dir = direccionPulsada();
  if (dir) {
    jugador.mira = dir.mira;
    jugador.pasos++;
    intentarMover(dir.dx, dir.dy, 0);
  }
  if (teclas.KeyQ) intentarMover(0, 0, 1);
  if (teclas.KeyA) intentarMover(0, 0, -1);
  jugador.sprite = spriteJugador(jugador);
  if (recien('KeyO')) ordenCorrecto = !ordenCorrecto;
  if (recien('KeyB')) verCajas = !verCajas;
}

function pintar() {
  limpiar(ctx);
  pintarSuelo(ctx, 6, 6, BALDOSA, 'amarillo');
  const ordenadas = ordenCorrecto ? ordenarParaPintar(cosas) : ordenIngenuo(cosas);
  pintarCosas(ctx, ordenadas, 'amarillo');
  if (verCajas) for (const c of cosas) cajaAlambre(ctx, c, c === jugador ? '#fff' : '#888');

  info.textContent =
    `orden: ${ordenCorrecto ? 'CORRECTO (topológico por parejas)' : 'INGENUO (sort por x+y+z)'}\n` +
    `jugador x=${jugador.x} y=${jugador.y} z=${jugador.z} · se pinta en el puesto ` +
    `${ordenadas.indexOf(jugador) + 1} de ${ordenadas.length}`;
}

bucle(actualizar, pintar);
