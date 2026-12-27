/* Brawl: las cabezas de Laia dibujadas píxel a píxel (26-dic-2026). Leyenda en tools/brawl-cabezas-laia.py. Cada mapa es
   la cabeza entera (cráneo, cara, facciones y pelo como una sola pieza), mirando a la derecha y DERECHA: sin inclinar,
   porque el pixel art no se gira en ángulos pequeños. «ref4» es la reducción literal de la referencia 4 (agachada), que el
   usuario vio torcida; se guarda solo para comparar. «verdadera» es su forma de cambiante, según el dibujo del creador de
   Laia (26-dic-2026): pelo blanco muy corto, los dos ojos negros grandes, casi sin nariz, boca pequeña, piel marfil con lila
   bajo los ojos. Se pinta con su propia paleta (laia-cabezas.ts). */
export type VarianteCabezaL = "recta" | "ref4" | "verdadera";
export const MAPAS_CABEZA_LAIA: Record<VarianteCabezaL, string[]> = {
 "recta": [
  "....sshhhhss....",
  "..shhhllhhhhs...",
  ".shhllllhhhhhs..",
  "shhhhllhhhhhhhs.",
  "shhhhhhhhhshhhhs",
  "shhhhhhhhhhshhhs",
  "shhsLpshhhhhshhs",
  "shhsppppshhhhshs",
  "shsqpppppshhhshs",
  "shsqpkkwpphhhshs",
  "shsqpkkkppphhshs",
  "shsqqpkkppppqshs",
  "shhsqpppppppqshs",
  "shhsqqpppppqshs.",
  "shhs.sqppnnqshs.",
  ".shs.sqqpppshhs.",
  ".shs..ssqqs..hs.",
  ".shs.........hs.",
  "..ss.........s.."
 ],
 "verdadera": [
  ".....sshhhs.....",
  "...shhlhlhhhs...",
  "..shlhhhhshlhs..",
  ".shhhshlhhhhhhs.",
  ".shshhhhhshhshs.",
  ".shhhhhshhhhhhs.",
  ".shhhqpLLppppphs",
  "..shqpppppppppps",
  "..sqppppppppppq.",
  ".qqqpkkkppkkkpq.",
  ".qpqpkkwppkkwpp.",
  ".qqqpvkkppvkkpp.",
  "..sqqpvvpppvvqp.",
  "...qqppppppqpp..",
  "...qqqpppnnppq..",
  "....qqqpppppq...",
  ".....qqqqpppq...",
  "......qqqqq....."
 ],
 "ref4": [
  "......hhss.......",
  "...hhhhhhhhh.....",
  "..hhlllhhhhhh....",
  ".hhhhhllshhhhhh..",
  ".hhhhhhshhhhhhs..",
  ".hhhhhhsshhhhhhs.",
  "hhhhhqkkkshhhhhs.",
  "hhhhhqkkwshhhhhh.",
  "hhhsspqqpphhhhhss",
  "hhsspppppphhhhhss",
  "hhsqpppppppshhhs.",
  "hhsqpppppppshhs..",
  "hhsqppppppLshhs..",
  ".hsqpppnnppshhs..",
  "hhsqqpppppshh....",
  "hhsqqqppppshs....",
  ".hsqqqpps.sss....",
  ".sshhhhss.hss....",
  ".ssh.....shs.....",
  "..s......s.s....."
 ],
};
