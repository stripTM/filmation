'use strict';
/* ===========================================================================
   LECCIÓN 3 · orden.js — En qué orden se pinta (el corazón de Filmation)
   ===========================================================================

   No hay z-buffer: se pinta de atrás hacia delante (algoritmo del pintor) y
   lo último tapa a lo anterior. Todo el truco está en decidir el orden.

   Cada cosa del mundo es una CAJA alineada con los ejes: {x,y,z, w,d,h}.
   El observador está "delante y arriba": algo está más cerca de él cuanto
   mayores son su x, su y y su z.
*/

// ¿Se cortan dos cajas en el espacio? (la usaremos también para colisiones)
function chocan(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w &&
         a.y < b.y + b.d && b.y < a.y + a.d &&
         a.z < b.z + b.h && b.z < a.z + a.h;
}

/* El orden INGENUO: ordenar por "distancia" x+y+z del origen de la caja.
   Funciona con cubos iguales en una rejilla y falla en cuanto hay piezas
   alargadas o de distinto tamaño. Se deja aquí para comparar. */
function ordenIngenuo(cosas) {
  return [...cosas].sort((a, b) => (a.x + a.y + a.z) - (b.x + b.y + b.z));
}

/* El orden CORRECTO se basa en una pregunta por parejas:
   "¿A debe pintarse antes que B?". Como las cajas no se atraviesan, siempre
   hay un eje que las separa, y ese eje da la respuesta:

     A acaba en x antes de que empiece B  → A está detrás
     A acaba en y antes de que empiece B  → A está detrás
     A acaba en z antes de que empiece B  → A está debajo → se pinta antes */
function estaDetras(a, b) {
  if (a.x + a.w <= b.x) return true;
  if (b.x + b.w <= a.x) return false;
  if (a.y + a.d <= b.y) return true;
  if (b.y + b.d <= a.y) return false;
  if (a.z + a.h <= b.z) return true;
  if (b.z + b.h <= a.z) return false;
  return (a.x + a.y + a.z) < (b.x + b.y + b.z);   // se atraviesan: lo que sea
}

// Rectángulo de pantalla que ocupa una caja (sin el origen: solo para comparar).
function huella(c) {
  return {
    izq: c.x - (c.y + c.d),
    der: c.x + c.w - c.y,
    arriba: (c.x + c.y) / 2 - (c.z + c.h),
    abajo: (c.x + c.w + c.y + c.d) / 2 - c.z,
  };
}

function seSolapanEnPantalla(a, b) {
  return a.izq < b.der && b.izq < a.der && a.arriba < b.abajo && b.arriba < a.abajo;
}

/* "Está detrás de" NO es un orden que sirva para sort(): A<B y B<C no
   garantiza nada entre A y C si no se tapan. Lo correcto es un ORDEN
   TOPOLÓGICO: se anota qué cosas van antes que cada una y se pinta cada cosa
   después de todas las que tiene detrás. */
function ordenarParaPintar(cosas) {
  const n = cosas.length;
  const huellas = cosas.map(huella);
  const antes = cosas.map(() => []);   // antes[i] = índices que se pintan antes que i

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (!seSolapanEnPantalla(huellas[i], huellas[j])) continue;  // da igual el orden
      if (estaDetras(cosas[i], cosas[j])) antes[j].push(i);
      else antes[i].push(j);
    }
  }

  const resultado = [];
  const estado = new Uint8Array(n);    // 0 sin visitar, 1 en curso, 2 pintada
  function visitar(i) {
    if (estado[i]) return;             // ya pintada, o un ciclo: se corta aquí
    estado[i] = 1;
    for (const j of antes[i]) visitar(j);
    estado[i] = 2;
    resultado.push(cosas[i]);
  }
  for (let i = 0; i < n; i++) visitar(i);
  return resultado;
}
