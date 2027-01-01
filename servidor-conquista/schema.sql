-- Conquista (La Fractura): la temporada compartida en Cloudflare D1 (31-dic-2026).
-- Aplicar: npx wrangler d1 execute fractura-conquista --remote --file=schema.sql
CREATE TABLE IF NOT EXISTS temporadas (
  id TEXT PRIMARY KEY,
  estado TEXT NOT NULL,          -- la temporada (JSON de FracturaConquista.crearTemporada)
  mundo TEXT NOT NULL,           -- el mapa de la temporada (JSON de generarMundo), fijo
  version INTEGER NOT NULL DEFAULT 0,
  creada INTEGER NOT NULL,
  activa INTEGER NOT NULL DEFAULT 1
);
-- Los soldados de cada guarnición (copias), aparte para no inflar la temporada
CREATE TABLE IF NOT EXISTS guarniciones (
  temporada TEXT NOT NULL,
  lugar TEXT NOT NULL,
  jugador TEXT NOT NULL,
  soldados TEXT NOT NULL,
  PRIMARY KEY (temporada, lugar)
);
-- Ataques de la máquina contra jugadores que falta calcular (los calcula el navegador de cualquier jugador)
CREATE TABLE IF NOT EXISTS defensas (
  id TEXT PRIMARY KEY,
  temporada TEXT NOT NULL,
  lugar TEXT NOT NULL,
  jugador TEXT NOT NULL,
  cfg TEXT NOT NULL,
  creada INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS repeticiones (
  id TEXT PRIMARY KEY,
  temporada TEXT NOT NULL,
  atacante TEXT,                 -- id del jugador o null si es la máquina
  defensor TEXT,                 -- id del jugador o null
  lugar TEXT NOT NULL,
  nombre TEXT NOT NULL,
  gana_atacante INTEGER NOT NULL,
  fecha INTEGER NOT NULL,
  datos TEXT NOT NULL            -- { cfg, acciones, razon }
);
CREATE INDEX IF NOT EXISTS rep_atacante ON repeticiones (atacante, fecha);
CREATE INDEX IF NOT EXISTS rep_defensor ON repeticiones (defensor, fecha);
-- Lo que cada jugador hace con una repetición: fijarla (se queda) u ocultarla (la borra de su lista)
CREATE TABLE IF NOT EXISTS marcas (
  jugador TEXT NOT NULL,
  rep TEXT NOT NULL,
  marca TEXT NOT NULL,           -- "fija" u "oculta"
  PRIMARY KEY (jugador, rep)
);
-- Lo que un asalto le hizo a un ejército que no estaba jugando (bajas, heridos, experiencia): lo aplica su navegador
CREATE TABLE IF NOT EXISTS pendientes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  temporada TEXT NOT NULL,
  jugador TEXT NOT NULL,
  rep TEXT NOT NULL,
  creada INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS pend_jugador ON pendientes (jugador);
