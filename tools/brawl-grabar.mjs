/* Brawl: graba una secuencia del juego real fotograma a fotograma, sin mirar la pantalla.
   Abre app/dist-brawl/brawl.html en un Chrome sin ventana, para el bucle del juego, avanza la
   simulación tick a tick con un guion de botones y captura cada fotograma. Después llama a
   tools/brawl-hojas.py, que arma un GIF (para verlo) y hojas de fotogramas (para revisarlo).

   Uso:  node tools/brawl-grabar.mjs <guion> [carpeta de salida] [pasos]
   Guiones: golpes (Torvrena hace todo su repertorio contra un maniquí), andar (caminar y correr
   en los dos sentidos), ia (CPU contra CPU). «pasos» filtra por nombre: "fuerte,arpón". */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const guionId = process.argv[2] || "golpes";
const SALIDA = path.resolve(process.argv[3] || path.join(os.tmpdir(), "brawl-grabacion", guionId));
const FILTRO = process.argv[4] ? process.argv[4].split(",").map((x) => x.trim()) : null;

/* ---------- Botones (sim/tipos.ts) ---------- */
const B = { IZQ: 1, DER: 2, ARR: 4, ABA: 8, LIG: 16, MED: 32, FUE: 64, ESP: 128, AGA: 256, BLO: 512, SAL: 1024, BUR: 4096 };

/* Un paso: botones mantenidos durante «mantener» ticks y luego «esperar» ticks sueltos.
   «antes» corre en la página antes del paso (colocar luchadores, dar medidor...). */
const paso = (nombre, botones, mantener = 1, esperar = 50, antes = "", rival = 0) => ({ nombre, botones, mantener, esperar, antes, rival });
const COLOCAR = (x1 = 250, x2 = 320) => `colocar(0, ${x1}, 1); colocar(1, ${x2}, -1);`;

