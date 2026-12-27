/* Pruebas del kit de Cassius (docs/juego-de-pelea.md): movimientos propios, postura de tiro, carga por niveles,
   cargador y clic, coraje y pánico, Marca del cazador, «¡Cúbreme!», tropezón, céfiro, Zancada, definitiva y pasivas.
   Desde app/: node tests/brawl-cassius.test.ts */
import { Partida } from "../src/brawl/sim/partida.ts";
import { B } from "../src/brawl/sim/tipos.ts";
import type { Luchador } from "../src/brawl/sim/tipos.ts";
import { U } from "../src/brawl/sim/cfg.ts";
import { MANIQUI_LIGERO } from "../src/brawl/datos/maniquies.ts";
import { CASSIUS } from "../src/brawl/datos/personajes/cassius.ts";
import { DUEL_PRUEBA } from "../src/brawl/datos/escenarios.ts";
import { TORVRENA } from "../src/brawl/datos/personajes/torvrena.ts";
import { IABasica } from "../src/brawl/ia/basica.ts";

let fallos = 0, ok = 0;
const afirma = (c: boolean, m: string) => { if (c) ok++; else { fallos++; console.log("FALLA:", m); } };
const { ABA, DER, IZQ, ARR, LIG, MED, FUE, BLO, SAL, BUR, COR } = B;

/* el suelo de DUEL_PRUEBA va de x 130 a 510 */
function partida(xc = 300, xr = 480, semilla = 3) {
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: CASSIUS, equipo: 0 }, { pj: MANIQUI_LIGERO, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla });
  p.paso([0, 0]);
  const [c, r] = p.luchadores;
  c.x = xc * U; c.dir = 1; r.x = xr * U; r.dir = -1;
  p.paso([0, 0]); p.paso([0, 0]);
  return { p, c, r };
}
/* entradas una por tick (y luego unos ticks sueltos); devuelve el primer golpe que empieza */
function meter(p: Partida, c: Luchador, entradas: number[], despues = 4, rival = 0): string | null {
  let golpe: string | null = null;
  for (const e of [...entradas, ...Array(despues).fill(0)]) { p.paso([e, rival]); if (!golpe && c.estado === "ataque") golpe = c.golpe; }
  return golpe;
}
const esperar = (p: Partida, n: number, e = 0) => { for (let i = 0; i < n; i++) p.paso([e, 0]); };
const DESENFUNDAR = [ABA, ABA | IZQ, IZQ, IZQ | LIG];
function enPostura(p: Partida, c: Luchador) { meter(p, c, DESENFUNDAR, 20); }
const virotes = (p: Partida) => p.proyectiles.filter((x) => x.virote);

