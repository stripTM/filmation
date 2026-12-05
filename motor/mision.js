'use strict';
/* ===========================================================================
   LECCIÓN 5 (parte 2) · mision.js — El estado de la partida y sus reglas
   ===========================================================================

   La misión es TODO lo que debe sobrevivir a un cambio de sala:

        vidas        cuántas quedan
        recogidos    claves de los objetos ya cogidos ("almacen:2")
        visitadas    salas pisadas (para el marcador o un mapa)
        entrada      por dónde se entró a la sala actual: ahí se reaparece
        fin          null | 'victoria' | 'derrota'

   Es un objeto de datos planos, así que guardarlo es un JSON.stringify.

   Objetivo de este juego: recoger todos los cristales y volver a subirse al
   pedestal del vestíbulo.
*/

const CLAVE_GUARDADO = 'filmation-leccion5';

function contarCristales() {
  let total = 0;
  for (const def of Object.values(SALAS)) {
    total += def.cosas.filter(([tipo]) => TIPOS[tipo].recogible).length;
  }
  return total;
}

function nuevaMision() {
  return {
    vidas: 4,
    recogidos: new Set(),
    visitadas: new Set(),
    total: contarCristales(),
    entrada: { sala: SALA_INICIAL, lado: null },
    fin: null,
  };
}

/* Aplica un evento de la sala a la misión. Devuelve qué debe hacer el juego:
   null (seguir), 'reiniciarSala', o { cambiarA, lado }. */
function aplicarEvento(mision, evento) {
  switch (evento.tipo) {
    case 'recogido':
      mision.recogidos.add(evento.clave);
      return null;
    case 'muerte':
      mision.vidas--;
      if (mision.vidas <= 0) mision.fin = 'derrota';
      return 'reiniciarSala';
    case 'meta':
      if (mision.recogidos.size === mision.total) mision.fin = 'victoria';
      return null;
    case 'salida':
      // Se entra en la sala destino por la puerta opuesta a la que se salió.
      mision.entrada = { sala: evento.destino, lado: OPUESTO[evento.lado] };
      return { cambiarA: evento.destino, lado: OPUESTO[evento.lado] };
  }
  return null;
}

/* ------------------------------------------------------- Guardar y cargar */

function guardarMision(mision) {
  try {
    localStorage.setItem(CLAVE_GUARDADO, JSON.stringify({
      ...mision,
      recogidos: [...mision.recogidos],
      visitadas: [...mision.visitadas],
    }));
  } catch (e) { /* sin almacenamiento: se juega sin guardar */ }
}

function cargarMision() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE_GUARDADO));
    if (!datos || datos.fin || !SALAS[datos.entrada.sala]) return null;
    return { ...datos, recogidos: new Set(datos.recogidos), visitadas: new Set(datos.visitadas) };
  } catch (e) {
    return null;
  }
}

function borrarGuardado() {
  try { localStorage.removeItem(CLAVE_GUARDADO); } catch (e) { /* nada */ }
}