const GUIONES = {
  golpes: {
    luchadores: [0, 1],            // Torvrena contra el maniquí ligero
    fuentes: ["maniqui", "maniqui"],
    pasos: [
      paso("quieta", 0, 1, 40, COLOCAR()),
      paso("esperar", 0, 1, 840, COLOCAR()),
      paso("caminar", B.DER, 40, 10, COLOCAR(180, 360)),
      paso("correr", B.DER, 1, 3, COLOCAR(140, 400)),
      paso("correr", 0, 2, 0), paso("correr", B.DER, 40, 20),
      paso("correr con Q", B.DER | (1 << 11), 40, 20, COLOCAR(140, 400)),
      paso("ligero", B.LIG, 1, 35, COLOCAR()),
      paso("medio", B.MED, 1, 45, COLOCAR()),
      paso("fuerte", B.FUE, 1, 60, COLOCAR()),
      paso("ligero abajo", B.ABA | B.LIG, 1, 35, COLOCAR()),
      paso("medio abajo", B.ABA | B.MED, 1, 45, COLOCAR()),
      paso("fuerte abajo", B.ABA | B.FUE, 1, 60, COLOCAR()),
      paso("antiaéreo", B.ARR | B.FUE, 1, 60, COLOCAR()),
      paso("salto", B.SAL, 6, 50, COLOCAR()),
      ...[["neutro", 0], ["adelante", B.DER], ["atrás", B.IZQ], ["arriba", B.ARR], ["abajo", B.ABA]].flatMap(([d, bt]) =>
        [["ligero", B.LIG], ["medio", B.MED], ["fuerte", B.FUE]].flatMap(([f, bf]) =>
          [paso(`aire ${d} ${f}`, B.SAL, 14, 2, COLOCAR(320, 420)), paso("", bt | bf, 1, 60)])),
      paso("esp neutro aire", B.SAL, 14, 2, COLOCAR(320, 440)), paso("", B.ESP, 1, 50),
      paso("esp lado aire", B.SAL, 14, 2, COLOCAR(320, 420)), paso("", B.DER | B.ESP, 1, 50),
      paso("esp abajo aire", B.SAL, 14, 2, COLOCAR(320, 420)), paso("", B.ABA | B.ESP, 1, 70),
      paso("pega medio", B.MED, 1, 40, COLOCAR(290, 322)),
      paso("pega fuerte", B.FUE, 1, 60, COLOCAR(290, 325) + "e.p.luchadores[1].porcentaje = 90;"),
      // el fuerte en combate: repetido sin pausa (el segundo entra en cuanto se puede) y cargado manteniendo el botón
      paso("fuerte repetido", B.FUE, 1, 54, COLOCAR(290, 325)), paso("", B.FUE, 4, 70),
      paso("fuerte cargado", B.FUE, 40, 60, COLOCAR(290, 325) + "e.p.luchadores[1].porcentaje = 60;"),
      paso("contra guardia", B.MED, 1, 40, COLOCAR(290, 322), B.BLO),
      paso("trampa atrapa", B.ABA | B.ESP, 1, 80, COLOCAR(298, 320)),
      paso("arpón engancha", B.ESP, 1, 50, COLOCAR(240, 330)),
      paso("recibir", 0, 1, 50, COLOCAR(300, 322), B.MED),
      paso("salir despedida", 0, 1, 70, COLOCAR(300, 322) + "e.p.luchadores[0].porcentaje = 140;", B.FUE),
      paso("guardia", B.BLO, 40, 15, COLOCAR()),
      paso("agarre", B.AGA, 1, 20, COLOCAR(285, 320)), paso("lanzar adelante", B.DER, 1, 70),
      paso("agarre", B.AGA, 1, 20, COLOCAR(285, 320)), paso("lanzar abajo", B.ABA, 1, 70),
      paso("agarre + ligero", B.AGA, 1, 20, COLOCAR(285, 320)), paso("", B.LIG, 1, 50),
      paso("agarre + medio", B.AGA, 1, 20, COLOCAR(285, 320)), paso("", B.MED, 1, 60),
      paso("agarre + fuerte", B.AGA, 1, 20, COLOCAR(285, 320)), paso("", B.FUE, 1, 70),
      paso("agarre + especial", B.AGA, 1, 20, COLOCAR(285, 320)), paso("", B.ESP, 1, 70),
      paso("agarre + bloqueo", B.AGA, 1, 20, COLOCAR(285, 320)), paso("", B.BLO, 1, 40),
      paso("agarre + agarre", B.AGA, 1, 20, COLOCAR(285, 320)), paso("", B.AGA, 1, 30),
      paso("arpón", B.ESP, 1, 40, COLOCAR(220, 330)), paso("tirar de la cadena", B.ESP, 1, 60),
      paso("estudiar", B.DER | B.ESP, 1, 60, COLOCAR()),
      paso("trampa", B.ABA | B.ESP, 1, 60, COLOCAR(200, 330)),
      paso("escalada", B.ARR | B.ESP, 1, 80, COLOCAR(250, 420)),
      paso("escalada al borde", B.ARR | B.ESP, 1, 80, COLOCAR(140, 420)),
      paso("definitiva", B.ESP | B.FUE | B.MED, 1, 120, COLOCAR(220, 330) + "medidor(0, 300);"),
    ],
  },
  andar: {
    luchadores: [0, 1],
    fuentes: ["maniqui", "maniqui"],
    pasos: [
      paso("caminar adelante", B.DER, 100, 20, COLOCAR(150, 520)),
      paso("caminar atrás", B.IZQ, 100, 20, COLOCAR(450, 560)),
      paso("correr", B.DER, 1, 3, COLOCAR(140, 560)), paso("", 0, 2, 0), paso("", B.DER, 70, 30),
    ],
  },
  // reacciones y estados de Torvrena: cubrirse, encajar, guardia rota, esquiva, rodar, recibir, salir despedida,
  // tumbada, levantarse (y su ataque), agarrada y atrapada. El rival (maniquí) pega cuando toca.
  reacciones: {
    luchadores: [0, 1],
    fuentes: ["maniqui", "maniqui"],
    pasos: [
      paso("cubrirse y encajar", B.BLO, 40, 10, COLOCAR(300, 322), B.MED),
      paso("guardia rota", B.BLO, 1, 90, COLOCAR(300, 322) + "e.p.luchadores[0].aguante = 0;", B.MED),
      paso("esquiva", B.BLO | B.ABA, 1, 30, COLOCAR(250, 400)),
      paso("rodar adelante", B.BLO, 3, 0, COLOCAR(250, 450)), paso("", B.BLO | B.DER, 1, 30),
      paso("rodar atrás", B.BLO, 3, 0, COLOCAR(250, 450)), paso("", B.BLO | B.IZQ, 1, 30),
      paso("recibir", 0, 1, 50, COLOCAR(300, 322), B.MED),
      paso("salir despedida", 0, 1, 90, COLOCAR(300, 322) + "e.p.luchadores[0].porcentaje = 140;", B.FUE),
      paso("tumbada y levantarse", 0, 1, 34, COLOCAR(250, 500) + "{ const l = e.p.luchadores[0]; l.estado = 'tumbado'; l.t = 0; }"), paso("", B.SAL, 1, 40),
      paso("tumbada y rueda", 0, 1, 34, COLOCAR(250, 500) + "{ const l = e.p.luchadores[0]; l.estado = 'tumbado'; l.t = 0; }"), paso("", B.DER, 1, 40),
      paso("ataque al levantarse", 0, 1, 34, COLOCAR(250, 500) + "{ const l = e.p.luchadores[0]; l.estado = 'tumbado'; l.t = 0; }"), paso("", B.MED, 1, 50),
      paso("agarrada", 0, 1, 70, "colocar(0, 300, -1); colocar(1, 272, 1);", B.AGA),
      paso("atrapada", B.DER, 12, 60, COLOCAR(230, 500) + "e.p.colocarTrampa(e.p.luchadores[1], 262 * 100, 0);"),
      paso("parada en seco", B.MED, 1, 5, COLOCAR(250, 282)), paso("", 0, 1, 50, "", B.BLO),
      paso("indefensa", B.ARR | B.ESP, 1, 90, COLOCAR(250, 500) + "{ const l = e.p.luchadores[0]; l.y = 160 * 100; l.vy = -200; l.suelo = -1; l.estado = 'aire'; l.t = 20; l.saltosUsados = 1; }"),
      paso("recuperación técnica", B.BLO, 40, 20, COLOCAR(250, 500) + "{ const l = e.p.luchadores[0]; l.y = 205 * 100; l.vy = 500; l.suelo = -1; l.estado = 'aturdido'; l.aturdido = 40; l.volteo = true; l.t = 0; }"),
    ],
  },
  // especiales, agarres y Cacería de Torvrena, desde el reposo y de vuelta a él
  especiales: {
    luchadores: [0, 1],
    fuentes: ["maniqui", "maniqui"],
    pasos: [
      paso("arpón", B.ESP, 1, 40, COLOCAR(220, 330)), paso("tirar de la cadena", B.ESP, 1, 50),
      paso("estudiar", B.DER | B.ESP, 1, 50, COLOCAR(250, 400)),
      paso("trampa", B.ABA | B.ESP, 1, 50, COLOCAR(200, 400)),
      paso("escalada", B.ARR | B.ESP, 1, 70, COLOCAR(250, 420)),
      paso("esp neutro aire", B.ESP, 1, 50, COLOCAR(250, 480) + "{ const l = e.p.luchadores[0]; l.y = 160 * 100; l.vy = -900; l.suelo = -1; l.estado = 'aire'; l.t = 20; }"),
      paso("esp lado aire", B.DER | B.ESP, 1, 50, COLOCAR(250, 480) + "{ const l = e.p.luchadores[0]; l.y = 160 * 100; l.vy = -900; l.suelo = -1; l.estado = 'aire'; l.t = 20; }"),
      paso("esp abajo aire", B.ABA | B.ESP, 1, 50, COLOCAR(250, 480) + "{ const l = e.p.luchadores[0]; l.y = 160 * 100; l.vy = -900; l.suelo = -1; l.estado = 'aire'; l.t = 20; }"),
      paso("agarre que falla", B.AGA, 1, 40, COLOCAR(250, 400)),
      paso("agarre", B.AGA, 1, 20, COLOCAR(285, 320)), paso("lanzar adelante", B.DER, 1, 50),
      paso("agarre", B.AGA, 1, 20, COLOCAR(285, 320)), paso("lanzar atrás", B.IZQ, 1, 50),
      paso("agarre", B.AGA, 1, 20, COLOCAR(285, 320)), paso("lanzar arriba", B.ARR, 1, 50),
      paso("agarre", B.AGA, 1, 20, COLOCAR(285, 320)), paso("lanzar abajo", B.ABA, 1, 50),
      paso("agarre + ligero", B.AGA, 1, 20, COLOCAR(285, 320)), paso("", B.LIG, 1, 30),
      paso("agarre + medio", B.AGA, 1, 20, COLOCAR(285, 320)), paso("", B.MED, 1, 40),
      paso("agarre + fuerte", B.AGA, 1, 20, COLOCAR(285, 320)), paso("", B.FUE, 1, 50),
      paso("agarre + especial", B.AGA, 1, 20, COLOCAR(285, 320)), paso("", B.ESP, 1, 50),
      paso("definitiva", B.ESP | B.FUE | B.MED, 1, 110, COLOCAR(220, 330) + "medidor(0, 300);"),
    ],
  },
  // aéreos de Torvrena: cada uno desde el salto y de vuelta a la caída y el aterrizaje
  aereos: {
    luchadores: [0, 1],
    fuentes: ["maniqui", "maniqui"],
    pasos: [["neutro", 0], ["adelante", B.DER], ["atrás", B.IZQ], ["arriba", B.ARR], ["abajo", B.ABA]].flatMap(([d, bt]) =>
      [["ligero", B.LIG], ["medio", B.MED], ["fuerte", B.FUE]].flatMap(([f, bf]) =>
        // ya en el aire, alta y subiendo, para que se vea el golpe entero antes de aterrizar
        [paso(`aire ${d} ${f}`, bt | bf, 1, 70, COLOCAR(250, 480) + "{ const l = e.p.luchadores[0]; l.y = 160 * 100; l.vy = -900; l.suelo = -1; l.estado = 'aire'; l.t = 20; }")])),
  },
  // golpes de suelo de Torvrena, cada uno desde el reposo y de vuelta a él (y el de carrera desde la carrera)
  suelo: {
    luchadores: [0, 1],
    fuentes: ["maniqui", "maniqui"],
    pasos: [
      paso("ligero", B.LIG, 1, 30, COLOCAR(250, 300)),
      paso("medio", B.MED, 1, 40, COLOCAR(250, 300)),
      paso("ligero abajo", B.ABA | B.LIG, 1, 30, COLOCAR(250, 300)),
      paso("medio abajo", B.ABA | B.MED, 1, 40, COLOCAR(250, 300)),
      paso("fuerte abajo", B.ABA | B.FUE, 1, 60, COLOCAR(250, 300)),
      paso("antiaéreo", B.ARR | B.FUE, 1, 60, COLOCAR(250, 300)),
      paso("carrera", B.DER | (1 << 11), 30, 0, COLOCAR(150, 500)), paso("", B.DER | (1 << 11) | B.MED, 1, 50),
    ],
  },
  // aire de Torvrena con sus vecinos: agacharse, saltar (subir, cumbre, caer, aterrizar), doble salto, esquiva aérea y
  // la caída indefensa tras la escalada
  aire: {
    luchadores: [0, 1],
    fuentes: ["maniqui", "maniqui"],
    pasos: [
      paso("agacharse", B.ABA, 30, 12, COLOCAR(250, 480)),
      paso("salto", B.SAL, 14, 60, COLOCAR(250, 480)),
      paso("doble salto", B.SAL, 10, 10, COLOCAR(250, 480)), paso("", B.SAL, 1, 60),
      paso("esquiva aérea", B.SAL, 10, 6, COLOCAR(250, 480)), paso("", B.BLO, 1, 50),
      paso("escalada e indefensa", B.ARR | B.ESP, 1, 100, COLOCAR(250, 480)),
    ],
  },
  // lo nuevo del 8-dic-2026: golpes hacia arriba, batazo, bordes, salto en pared, escalada, carga y golpes al correr
  nuevos: {
    luchadores: [0, 1],
    fuentes: ["maniqui", "maniqui"],
    pasos: [
      paso("ligero arriba", B.ARR | B.LIG, 1, 30, COLOCAR(250, 480)),
      paso("medio arriba", B.ARR | B.MED, 1, 40, COLOCAR(250, 480)),
      paso("batazo", B.ARR | B.FUE, 1, 55, COLOCAR(250, 282)),
      paso("fuerte cargado", B.FUE, 50, 55, COLOCAR(250, 480)),
      paso("colgarse y subir", 0, 1, 20, COLOCAR(250, 480) + "{ const l = e.p.luchadores[0]; l.x = 112 * 100; l.y = 300 * 100; l.vx = 0; l.vy = 100; l.ix = l.iy = 0; l.suelo = -1; l.estado = 'aire'; l.t = 20; }"), paso("", B.ARR, 30, 20),
      paso("colgarse y saltar", 0, 1, 20, COLOCAR(250, 480) + "{ const l = e.p.luchadores[0]; l.x = 112 * 100; l.y = 300 * 100; l.vx = 0; l.vy = 100; l.ix = l.iy = 0; l.suelo = -1; l.estado = 'aire'; l.t = 20; }"), paso("", B.SAL, 1, 45),
      paso("salto en pared", 0, 1, 2, COLOCAR(250, 480) + "{ const l = e.p.luchadores[0]; l.x = 114 * 100; l.y = 330 * 100; l.vx = 0; l.vy = 100; l.ix = l.iy = 0; l.suelo = -1; l.estado = 'aire'; l.t = 20; }"), paso("", B.SAL | B.DER, 1, 40),
      paso("escalada en el aire", B.ARR | B.ESP, 1, 70, COLOCAR(250, 480) + "{ const l = e.p.luchadores[0]; l.x = 60 * 100; l.y = 140 * 100; l.vx = 0; l.vy = 0; l.ix = l.iy = 0; l.suelo = -1; l.estado = 'aire'; l.t = 20; }"),
      paso("correr y ligero", B.DER | (1 << 11), 24, 0, COLOCAR(150, 480)), paso("", B.DER | (1 << 11) | B.LIG, 1, 40),
      paso("correr y medio", B.DER | (1 << 11), 24, 0, COLOCAR(150, 480)), paso("", B.DER | (1 << 11) | B.MED, 1, 40),
      paso("correr y fuerte", B.DER | (1 << 11), 24, 0, COLOCAR(150, 480)), paso("", B.DER | (1 << 11) | B.FUE, 1, 60),
      // burla (botón propio) y un especial con movimiento de palanca, ↓↘→ + Ligero (9-dic-2026)
      paso("burla", 1 << 12, 1, 70, COLOCAR(250, 480)),
      paso("arpón con ↓↘→ + Ligero", B.ABA, 1, 0, COLOCAR(250, 480)), paso("", B.ABA | B.DER, 1, 0), paso("", B.DER, 1, 0), paso("", B.DER | B.LIG, 1, 40),
    ],
  },
  // los golpes de Torvrena con las cajas de golpe a la vista, para ver que el arma cae sobre su caja al golpear
  cajas: {
    luchadores: [0, 1],
    fuentes: ["maniqui", "maniqui"],
    menu: { cajas: true },
    pasos: [
      ...[["ligero", B.LIG], ["medio", B.MED], ["fuerte", B.FUE], ["ligero abajo", B.ABA | B.LIG], ["medio abajo", B.ABA | B.MED], ["fuerte abajo", B.ABA | B.FUE], ["antiaéreo", B.ARR | B.FUE]]
        .map(([n, b]) => paso(n, b, 1, 50, COLOCAR(250, 480))),
      ...[["neutro", 0], ["adelante", B.DER], ["atrás", B.IZQ], ["arriba", B.ARR], ["abajo", B.ABA]].flatMap(([d, bt]) =>
        [["ligero", B.LIG], ["medio", B.MED], ["fuerte", B.FUE]].map(([f, bf]) =>
          paso(`aire ${d} ${f}`, bt | bf, 1, 45, COLOCAR(250, 480) + "{ const l = e.p.luchadores[0]; l.y = 160 * 100; l.vy = -900; l.suelo = -1; l.estado = 'aire'; l.t = 20; }"))),
    ],
  },
  // entrada (cuenta atrás), victoria y derrota de Torvrena
  momentos: {
    luchadores: [0, 1],
    fuentes: ["maniqui", "maniqui"],
    pasos: [
      paso("entrada", 0, 1, 150, COLOCAR(250, 400) + "window.__fin = -1; window.__cuenta = 150;"),
      paso("victoria", 0, 1, 90, COLOCAR(250, 400) + "window.__cuenta = 0; window.__fin = 0; e.p.fin = { ganadores: [0] };"),
      paso("derrota", 0, 1, 60, COLOCAR(250, 400) + "window.__cuenta = 0; window.__fin = 0; e.p.fin = { ganadores: [1] };"),
    ],
  },
  // desplazamiento de Torvrena con sus vecinos: reposo, andar, parar, correr, frenar, girar y volver a correr
  desplazamiento: {
    luchadores: [0, 1],
    fuentes: ["maniqui", "maniqui"],
    pasos: [
      paso("reposo y andar", 0, 1, 20, COLOCAR(150, 600)), paso("", B.DER, 70, 30),
      paso("correr y frenar", B.DER | (1 << 11), 70, 40, COLOCAR(150, 600)),
      paso("girar", B.DER | (1 << 11), 50, 0, COLOCAR(150, 600)), paso("", B.IZQ | (1 << 11), 40, 40),
    ],
  },
  // reposo de Torvrena: solo y conectado con sus vecinos (el fuerte que falla y el arpón de caza terminan en él)
  reposo: {
    luchadores: [0, 1],
    fuentes: ["maniqui", "maniqui"],
    menu: { fuerteTorvrena: 5 },
    pasos: [
      paso("reposo", 0, 1, 420, COLOCAR(250, 480)),
      paso("fuerte y reposo", B.FUE, 1, 110, COLOCAR(250, 480)),
      paso("caza y reposo", B.FUE, 1, 22, COLOCAR(250, 280)), paso("", B.ESP, 6, 80),
    ],
  },
  // salidas de prueba del fuerte de Torvrena (datos/personajes/torvrena-pruebas.ts): el arpón de caza al acertar
  caza: {
    luchadores: [0, 1],
    fuentes: ["maniqui", "maniqui"],
    menu: { fuerteTorvrena: 5 },   // «Arpón de caza · castigo completo»
    pasos: [0, 40, 80].flatMap((pc) => [
      paso(`caza ${pc} %`, B.FUE, 1, 22, COLOCAR(250, 280) + `e.p.luchadores[1].porcentaje = ${pc};`),
      paso("", B.ESP, 6, 50),
    ]),
  },
  ia: {
    luchadores: [0, 2],            // Torvrena contra el maniquí pesado, las dos en nivel 3
    fuentes: ["ia3", "ia3"],
    ticks: 900,
  },
};
/* ---------- Cassius (9-dic-2026): los guiones de siempre con él (índice 3 en PERSONAJES) y uno con todo su kit ---------- */
const AIRE_ALTO = "{ const l = e.p.luchadores[0]; l.y = 160 * 100; l.vy = -900; l.suelo = -1; l.estado = 'aire'; l.t = 20; }";
const POSTURA = "{ const l = e.p.luchadores[0]; l.recursos.postura = 1; l.recursos.mira = 40; }";
/* un movimiento de palanca: una dirección por tick y el golpe en la última */
const mov = (nombre, dirs, esperar, antes = "") => dirs.map((d, i) => paso(i ? "" : nombre, d, 1, i === dirs.length - 1 ? esperar : 0, i ? "" : antes));
for (const id of ["suelo", "aire", "aereos", "reacciones", "desplazamiento", "momentos"]) {
  GUIONES[`cassius-${id}`] = { ...GUIONES[id], luchadores: [3, 1] };
}
GUIONES["cassius-reposo"] = { luchadores: [3, 1], fuentes: ["maniqui", "maniqui"], pasos: [
  paso("reposo", 0, 1, 440, COLOCAR(250, 480)),
  // los niveles de coraje (sim/kits.ts): medio, bajo y agotado; y con el rival encima
  paso("coraje medio", 0, 1, 160, COLOCAR(250, 480) + "e.p.luchadores[0].recursos.coraje = 450;"),
  paso("coraje bajo", 0, 1, 90, COLOCAR(250, 480) + "e.p.luchadores[0].recursos.coraje = 150;"),
  paso("coraje agotado", 0, 1, 90, COLOCAR(250, 480) + "e.p.luchadores[0].recursos.coraje = 10; e.p.luchadores[0].recursos.panico = 1;"),
  paso("rival encima", 0, 1, 90, COLOCAR(250, 290)),
  paso("postura con coraje bajo", 0, 1, 60, COLOCAR(200, 420) + POSTURA + "e.p.luchadores[0].recursos.coraje = 200;"),
] };
// la caída rápida y los aéreos conectando (con el maniquí delante, detrás, encima y debajo)
GUIONES["cassius-aereos-contacto"] = {
  luchadores: [3, 1], fuentes: ["maniqui", "maniqui"],
  pasos: [
    paso("caída rápida", B.SAL, 14, 12, COLOCAR(250, 480)), paso("", B.ABA, 30, 30),
    // colocaciones halladas con la simulación (23-dic-2026): con Cassius 25 px sobre el suelo y subiendo despacio, a
    // esta distancia conectan los quince; antes empezaba 50 px por encima y solo daban los de arriba y abajo
    ...[["neutro", 0, 274], ["adelante", B.DER, 274], ["atrás", B.IZQ, 230], ["arriba", B.ARR, 260], ["abajo", B.ABA, 260]].flatMap(([d, bt, xr]) =>
      [["ligero", B.LIG], ["medio", B.MED], ["fuerte", B.FUE]].map(([f, bf]) =>
        paso(`aire ${d} ${f} conecta`, bt | bf, 1, 60, COLOCAR(250, xr) + "{ const l = e.p.luchadores[0]; l.y = 225 * 100; l.vy = -300; l.suelo = -1; l.estado = 'aire'; l.t = 20; }" + (d === "arriba" ? "{ const r = e.p.luchadores[1]; r.y = 175 * 100; r.suelo = -1; r.estado = 'aire'; r.vy = -400; }" : "")))),
  ],
};
GUIONES["cassius-golpes"] = {
  luchadores: [3, 1], fuentes: ["maniqui", "maniqui"],
  pasos: [
    paso("ligero", B.LIG, 1, 30, COLOCAR(250, 282)),
    paso("medio", B.MED, 1, 40, COLOCAR(250, 282)),
    paso("fuerte", B.FUE, 1, 60, COLOCAR(250, 285)),
    paso("ligero arriba", B.ARR | B.LIG, 1, 30, COLOCAR(250, 480)),
    paso("medio arriba", B.ARR | B.MED, 1, 40, COLOCAR(250, 480)),
    paso("disparo arriba", B.ARR | B.FUE, 1, 50, COLOCAR(250, 480)),
    paso("burla", 1 << 12, 1, 80, COLOCAR(250, 480)),
  ],
};
GUIONES["cassius-kit"] = {
  luchadores: [3, 1], fuentes: ["maniqui", "maniqui"],
  pasos: [
    ...mov("desenfundar", [B.ABA, B.ABA | B.IZQ, B.IZQ, B.IZQ | B.LIG], 30, COLOCAR(200, 420)),
    // en la postura (10-dic-2026): Ligero recarga, Medio dispara de frente, Fuerte en diagonal hacia arriba
    paso("disparo", B.MED, 1, 30, COLOCAR(200, 420) + POSTURA),
    paso("disparo cargado", B.MED, 80, 60, COLOCAR(200, 420) + POSTURA),
    paso("disparo alto", B.FUE, 1, 30, COLOCAR(200, 420) + POSTURA),
    paso("disparo alto cargado", B.FUE, 40, 40, COLOCAR(200, 420) + POSTURA),
    paso("andar en la postura", B.DER, 40, 10, COLOCAR(150, 480) + POSTURA),
    paso("recargar (un virote cada medio segundo, de 1 a 5)", B.LIG, 1, 170, COLOCAR(200, 420) + POSTURA + "e.p.luchadores[0].recursos.virotes = 1;"),
    paso("clic sin virotes", B.MED, 1, 25, COLOCAR(200, 420) + POSTURA + "e.p.luchadores[0].recursos.virotes = 0;"),
    paso("enfundar", B.BLO, 1, 20, COLOCAR(200, 420) + POSTURA),
    paso("se le cae", 0, 1, 50, COLOCAR(200, 420) + POSTURA + "e.p.luchadores[0].recursos.coraje = 2;"),
    ...mov("marca del cazador", [0, B.IZQ, B.IZQ, B.DER | B.LIG], 50, COLOCAR(220, 330)),
    paso("corre", B.DER | 2048, 18, 0, COLOCAR(120, 330)), paso("resbalón (Medio corriendo)", B.DER | 2048 | B.MED, 1, 50),
    paso("corre", B.DER | 2048, 18, 0, COLOCAR(120, 330)), paso("tropezón (Fuerte corriendo)", B.DER | 2048 | B.FUE, 1, 60),
    ...mov("céfiro", [B.IZQ, B.ABA | B.IZQ, B.ABA, B.ABA | B.DER, B.DER | B.LIG], 40, COLOCAR(240, 300)),
    ...mov("cúbreme", [B.ABA, 0, B.ABA | B.LIG], 40, COLOCAR(250, 300) + POSTURA + "medidor(0, 100);"),
    ...mov("zancada", [B.ABA, B.ABA | B.IZQ, B.IZQ, B.IZQ | B.ARR | B.LIG], 70, COLOCAR(300, 480)),
    ...mov("disparo al vuelo", [B.ABA, B.ABA | B.IZQ, B.IZQ | B.LIG], 50, COLOCAR(250, 480) + AIRE_ALTO),
    ...mov("marca aérea", [0, B.IZQ, B.IZQ, B.DER | B.LIG], 50, COLOCAR(250, 480) + AIRE_ALTO),
    paso("agarre que falla", B.AGA, 1, 40, COLOCAR(250, 400)),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 312)), paso("lanzar adelante", B.DER, 1, 50),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 312)), paso("lanzar atrás", B.IZQ, 1, 50),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 312)), paso("lanzar arriba", B.ARR, 1, 50),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 312)), paso("lanzar abajo", B.ABA, 1, 50),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 312)), paso("a quemarropa", B.LIG | B.MED, 1, 50),
    ...mov("sin perdón", [B.ABA, B.ABA | B.DER, B.DER | B.MED | B.FUE], 140, COLOCAR(200, 420) + "medidor(0, 300);"),
  ],
};
/* ---------- Hooey (24-dic-2026): los guiones de siempre con él (índice 4 en PERSONAJES), su reposo, sus golpes y su
   kit entero con los ocho efectos de Magia salvaje ---------- */
