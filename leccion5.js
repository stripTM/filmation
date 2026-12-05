'use strict';
// Lección 5: el juego completo. Este archivo solo une las piezas:
// mundo.js simula la sala y emite eventos; mision.js decide qué significan.

const ctx = crearPantalla('pantalla');
const marcador = document.getElementById('info');

let mision, sala, jugador;

function entrar(idSala, lado) {
  sala = construirSala(idSala, mision.recogidos);
  centrarSala(sala.ancho, sala.fondo);
  jugador = crearJugador(0, 0, 0);
  colocarJugador(sala, jugador, lado);
  sala.cosas.push(jugador);
  mision.visitadas.add(idSala);
  guardarMision(mision);
}

function empezar(nueva) {
  mision = nueva;
  entrar(mision.entrada.sala, mision.entrada.lado);
}

function actualizar() {
  if (recien('KeyR') || (mision.fin && recien('Enter'))) {
    borrarGuardado();
    empezar(nuevaMision());
    return;
  }
  if (mision.fin) return;

  for (const evento of actualizarSala(sala, jugador)) {
    const accion = aplicarEvento(mision, evento);
    if (accion === 'reiniciarSala') { entrar(mision.entrada.sala, mision.entrada.lado); break; }
    if (accion) { entrar(accion.cambiarA, accion.lado); break; }
  }
  if (mision.fin) borrarGuardado();
}

function pintar() {
  pintarSala(ctx, sala);
  const total = Object.keys(SALAS).length;
  let texto =
    `${sala.def.nombre}   ·   cristales ${mision.recogidos.size}/${mision.total}   ·   ` +
    `vidas ${'♥'.repeat(Math.max(mision.vidas, 0))}   ·   salas ${mision.visitadas.size}/${total}\n`;
  if (mision.fin === 'victoria') texto += '¡MISIÓN CUMPLIDA! Pulsa Enter para volver a empezar.';
  else if (mision.fin === 'derrota') texto += 'FIN DE LA PARTIDA. Pulsa Enter para volver a empezar.';
  else if (mision.recogidos.size === mision.total) texto += 'Los tienes todos: vuelve al vestíbulo y súbete al pedestal.';
  else texto += 'Recoge los cristales y vuelve al pedestal del vestíbulo.';
  if (marcador.textContent !== texto) marcador.textContent = texto;
}

empezar(cargarMision() || nuevaMision());
bucle(actualizar, pintar);
