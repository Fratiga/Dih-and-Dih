/* Sonido de La Hueste de los Dados: todo sintetizado con Web Audio (sin archivos, sin gastar ancho de banda).
   Nada suena hasta el primer clic. M silencia. Un fondo de hoguera suave en el campamento. */

type Efecto = "clic" | "hover" | "dado" | "dadoCae" | "golpe" | "golpeFuerte" | "muere" | "cura" | "escudo" | "entra" | "fragua" | "funde"
  | "victoria" | "derrota" | "cuerno" | "pagina" | "elige" | "error" | "botin" | "paso" | "veneno" | "aturde" | "yunque" | "dadoMesa";

class Sonido {
  ctx: AudioContext | null = null;
  bus: GainNode | null = null;
  silencio = false;
  private fuego: { fuente: AudioBufferSourceNode; gan: GainNode } | null = null;
  private ruido: AudioBuffer | null = null;

  iniciar(): void {
    if (this.ctx) return;
    try { this.ctx = new AudioContext(); } catch { return; }
    this.bus = this.ctx.createGain();
    this.bus.gain.value = this.silencio ? 0 : 0.55;
    this.bus.connect(this.ctx.destination);
    const n = this.ctx.sampleRate * 2;
    this.ruido = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = this.ruido.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }

  alternar(): boolean {
    this.silencio = !this.silencio;
    if (this.bus && this.ctx) this.bus.gain.setTargetAtTime(this.silencio ? 0 : 0.55, this.ctx.currentTime, 0.05);
    return this.silencio;
  }

  private tono(f: number, dur: number, tipo: OscillatorType, vol: number, desde = 0, hasta?: number): void {
    if (!this.ctx || !this.bus) return;
    const t = this.ctx.currentTime + desde;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(f, t);
    if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.bus);
    o.start(t); o.stop(t + dur + 0.02);
  }

  private chasquido(dur: number, vol: number, filtro: number, desde = 0, q = 1): void {
    if (!this.ctx || !this.bus || !this.ruido) return;
    const t = this.ctx.currentTime + desde;
    const s = this.ctx.createBufferSource();
    s.buffer = this.ruido;
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass"; f.frequency.value = filtro; f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.bus);
    s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }

  tocar(e: Efecto, fuerza = 1): void {
    if (!this.ctx) return;
    switch (e) {
      // los del campamento, muy bajos: se oyen de fondo
      case "yunque": this.tono(1320, 0.18, "triangle", 0.018, 0, 1240); this.chasquido(0.04, 0.05, 3200, 0, 6); break;
      case "dadoMesa": this.chasquido(0.03, 0.06, 2400, 0, 4); this.chasquido(0.03, 0.04, 2000, 0.07, 4); break;
      case "clic": this.chasquido(0.05, 0.25, 1800, 0, 3); this.tono(320, 0.06, "square", 0.04); break;
      case "hover": this.chasquido(0.03, 0.06, 2600, 0, 5); break;
      case "pagina": this.chasquido(0.18, 0.12, 900, 0, 0.7); break;
      case "dado": for (let i = 0; i < 3; i++) this.chasquido(0.035, 0.22, 2200 + Math.random() * 1600, i * (0.05 + Math.random() * 0.05), 4); break;
      case "dadoCae": this.chasquido(0.06, 0.35, 1400, 0, 2); this.tono(180, 0.08, "triangle", 0.12); break;
      case "golpe": this.chasquido(0.09, 0.35 * fuerza, 700, 0, 1.2); this.tono(140, 0.09, "triangle", 0.12 * fuerza, 0, 70); break;
      case "golpeFuerte": this.chasquido(0.16, 0.5, 500, 0, 0.8); this.tono(110, 0.18, "sawtooth", 0.12, 0, 50); break;
      case "muere": this.tono(300, 0.35, "square", 0.06, 0, 70); this.chasquido(0.25, 0.18, 400, 0.05, 0.6); break;
      case "cura": [523, 659, 784].forEach((f, i) => this.tono(f, 0.18, "sine", 0.07, i * 0.06)); break;
      case "escudo": this.tono(880, 0.2, "triangle", 0.08, 0, 660); this.chasquido(0.08, 0.2, 3000, 0, 6); break;
      case "entra": this.tono(220, 0.1, "square", 0.05, 0, 330); break;
      case "veneno": this.tono(200, 0.2, "sine", 0.06, 0, 120); this.chasquido(0.15, 0.08, 1200, 0, 8); break;
      case "aturde": [880, 740, 880].forEach((f, i) => this.tono(f, 0.08, "square", 0.04, i * 0.07)); break;
      case "fragua": this.tono(1180, 0.6, "triangle", 0.12, 0, 1100); this.tono(2360, 0.4, "sine", 0.05); this.chasquido(0.12, 0.4, 2500, 0, 2); break;
      case "funde": this.chasquido(0.6, 0.12, 300, 0, 0.5); this.tono(90, 0.5, "sine", 0.08, 0, 60); break;
      case "cuerno": this.tono(196, 0.5, "sawtooth", 0.08, 0); this.tono(294, 0.7, "sawtooth", 0.07, 0.35); break;
      case "victoria": [392, 523, 659, 784, 1046].forEach((f, i) => this.tono(f, i === 4 ? 0.6 : 0.16, "square", 0.06, i * 0.11)); break;
      case "derrota": [330, 262, 196, 147].forEach((f, i) => this.tono(f, 0.35, "triangle", 0.09, i * 0.22)); break;
      case "botin": this.tono(988, 0.12, "square", 0.05); this.tono(1318, 0.25, "square", 0.05, 0.08); break;
      case "elige": this.tono(660, 0.08, "square", 0.05); this.tono(880, 0.12, "square", 0.05, 0.06); break;
      case "error": this.tono(150, 0.2, "square", 0.07); break;
      case "paso": this.chasquido(0.05, 0.12, 600, 0, 1.5); break;
    }
  }

  /** El crepitar de la hoguera de fondo */
  hoguera(encender: boolean): void {
    if (!this.ctx || !this.bus || !this.ruido) return;
    if (encender && !this.fuego) {
      const s = this.ctx.createBufferSource();
      s.buffer = this.ruido; s.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 520;
      const g = this.ctx.createGain(); g.gain.value = 0;
      s.connect(f).connect(g).connect(this.bus);
      s.start();
      g.gain.setTargetAtTime(0.05, this.ctx.currentTime, 0.6);
      this.fuego = { fuente: s, gan: g };
      const crepita = () => {
        if (!this.fuego) return;
        if (Math.random() < 0.6) this.chasquido(0.02 + Math.random() * 0.03, 0.05 + Math.random() * 0.08, 1500 + Math.random() * 2500, 0, 3);
        window.setTimeout(crepita, 90 + Math.random() * 400);
      };
      crepita();
    } else if (!encender && this.fuego) {
      const f = this.fuego;
      this.fuego = null;
      f.gan.gain.setTargetAtTime(0, this.ctx.currentTime, 0.3);
      window.setTimeout(() => { try { f.fuente.stop(); } catch { /* ya parada */ } }, 1500);
    }
  }
}

export const sonido = new Sonido();