const MAGIA = (n, extra = "") => `{ const l = e.p.luchadores[0]; l.recursos.enFuria = 400; l.recursos.magia = ${n}; ${extra} }`;
for (const id of ["suelo", "aire", "aereos", "reacciones", "desplazamiento", "momentos"]) {
  GUIONES[`hooey-${id}`] = { ...GUIONES[id], luchadores: [4, 1] };
}
GUIONES["hooey-reposo"] = { luchadores: [4, 1], fuentes: ["maniqui", "maniqui"], pasos: [
  paso("reposo (con sus gestos de perro)", 0, 1, 470, COLOCAR(250, 480)),
  paso("reposo en furia", 0, 1, 120, COLOCAR(250, 480) + MAGIA(6)),
] };
GUIONES["hooey-golpes"] = {
  luchadores: [4, 1], fuentes: ["maniqui", "maniqui"],
  pasos: [
    paso("ligero (pum te pego)", B.LIG, 1, 34, COLOCAR(250, 286)),
    paso("medio (barrido)", B.MED, 1, 46, COLOCAR(250, 290)),
    paso("fuerte (martillazo)", B.FUE, 1, 70, COLOCAR(250, 292)),
    paso("fuerte cargado", B.FUE, 50, 70, COLOCAR(250, 292)),
    paso("barrigazo (fuerte abajo)", B.ABA | B.FUE, 1, 70, COLOCAR(250, 300)),
    paso("ligero arriba", B.ARR | B.LIG, 1, 30, COLOCAR(250, 480)),
    paso("medio arriba", B.ARR | B.MED, 1, 44, COLOCAR(250, 480)),
    paso("martillazo arriba (antiaéreo)", B.ARR | B.FUE, 1, 64, COLOCAR(250, 480)),
    paso("panzada (ligero corriendo)", B.DER | 2048, 18, 0, COLOCAR(180, 480)), paso("", B.DER | 2048 | B.LIG, 1, 50),
    paso("pulso (fuerte corriendo)", B.DER | 2048, 18, 0, COLOCAR(180, 480)), paso("", B.DER | 2048 | B.FUE, 1, 60),
    paso("burla: se rasca", 1 << 12, 1, 70, COLOCAR(250, 480)),
    paso("burla: se sacude", 1 << 12, 1, 70, COLOCAR(250, 480)),
  ],
};
GUIONES["hooey-kit"] = {
  luchadores: [4, 1], fuentes: ["maniqui", "maniqui"],
  pasos: [
    ...mov("tragar, masticar y escupir", [B.ABA, B.ABA | B.DER, B.DER | B.LIG], 100, COLOCAR(285, 318)),
    ...mov("tragar y escupir arriba", [B.ABA, B.ABA | B.DER, B.DER | B.LIG], 0, COLOCAR(285, 318)), paso("", B.ARR, 90, 20),
    ...mov("tragar y escupir atrás", [B.ABA, B.ABA | B.DER, B.DER | B.LIG], 0, COLOCAR(285, 318)), paso("", B.IZQ, 90, 20),
    ...mov("tragar que falla", [B.ABA, B.ABA | B.DER, B.DER | B.LIG], 40, COLOCAR(250, 480)),
    ...mov("hechizo de mentira", [B.IZQ, B.ABA | B.IZQ, B.ABA, B.ABA | B.DER, B.DER | B.LIG], 70, COLOCAR(250, 296)),
    ...mov("estirarse hacia arriba", [B.ABA, B.ARR | B.LIG], 70, COLOCAR(250, 480)),
    ...mov("entrar en furia (con un segmento)", [B.ABA, 0, B.ABA | B.LIG], 60, COLOCAR(250, 480) + "medidor(0, 100);"),
    paso("magia 1: estallido necrótico (escudo)", 0, 1, 50, COLOCAR(250, 480) + MAGIA(1, "l.recursos.escudo = 15;")),
    ...mov("magia 2: teletransporte", [B.ABA, 0, B.ABA | B.LIG], 40, COLOCAR(250, 360) + MAGIA(2, "l.recursos.telT = 0;")),
    paso("magia 3: espíritu", 0, 1, 130, COLOCAR(220, 420) + MAGIA(3, "l.recursos.espT = 2;")),
    paso("magia 4: martillo arrojadizo", B.MED, 1, 80, COLOCAR(220, 420) + MAGIA(4)),
    paso("magia 5: espinas", 0, 1, 50, COLOCAR(250, 480) + MAGIA(5)),
    paso("magia 6: luces", 0, 1, 60, COLOCAR(250, 480) + MAGIA(6)),
    paso("magia 7: enredaderas", 0, 1, 60, COLOCAR(250, 300) + MAGIA(7)),
    paso("magia 8: rayo de luz", 0, 1, 70, COLOCAR(220, 420) + MAGIA(8, "l.recursos.rayoT = 2;")),
    paso("agarre que falla", B.AGA, 1, 44, COLOCAR(250, 420)),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 318)), paso("lanzar adelante", B.DER, 1, 50),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 318)), paso("lanzar atrás", B.IZQ, 1, 50),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 318)), paso("lanzar arriba", B.ARR, 1, 50),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 318)), paso("lanzar abajo (martillazo)", B.ABA, 1, 56),
    ...mov("furia total (definitiva)", [B.ABA, B.ABA | B.DER, B.DER | B.MED | B.FUE], 110, COLOCAR(220, 420) + "medidor(0, 300);"),
  ],
};
GUIONES["hooey-aereos-contacto"] = {
  ...GUIONES["cassius-aereos-contacto"], luchadores: [4, 1],
};

