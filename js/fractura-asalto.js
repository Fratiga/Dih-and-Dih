/* =============================================================================
   LA FRACTURA: CONQUISTA. Cómo juega la máquina un asalto (el tablero lo monta FracturaMotor.crearAsalto).
   - Quien ataca: llama refuerzos y dispara la catapulta en cuanto puede, busca el camino más barato al torreón contando
     la piedra que hay que romper (con escalas, subirse a la muralla sale barato; con el puente subido, la puerta no
     cuenta), pega a quien tenga a tiro, abre la puerta desde dentro si llega, rompe lo que le cierra el paso y, si
     puede, se planta en el torreón.
   - Quien defiende: sigue la conducta que dejó el dueño del lugar (aguantar en la muralla, salir a por ellos, emboscada
     o proteger al capitán). Si un atacante puede llegar al torreón, el más cercano lo tapa.
   Nada da por hecho la forma del tablero: todo sale de est.asalto (torreón, recinto, puerta, puente, llegada).
============================================================================= */
(function (raiz) {
  const D = raiz.FRACTURA_DATOS || (typeof require !== "undefined" ? require("./fractura-datos.js") : null);
  const FM = raiz.FracturaMotor || (typeof require !== "undefined" ? require("./fractura-motor.js") : null);
  const { TERRENOS } = D;
  const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

  /* Lo que cuesta llegar al torreón desde cada casilla, para quien ataca */
  function campoAtaque(est) {
    const W = est.ancho, H = est.alto, A = est.asalto, T = A.torreon, asedio = A.asedio || {};
    const coste = (x, y) => {
      const c = est.casillas[y][x];
      const m = FM.estructuraEn(est, x, y);
      if (m && m.dueno !== A.atacante) {
        if (m.est === "poterna" && !A.poternaVista) return 99;
        if (m.est === "puerta" && A.puente && !A.puenteBajado) return 60;            // tapada por el puente: casi imposible
        if (m.est === "muralla" && asedio.escalas) return 4;                           // se sube por la escala
        return 2 + Math.ceil(m.hp / 3);
      }
      if (A.puente && !A.puenteBajado && x === A.puente.x && y === A.puente.y) return 99;
      const mv = TERRENOS[c.t].mov;
      return mv > 0 ? mv : 99;
    };
    const d = new Array(W * H).fill(1e9);
    d[T.y * W + T.x] = 0;
    const cola = [[T.x, T.y]];
    while (cola.length) {
      cola.sort((a, b) => d[a[1] * W + a[0]] - d[b[1] * W + b[0]]);
      const [x, y] = cola.shift(), dv = d[y * W + x];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const nv = dv + coste(nx, ny);
        if (nv < d[ny * W + nx]) { d[ny * W + nx] = nv; cola.push([nx, ny]); }
      }
    }
    return (x, y) => d[y * W + x];
  }

  function jugarTurno(est, j, aplicar) {
    aplicar = aplicar || (acc => FM.aplicar(est, acc));
    const A = est.asalto, ataca = j === A.atacante;
    const enemigos = () => Object.values(est.unidades).filter(w => w.dueno >= 0 && FM.hostil(est, w.dueno, j) && FM.veUnidad(est, j, w));
    const pegar = u => {
      if (u.atacado || !est.unidades[u.uid]) return false;
      const ts = enemigos().filter(t => !FM.razonNoAtacar(est, u, t)).sort((a, b) => a.hp - b.hp);
      if (!ts.length) return false;
      return aplicar({ t: "atacar", uid: u.uid, x: ts[0].x, y: ts[0].y }).ok;
    };
    const mover = (u, valor) => {
      if (!est.unidades[u.uid] || u.pm <= 0) return false;
      const info = FM.alcanzables(est, u);
      let mejor = null;
      const actual = valor(u.x, u.y);
      info.destinos.forEach(n => { const v = valor(n.x, n.y); if (v < actual - 0.01 && (!mejor || v < mejor.v)) mejor = { x: n.x, y: n.y, v }; });
      return mejor ? aplicar({ t: "mover", uid: u.uid, x: mejor.x, y: mejor.y }).ok : false;
    };
    const mios = () => FM.unidadesDe(est, j).filter(() => est.ganador === null);
    const dentro = p => FM.dentroRecinto(est, p);
    if (ataca) {
      // Lo de todo el asedio: refuerzos y catapulta en cuanto se pueda
      if (A.reserva && A.reserva.length && est.turno >= A.refuerzos.proximo) aplicar({ t: "refuerzos" });
      if (A.asedio && A.asedio.catapulta && est.turno >= (A.catapultaProxima || 1)) aplicar({ t: "catapulta" });
      const campo = campoAtaque(est);
      // Edificios del patio que aún no son suyos, por orden de interés; uno por soldado y turno
      const ORDEN_ED = ["cuartel", "almacen", "herreria", "capilla", "establos"];
      const edificios = (A.zonas || []).filter(z => z.edificio && ORDEN_ED.includes(z.tipo) && A.zonaDe && A.zonaDe[z.id] !== j).sort((a, b) => ORDEN_ED.indexOf(a.tipo) - ORDEN_ED.indexOf(b.tipo));
      const aEdificio = u => {
        if (!dentro(u) || !edificios.length) return false;
        const info = FM.alcanzables(est, u);
        for (let i = 0; i < edificios.length; i++) {
          const z = edificios[i], p = (z.casillas || []).find(q => info.destinos.has(FM.clave(q.x, q.y)) && !FM.unidadEn(est, q.x, q.y));
          if (p && aplicar({ t: "mover", uid: u.uid, x: p.x, y: p.y }).ok) { edificios.splice(i, 1); return true; }
        }
        return false;
      };
      mios().sort((a, b) => FM.ef(est, b).alc - FM.ef(est, a).alc).forEach(u => {
        if (est.ganador !== null || !est.unidades[u.uid]) return;
        const T = A.torreon;
        const lejos = FM.ef(est, u).alc > 1;
        if (!FM.unidadEn(est, T.x, T.y)) { const info = FM.alcanzables(est, u); if (info.destinos.has(FM.clave(T.x, T.y))) { aplicar({ t: "mover", uid: u.uid, x: T.x, y: T.y }); return; } }
        // Dentro y junto a la puerta: abrirla o bajar el puente para los demás
        const puertaCerrada = FM.estructuraEn(est, A.puerta.x, A.puerta.y) || (A.puente && !A.puenteBajado);
        if (puertaCerrada && !u.atacado && cheb(u, A.puerta) <= 1 && (dentro(u) || FM.estructuraEn(est, u.x, u.y)) && aplicar({ t: "habilidad", id: "abrirPuerta", uid: u.uid }).ok) return;
        // El infiltrado va a por la puerta antes de dejarse ver
        if (u.infiltrado && puertaCerrada) { mover(u, (x, y) => (dentro({ x, y }) || FM.estructuraEn(est, x, y) ? cheb({ x, y }, A.puerta) : 99)); if (!u.atacado && cheb(u, A.puerta) <= 1 && aplicar({ t: "habilidad", id: "abrirPuerta", uid: u.uid }).ok) return; return; }
        if (lejos && pegar(u)) return;
        if (!lejos && aEdificio(u)) { pegar(u); return; }
        mover(u, (x, y) => campo(x, y));
        if (!u.atacado && est.unidades[u.uid] && puertaCerrada && cheb(u, A.puerta) <= 1 && (dentro(u) || FM.estructuraEn(est, u.x, u.y)) && aplicar({ t: "habilidad", id: "abrirPuerta", uid: u.uid }).ok) return;
        if (pegar(u)) return;
        if (!u.atacado && est.unidades[u.uid]) {
          const alc = FM.ef(est, u).alc;
          const piezas = (est.muros || []).filter(m => m.est && FM.hostil(est, m.dueno, j) && cheb(u, m) <= alc && cheb(u, m) >= 1 && !(m.est === "poterna" && !A.poternaVista) && !(m.est === "puerta" && A.puente && !A.puenteBajado && !dentro(u)))
            .sort((a, b) => campo(a.x, a.y) - campo(b.x, b.y) || a.hp - b.hp);
          if (piezas.length) aplicar({ t: "atacar", uid: u.uid, x: piezas[0].x, y: piezas[0].y });
        }
      });
    } else {
      const T = A.torreon, cond = A.conducta || "muralla";
      const enemigosAll = Object.values(est.unidades).filter(w => w.dueno === A.atacante);
      if (!FM.unidadEn(est, T.x, T.y) && enemigosAll.some(w => cheb(w, T) <= FM.ef(est, w).mov + 1)) {
        const c = mios().filter(u => FM.alcanzables(est, u).destinos.has(FM.clave(T.x, T.y))).sort((a, b) => cheb(a, T) - cheb(b, T))[0];
        if (c) aplicar({ t: "mover", uid: c.uid, x: T.x, y: T.y });
      }
      const capitan = mios().slice().sort((a, b) => ((b.s && b.s.victorias) || 0) - ((a.s && a.s.victorias) || 0))[0];
      mios().forEach(u => {
        if (est.ganador !== null || !est.unidades[u.uid]) return;
        if (u.x === T.x && u.y === T.y) { pegar(u); return; }
        const sobreMuro = !!FM.estructuraEn(est, u.x, u.y);
        const cercanos = enemigosAll.filter(w => est.unidades[w.uid]).sort((a, b) => cheb(a, u) - cheb(b, u));
        const e0 = cercanos[0];
        const intruso = enemigosAll.find(w => est.unidades[w.uid] && dentro(w));
        if (pegar(u)) return;
        if (cond === "salir" || intruso) {
          const obj = intruso || e0;
          if (obj) mover(u, (x, y) => cheb({ x, y }, obj));
        } else if (cond === "emboscada") {
          if (e0 && cheb(e0, u) <= 3) mover(u, (x, y) => cheb({ x, y }, e0));
        } else if (cond === "capitan") {
          if (u !== capitan && capitan) mover(u, (x, y) => (cheb({ x, y }, capitan) <= 1 ? 0 : cheb({ x, y }, capitan)) + (e0 ? cheb({ x, y }, e0) * 0.01 : 0));
        } else if (!sobreMuro) {
          const rotas = (A.rotas || []).filter(p => !FM.unidadEn(est, p.x, p.y));
          const metas = rotas.length ? rotas : (est.muros || []).filter(m => m.est && m.dueno === j && m.est !== "poterna" && !FM.unidadEn(est, m.x, m.y));
          if (metas.length) mover(u, (x, y) => Math.min(...metas.map(m => cheb({ x, y }, m))) + (e0 ? cheb({ x, y }, e0) * 0.05 : 0));
        }
        pegar(u);
      });
    }
    return true;
  }

  function simular(est, maxPasos) {
    let guard = 0;
    while (est.ganador === null && guard++ < (maxPasos || 200)) {
      const j = est.activo;
      jugarTurno(est, j);
      if (est.ganador === null && est.activo === j) FM.aplicar(est, { t: "terminar" });
    }
    return est;
  }

  const api = { jugarTurno, simular, campoAtaque };
  raiz.FracturaAsalto = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
