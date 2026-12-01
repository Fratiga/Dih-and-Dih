/* Brawl, sistema de cuerpo: informe de cada animación (dónde caen la mano y el arma en cada pose clave, avisos
   de anatomía y aviso de rigidez). No falla nunca: los avisos se revisan a ojo en el visor.
   Uso: node tests/brawl-cuerpo.ts [personaje] [animación] */
import { CUERPOS } from "../src/brawl/cuerpo/personajes/index.ts";
import { posesClave, resolver } from "../src/brawl/cuerpo/resolver.ts";
import { avisosAnimacion, rigidez } from "../src/brawl/cuerpo/avisos.ts";

const [soloPer, soloAn] = process.argv.slice(2);
for (const per of CUERPOS) {
  if (soloPer && per.id !== soloPer) continue;
  const { ox, oy } = per.lienzo;
  const r = (v: number[]) => `(${(v[0] - ox).toFixed(0)},${(v[1] - oy).toFixed(0)})`;
  for (const an of Object.values(per.animaciones)) {
    if (soloAn && an.id !== soloAn) continue;
    console.log(`\n== ${per.nombre} · ${an.nombre} (${an.total} fotogramas${an.activo ? `, golpea ${an.activo[0]}-${an.activo[1]}` : ""})`);
    posesClave(per, an).forEach((p, i) => {
      const h = resolver(per, p).h;
      const partes = Object.values(h).filter((b) => /^(brazo|antebrazo|arma|cabeza)/.test(b.id)).map((b) => `${b.id} ${r(b.f)}`);
      console.log(`  ${i + 1}. ${an.claves[i].nota ?? ""} (f${an.claves[i].t}): raíz ${r(h[per.esqueleto.raiz].o)} · ${partes.join(" · ")}`);
    });
    const grupos = new Map<string, number[]>();
    for (const a of avisosAnimacion(per, an)) { const k = (a.grave ? "GRAVE " : "") + a.texto.replace(/-?[\d.]+/g, "#"); grupos.set(k, [...(grupos.get(k) ?? []), a.t]); }
    for (const [k, ts] of grupos) console.log(`  aviso: ${k} · f${ts.join(",")}`);
    const rg = rigidez(per, an);
    console.log(`  ${rg.aviso ?? "sin aviso de rigidez"}`);
  }
}