/* ---------- Darian (25-dic-2026): índice 7 en PERSONAJES ---------- */
for (const id of ["suelo", "aire", "aereos", "reacciones", "desplazamiento", "momentos"]) {
  GUIONES[`darian-${id}`] = { ...GUIONES[id], luchadores: [7, 1] };
}
GUIONES["darian-aereos-contacto"] = { ...GUIONES["cassius-aereos-contacto"], luchadores: [7, 1] };
GUIONES["darian-reposo"] = { luchadores: [7, 1], fuentes: ["maniqui", "maniqui"], pasos: [
  paso("reposo (cambia el peso, mira a Desgarro, el muñón se mueve)", 0, 1, 370, COLOCAR(250, 480)),
] };
GUIONES["darian-golpes"] = {
  luchadores: [7, 1], fuentes: ["maniqui", "maniqui"],
  pasos: [
    paso("tajo corto (ligero)", B.LIG, 1, 40, COLOCAR(250, 290)),
    paso("ataque múltiple (medio)", B.MED, 1, 56, COLOCAR(250, 290)),
    paso("el tajo (fuerte)", B.FUE, 1, 80, COLOCAR(240, 290)),
    paso("el tajo cargado", B.FUE, 40, 80, COLOCAR(240, 290)),
    paso("punta baja (ligero abajo)", B.ABA | B.LIG, 1, 36, COLOCAR(250, 290)),
    paso("barrido (medio abajo)", B.ABA | B.MED, 1, 50, COLOCAR(250, 290)),
    paso("molinete (fuerte abajo)", B.ABA | B.FUE, 1, 70, COLOCAR(250, 290)),
    paso("punta arriba", B.ARR | B.LIG, 1, 36, COLOCAR(250, 480)),
    paso("arco por encima", B.ARR | B.MED, 1, 50, COLOCAR(250, 480)),
    paso("antiaéreo", B.ARR | B.FUE, 1, 70, COLOCAR(250, 480)),
    paso("embestida (ligero corriendo)", B.DER | 2048, 18, 0, COLOCAR(180, 480)), paso("", B.DER | 2048 | B.LIG, 1, 56),
  ],
};
GUIONES["darian-kit"] = {
  luchadores: [7, 1], fuentes: ["maniqui", "maniqui"],
  pasos: [
    ...mov("diente arrojadizo", [B.ABA, B.ABA | B.DER, B.DER | B.LIG], 50, COLOCAR(200, 330) + "e.p.luchadores[0].recursos.dientes = 3;"),
    ...mov("golpe cauterizante", [B.IZQ, B.DER, B.DER | B.LIG], 70, COLOCAR(240, 290)),
    ...mov("zarpazo de carne", [B.ABA, B.ARR | B.LIG], 60, COLOCAR(250, 480)),
    ...mov("sujétalo (vendido)", [B.ABA, 0, B.ABA | B.LIG], 60, COLOCAR(250, 480)),
    ...mov("sujétalo (contraataque)", [B.ABA, 0, B.ABA | B.LIG], 0, COLOCAR(250, 278)), paso("", 0, 4, 0), paso("", 0, 1, 60, "", B.LIG),
    paso("afilar (burla)", 4096, 1, 80, COLOCAR(250, 480)),
    paso("agarre que falla", B.AGA, 1, 50, COLOCAR(250, 420)),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 320)), paso("lanzar adelante", B.DER, 1, 44),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 320)), paso("lanzar atrás", B.IZQ, 1, 46),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 320)), paso("lanzar arriba", B.ARR, 1, 44),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 320)), paso("lanzar abajo", B.ABA, 1, 50),
    ...mov("abrir el núcleo (definitiva)", [B.ABA, B.ABA | B.DER, B.DER | B.MED | B.FUE], 150, COLOCAR(220, 320) + "medidor(0, 300);"),
  ],
};
/* ---------- Eledar (25-dic-2026): índice 6 en PERSONAJES ---------- */
for (const id of ["suelo", "aire", "aereos", "reacciones", "desplazamiento", "momentos"]) {
  GUIONES[`eledar-${id}`] = { ...GUIONES[id], luchadores: [6, 1] };
}
GUIONES["eledar-aereos-contacto"] = { ...GUIONES["cassius-aereos-contacto"], luchadores: [6, 1] };
GUIONES["eledar-reposo"] = { luchadores: [6, 1], fuentes: ["maniqui", "maniqui"], pasos: [
  paso("reposo (cambia el peso, baraja, mira la carta de arriba)", 0, 1, 370, COLOCAR(250, 480)),
] };
GUIONES["eledar-golpes"] = {
  luchadores: [6, 1], fuentes: ["maniqui", "maniqui"],
  pasos: [
    paso("corte (ligero)", B.LIG, 1, 34, COLOCAR(250, 280)),
    paso("abanico (medio)", B.MED, 1, 46, COLOCAR(250, 282)),
    paso("golpe certero (fuerte)", B.FUE, 1, 70, COLOCAR(220, 300)),
    paso("carta baja (ligero abajo)", B.ABA | B.LIG, 1, 30, COLOCAR(250, 280)),
    paso("barrido (medio abajo)", B.ABA | B.MED, 1, 44, COLOCAR(250, 286)),
    paso("abanico del suelo (fuerte abajo)", B.ABA | B.FUE, 1, 60, COLOCAR(220, 290)),
    paso("carta arriba", B.ARR | B.LIG, 1, 30, COLOCAR(250, 480)),
    paso("arco de cartas", B.ARR | B.MED, 1, 44, COLOCAR(250, 480)),
    paso("espiral de cartas (antiaéreo)", B.ARR | B.FUE, 1, 60, COLOCAR(250, 480)),
    paso("deslizamiento (ligero corriendo)", B.DER | 2048, 18, 0, COLOCAR(180, 480)), paso("", B.DER | 2048 | B.LIG, 1, 50),
  ],
};
GUIONES["eledar-kit"] = {
  luchadores: [6, 1], fuentes: ["maniqui", "maniqui"],
  pasos: [
    ...mov("lanzar carta", [B.ABA, B.ABA | B.DER, B.DER | B.LIG], 50, COLOCAR(200, 330)),
    ...mov("carta roja", [B.IZQ, B.ABA | B.IZQ, B.ABA, B.ABA | B.DER, B.DER | B.LIG], 60, COLOCAR(220, 300)),
    ...mov("fuego fatuo (con el zorro)", [B.IZQ, B.ABA | B.IZQ, B.ABA, B.ABA | B.DER, B.DER | B.LIG], 60, COLOCAR(200, 330) + "e.p.luchadores[0].recursos.zorro = 1;"),
    ...mov("rayo de escarcha (truco con Medio)", [B.ABA, B.ABA | B.DER, B.DER | B.MED], 50, COLOCAR(200, 300)),
    ...mov("crear fogata (truco con Medio)", [B.IZQ, B.ABA | B.IZQ, B.ABA, B.ABA | B.DER, B.DER | B.MED], 100, COLOCAR(220, 400)),
    ...mov("paso brumoso", [B.ABA, B.ARR | B.LIG], 60, COLOCAR(250, 480)),
    ...mov("mulligan", [B.ABA, 0, B.ABA | B.LIG], 60, COLOCAR(250, 480)),
    paso("afortunado (burla)", B.BUR, 1, 60, COLOCAR(250, 480)),
    paso("agarre que falla", B.AGA, 1, 44, COLOCAR(250, 420)),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 309)), paso("toque vampírico", B.LIG | B.MED, 1, 40),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 309)), paso("lanzar adelante", B.DER, 1, 44),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 309)), paso("lanzar atrás", B.IZQ, 1, 46),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 309)), paso("lanzar arriba", B.ARR, 1, 44),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 309)), paso("lanzar abajo", B.ABA, 1, 48),
    ...mov("la estrella (definitiva)", [B.ABA, B.ABA | B.DER, B.DER | B.MED | B.FUE], 140, COLOCAR(200, 420) + "medidor(0, 300);"),
  ],
};
/* ---------- Laia (24-dic-2026): índice 5 en PERSONAJES ---------- */
for (const id of ["suelo", "aire", "aereos", "reacciones", "desplazamiento", "momentos"]) {
  GUIONES[`laia-${id}`] = { ...GUIONES[id], luchadores: [5, 1] };
}
GUIONES["laia-aereos-contacto"] = { ...GUIONES["cassius-aereos-contacto"], luchadores: [5, 1] };
GUIONES["laia-reposo"] = { luchadores: [5, 1], fuentes: ["maniqui", "maniqui"], pasos: [
  paso("reposo (cambia el peso, juega con la daga, se aparta el pelo)", 0, 1, 370, COLOCAR(250, 480)),
] };
GUIONES["laia-fuerte"] = {
  luchadores: [5, 1], fuentes: ["maniqui", "maniqui"],
  pasos: [
    paso("estocada a fondo (conecta)", B.FUE, 1, 70, COLOCAR(220, 300)),
    paso("estocada a fondo (en el aire)", B.FUE, 1, 70, COLOCAR(200, 480)),
  ],
};
GUIONES["laia-golpes"] = {
  luchadores: [5, 1], fuentes: ["maniqui", "maniqui"],
  pasos: [
    paso("cuchillada (ligero)", B.LIG, 1, 34, COLOCAR(250, 280)),
    paso("dos puñaladas (medio)", B.MED, 1, 46, COLOCAR(250, 282)),
    paso("estocada a fondo (fuerte)", B.FUE, 1, 70, COLOCAR(220, 300)),
    paso("tajo al tobillo (ligero abajo)", B.ABA | B.LIG, 1, 30, COLOCAR(250, 280)),
    paso("barrido (medio abajo)", B.ABA | B.MED, 1, 44, COLOCAR(250, 286)),
    paso("desliza (fuerte abajo)", B.ABA | B.FUE, 1, 56, COLOCAR(220, 300)),
    paso("cuchillada arriba", B.ARR | B.LIG, 1, 30, COLOCAR(250, 480)),
    paso("arco arriba", B.ARR | B.MED, 1, 44, COLOCAR(250, 480)),
    paso("desenvaina arriba (antiaéreo)", B.ARR | B.FUE, 1, 60, COLOCAR(250, 480)),
    paso("resbalón (ligero corriendo)", B.DER | 2048, 18, 0, COLOCAR(180, 480)), paso("", B.DER | 2048 | B.LIG, 1, 50),
    paso("zancadilla (medio corriendo)", B.DER | 2048, 18, 0, COLOCAR(180, 330)), paso("", B.DER | 2048 | B.MED, 1, 70),
    paso("estocada en picado (fuerte corriendo)", B.DER | 2048, 18, 0, COLOCAR(180, 330)), paso("", B.DER | 2048 | B.FUE, 1, 60),
    paso("burla (lanza la daga)", B.BUR, 1, 66, COLOCAR(250, 480)),
  ],
};
GUIONES["laia-kit"] = {
  luchadores: [5, 1], fuentes: ["maniqui", "maniqui"],
  pasos: [
    ...mov("ballesta de mano", [B.ABA, B.ABA | B.DER, B.DER | B.LIG], 40, COLOCAR(220, 420)),
    ...mov("leer las intenciones (el rival le ataca: contraataque)", [B.ABA, B.ABA | B.IZQ, B.IZQ | B.LIG], 0, COLOCAR(285, 309)), paso("", 0, 1, 50, "", B.LIG),
    ...mov("leer las intenciones (nadie le ataca)", [B.ABA, B.ABA | B.IZQ, B.IZQ | B.LIG], 50, COLOCAR(250, 320)),
    ...mov("estocada al cielo", [B.ABA, B.ABA | B.DER, B.DER, B.DER | B.ARR | B.LIG], 70, COLOCAR(250, 480)),
    ...mov("esconderse", [B.ABA, 0, B.ABA | B.LIG], 60, COLOCAR(250, 480)),
    paso("agarre que falla", B.AGA, 1, 44, COLOCAR(250, 420)),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 309)), paso("manos largas", B.LIG, 1, 40),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 309)), paso("forma ajena", B.LIG | B.MED, 1, 50),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 309)), paso("lanzar adelante", B.DER, 1, 44),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 309)), paso("lanzar atrás", B.IZQ, 1, 46),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 309)), paso("lanzar arriba", B.ARR, 1, 44),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 309)), paso("lanzar abajo", B.ABA, 1, 48),
    ...mov("por la espalda (definitiva)", [B.ABA, B.ABA | B.DER, B.DER | B.MED | B.FUE], 130, COLOCAR(200, 420) + "medidor(0, 300);"),
  ],
};
/* ---------- Ryn (25-dic-2026): índice 8 en PERSONAJES ---------- */
for (const id of ["suelo", "aire", "aereos", "reacciones", "desplazamiento", "momentos"]) {
  GUIONES[`ryn-${id}`] = { ...GUIONES[id], luchadores: [8, 1] };
}
GUIONES["ryn-aereos-contacto"] = { ...GUIONES["cassius-aereos-contacto"], luchadores: [8, 1] };
GUIONES["ryn-reposo"] = { luchadores: [8, 1], fuentes: ["maniqui", "maniqui"], pasos: [
  paso("reposo (cambia el peso, se coloca un mechón, mira el filo)", 0, 1, 370, COLOCAR(250, 480)),
] };
GUIONES["ryn-golpes"] = {
  luchadores: [8, 1], fuentes: ["maniqui", "maniqui"],
  pasos: [
    paso("puñalada (ligero)", B.LIG, 1, 34, COLOCAR(250, 276)),
    paso("tajo (medio)", B.MED, 1, 46, COLOCAR(250, 278)),
    paso("acorde (fuerte)", B.FUE, 1, 70, COLOCAR(220, 290)),
    paso("al tobillo (ligero abajo)", B.ABA | B.LIG, 1, 30, COLOCAR(250, 276)),
    paso("zancadilla (medio abajo)", B.ABA | B.MED, 1, 44, COLOCAR(250, 282)),
    paso("acorde grave (fuerte abajo)", B.ABA | B.FUE, 1, 60, COLOCAR(240, 290)),
    paso("puñalada arriba", B.ARR | B.LIG, 1, 30, COLOCAR(250, 480)),
    paso("tajo arriba", B.ARR | B.MED, 1, 44, COLOCAR(250, 480)),
    paso("acorde arriba (antiaéreo)", B.ARR | B.FUE, 1, 60, COLOCAR(250, 480)),
    paso("estocada (ligero corriendo)", B.DER | 2048, 18, 0, COLOCAR(180, 480)), paso("", B.DER | 2048 | B.LIG, 1, 50),
    paso("batazo (medio corriendo)", B.DER | 2048, 18, 0, COLOCAR(180, 300)), paso("", B.DER | 2048 | B.MED, 1, 50),
    paso("mazazo (fuerte corriendo)", B.DER | 2048, 18, 0, COLOCAR(180, 300)), paso("", B.DER | 2048 | B.FUE, 1, 60),
  ],
};
/* la orden: la dirección que se mantiene al soltar la palabra (tick 16) elige */
const ordenR = (nombre, boton, dir, antes) => [...mov(nombre, [B.IZQ, B.DER | boton], 0, antes), paso("", dir, 20, 40)];
GUIONES["ryn-orden"] = {
  luchadores: [8, 1], fuentes: ["maniqui", "maniqui"],
  pasos: [
    ...ordenR("orden ¡fuera!", B.LIG, B.DER, COLOCAR(220, 300)),
    ...ordenR("orden ¡ven!", B.LIG, B.IZQ, COLOCAR(200, 300)),
    ...ordenR("orden ¡al suelo!", B.LIG, B.ABA, COLOCAR(220, 300)),
    ...ordenR("orden ¡alto!", B.LIG, 0, COLOCAR(220, 300)),
    ...ordenR("orden potenciada ¡fuera! (Fuerte)", B.FUE, B.DER, COLOCAR(220, 300)),
  ],
};
GUIONES["ryn-kit"] = {
  luchadores: [8, 1], fuentes: ["maniqui", "maniqui"],
  pasos: [
    ...mov("burla cruel", [B.ABA, B.ABA | B.DER, B.DER | B.LIG], 50, COLOCAR(200, 300)),
    ...mov("paso feérico (arriba)", [B.ABA, B.ARR | B.LIG], 70, COLOCAR(250, 480)),
    ...mov("paso feérico hacia delante (invierno)", [B.ABA, B.ARR | B.LIG], 0, COLOCAR(220, 330) + "e.p.luchadores[0].recursos.estacion = 1;"), paso("", B.DER, 12, 60),
    ...mov("la pequeña cabaña", [B.ABA, 0, B.ABA | B.LIG], 140, COLOCAR(250, 330)),
    ...mov("ballesta", [B.IZQ, B.ABA | B.IZQ, B.ABA, B.ABA | B.DER, B.DER | B.LIG], 50, COLOCAR(200, 330)),
    ...mov("ballesta sin virotes (clic)", [B.IZQ, B.ABA | B.IZQ, B.ABA, B.ABA | B.DER, B.DER | B.LIG], 40, COLOCAR(200, 330) + "e.p.luchadores[0].recursos.virotes = 0;"),
    paso("toca el laúd (burla)", B.BUR, 1, 80, COLOCAR(250, 480)),
    paso("agarre que falla", B.AGA, 1, 44, COLOCAR(250, 420)),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 307)), paso("persona encantadora", B.LIG | B.MED, 1, 50),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 307)), paso("lanzar adelante", B.DER, 1, 44),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 307)), paso("lanzar atrás", B.IZQ, 1, 46),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 307)), paso("lanzar arriba", B.ARR, 1, 44),
    paso("agarre", B.AGA, 1, 20, COLOCAR(285, 307)), paso("lanzar abajo (la daga)", B.ABA, 1, 56),
    ...mov("manto de majestad (definitiva)", [B.ABA, B.ABA | B.DER, B.DER | B.MED | B.FUE], 80, COLOCAR(220, 320) + "medidor(0, 300);"),
    ...ordenR("orden con el manto", B.LIG, B.DER, ""),
  ],
};
for (const [id, idx, nombre] of [["torvrena", 0, "Torvrena"], ["cassius", 3, "Cassius"], ["hooey", 4, "Hooey"], ["eledar", 6, "Eledar"], ["darian", 7, "Darian"], ["ryn", 8, "Ryn"]]) {
  GUIONES[`laia-forma-${id}`] = {
    luchadores: [5, idx], fuentes: ["maniqui", "maniqui"],
    pasos: [
      paso("agarre", B.AGA, 1, 20, COLOCAR(285, 309)), paso(`forma ajena (toma la forma de ${nombre})`, B.LIG | B.MED, 1, 60),
      paso(`ligero con la forma de ${nombre}`, B.LIG, 1, 40),
      paso(`medio con la forma de ${nombre}`, B.MED, 1, 50),
      paso("anda con su forma", B.DER, 40, 0), paso("", 0, 1, 10),
      paso("salta", B.SAL, 1, 10), paso(`aéreo con la forma de ${nombre}`, B.MED, 1, 50),
      paso("burla con su forma: se la quita", B.BUR, 1, 70),
      paso("agarre otra vez", B.AGA, 1, 20, COLOCAR(285, 309)), paso("", B.LIG | B.MED, 1, 60),
      paso("ballesta de mano (su propio truco, con su aspecto)", B.ABA, 1, 0), paso("", B.ABA | B.DER, 1, 0), paso("", B.DER | B.LIG, 1, 40),
      paso("", 0, 1, 500),
      paso(`burla (imita a ${nombre})`, B.BUR, 1, 66, COLOCAR(220, 330)),
    ],
  };
}
const G = GUIONES[guionId];
if (!G) { console.error(`Guion desconocido: ${guionId}. Hay: ${Object.keys(GUIONES).join(", ")}`); process.exit(1); }

