/* Objetos del campamento en píxel: tiendas, hoguera, mesa de los dados, fragua, tienda de mando, atril de la crónica.
   Se dibujan con rejillas de caracteres y una paleta corta, con el contorno casi negro por fuera (igual que las figuras). */

const P: Record<string, string> = {
  k: "#140f14",
  // lona
  L: "#b8a77e", l: "#8c7c58", m: "#5e5240",
  // madera
  W: "#8c6440", w: "#644628", v: "#40301c",
  // hierro
  H: "#8a8e98", h: "#5a5e68", n: "#3a3c44",
  // fuego
  F: "#fae29a", f: "#f2a24a", r: "#c4562e", q: "#7a2a22",
  // brasas
  B: "#e07a3a", b: "#8e3a24",
  // tela roja, verde
  R: "#9e3a32", x: "#6e2626", G: "#5a7448", g: "#3c5030",
  // pergamino y hueso
  P: "#dccba0", p: "#a8966c", O: "#e6dcc0", o: "#a89c80",
  // dados
  D: "#c4cad2", d: "#7a8290", E: "#c47c72", e: "#7a3e3c", A: "#9ac4dc", a: "#4e6e94",
  // piedra
  S: "#7a7670", s: "#55524e",
};

export function rejilla(filas: string[], escala = 1): HTMLCanvasElement {
  const h = filas.length, w = Math.max(...filas.map((f) => f.length));
  const cv = document.createElement("canvas");
  cv.width = (w + 2) * escala; cv.height = (h + 2) * escala;
  const g = cv.getContext("2d")!;
  const lleno = (x: number, y: number) => y >= 0 && y < h && x >= 0 && x < (filas[y]?.length ?? 0) && filas[y][x] !== ".";
  for (let y = -1; y <= h; y++)
    for (let x = -1; x <= w; x++) {
      let c: string | null = null;
      if (lleno(x, y)) c = P[filas[y][x]] ?? "#ff00ff";
      else if (lleno(x + 1, y) || lleno(x - 1, y) || lleno(x, y + 1) || lleno(x, y - 1)) c = P.k;
      if (c) { g.fillStyle = c; g.fillRect((x + 1) * escala, (y + 1) * escala, escala, escala); }
    }
  return cv;
}

export const TIENDA = [
  "...........k...........",
  "..........kLk..........",
  ".........kLLlk.........",
  "........kLLLllk........",
  ".......kLLLLlllk.......",
  "......kLLLLLllllk......",
  ".....kLLLLLmlllllk.....",
  "....kLLLLLmmmllllll....",
  "...kLLLLLmmmmmlllllk...",
  "..kLLLLLLmmmmmllllllk..",
  ".kLLLLLLmmmmmmmlllllll.",
  "kLLLLLLLmmmmmmmllllllll",
  "WLLLLLLLmmmmmmmllllllll",
];

export const TIENDA_MANDO = [
  ".............RR..............",
  ".............Rx..............",
  ".............W...............",
  "............kWk..............",
  "...........kLWLk.............",
  "..........kLLWllk............",
  ".........kLLLWlllk...........",
  "........kLLLLWllllk..........",
  ".......kLLLLLWlllllk.........",
  "......kLLLLLLWllllllk........",
  ".....kRRRRRRRRRRRRRRRk.......",
  "....kLLLLLLLmmmlllllllk......",
  "...kLLLLLLLmmmmmllllllllk....",
  "..kLLLLLLLmmPPPmmlllllllllk..",
  ".kLLLLLLLmmmPpPmmmlllllllllk.",
  "kLLLLLLLLmmmPPPmmmllllllllllk",
  "LLLLLLLLLmmmmmmmmmlllllllllll",
  "LLLLLLLLLmmmmmmmmmlllllllllll",
];

export const MESA = [
  "....DDd......EEe.....",
  "...DDDdd....EEEee....",
  "...ddddd.....eee..AAa",
  "WWWWWWWWWWWWWWWWWWaaW",
  "wwwwwwwwwwwwwwwwwwwww",
  ".v..v...........v..v.",
  ".v..v...........v..v.",
  ".v..v...........v..v.",
  ".v..v...........v..v.",
];

