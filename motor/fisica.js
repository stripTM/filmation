'use strict';
/* ===========================================================================
   LECCIÓN 4 · fisica.js — Moverse, chocar, caer, saltar y empujar
   ===========================================================================

   Toda la física trabaja con las mismas cajas que usa el pintado. La regla
   de oro es mover DE UNIDAD EN UNIDAD y por un solo eje cada vez: antes de
   cada paso se pregunta "¿qué habría en el sitio al que voy?". Si no hay
   nada, se da el paso. Nunca hay que "sacar" a nadie de dentro de un muro.

   Una sala es { ancho, fondo, cosas: [...], puertas?: [...] } en unidades.
   Propiedades de una cosa que mira la física:
        solido       bloquea el paso (por defecto sí)
        empujable    se puede empujar
        puedeEmpujar empuja lo empujable al andar
        pesa         le afecta la gravedad
*/

const GRAVEDAD = 0.25;      // unidades/tic²
const CAIDA_MAXIMA = 4;     // velocidad terminal
const IMPULSO_SALTO = 3.5;  // sube 3.5²/(2·0.25) ≈ 22 unidades (en pasos enteros): más de un bloque, menos de dos
const ALTO_PUERTA = 24;

const SUELO = { nombre: 'suelo', solido: true };
const PARED = { nombre: 'pared', solido: true };

// ¿Se sale de la sala? Solo el jugador puede asomar, y solo por una puerta.
function chocaConPared(sala, e, x, y, z) {
  const dentro = x >= 0 && y >= 0 && x + e.w <= sala.ancho && y + e.d <= sala.fondo;
  if (dentro) return false;
  if (!e.esJugador || z + e.h > ALTO_PUERTA) return true;
  for (const p of sala.puertas || []) {
    const cabeEnX = x >= p.desde && x + e.w <= p.hasta;
    const cabeEnY = y >= p.desde && y + e.d <= p.hasta;
    if (p.lado === 'norte' && cabeEnX && y + e.d <= sala.fondo) return false;
    if (p.lado === 'sur' && cabeEnX && y >= 0) return false;
    if (p.lado === 'oeste' && cabeEnY && x + e.w <= sala.ancho) return false;
    if (p.lado === 'este' && cabeEnY && x >= 0) return false;
  }
  return true;
}

// Devuelve lo que impediría a `e` estar en (x,y,z), o null si el sitio está libre.
function obstaculoEn(sala, e, x, y, z) {
  if (z < 0) return SUELO;
  if (chocaConPared(sala, e, x, y, z)) return PARED;
  const sitio = { x, y, z, w: e.w, d: e.d, h: e.h };
  for (const otra of sala.cosas) {
    if (otra !== e && otra.solido && chocan(sitio, otra)) return otra;
  }
  return null;
}

/* Avanza `cuanto` unidades por un eje ('x', 'y' o 'z'), paso a paso.
   Devuelve null si completó el movimiento, o la cosa que lo detuvo. */
function avanzar(sala, e, eje, cuanto) {
  const sentido = Math.sign(cuanto);
  for (let i = 0; i < Math.abs(cuanto); i++) {
    const x = e.x + (eje === 'x' ? sentido : 0);
    const y = e.y + (eje === 'y' ? sentido : 0);
    const z = e.z + (eje === 'z' ? sentido : 0);
    let obstaculo = obstaculoEn(sala, e, x, y, z);
    // Empujar: si lo que estorba se deja mover un paso, el sitio queda libre.
    if (obstaculo && obstaculo.empujable && e.puedeEmpujar && eje !== 'z') {
      if (!avanzar(sala, obstaculo, eje, sentido)) obstaculo = obstaculoEn(sala, e, x, y, z);
    }
    if (obstaculo) return obstaculo;
    e.x = x; e.y = y; e.z = z;
  }
  return null;
}

/* Gravedad. La velocidad vertical tiene decimales, pero la posición no:
   la parte fraccionaria se guarda en restoZ hasta que suma una unidad.
   Deja en e.apoyo aquello sobre lo que está posada la cosa (o null). */
function aplicarGravedad(sala, e) {
  e.apoyo = obstaculoEn(sala, e, e.x, e.y, e.z - 1);
  if (e.apoyo && e.vz <= 0) {
    e.vz = 0;
    e.restoZ = 0;
    return null;
  }
  e.vz = Math.max(e.vz - GRAVEDAD, -CAIDA_MAXIMA);
  e.restoZ += e.vz;
  const dz = Math.trunc(e.restoZ);
  e.restoZ -= dz;
  if (!dz) return null;
  const golpe = avanzar(sala, e, 'z', dz);
  if (golpe) { e.vz = 0; e.restoZ = 0; }
  return golpe;
}

function crearJugador(x, y, z) {
  return {
    esJugador: true, solido: true, puedeEmpujar: true,
    x, y, z, w: 10, d: 10, h: 16,
    vz: 0, restoZ: 0, apoyo: null,
    mira: 'sur', pasos: 0,
    sprite: JUGADOR.sur[0],
  };
}

/* Un tic del jugador: andar, caer y saltar.
   Devuelve la lista de cosas contra las que ha chocado en este tic. */
function controlarJugador(sala, j) {
  const toques = [];
  const dir = direccionPulsada();
  if (dir) {
    j.mira = dir.mira;
    j.pasos++;
    const golpe = dir.dx ? avanzar(sala, j, 'x', dir.dx) : avanzar(sala, j, 'y', dir.dy);
    if (golpe) toques.push(golpe);
  }
  const golpe = aplicarGravedad(sala, j);
  if (golpe) toques.push(golpe);
  if (j.apoyo && recien('Space')) j.vz = IMPULSO_SALTO;
  j.sprite = spriteJugador(j);
  return toques;
}
