/* Brawl: el marco común de varios lienzos de personaje (28-dic-2026). Cada arte dibuja en un lienzo de su tamaño con los
   pies en su propio punto (OX, OY); Darian, por ejemplo, lleva 28 px de margen alrededor. El marco común es el lienzo más
   pequeño que contiene a todos con los pies en el mismo sitio: lo usa Laia (arte/laia-arte.ts), que se dibuja con el arte
   de otros personajes al tomar su forma. Para colocar un lienzo en el marco, se pinta en (M.OX - OX, M.OY - OY). */
export type Marco = { ANCHO: number; ALTO: number; OX: number; OY: number };
export function marcoComun(marcos: Marco[]): Marco {
  const OX = Math.max(...marcos.map((m) => m.OX)), OY = Math.max(...marcos.map((m) => m.OY));
  const der = Math.max(...marcos.map((m) => m.ANCHO - m.OX)), abajo = Math.max(...marcos.map((m) => m.ALTO - m.OY));
  return { ANCHO: OX + der, ALTO: OY + abajo, OX, OY };
}
