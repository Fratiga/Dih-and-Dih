/* Brawl: el disparo cargado de Cassius, su animación de referencia (docs/brawl/cassius-animacion.md, §2). Cuatro
   poses clave, cada una una ilustración propia con su silueta: desenfunda, carga, disparo y presume. Coordenadas en
   píxeles desde los pies, mirando a la derecha. Brazo de la ballesta: el cercano a la cámara. */
import { polvo, q, rayas } from "./torvrena-fuerte.ts";
import type { Concepto, V } from "./torvrena-fuerte.ts";
import { ballesta, brazoCassius, brilloCarga, cabezaCassius, humoCigarro, piernaCassius, ponchoCassius, torsoCassius } from "./cassius-piezas.ts";

const gr = (x: number) => (x * Math.PI) / 180;

/* cada pose guarda dónde quedó la punta del cigarro y la del virote, para el humo y el brillo de la capa de efectos */
function pose(nombre: string, texto: string, cuerpo: (g: CanvasRenderingContext2D, m: { cig: V; virote: V }) => void, efectos?: (g: CanvasRenderingContext2D, m: { cig: V; virote: V }) => void): Concepto {
  const m = { cig: [0, 0] as V, virote: [0, 0] as V };
  return { nombre, texto, cuerpo: (g) => cuerpo(g, m), efectos: efectos && ((g) => efectos(g, m)) };
}

export const CONCEPTOS_CASSIUS: Concepto[] = [
  pose("1. Desenfunda",
    "La saca de la funda de un tirón y la trae por delante de la cadera, todavía apuntando al suelo: el codo atrás, el hombro encogido, un poco encorvado sobre el arma. La barbilla alta hacia el rival, la sonrisa enorme y la otra mano suelta atrás. Silueta alta y estrecha, con el codo como pico.",
    (g, m) => {
      const C = q(0, -27), W = q(0, -35), N = q(1, -46);
      brazoCassius(g, q(-1, -44), q(-6, -37), q(-9, -31), false, "abierta");
      piernaCassius(g, q(2, -27), q(6, -14), q(7, -2), q(12, -1), false);
      piernaCassius(g, q(-2, -27), q(-3, -14), q(-5, -2), q(0, -1), true);
      torsoCassius(g, N, W, C, 0.6);
      ponchoCassius(g, N, W, [-2, 0], 0.3);
      brazoCassius(g, q(-1, -43), q(-7, -37), q(4, -33), true, "agarre", gr(55));
      m.virote = ballesta(g, q(4, -33), gr(55), 1, 0, [-1, 0]);
      m.cig = cabezaCassius(g, q(3, -52), gr(-6), { boca: "sonrisa", cigarro: 14 }, 0.05);
    },
    (g, m) => humoCigarro(g, m.cig)),
  pose("2. Carga",
    "De perfil, el brazo estirado del todo y la ballesta en línea con él, recta hacia el rival; la otra mano en la cadera. Erguido y un poco echado atrás, las piernas abiertas de lado. Todo quieto menos la punta del virote, que brilla, y una gota de sudor que lo delata. Silueta en «T» tumbada.",
    (g, m) => {
      const C = q(-1, -27), W = q(-2, -35), N = q(-2, -46);
      brazoCassius(g, q(-3, -44), q(-9, -38), q(-5, -32), false, "puno");
      piernaCassius(g, q(1, -27), q(6, -14), q(10, -2), q(15, -1), false);
      piernaCassius(g, q(-3, -27), q(-7, -14), q(-10, -2), q(-5, -1), true);
      torsoCassius(g, N, W, C, 0.1);
      ponchoCassius(g, N, W, [0, 0], 0.1);
      brazoCassius(g, q(-1, -44), q(8, -44), q(17, -44), true, "agarre", 0);
      m.virote = ballesta(g, q(17, -44), 0, 1, 2);
      m.cig = cabezaCassius(g, q(0, -52), gr(-4), { boca: "dientes", cigarro: 8, sudor: 1 });
    },
    (g, m) => { brilloCarga(g, m.virote, 2); humoCigarro(g, m.cig); }),
  pose("3. Disparo",
    "El retroceso le puede: la ballesta salta hacia arriba, el cuerpo se va hacia atrás en diagonal, el pie de delante resbala con la punta levantada y el de atrás aguanta doblado. El sombrero se le levanta, la boca se abre y el poncho se le va hacia delante. El otro brazo, atrás de contrapeso. Silueta en diagonal hacia atrás, la contraria a la de un golpe.",
    (g, m) => {
      const C = q(-4, -25), W = q(-7, -33), N = q(-10, -44);
      brazoCassius(g, q(-11, -41), q(-18, -44), q(-25, -41), false, "abierta");
      piernaCassius(g, q(-2, -25), q(5, -15), q(13, -4), q(17, -7), false);
      piernaCassius(g, q(-6, -25), q(-13, -14), q(-11, -2), q(-6, -1), true);
      torsoCassius(g, N, W, C, 0.2);
      ponchoCassius(g, N, W, [10, 2], -0.3);
      // el brazo sale por debajo de la barbilla y la muñeca se dobla hacia arriba con el culatazo
      m.cig = cabezaCassius(g, q(-11, -51), gr(-18), { boca: "abierta", cigarro: -30 }, -0.35, 3, [3, -1]);
      brazoCassius(g, q(-8, -41), q(0, -43), q(8, -51), true, "agarre", gr(-40));
      ballesta(g, q(8, -51), gr(-40), 0, 0);
    },
    (g) => {
      // el virote sale disparado y la cuerda restalla
      rayas(g, [[q(20, -64), q(40, -76)], [q(24, -58), q(42, -69)], [q(17, -69), q(29, -76)]]);
      polvo(g, q(17, 0), 1, 3);
      polvo(g, q(-11, 0), -1, 2);
    }),
  pose("4. Presume",
    "Se recompone como si nada: alza la ballesta inclinada por delante de la cara, con la punta todavía humeando, y le sopla. Echado atrás sobre la pierna de atrás, la de delante cruzada con la punta en el suelo, la otra mano en la cadera. Silueta compacta y vertical.",
    (g, m) => {
      const C = q(-2, -27), W = q(-3, -35), N = q(-3, -46);
      brazoCassius(g, q(-4, -44), q(-10, -38), q(-6, -32), false, "puno");
      piernaCassius(g, q(0, -27), q(-1, -14), q(4, -2), q(8, -2), false);
      piernaCassius(g, q(-4, -27), q(-6, -14), q(-7, -2), q(-2, -1), true);
      torsoCassius(g, N, W, C, 0.5);
      ponchoCassius(g, N, W, [-1, 0], 0);
      m.cig = cabezaCassius(g, q(-1, -52), gr(4), { boca: "sopla", cigarro: 50 }, -0.1);
      // ya recargada (la cuerda tensa, sin virote), la alza inclinada por delante del ala
      brazoCassius(g, q(-2, -44), q(4, -36), q(10, -40), true, "agarre", gr(-50));
      m.virote = ballesta(g, q(10, -40), gr(-50), 1, 0, [1, 0], false);
    },
    (g, m) => humoCigarro(g, [m.virote[0], m.virote[1] - 1], [1, 0], 0)),
];