// 1. Desenfundar (↓↙←) le pone en postura, mirando todavía al rival
{
  const { p, c } = partida();
  afirma(meter(p, c, DESENFUNDAR, 0) === "esp_lado", "↓↙← + Ligero desenfunda");
  esperar(p, 20);
  afirma(c.recursos.postura === 1, "tras desenfundar está en postura");
  afirma(c.dir === 1, "sigue mirando al rival (↓↙← no le da la vuelta)");
}
// 2. En la postura, Medio dispara un virote de frente (gasta uno) y vuelve a la postura
{
  const { p, c } = partida();
  enPostura(p, c);
  afirma(meter(p, c, [MED], 0) === "esp_k_disparo", "Medio en la postura es el disparo de frente");
  esperar(p, 3);
  afirma(virotes(p).length === 1 && c.recursos.virotes === 4, "un toque dispara un virote y quedan 4");
  afirma(virotes(p)[0].dano === 6, "sin cargar hace 6");
  esperar(p, 20);
  afirma(c.recursos.postura === 1 && c.estado !== "ataque", "tras un disparo flojo vuelve a la postura");
}
// 3. Mantener Medio carga: nivel 2 a los 70 ticks, virote de 14 que perfora, y presume (recuperación larga)
{
  const { p, c } = partida(180, 490);
  enPostura(p, c);
  esperar(p, 80, MED); p.paso([0, 0]); p.paso([0, 0]);
  const v = virotes(p)[0];
  afirma(!!v && v.dano === 14 && !!v.perfora, "la carga llena hace un virote de 14 que perfora");
  afirma(c.recursos.nivel === 2, "nivel 2 apuntado");
  esperar(p, 20);
  afirma(c.estado === "ataque" && c.golpe === "esp_k_disparo", "tras la carga llena sigue presumiendo (no vuelve a los 14 ticks)");
}
{
  const { p, c } = partida(180, 490);
  enPostura(p, c);
  esperar(p, 40, MED); p.paso([0, 0]); p.paso([0, 0]);
  afirma(virotes(p)[0]?.dano === 9, "a media carga (40 ticks) hace 9");
}
// 4. Ligero recarga (el cargador vuelve a 5); Bloqueo enfunda; fuera de la postura Bloqueo es la guardia
{
  const { p, c } = partida(180, 490);
  enPostura(p, c);
  meter(p, c, [MED], 20); meter(p, c, [MED], 20);
  afirma(c.recursos.virotes === 3, "dos disparos: quedan 3");
  afirma(meter(p, c, [LIG], 0) === "esp_k_recarga", "Ligero en la postura recarga");
  esperar(p, 40);
  afirma(c.recursos.virotes === 4, `a los 40 ticks lleva un virote más (uno cada medio segundo): ${c.recursos.virotes}`);
  esperar(p, 40);
  afirma(c.recursos.virotes === 5, "tras recargar, 5 virotes");
  afirma(meter(p, c, [BLO], 0) === "esp_k_enfundar", "Bloqueo en la postura enfunda");
  esperar(p, 10);
  afirma(c.recursos.postura === 0, "tras enfundar ya no está en postura");
  meter(p, c, [BLO], 0, 0);
  afirma(c.estado === "guardia", "fuera de la postura, Bloqueo es la guardia");
}
// 4b. Fuerte dispara en diagonal hacia arriba (y también se carga)
{
  const { p, c } = partida(180, 490);
  enPostura(p, c);
  afirma(meter(p, c, [FUE], 0) === "esp_k_alto", "Fuerte en la postura es el disparo alto");
  esperar(p, 3);
  const v = virotes(p)[0];
  afirma(!!v && v.vy < 0 && Math.abs(v.vy) > v.vx * 0.5 * Math.sign(v.vx), "el virote sale en diagonal hacia arriba");
  const q = partida(180, 490);
  enPostura(q.p, q.c);
  esperar(q.p, 80, FUE); q.p.paso([0, 0]); q.p.paso([0, 0]);
  afirma(virotes(q.p)[0]?.dano === 14, "el alto también se carga del todo");
}
// 5. Sin virotes, la ballesta hace clic y no sale nada
{
  const { p, c } = partida(180, 490);
  enPostura(p, c);
  c.recursos.virotes = 0;
  const antes = p.proyectiles.length;
  let clic = false;
  meter(p, c, [MED], 0);
  for (let i = 0; i < 6; i++) { p.paso([0, 0]); if (p.eventos.some((e) => e.tipo === "clic")) clic = true; }
  afirma(clic && p.proyectiles.length === antes, "sin virotes: clic y nada");
}
// 6. Coraje: se gasta en la postura, el doble de rápido pegado al rival; a cero se le cae la ballesta y entra en pánico
{
  const { p, c } = partida(180, 490);
  enPostura(p, c);
  const a = c.recursos.coraje; esperar(p, 50);
  const lejos = a - c.recursos.coraje;
  const q = partida(300, 340);
  enPostura(q.p, q.c);
  const b = q.c.recursos.coraje; esperar(q.p, 50);
  const pegado = b - q.c.recursos.coraje;
  afirma(pegado >= lejos * 2, `pegado al rival el coraje se va al menos el doble de rápido (${pegado} contra ${lejos})`);
  q.c.recursos.coraje = 5;
  let golpe = "";
  for (let i = 0; i < 4; i++) { q.p.paso([0, 0]); if (q.c.estado === "ataque") golpe = q.c.golpe!; }
  afirma(golpe === "esp_k_cae" && q.c.recursos.panico === 1 && q.c.recursos.postura === 0, "sin coraje se le escurre la ballesta y entra en pánico");
  esperar(q.p, 50);
  afirma(meter(q.p, q.c, DESENFUNDAR, 10) !== "esp_lado", "en pánico no puede desenfundar");
  q.c.recursos.coraje = 400; esperar(q.p, 2);
  afirma(q.c.recursos.panico === 0, "con un tercio de coraje se le pasa el pánico");
}
// 7. Fuera de la postura el coraje se recupera, más lejos del rival
{
  const { p, c } = partida(180, 490);
  c.recursos.coraje = 500; esperar(p, 30);
  afirma(c.recursos.coraje > 500, "enfundado y lejos, el coraje vuelve");
}
// 8. Marca del cazador (←→ tocado): marca al rival; con el atrás mantenido no sale
{
  const { p, c, r } = partida(300, 400);
  afirma(meter(p, c, [0, IZQ, IZQ, DER | LIG], 0) === "esp_neutral", "←→ tocado + Ligero lanza la marca");
  let marcado = false;
  for (let i = 0; i < 60; i++) { p.paso([0, 0]); if (p.marca(r, "cazado", 0)) marcado = true; }
  afirma(marcado, "la marca da y el rival queda marcado");
  const q = partida();
  afirma(meter(q.p, q.c, [...Array(30).fill(IZQ), DER | LIG], 0) !== "esp_neutral", "andar hacia atrás y luego golpear hacia delante no saca la marca");
}
// 9. Contra el marcado, la mira se asienta al instante y el virote hace un 30 % más; si a Cassius le pegan, la marca se pierde
{
  const { p, c, r } = partida(180, 490);
  p.ponerMarca(r, "cazado", 0, 300);
  enPostura(p, c);
  afirma(c.recursos.mira === 120, "con el rival marcado la mira está asentada");
  const antes = r.porcentaje;
  meter(p, c, [MED], 0);
  for (let i = 0; i < 40 && r.porcentaje === antes; i++) p.paso([0, 0]);
  afirma(r.porcentaje - antes === Math.round(6 * 1.3), `al marcado el virote le hace un 30 % más (${r.porcentaje - antes})`);
  const q = partida(300, 330);
  q.p.ponerMarca(q.r, "cazado", 0, 300);
  enPostura(q.p, q.c);
  meter(q.p, q.c, [], 4, MED);   // el maniquí le pega
  for (let i = 0; i < 20; i++) q.p.paso([0, MED]);
  afirma(!q.p.marca(q.r, "cazado", 0) && q.c.recursos.postura === 0, "al recibir pierde la postura y la marca");
}
// 10. «¡Cúbreme!» (↓·↓ en la postura): cuesta medio segmento y se come el siguiente golpe entero
{
  const { p, c, r } = partida(300, 330);
  c.medidor = 100;
  enPostura(p, c);
  c.recursos.coraje = 1000;
  afirma(meter(p, c, [ABA, 0, ABA | LIG], 0) === "esp_abajo", "↓·↓ en la postura es «¡Cúbreme!»");
  afirma(c.medidor === 50, "cuesta medio segmento");
  const antes = c.porcentaje;
  for (let i = 0; i < 30; i++) p.paso([0, MED]);
  afirma(c.porcentaje === antes || p.marca(c, "cubierto") === null, "el señuelo se come el primer golpe");
  void r;
}
{
  const { p, c } = partida(180, 490);
  c.recursos.virotes = 2;
  afirma(meter(p, c, [ABA, 0, ABA | LIG], 0) === "esp_k_recarga", "↓·↓ fuera de la postura recarga");
}
// 11. Golpes a la carrera (27-dic-2026): Ligero el empujón, Medio el resbalón y Fuerte el tropezón (ya no es ↓↘→)
{
  const carrera = (b: number) => { const a = partida(180, 560); esperar(a.p, 18, DER | COR); afirma(a.c.estado === "correr", "corre"); return { a, g: meter(a.p, a.c, [DER | COR | b], 30) }; };
  afirma(carrera(LIG).g === "carrera", "Ligero corriendo es el empujón");
  const m = carrera(MED);
  afirma(m.g === "esp_k_resbalon", "Medio corriendo es el resbalón");
  const f = carrera(FUE);
  afirma(f.g === "esp_k_tropezon", "Fuerte corriendo es el tropezón");
  afirma(f.a.c.estado === "ataque" && f.a.c.golpe === "esp_k_tropezon", "sigue tirado en el suelo (recuperación larga)");
  const q = partida(160, 490);
  afirma(meter(q.p, q.c, [ABA, ABA | DER, DER | LIG], 30) !== "esp_k_tropezon", "↓↘→ ya no es el tropezón");
}
// 12. Golpe del céfiro (media luna): atraviesa sin que le peguen y el siguiente virote pega más
{
  const { p, c, r } = partida(300, 360);
  afirma(meter(p, c, [IZQ, ABA | IZQ, ABA, ABA | DER, DER | LIG], 0) === "esp_k_cefiro", "←↙↓↘→ + Ligero es el céfiro");
  esperar(p, 6);
  afirma(p.invulnerable(c), "es invulnerable mientras cruza");
  esperar(p, 30);
  afirma(c.x > r.x, "ha cruzado al rival");
  afirma(c.recursos.cefiro === 1, "el siguiente virote va potenciado");
}
// 13. Zancada (↓↙←↖): hacia atrás y arriba
{
  const { p, c } = partida(400, 490);
  const x0 = c.x, y0 = c.y;
  afirma(meter(p, c, [ABA, ABA | IZQ, IZQ, IZQ | ARR | LIG], 0) === "esp_arriba", "↓↙←↖ + Ligero es la Zancada");
  esperar(p, 14);
  afirma(c.x < x0 && c.y < y0 - 30 * U, "sube y se va hacia atrás");
}
// 14. Burla: le devuelve coraje
{
  const { p, c } = partida(180, 490);
  c.recursos.coraje = 200;
  afirma(meter(p, c, [BUR], 0) === "burla", "la burla sale");
  esperar(p, 70);
  afirma(c.recursos.coraje >= 500, "presumir le devuelve coraje");
}
// 15. Definitiva: sin virotes no sale; con ellos vacía el cargador sobre el rival
{
  const { p, c } = partida(180, 490);
  c.medidor = 300; c.recursos.virotes = 0;
  meter(p, c, [ABA, ABA | DER, DER | MED | FUE], 4);
  afirma(c.golpe !== "definitiva" && c.medidor === 300, "sin virotes no sale la definitiva");
  const q = partida(180, 490);
  q.c.medidor = 300;
  afirma(meter(q.p, q.c, [ABA, ABA | DER, DER | MED | FUE], 0) === "definitiva", "con virotes sale «Sin Perdón»");
  esperar(q.p, 160);
  afirma(q.c.recursos.virotes === 0, "vacía el cargador entero");
}
// 16. En la postura anda a la mitad y no corre
{
  const { p, c } = partida(180, 490);
  enPostura(p, c);
  const x0 = c.x; esperar(p, 30, DER); const conPostura = c.x - x0;
  const q = partida(180, 490);
  const y0 = q.c.x; esperar(q.p, 30, DER); const sin = q.c.x - y0;
  afirma(conPostura > 0 && conPostura < sin * 0.7, `en la postura anda más despacio (${conPostura} contra ${sin})`);
  afirma(c.estado !== "correr", "en la postura no corre");
  esperar(p, 5, SAL);
  afirma(c.recursos.postura === 0, "saltar le quita la postura");
}
// 17. Pasivas: Asesino de colosos (+1 a quien tiene 50 % o más)
{
  const { p, c, r } = partida(180, 490);
  r.porcentaje = 60;
  enPostura(p, c);
  c.recursos.mira = 40;
  meter(p, c, [MED], 0);
  for (let i = 0; i < 40 && r.porcentaje === 60; i++) p.paso([0, 0]);
  afirma(r.porcentaje - 60 === 7, `con 60 % el virote hace 6 + 1 (${r.porcentaje - 60})`);
}
// 18. Determinismo: mismas entradas, mismo resultado
{
  const corre = () => {
    const { p, c } = partida(200, 480, 9);
    enPostura(p, c);
    meter(p, c, [MED], 10); esperar(p, 30, MED); meter(p, c, [0, IZQ, IZQ, DER | LIG], 30);
    return p.instantanea();
  };
  afirma(corre() === corre(), "dos partidas iguales dan el mismo estado");
}