export const YUNQUE = [
  "......HHHHHHHHHHHh...",
  "HHHHHHHHHHHHHHHHHHhh.",
  ".hhhhhhhhhhhhhhhhhhh.",
  "......nhhhhhhhn......",
  ".......nhhhhhn.......",
  ".......nhhhhhn.......",
  "......nnhhhhhnn......",
  ".....WWWWWWWWWWW.....",
  ".....wwwwwwwwwww.....",
];

export const FRAGUA = [
  ".....SSSSSSSs.....",
  "....SSSSSSSSss....",
  "...SSsssssssSss...",
  "..SSs.BbBbB.sSss..",
  "..SSsbBBBBBbsSss..",
  ".SSSSSSSSSSSSSsss.",
  ".SSSSSSSSSSSSSsss.",
  "SSSSSSSSSSSSSSssss",
];

export const ATRIL = [
  "..PPPPPPPPpp..",
  ".PPpppPPppppp.",
  "PPPPPPPPPPpppp",
  "....kWWWWk....",
  ".....Wwww.....",
  ".....Wwww.....",
  ".....Wwww.....",
  "....WWwwwW....",
  "...WWWwwwwW...",
];

export const ESTANDARTE = [
  "W.......",
  "WRRRRRR.",
  "WRRRRRx.",
  "WRRORRx.",
  "WRRRRRx.",
  "WRRRRx..",
  "WRRRx...",
  "WRx.....",
  "W.......",
  "W.......",
  "W.......",
  "W.......",
  "W.......",
  "W.......",
  "W.......",
  "W.......",
];

export const LENOS = [
  "...wWw.....wWw...",
  ".....wWw.wWw.....",
  "......wWWWw......",
  "....wWw...wWw....",
  "..wWw.......wWw..",
];

/* Cuatro fotogramas de llama */
export const LLAMAS = [
  ["....f....", "...fFf...", "...fFf.f.", "..fFFFff.", ".ffFFFFf.", ".fFFFFFf.", "rfFFFFFfr", "rrfFFFfrr", ".rrfffrr."],
  [".....f...", "....fF...", "..f.fFf..", "..fFFFff.", ".ffFFFFff", ".fFFFFFf.", "rfFFFFFfr", "rrfFFFfrr", ".rrfffrr."],
  ["...f.....", "...Ff....", "..fFf.f..", ".ffFFFf..", ".fFFFFFf.", "ffFFFFFf.", "rfFFFFFfr", "rrfFFFfrr", ".rrfffrr."],
  ["....f....", "....Ff...", "..ffFf...", "..fFFFf..", ".ffFFFFf.", ".fFFFFFff", "rfFFFFFfr", "rrfFFFfrr", ".rrfffrr."],
];

