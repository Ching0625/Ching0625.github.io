import { simulationCore } from './wasm-core.js?v=63093c7';

export const FLOOR_COUNT = 12;
export const ELEVATOR_COUNT = 3;
export const ELEVATOR_CAPACITY = 10;
export const floorLabel = (floor) => floor >= 1 && floor <= 9 ? String(floor) : floor >= 10 && floor <= 12 ? ['A', 'B', 'C'][floor - 10] : '?';

const eventMessage = (wasm, i) => {
  const kind = wasm.b_get_event(i, 1), a = wasm.b_get_event(i, 2), b = wasm.b_get_event(i, 3), c = wasm.b_get_event(i, 4), d = wasm.b_get_event(i, 5);
  if (kind === 0) return '三台電梯就緒，每層移動需 2 個時間單位';
  if (kind === 1) return `${a + 1} 號電梯於 ${floorLabel(b)}F：上車 ${c} 人、下車 ${d} 人`;
  if (kind === 2) return `1F 新增 ${b} 位乘客`;
  if (kind === 3) return `${floorLabel(a)}F 新增一位乘客，前往 ${floorLabel(b)}F`;
  if (kind === 4) return '1F 新增 1 位乘客';
  if (kind === 5) return `移除乘客 #${a}，系統剩餘 ${b} 人`;
  if (kind === 6) return '三台電梯立即回到 1F；車內乘客保留，下一步繼續服務';
  if (kind === 7) return '展示情境：已依正常規則預跑 50 個時間單位';
  return '大樓狀態已更新';
};

function personFromCore(wasm, i) {
  const status = ['waiting', 'riding', 'staying'][wasm.b_get_person(i, 3)] || 'waiting';
  const lift = wasm.b_get_person(i, 4);
  return { id: wasm.b_get_person(i, 0), floor: wasm.b_get_person(i, 1), destination: wasm.b_get_person(i, 2), status, elevatorId: lift < 0 ? null : lift, waitStarted: wasm.b_get_person(i, 5), stayRemaining: wasm.b_get_person(i, 6), totalWait: wasm.b_get_person(i, 7), arrivedAt: wasm.b_get_person(i, 8), journeys: wasm.b_get_person(i, 9) };
}

function makeSnapshot() {
  const wasm = simulationCore(), tick = wasm.b_get_tick();
  const people = Array.from({ length: wasm.b_get_people_count() }, (_, i) => personFromCore(wasm, i));
  const elevators = Array.from({ length: ELEVATOR_COUNT }, (_, id) => {
    const get = (field) => wasm.b_get_lift(id, field);
    const phase = ['idle', 'moving', 'doors'][get(6)] || 'idle';
    const lastTick = get(14);
    const lastStop = lastTick ? { tick: lastTick, floor: get(15), boarded: get(16), exited: get(17), duration: get(18), direction: get(19) } : null;
    return { id, floor: get(1), fromFloor: get(2), toFloor: get(3), moveProgress: get(4) / 100, direction: get(5), phase, doorRemaining: get(7), target: get(8) < 0 ? null : get(8), pickupFloor: get(9) < 0 ? null : get(9), pickupDirection: get(10), usage: get(11), dispatchScore: get(11), distance: get(12), passengers: Array.from({ length: get(13) }, (_, i) => wasm.b_get_lift_passenger(id, i)), lastStop };
  });
  const floors = Array.from({ length: FLOOR_COUNT + 1 }, (_, floor) => ({ floor, waiting: [], staying: [] }));
  for (const person of people) {
    if (person.status === 'waiting') floors[person.floor].waiting.push({ ...person });
    if (person.status === 'staying') floors[person.floor].staying.push({ ...person });
  }
  const waiting = people.filter((p) => p.status === 'waiting').length;
  const riding = people.filter((p) => p.status === 'riding').length;
  const staying = people.filter((p) => p.status === 'staying').length;
  const totalWait = wasm.b_get_total(3), boardings = wasm.b_get_total(4), completed = wasm.b_get_total(1);
  const totals = { arrived: wasm.b_get_total(0), completed, trips: wasm.b_get_total(2), waitTime: totalWait, boardings, removed: wasm.b_get_total(5), completedWaitTime: wasm.b_get_completed_wait() };
  const recentEvents = Array.from({ length: wasm.b_get_event_count() }, (_, i) => ({ tick: wasm.b_get_event(i, 0), kind: 'event', text: eventMessage(wasm, i) }));
  return { tick, people, elevators, floors, totals, waiting, riding, staying, avgWait: boardings ? totalWait / boardings : 0, avgPersonWait: completed ? totals.completedWaitTime / completed : 0, currentWait: people.reduce((sum, p) => sum + (p.status === 'waiting' ? tick - p.waitStarted : 0), 0), maxPeople: 150, recentEvents, autoArrivals: !!wasm.b_get_auto() };
}

function updateState(state) { Object.assign(state, makeSnapshot()); return state; }

export function createBuilding({ seed = 1208, scenario = 'standard' } = {}) {
  simulationCore().b_reset(scenario === 'showcase' ? 1 : 0);
  return makeSnapshot();
}

export function stepBuilding(state) { simulationCore().b_step(); return updateState(state); }

export function addPassenger(state, floor = 1, destination = null) {
  const result = simulationCore().b_add(floor, destination ?? -1);
  if (result) updateState(state);
  return !!result;
}

export function removePassenger(state) {
  const removed = !!simulationCore().b_remove();
  if (removed) updateState(state);
  return removed;
}

export function recallElevators(state) {
  simulationCore().b_recall();
  updateState(state);
}

export function setAutoArrivals(value) { simulationCore().b_set_auto(value ? 1 : 0); }
export function getBuildingSnapshot(state) { return makeSnapshot(); }
