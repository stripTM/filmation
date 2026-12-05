'use strict';
/* ===========================================================================
   LECCIÓN 5 (parte 1) · mundo.js — Salas, puertas y el mapa
   ===========================================================================

   El mundo es un conjunto de salas definidas como DATOS. Cada vez que el
   jugador entra en una, la sala se CONSTRUYE de nuevo a partir de su
   definición (por eso en estos juegos las cajas vuelven a su sitio al
   salir y entrar). Lo único que sobrevive es lo que guarde la misión.

   La sala no decide nada del juego: solo simula y cuenta lo que ha pasado
   mediante EVENTOS ({tipo:'recogido'}, {tipo:'muerte'}...). Quien decide qué
   significan es mision.js.
*/

const ALTO_MURO = 32, GROSOR_MURO = 4;
const OPUESTO = { norte: 'sur', sur: 'norte', este: 'oeste', oeste: 'este' };

/* Catálogo: qué es cada tipo de cosa. */
const TIPOS = {
  bloque: { w: 16, d: 16, h: 16, sprite: BLOQUE },
  caja: { w: 16, d: 16, h: 16, sprite: CAJA, empujable: true, pesa: true },
  pinchos: { w: 16, d: 16, h: 4, sprite: PINCHOS, mortal: true, color: 'rojo' },
  pedestal: { w: 16, d: 16, h: 8, sprite: PEDESTAL, meta: true, color: 'blanco' },
  cristal: { w: 8, d: 8, h: 8, sprite: CRISTAL, solido: false, recogible: true, color: 'blanco' },
  guardian: { w: 12, d: 12, h: 12, sprite: GUARDIAN, mortal: true, color: 'rojo', actualizar: patrullar },
};

/* El mapa. Medidas en celdas; cada cosa es [tipo, celdaX, celdaY, z].
   La puerta de cada lado se abre en la celda central de esa pared.

                 almacen
                    |
                 inicio —— puente —— cima
*/
const SALAS = {
  inicio: {
    nombre: 'El vestíbulo', color: 'cian', ancho: 6, fondo: 6,
    puertas: { norte: 'almacen', este: 'puente' },
    cosas: [['pedestal', 1, 1, 0], ['bloque', 5, 0, 0], ['bloque', 0, 5, 0]],
  },
  almacen: {
    nombre: 'El almacén', color: 'amarillo', ancho: 6, fondo: 6,
    puertas: { sur: 'inicio' },
    cosas: [
      ['bloque', 1, 1, 0], ['bloque', 1, 1, 16], ['cristal', 1, 1, 32],
      ['caja', 4, 3, 0], ['bloque', 5, 0, 0],
    ],
  },
  puente: {
    nombre: 'El foso', color: 'magenta', ancho: 8, fondo: 4,
    puertas: { oeste: 'inicio', este: 'cima' },
    cosas: [
      ...[2, 3, 4, 5].flatMap((cx) => [0, 1, 2, 3].map((cy) => ['pinchos', cx, cy, 0]))
        .filter(([, cx, cy]) => !(cy === 2 && (cx === 2 || cx === 4))),
      ['bloque', 2, 2, 0], ['bloque', 4, 2, 0], ['cristal', 4, 2, 16],
    ],
  },
  cima: {
    nombre: 'La guardia', color: 'verde', ancho: 5, fondo: 5,
    puertas: { oeste: 'puente' },
    cosas: [['guardian', 2, 0, 0], ['cristal', 4, 2, 0], ['bloque', 4, 0, 0], ['bloque', 4, 4, 0]],
  },
};
const SALA_INICIAL = 'inicio';

// Comportamiento del guardián: va y viene por el eje y; si pilla al jugador, lo mata.
function patrullar(sala, e) {
  e.tic = (e.tic || 0) + 1;
  if (e.tic % 2) return;                 // a media velocidad
  e.sentido = e.sentido || 1;
  const golpe = avanzar(sala, e, 'y', e.sentido);
  if (!golpe) return;
  if (golpe.esJugador) sala.eventos.push({ tipo: 'muerte' });
  else e.sentido = -e.sentido;
}

function crearCosa(tipo, x, y, z, extra) {
  return { solido: true, vz: 0, restoZ: 0, ...TIPOS[tipo], tipo, x, y, z, ...extra };
}

/* Construye una sala jugable a partir de su definición.
   `recogidos` es el conjunto de claves de objetos que ya no deben aparecer. */
function construirSala(id, recogidos) {
  const def = SALAS[id];
  const sala = {
    id, def, color: def.color,
    ancho: def.ancho * CELDA, fondo: def.fondo * CELDA,
    cosas: [], decorado: [], puertas: [], eventos: [],
  };

  def.cosas.forEach(([tipo, cx, cy, z], i) => {
    const clave = `${id}:${i}`;          // identidad estable de cada objeto del mapa
    if (recogidos.has(clave)) return;
    const t = TIPOS[tipo];
    const centrado = (lado) => Math.floor((CELDA - lado) / 2);
    sala.cosas.push(crearCosa(tipo, cx * CELDA + centrado(t.w), cy * CELDA + centrado(t.d), z, { clave }));
  });

  for (const lado of Object.keys(def.puertas)) {
    const celdas = lado === 'norte' || lado === 'sur' ? def.ancho : def.fondo;
    const desde = Math.floor(celdas / 2) * CELDA;
    sala.puertas.push({ lado, desde, hasta: desde + CELDA, destino: def.puertas[lado] });
  }

  levantarDecorado(sala);
  return sala;
}