/* Iconos de 9 a 11 píxeles: caminos de la ruta, objetos del botín y reliquias. Se registran como variables CSS (--ic-nombre). */
export const ICONOS: Record<string, string[]> = {
  espadas: ["H.......H", ".H.....H.", "..H...H..", "...H.H...", "....H....", "...H.H...", "..W...W..", ".W.....W.", "W.......W"],
  calavera: ["..OOOOO..", ".OOOOOOO.", "OOkOOOkOO", "OOkOOOkOO", "OOOOOOOOO", ".OOOkOOO.", "..OOOOO..", "..O.O.O..", "........."],
  hoguera: ["....f....", "...fFf...", "..fFFFf..", "..fFFFf..", ".rfFFFfr.", ".rrfffrr.", "..wWwWw..", ".wW...Ww.", "........."],
  corona: ["P...P...P", "PP.PPP.PP", "PPPPPPPPP", "PRPPRPPRP", "PPPPPPPPP", "ppppppppp", "........."],
  estandarte: ["W.......", "WRRRRRR.", "WRRORRx.", "WRRRRx..", "WRRx....", "W.......", "W.......", "W.......", "W......."],
  piedra: ["....SSS..", "...SSSss.", "..SSSsss.", ".SSSsss..", "SSSsss...", "Ssss.....", "........."],
  remaches: [".hhhhhhh.", "hHHHHHHhh", "hHkHHHkhh", "hHHHHHHhh", "hHHHHHHhh", "hHkHHHkhh", "hHHHHHHhh", ".hhhhhhh."],
  cincel: ["......HH.", ".....HHh.", "....HHh..", "...HHh...", "..WWh....", ".WWw.....", "WWw......", "Ww......."],
  reliquia: ["...PPP...", "..PRRRP..", ".PRRRRRP.", ".PRRORRP.", ".PRRRRRP.", "..PRRRP..", "...PPP...", "...WWW...", "..WWWWW.."],
  "rl-cuerno-de-guerra": ["........P", "......PPp", "....PPPp.", "WWPPPPp..", "WWPPPp...", "..WWp....", "........."],
  "rl-estandarte-de-brurland": ["W.......", "WBBBBBB.", "WBBOBBb.", "WBBBBb..", "WBb.....", "W.......", "W.......", "W......."],
  "rl-brujula-de-los-cartografos": ["..PPPPP..", ".PpppppP.", "PpppRpppP", "PpppRpppP", "PppkOkppP", "PpppHpppP", "PpppHpppP", ".PpppppP.", "..PPPPP.."],
  "rl-botas-de-velocidad": ["..WWW....", "..WwW....", "..WwW....", "..WwW....", "..WwWWW..", ".WwwwwWW.", ".WWWWWWWW", "........."],
  "rl-antidoto": ["...WW....", "...pp....", "..pAAp...", ".pAAAAp..", ".pAaAAp..", ".pAAAAp..", "..pppp...", "........."],
  "rl-reliquia-de-asmodeo": ["...P.P...", "..PPPPP..", "...PPP...", "..PPRPP..", "..PRRRP..", "..PPRPP..", "...PPP...", "........."],
  "rl-bomba-alquimica-de-nernib": [".....F...", "....f....", "...Wn....", "..hhhh...", ".hhhhhh..", ".hHhhhh..", ".hhhhhh..", "..hhhh...", "........."],
  "rl-moneda-de-la-suerte": ["..PPPPP..", ".PpppppP.", "PppPPPppP", "PppPpPppP", "PppPPPppP", "PppPpppP.", ".PpppppP.", "..PPPPP.."],
  "rl-mapa-del-tesoro": ["PPPPPPPPp", "PpppppppP", "PpRpppppP", "PppRpRppP", "PpppppRpP", "PppppRpRP", "PpppppppP", "pPPPPPPPP"],
  "rl-capa-elfica": ["...GG....", "..GGGG...", ".GGgGGG..", ".GGgGGG..", "GGGgGGGG.", "GGGgGGGGG", "GGgggGGGG", "........."],
  "rl-muro-de-escudos": ["DDD.DDD..", "DdD.DdD..", "DDD.DDD..", ".DDD.DDD.", ".DdD.DdD.", ".DDD.DDD.", "........."],
  "rl-taberna-del-camino": ["..PPPP...", ".PFFFFP..", ".WWWWWWW.", ".WwwwwW.W", ".WwwwwW.W", ".WwwwwWW.", ".WWWWWW..", "........."],
};

ICONOS.dado = ["DDDDDDD", "DdDDDdD", "DDDDDDD", "DDDdDDD", "DDDDDDD", "DdDDDdD", "DDDDDDD"];
ICONOS.misterio = ["..aaaaa..", ".aAAAAAa.", ".aAa.aAa.", ".....aAa.", "....aAa..", "....aA...", ".........", "....aA..."];
ICONOS.tormenta = [".hhhhhh..", "hHHHHHHh.", "hHHHHHHhh", ".hhhhhhh.", "...FF....", "..FF.....", "...FF....", "....F....", "........."];
ICONOS.emboscada = ["...gg....", "..gGGg.g.", ".gGgGGgGg", "gGGgggGGg", "gGkFkkFkg", "ggkkkkkgg", ".gggGggg.", "..g.g.g.."];
ICONOS.santuario = ["....P....", "...PFP...", "....P....", "...WWW...", "..WPPPW..", "..WPpPW..", "..WPPPW..", ".WWWWWWW."];

export function registrarIconos(): void {
  const raiz = document.documentElement;
  for (const [nombre, filas] of Object.entries(ICONOS)) {
    raiz.style.setProperty(`--ic-${nombre}`, `url(${rejilla(filas).toDataURL()})`);
  }
}