/* ---------- Servidor estático de la carpeta del proyecto ---------- */
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const servidor = http.createServer((q, r) => {
  const ruta = path.join(RAIZ, decodeURIComponent(new URL(q.url, "http://x").pathname));
  if (!ruta.startsWith(RAIZ) || !fs.existsSync(ruta) || fs.statSync(ruta).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { "content-type": TIPOS[path.extname(ruta)] || "application/octet-stream" });
  fs.createReadStream(ruta).pipe(r);
});
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const ORIGEN = `http://127.0.0.1:${servidor.address().port}`;

/* ---------- Chrome sin ventana por el protocolo de depuración ---------- */
const CHROME = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((c) => fs.existsSync(c));
if (!CHROME) { console.error("No encuentro Chrome ni Edge."); process.exit(1); }
const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "brawl-chrome-"));
const puerto = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${puerto}`, `--user-data-dir=${perfil}`,
  "--window-size=640,360", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--mute-audio", "about:blank",
], { stdio: "ignore" });

let ws = null;
for (let i = 0; i < 50 && !ws; i++) {
  await new Promise((r) => setTimeout(r, 200));
  try {
    const lista = await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json();
    const pag = lista.find((t) => t.type === "page");
    if (pag) ws = new WebSocket(pag.webSocketDebuggerUrl);
  } catch { /* todavía arrancando */ }
}
if (!ws) { console.error("Chrome no arrancó."); chrome.kill(); process.exit(1); }
await new Promise((ok) => ws.addEventListener("open", ok, { once: true }));
let nId = 0;
const pendientes = new Map();
ws.addEventListener("message", (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pendientes.has(d.id)) { pendientes.get(d.id)(d); pendientes.delete(d.id); }
});
const cdp = (method, params = {}) => new Promise((ok, mal) => {
  const id = ++nId;
  pendientes.set(id, (d) => (d.error ? mal(new Error(`${method}: ${d.error.message}`)) : ok(d.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluar = async (expr) => {
  const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  await cdp("Page.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 640, height: 360, deviceScaleFactor: 1, mobile: false });
  const url = `${ORIGEN}/app/${process.env.BRAWL_DIST || "dist-brawl"}/brawl.html?directo`;   // sin portada ni mapa: directo a la selección
  await cdp("Page.navigate", { url });
  await esperar(800);
  const menu = {
    ranuras: [0, 1, 2, 3].map((i) => ({ fuente: G.fuentes[i] ?? "nadie", pj: G.luchadores[i] ?? 0, equipo: i % 2 })),
    escenario: 0, reglas: 5, equipos: false, fuegoAmigo: false, cajas: false, ...(G.menu ?? {}), ...(process.env.BRAWL_CAJAS ? { cajas: true } : {}),
  };
  await evaluar(`localStorage.setItem("compendioAdmin","1"); localStorage.setItem("brawlMenu", ${JSON.stringify(JSON.stringify(menu))}); true`);
  await cdp("Page.navigate", { url });
  for (let i = 0; i < 40; i++) {
    await esperar(250);
    if (await evaluar(`!![...document.querySelectorAll("button")].find(b => ["Empezar", "¡A luchar!"].includes(b.textContent.trim()))`)) break;
  }
  await evaluar(`[...document.querySelectorAll("button")].find(b => ["Empezar", "¡A luchar!"].includes(b.textContent.trim())).click(); true`);
  for (let i = 0; i < 40; i++) { await esperar(250); if (await evaluar(`!!(window.brawl && brawl.escena())`)) break; }
  await esperar(500);

  // Ayudas dentro de la página: parar el bucle propio, colocar, dar medidor, un tick y la posición en pantalla
  await evaluar(`(() => {
    const e = brawl.escena(); e.pausado = true;
    const U = 100;
    window.__g = {
      colocar(i, x, dir) {
        const p = e.p, l = p.luchadores[i];
        l.x = x * U; l.y = 250 * U; l.suelo = 0; l.dir = dir; l.vx = l.vy = l.ix = l.iy = 0; l.estado = "quieto"; l.t = 0;
        l.golpe = null; l.golpeT = 0; l.porcentaje = 0; l.agarrado = -1; l.marcas = []; l.ancla = null;
        l.recursos = { ...(p.pj(l).def.recursos ?? {}) }; l.recargas = [];
        p.proyectiles.length = 0; p.construcciones.length = 0;
      },
      medidor(i, v) { e.p.luchadores[i].medidor = v; },
      tick(ents) {
        if (ents === null) ents = e.d.fuentes.map((_, i) => e.ias[i] ? e.ias[i].decidir(e.p, i) : 0);
        // momentos de la partida sin simular: la cuenta atrás (window.__cuenta) y el final (window.__fin, e.p.fin)
        if (window.__cuenta > 0) { e.cuenta = window.__cuenta--; e.finTicks = -1; e.dibujarTodo(); }
        else if (window.__fin >= 0) { e.cuenta = 0; e.finTicks = window.__fin++; e.dibujarTodo(); }
        else e.pasoManual(ents);
        const c = document.querySelector("canvas").getBoundingClientRect(), cam = e.cameras.main;
        return e.p.luchadores.map((l) => ({ x: Math.round(c.left + (l.x / U - cam.worldView.x) * cam.zoom * c.width / 640), y: Math.round(c.top + (l.y / U - cam.worldView.y) * cam.zoom * c.height / 360), estado: l.estado, golpe: l.golpe, t: l.golpeT, pct: l.porcentaje, lt: l.t, dibujo: brawl.dibujo ? brawl.dibujo(l, e.p.golpeDe(l)) : "" }));
      },
    };
    return true;
  })()`);
  const lienzo = await evaluar(`(() => { const r = document.querySelector("canvas").getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; })()`);

  fs.rmSync(SALIDA, { recursive: true, force: true });
  fs.mkdirSync(path.join(SALIDA, "f"), { recursive: true });
  const meta = { guion: guionId, lienzo, fotogramas: [] };
  let n = 0;
  const grabar = async (ents, etiqueta) => {
    const est = await evaluar(`__g.tick(${JSON.stringify(ents)})`);
    await evaluar(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`);
    const shot = await cdp("Page.captureScreenshot", { format: "png", clip: { x: lienzo.x, y: lienzo.y, width: lienzo.w, height: lienzo.h, scale: 1 } });
    const nombre = `${String(n).padStart(4, "0")}.png`;
    fs.writeFileSync(path.join(SALIDA, "f", nombre), Buffer.from(shot.data, "base64"));
    // con BRAWL_SPRITE=1, también el lienzo del sprite del luchador 1 (solo el personaje, sin fondo ni cámara, con los pies
    // siempre en el mismo punto): para medir la fluidez con tools/brawl-medir-movimiento.py
    if (process.env.BRAWL_SPRITE) {
      const url = await evaluar(`(() => { const sp = brawl.escena().sprites[0]; return sp ? sp.tex.getSourceImage().toDataURL("image/png") : ""; })()`);
      if (url) fs.writeFileSync(path.join(SALIDA, "f", "s" + nombre), Buffer.from(url.split(",")[1], "base64"));
    }
    meta.fotogramas.push({ n, archivo: nombre, etiqueta, luchadores: est });
    n++;
  };

  if (G.pasos) {
    // con filtro, cada paso elegido se graba junto con los pasos sin nombre que lo siguen
    let dentro = true;
    const pasos = G.pasos.filter((p) => { if (p.nombre) dentro = !FILTRO || FILTRO.includes(p.nombre); return dentro; });
    for (const p of pasos) {
      if (p.antes) await evaluar(`(() => { const e = brawl.escena(); const { colocar, medidor } = __g; ${p.antes} return true; })()`);
      for (let t = 0; t < p.mantener + p.esperar; t++) await grabar([t < p.mantener ? p.botones : 0, t < p.mantener ? p.rival : 0], p.nombre);
    }
  } else {
    for (let t = 0; t < G.ticks; t++) await grabar(null, "");
  }
  fs.writeFileSync(path.join(SALIDA, "meta.json"), JSON.stringify(meta, null, 1));
  console.log(`${n} fotogramas en ${SALIDA}`);
} finally {
  try { ws.close(); } catch { /* nada */ }
  chrome.kill();
  servidor.close();
  setTimeout(() => { try { fs.rmSync(perfil, { recursive: true, force: true }); } catch { /* Chrome aún lo usa */ } }, 1500);
}

const py = spawnSync("python", [path.join(RAIZ, "tools", "brawl-hojas.py"), SALIDA], { stdio: "inherit" });
process.exitCode = py.status ?? 1;
