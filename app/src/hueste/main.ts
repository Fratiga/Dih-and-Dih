import "./hueste.css";
import Phaser from "phaser";
import { Shell, h } from "./shell.ts";
import { api, haySesion, LOCAL, ErrorHueste } from "./api.ts";
import { cargarAtlas, cargarCampamento, ANCHO, ALTO, RAIZ } from "./arte.ts";
import { registrarIconos } from "./props.ts";
import { Campamento } from "./escenas/Campamento.ts";
import { Batalla } from "./escenas/Batalla.ts";
import { pantallaTitulo, pantallaCampamento } from "./ui/campamento.ts";
import { pantallaColeccion } from "./ui/coleccion.ts";
import { pantallaFragua } from "./ui/fragua.ts";
import { pantallaMando } from "./ui/mando.ts";
import { pantallaRuta } from "./ui/ruta.ts";
import { pantallaBatalla } from "./ui/batalla.ts";
import { pantallaFin, pantallaCronica } from "./ui/fin.ts";

declare global {
  interface Window { CartasCliente?: { cargarDefiniciones: (editar: boolean) => Promise<boolean> }; hueste?: Shell }
}

/* Página escondida: solo la abre el admin (el servidor además cierra cada función mientras 'hueste_publico' sea false). */
function permitido(): boolean {
  if (import.meta.env.DEV || LOCAL) return true;
  try { return localStorage.getItem("compendioAdmin") === "1"; } catch { return false; }
}

const texto = (t: string) => { const el = document.getElementById("hu-carga-texto"); if (el) el.textContent = t; };

async function arrancar(): Promise<void> {
  if (!permitido()) { location.replace(RAIZ + "minijuegos.html"); return; }
  texto("Afilando las letras…");
  await Promise.all(['24px "Jacquarda Bastarda 9"', '16px "Pixelify Sans"', '700 16px "Pixelify Sans"'].map((f) => document.fonts.load(f).catch(() => null)));
  texto("Desenrollando las figuras…");
  await Promise.all([cargarAtlas(), cargarCampamento()]);
  registrarIconos();
  const shell = new Shell();
  window.hueste = shell;
  if (!(await haySesion())) {
    document.getElementById("hu-carga")?.classList.add("fuera");
    shell.ui.append(h("section", { clase: "hu-sin-sesion hu-pergamino" },
      h("h1", { clase: "hu-titulo" }, "La hueste no te conoce"),
      h("p", {}, "Para fabricar dados y salir de expedición tienes que iniciar sesión en el compendio."),
      h("a", { clase: "hu-btn hu-btn-grande", href: RAIZ + "index.html" }, h("span", { clase: "hu-btn-txt" }, "Ir a iniciar sesión"))));
    return;
  }
  texto("Contando a la hueste…");
  try {
    await shell.refrescar();
  } catch (err) {
    document.getElementById("hu-carga")?.classList.add("fuera");
    shell.ui.append(h("section", { clase: "hu-sin-sesion hu-pergamino" },
      h("h1", { clase: "hu-titulo" }, "El campamento está cerrado"),
      h("p", {}, err instanceof ErrorHueste ? err.message : "No se pudo hablar con el servidor."),
      h("a", { clase: "hu-btn hu-btn-grande", href: RAIZ + "minijuegos.html" }, h("span", { clase: "hu-btn-txt" }, "Volver a los minijuegos"))));
    return;
  }
  // Las fotos de las cartas (para la fragua): no hace falta esperarlas
  void window.CartasCliente?.cargarDefiniciones(false).catch(() => false);

  shell.registrar("titulo", pantallaTitulo, "Campamento");
  shell.registrar("campamento", pantallaCampamento, "Campamento");
  shell.registrar("coleccion", pantallaColeccion, "Campamento");
  shell.registrar("fragua", pantallaFragua, "Campamento");
  shell.registrar("mando", pantallaMando, "Campamento");
  shell.registrar("cronica", pantallaCronica, "Campamento");
  shell.registrar("ruta", pantallaRuta, "Campamento");
  shell.registrar("batalla", pantallaBatalla, "Batalla", (s) => s.exp?.zona ?? "mravec");
  shell.registrar("fin", pantallaFin, "Campamento");

  texto("Encendiendo la hoguera…");
  const juego = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "hu-juego",
    width: ANCHO,
    height: ALTO,
    backgroundColor: "#1f1d2b",
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    scale: { mode: Phaser.Scale.ENVELOP, autoCenter: Phaser.Scale.CENTER_BOTH },
    fps: { target: 60, limit: 60 },
    audio: { noAudio: true },
    scene: [],
    banner: false,
  });
  shell.juego = juego;
  juego.scene.add("Campamento", Campamento, false);
  juego.scene.add("Batalla", Batalla, false);
  await new Promise<void>((r) => juego.events.once("ready", () => r()));
  document.getElementById("hu-carga")?.classList.add("fuera");
  if (shell.exp) await shell.ir("titulo");
  else await shell.ir("titulo");
  void api;
}

void arrancar();
