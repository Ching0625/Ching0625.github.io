let core;

function memset(pointer, value, length) {
  new Uint8Array(core.memory.buffer, pointer, length).fill(value & 255);
  return pointer;
}

function memcpy(destination, source, length) {
  new Uint8Array(core.memory.buffer).copyWithin(destination, source, source + length);
  return destination;
}

export async function loadSimulationCore() {
  if (core) return core;
  const response = await fetch('./sim.wasm');
  if (!response.ok) throw new Error(`無法載入 C++ 模擬核心：${response.status}`);
  const bytes = await response.arrayBuffer();
  const result = await WebAssembly.instantiate(bytes, { env: { memset, memcpy } });
  core = result.instance.exports;
  return core;
}

export function simulationCore() {
  if (!core) throw new Error('C++ 模擬核心尚未載入。');
  return core;
}
