import { simulationCore } from './wasm-core.js?v=63093c7';

export const ROWS = 24;
export const COLS = 80;
const CAPACITY = ROWS * COLS;
const eventText = (kind, a, b) => ({
  0: `放入 ${a} 隻生產者與 ${b} 隻消費者。`,
  1: `生產者繁殖：新增 ${a} 隻。`,
  2: `消費者吃掉 ${a} 隻生產者，繁殖 ${b} 隻。`,
  3: `${a} 隻消費者連續 4 單位時間未進食而死亡。`,
  4: a === 1 ? '生產者已全部消失。' : '消費者已全部消失。',
  5: `手動加入 ${b} 隻${a === 1 ? '生產者' : '消費者'}。`,
  6: '場域已滿，無法再加入生物。',
  7: a === 1 ? '所有生物已消失，模擬結束。' : '全部 1,920 格皆由生產者佔滿，模擬結束。',
});

function makeSnapshot() {
  const wasm = simulationCore();
  const reason = wasm.ec_get_end_reason();
  const events = [];
  for (let i = 0; i < wasm.ec_get_event_count(); i++) {
    const tick = wasm.ec_get_event(i, 0), kind = wasm.ec_get_event(i, 1);
    const a = wasm.ec_get_event(i, 2), b = wasm.ec_get_event(i, 3);
    events.push({ tick, kind: ['start', 'birth', 'eat', 'death', 'extinction', 'add', 'full', 'end'][kind] || 'event', text: eventText(kind, a, b) });
  }
  const history = [];
  for (let i = 0; i < wasm.ec_get_history_count(); i++) history.push({ tick: wasm.ec_get_history(i, 0), producers: wasm.ec_get_history(i, 1), consumers: wasm.ec_get_history(i, 2) });
  return {
    tick: wasm.ec_get_tick(), ended: !!wasm.ec_get_ended(), endReason: reason === 1 ? 'empty' : reason === 2 ? 'producers_full' : null,
    grid: Uint8Array.from({ length: CAPACITY }, (_, i) => wasm.ec_get_cell(i)),
    age: Uint16Array.from({ length: CAPACITY }, (_, i) => wasm.ec_get_age(i)),
    hunger: Uint8Array.from({ length: CAPACITY }, (_, i) => wasm.ec_get_hunger(i)),
    breed: Uint8Array.from({ length: CAPACITY }, (_, i) => wasm.ec_get_breed(i)),
    counts: { producers: wasm.ec_get_producers(), consumers: wasm.ec_get_consumers() },
    totals: { births: wasm.ec_get_births(), eaten: wasm.ec_get_eaten(), deaths: wasm.ec_get_deaths(), added: wasm.ec_get_added() },
    recentEvents: events, history, flashes: [],
  };
}

export function createEcosystem({ producers = 600, consumers = 100, seed = 2026 } = {}) {
  if (producers + consumers > CAPACITY) throw new RangeError(`生產者與消費者的總數不可超過 ${CAPACITY}。`);
  simulationCore().ec_reset(producers, consumers, seed);
  return makeSnapshot();
}

export function stepEcosystem(state) {
  simulationCore().ec_step();
  Object.assign(state, makeSnapshot());
  return state;
}

export function addOrganisms(state, type, count = 1, row = null, col = null) {
  const added = simulationCore().ec_add(type, count, row ?? -1, col ?? -1);
  Object.assign(state, makeSnapshot());
  return added;
}