// 19. La CPU puede llevarlo: Cassius contra Torvrena, CPU contra CPU, sin romperse y llegando a disparar
{
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: CASSIUS, equipo: 0 }, { pj: TORVRENA, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 5 });
  const ia = [new IABasica(3), new IABasica(3)];
  let disparos = 0, error = "";
  try {
    for (let i = 0; i < 6000 && !p.fin; i++) {
      p.paso([ia[0].decidir(p, 0), ia[1].decidir(p, 1)]);
      disparos += p.eventos.filter((e) => e.tipo === "virote" && e.idx === 0).length;
    }
  } catch (e) { error = String(e); }
  afirma(!error, "CPU contra CPU sin errores " + error);
  afirma(disparos > 0, `la CPU dispara con Cassius (${disparos})`);
}

// 20. Recarga virote a virote: cualquier acción la corta y se queda con los que ya metió
{
  const { p, c } = partida(180, 490);
  enPostura(p, c);
  c.recursos.virotes = 0;
  meter(p, c, [LIG], 0);
  esperar(p, 45);
  afirma(c.recursos.virotes === 1, `a medio segundo, un virote (${c.recursos.virotes})`);
  p.paso([MED, 0]); esperar(p, 3);
  afirma(c.golpe === "esp_k_disparo", "disparar corta la recarga");
  esperar(p, 30);
  afirma(c.recursos.virotes === 0, "y dispara el que había metido");
}
// 21. El coraje: la ballesta lo gasta, recibir golpes también, y solo se recupera con una decisión u oportunidad
{
  const { p, c } = partida(180, 490);
  const c0 = c.recursos.coraje;
  esperar(p, 60);
  afirma(c.recursos.coraje === c0, "lleno y enfundado no cambia");
  enPostura(p, c);
  afirma(c.recursos.coraje < c0 - 40, `desenfundar y estar en la postura lo gastan (${c.recursos.coraje})`);
  const antes = c.recursos.coraje;
  meter(p, c, [MED], 30);
  afirma(c.recursos.coraje <= antes - 70, `cada disparo gasta 70 o más (${antes} → ${c.recursos.coraje})`);
  // descansar enfundado lejos del rival lo recupera, pero no si le acaban de pegar
  const z = partida(180, 490);
  z.c.recursos.coraje = 400; z.c.recursos.calma = z.p.tick + 120;
  esperar(z.p, 60);
  afirma(z.c.recursos.coraje === 400, "si le acaban de pegar, no se recompone");
  esperar(z.p, 90);
  afirma(z.c.recursos.coraje > 400, "pasado el susto y lejos del rival, se recompone");
  const q = partida(300, 340);
  q.c.recursos.coraje = 400;
  esperar(q.p, 60);
  afirma(q.c.recursos.coraje === 400, "con el rival encima no se recompone");
}
// 22. Con poco coraje la carga no pasa del nivel 1 (le tiembla el pulso)
{
  const { p, c } = partida(180, 490);
  enPostura(p, c);
  c.recursos.coraje = 280;
  esperar(p, 80, MED); p.paso([0, 0]); p.paso([0, 0]);
  afirma(virotes(p)[0]?.dano === 9, `con poco coraje el disparo se queda en el nivel 1 (${virotes(p)[0]?.dano})`);
}

console.log(`${ok} bien, ${fallos} mal`);
if (fallos) process.exit(1);