// Muros del fondo (con hueco y dintel en las puertas) y postes en las puertas delanteras.
function levantarDecorado(sala) {
  const pieza = (sprite, x, y, z, w, d, h) => sala.decorado.push({ sprite, x, y, z, w, d, h });
  const puerta = (lado) => sala.puertas.find((p) => p.lado === lado);
  const g = GROSOR_MURO;

  for (let i = 0; i < sala.def.ancho; i++) {
    const p = puerta('norte');
    if (p && p.desde === i * CELDA) pieza(DINTEL_NORTE, i * CELDA, -g, ALTO_PUERTA, CELDA, g, 8);
    else pieza(MURO_NORTE, i * CELDA, -g, 0, CELDA, g, ALTO_MURO);
  }
  for (let i = 0; i < sala.def.fondo; i++) {
    const p = puerta('oeste');
    if (p && p.desde === i * CELDA) pieza(DINTEL_OESTE, -g, i * CELDA, ALTO_PUERTA, g, CELDA, 8);
    else pieza(MURO_OESTE, -g, i * CELDA, 0, g, CELDA, ALTO_MURO);
  }
  const sur = puerta('sur'), este = puerta('este');
  if (sur) {
    pieza(POSTE, sur.desde - g, sala.fondo, 0, g, g, ALTO_PUERTA);
    pieza(POSTE, sur.hasta, sala.fondo, 0, g, g, ALTO_PUERTA);
  }
  if (este) {
    pieza(POSTE, sala.ancho, este.desde - g, 0, g, g, ALTO_PUERTA);
    pieza(POSTE, sala.ancho, este.hasta, 0, g, g, ALTO_PUERTA);
  }
}

// Coloca al jugador recién llegado por la puerta de `lado` (o en el centro si no hay lado).
function colocarJugador(sala, j, lado) {
  j.vz = 0; j.restoZ = 0; j.z = 0;
  const p = sala.puertas.find((q) => q.lado === lado);
  if (!p) {
    j.x = Math.floor((sala.ancho - j.w) / 2);
    j.y = Math.floor((sala.fondo - j.d) / 2);
    return;
  }
  const centro = p.desde + Math.floor((CELDA - j.w) / 2);
  if (lado === 'norte') { j.x = centro; j.y = 0; }
  if (lado === 'sur') { j.x = centro; j.y = sala.fondo - j.d; }
  if (lado === 'oeste') { j.x = 0; j.y = centro; }
  if (lado === 'este') { j.x = sala.ancho - j.w; j.y = centro; }
  j.mira = OPUESTO[lado];
  j.sprite = spriteJugador(j);
}

// ¿Ha cruzado el jugador del todo alguna puerta?
function ladoDeSalida(sala, j) {
  if (j.y + j.d <= 0) return 'norte';
  if (j.y >= sala.fondo) return 'sur';
  if (j.x + j.w <= 0) return 'oeste';
  if (j.x >= sala.ancho) return 'este';
  return null;
}

/* Un tic de la sala. Devuelve los eventos ocurridos. */
function actualizarSala(sala, j) {
  sala.eventos = [];
  const toques = controlarJugador(sala, j);

  for (const cosa of sala.cosas) {
    if (cosa === j) continue;
    if (cosa.pesa) aplicarGravedad(sala, cosa);
    if (cosa.actualizar) cosa.actualizar(sala, cosa);
  }

  if (toques.some((t) => t.mortal) || (j.apoyo && j.apoyo.mortal)) sala.eventos.push({ tipo: 'muerte' });
  if (j.apoyo && j.apoyo.meta) sala.eventos.push({ tipo: 'meta' });

  for (const cosa of sala.cosas) {
    if (cosa.recogible && chocan(j, cosa)) {
      sala.cosas.splice(sala.cosas.indexOf(cosa), 1);
      sala.eventos.push({ tipo: 'recogido', clave: cosa.clave });
      break;
    }
  }

  const lado = ladoDeSalida(sala, j);
  if (lado) {
    const p = sala.puertas.find((q) => q.lado === lado);
    sala.eventos.push({ tipo: 'salida', lado, destino: p.destino });
  }
  return sala.eventos;
}

function pintarSala(ctx, sala) {
  limpiar(ctx);
  pintarSuelo(ctx, sala.def.ancho, sala.def.fondo, BALDOSA, sala.color);
  pintarCosas(ctx, ordenarParaPintar([...sala.decorado, ...sala.cosas]), sala.color);
}
