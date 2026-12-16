import { readFileSync } from "node:fs";
import { initializeDicePhysics, simulateDiceThrow as solve, simulatePackedDiceThrow as solvePacked, } from "./physics.js";
export * from "./spatial.js";
let ready = false;
function ensurePhysics() {
    if (!ready) {
        initializeDicePhysics(readFileSync(new URL("../wasm/dice-physics.wasm", import.meta.url)));
        ready = true;
    }
}
export function simulateDiceThrow(...args) {
    ensurePhysics();
    return solve(...args);
}
export function simulatePackedDiceThrow(...args) {
    ensurePhysics();
    return solvePacked(...args);
}
