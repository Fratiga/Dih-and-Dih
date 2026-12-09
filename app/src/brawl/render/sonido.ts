/* Brawl: sonido sintetizado con Web Audio, sin archivos (como Estocatta), así no gasta ancho de banda.
   Cada sonido son unos pocos osciladores y ruido filtrado con su envolvente. Se puede apagar desde el
   menú; se guarda en el navegador. El audio se crea en la primera pulsación (lo exigen los navegadores). */

let ctx: AudioContext | null = null;
let maestro: GainNode | null = null;
let ruidoBuf: AudioBuffer | null = null;
let activo = (() => { try { return localStorage.getItem("brawlSonido") !== "0"; } catch { return true; } })();

export function sonidoActivo(): boolean { return activo; }
export function ponerSonido(si: boolean): void {
  activo = si;
  try { localStorage.setItem("brawlSonido", si ? "1" : "0"); } catch { /* sin almacenamiento */ }
  if (maestro) maestro.gain.value = si ? 0.55 : 0;
}
/* Llamar desde una pulsación del usuario (Empezar): crea o reanuda el audio */
export function despertarAudio(): void {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      maestro = ctx.createGain(); maestro.gain.value = activo ? 0.55 : 0;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4;
      maestro.connect(comp); comp.connect(ctx.destination);
      const n = ctx.sampleRate;
      ruidoBuf = ctx.createBuffer(1, n, ctx.sampleRate);
      const d = ruidoBuf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") void ctx.resume();
  } catch { ctx = null; }
}

function listo(): AudioContext | null { return activo && ctx && maestro && ctx.state === "running" ? ctx : null; }

/* Tono con caída de frecuencia opcional (de f a hasta) */
function tono(f: number, dur: number, tipo: OscillatorType, vol: number, hasta = 0, retraso = 0): void {
  const a = listo(); if (!a) return;
  const t0 = a.currentTime + retraso;
  const o = a.createOscillator(), g = a.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t0);
  if (hasta) o.frequency.exponentialRampToValueAtTime(Math.max(20, hasta), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(maestro!); o.start(t0); o.stop(t0 + dur + 0.03);
}
/* Ruido filtrado: filtro de paso de banda (o bajo/alto) que puede barrer de f a hasta */
function ruido(dur: number, vol: number, f: number, tipo: BiquadFilterType = "bandpass", hasta = 0, q = 1, retraso = 0): void {
  const a = listo(); if (!a || !ruidoBuf) return;
  const t0 = a.currentTime + retraso;
  const s = a.createBufferSource(); s.buffer = ruidoBuf;
  const fl = a.createBiquadFilter(); fl.type = tipo; fl.Q.value = q; fl.frequency.setValueAtTime(f, t0);
  if (hasta) fl.frequency.exponentialRampToValueAtTime(hasta, t0 + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(fl); fl.connect(g); g.connect(maestro!);
  s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.03);
}

/* Golpe según su fuerza (velocidad del lanzamiento): de un chasquido seco a un estampido grave */
export function sonidoGolpe(fuerza: number): void {
  const k = Math.min(1, fuerza / 10);
  ruido(0.05 + k * 0.08, 0.35 + k * 0.3, 1400 - k * 700, "bandpass", 0, 0.8);
  tono(170 - k * 60, 0.09 + k * 0.18, "sine", 0.5 + k * 0.3, 45);
  if (k > 0.6) { ruido(0.04, 0.3, 3200, "highpass"); tono(90, 0.3, "triangle", 0.35, 35, 0.01); }
}

export const SON = {
  // la hoja de la hachuela al acertar: filo metálico que corta
  // la cuerda de la ballesta: un chasquido seco y una vibración corta
  virote: () => { ruido(0.04, 0.3, 2600, "bandpass", 1800, 3); tono(420, 0.09, "triangle", 0.12, 160); },
  // sin virotes: el clic del gatillo
  clic: () => { tono(3200, 0.02, "square", 0.08); tono(2200, 0.02, "square", 0.06, 0, 0.05); },
  tajo: () => { ruido(0.12, 0.3, 5000, "bandpass", 1600, 2); tono(1900, 0.08, "triangle", 0.12, 900); },
  // silbido de un golpe al soltarlo (más grave y largo cuanto más fuerte)
  silbido: (fuerte: number) => ruido(0.1 + fuerte * 0.1, 0.12 + fuerte * 0.08, 500, "bandpass", 2600 - fuerte * 900, 1.6),
  bloqueo: () => { tono(780, 0.09, "square", 0.12, 420); ruido(0.05, 0.15, 2400, "highpass"); },
  parada: () => { tono(1900, 0.22, "triangle", 0.2, 2800); tono(1300, 0.18, "square", 0.07, 1900, 0.03); },
  guardiaRota: () => { ruido(0.3, 0.35, 3000, "highpass", 900); tono(600, 0.35, "square", 0.12, 120); },
  agarre: () => ruido(0.06, 0.25, 700, "lowpass"),
  choque: () => { tono(1500, 0.14, "square", 0.1, 700); tono(2300, 0.1, "triangle", 0.08, 900, 0.01); },
  // arpón: el lanzamiento silba y al clavarse suena la cadena
  enganche: () => { tono(2600, 0.05, "square", 0.08); tono(3300, 0.05, "square", 0.06, 0, 0.04); tono(2900, 0.05, "square", 0.05, 0, 0.08); ruido(0.08, 0.15, 4200, "highpass"); },
  cadena: () => { for (let i = 0; i < 6; i++) tono(2400 + (i % 3) * 400, 0.035, "square", 0.05, 0, i * 0.035); ruido(0.2, 0.12, 3500, "bandpass", 1800, 3); },
  // trampa que se cierra: chasquido metálico con resonancia
  trampa: () => { ruido(0.05, 0.4, 3000, "highpass"); tono(900, 0.22, "square", 0.16, 280); tono(1450, 0.3, "triangle", 0.1, 1400, 0.01); tono(70, 0.2, "sine", 0.4, 40); },
  estudio: () => { tono(1320, 0.12, "triangle", 0.08); tono(1760, 0.2, "triangle", 0.07, 0, 0.09); },
  armadura: () => { tono(300, 0.16, "square", 0.14, 180); ruido(0.08, 0.2, 900, "bandpass"); },
  recoger: () => { tono(2200, 0.05, "square", 0.05); tono(2900, 0.07, "triangle", 0.05, 0, 0.04); },
  salto: () => ruido(0.12, 0.08, 400, "bandpass", 1400, 1),
  aterrizaje: (fuerte: boolean) => { tono(fuerte ? 110 : 90, 0.12, "sine", fuerte ? 0.4 : 0.22, 45); ruido(0.06, fuerte ? 0.2 : 0.1, 500, "lowpass"); },
  paso: () => { tono(85, 0.05, "sine", 0.12, 50); ruido(0.03, 0.05, 700, "lowpass"); },
  tech: () => { tono(1200, 0.06, "square", 0.08, 1800); },
  ko: () => { ruido(0.5, 0.5, 1200, "lowpass", 120); tono(160, 0.6, "sawtooth", 0.22, 35); tono(80, 0.7, "sine", 0.5, 30); },
  definitiva: () => { tono(220, 0.6, "sawtooth", 0.15, 880); ruido(0.6, 0.15, 300, "bandpass", 3000, 2); },
  cancelacion: () => { tono(990, 0.1, "square", 0.08, 1480); },
};
