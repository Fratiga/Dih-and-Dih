/* Brawl: valores comunes del combate. Todos son iniciales y se ajustan probando (docs/juego-de-pelea.md).
   Las reglas viven en partida.ts; aquí solo los números. Tiempos en ticks, distancias en unidades (1 px = 100). */
export const U = 100;                 // unidades por píxel

export const CFG = {
  TICKS: 60,
  BUFER: 9,                           // ticks propios que se guarda una pulsación (no corren en la pausa de impacto)
  SIMULTANEO: 3,                      // ticks para considerar dos botones pulsados a la vez
  PRESALTO: 4,
  SALTO_CORTO_SOLTAR: 4,              // si se suelta Salto antes de este tick del presalto, salto corto
  ATERRIZAJE: 4,
  DOBLE_TOQUE: 24,                    // 0,4 s entre los dos toques para correr (pedido del usuario)
  GIRO: 8,
  BORDE_MAX: 180, BORDE_SUBIR: 18, BORDE_ESPERA: 30, BORDE_INVUL: 30,   // colgarse de un borde: máximo, subir, volver a agarrarse, invulnerable al agarrarse
  PARED_DISTANCIA: 6 * U,             // a cuánto de una pared se puede saltar en ella

  // defensa
  PARADA_INI: 1, PARADA_FIN: 6,        // bloqueo perfecto: los primeros ticks de la guardia
  GUARDIA_MIN: 8,                      // ticks mínimos de guardia antes de poder soltarla
  AGUANTE: 10000, AGUANTE_GASTO: 20, AGUANTE_RECUPERA: 25, AGUANTE_POR_DANO: 200,
  GUARDIA_ATURDIDO_BASE: 4, GUARDIA_ATURDIDO_DANO: 0.5, GUARDIA_EMPUJE: 2,
  GUARDIA_ROTA: 120,
  AGARRE_MAX: 45, AGARRE_ESCAPE: 8,
  PARADA_PARALISIS: 40, PARADA_INVUL: 10,
  RODAR_TOTAL: 20, RODAR_INI: 4, RODAR_FIN: 14,
  ESQUIVA_TOTAL: 20, ESQUIVA_INI: 3, ESQUIVA_FIN: 14,
  ESQUIVA_AIRE_TOTAL: 22, ESQUIVA_AIRE_MOV: 10, ESQUIVA_AIRE_INI: 3, ESQUIVA_AIRE_FIN: 15,
  FATIGA_VENTANA: 120, FATIGA_PASO: 3, FATIGA_MIN: 4,
  // tras una esquiva (en el suelo o en el aire) no se puede volver a esquivar hasta pasados estos ticks desde que termina:
  // la esquiva salva de un golpe, pero quien la usa queda expuesto un momento y el rival puede responder
  ESQUIVA_ESPERA: 24,
  FATIGA_RECUPERACION: 4, FATIGA_RECUPERACION_MAX: 12,   // recuperación extra (vulnerable) por cada esquiva encadenada
  // golpe fallado (9-dic-2026): si no tocó a nadie ni lo bloquearon, recupera más y tarda un poco más en poder esquivar
  FALLO_RECUPERACION: 5, FALLO_SIN_ESQUIVA: 7,
  // cuerpo que se adelanta con el golpe: el brazo (hasta el arma) es vulnerable en los activos y estos ticks después
  CUERPO_EXTENDIDO: 6,

  // retroceso
  RETROCESO_PORCENTAJE: 0.12,         // velocidad = (base + escala × porcentaje × 0,12) × multiplicador
  RETROCESO_ESCALA_PANTALLA: 0.66,    // los valores de los golpes van en la escala de Rivals; la vista es más pequeña
  ATURDIMIENTO: 2.6,                  // ticks por píxel/tick de lanzamiento
  VOLTEO: 6,                          // a partir de esta velocidad (px/tick) sale girando
  FRENADO: 6,                         // unidades por tick que pierde el impulso
  PAUSA_BASE: 3, PAUSA_DANO: 0.5, PAUSA_MAX: 20,
  DI_MAX: 15,                         // grados de influencia direccional
  CHOQUE_DIFERENCIA: 8,
  REBOTE: 15,                         // ticks de retroceso tras un choque

  // tech
  TECH_VENTANA: 10,
  TECH_INVUL: 20,
  REBOTE_SUELO: 8 * U,                // por encima de esta velocidad rebota en lugar de quedar tumbado
  TUMBADO: 30, TUMBADO_MAX: 90, LEVANTAR: 20,

  // medidor
  SEGMENTO: 100, MEDIDOR_MAX: 300,
  MEDIDOR_HACER: 1, MEDIDOR_RECIBIR: 0.6, MEDIDOR_PARADA: 30,
  EX_DANO: 1.3, EX_RETROCESO: 1.15,
  DEFINITIVA_PAUSA: 20,
  POSTURA_ANDAR: 0.5,                 // en una postura de tiro anda a la mitad (Cassius)
  CARGA_DANO: 0.4,                    // +40 % de daño con la carga completa

  // partida
  CREDITO: 360,                       // ticks en que un golpe cuenta para la eliminación
  ESPERA_KO: 60,
  REAPARICION_MAX: 180, REAPARICION_INVUL: 120,
  MUERTE_SUBITA_PORCENTAJE: 150,
} as const;
