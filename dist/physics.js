import { EDicePolyhedronFlags } from "./physics-flags.js";
export const DEFAULT_DICE_SIM = {
    dt: 1 / 120,
    gravity: -22,
    restitution: 0.32,
    friction: 0.42,
    linearDamping: 0.16,
    angularDamping: 0.22,
    maxSpeed: 40,
    maxSpin: 40,
    sleepLinear: 0.35,
    sleepAngular: 0.6,
    sleepSteps: 12,
    maxSteps: 900,
    groundY: 0,
    contactRadius: 0.82,
    bounceThreshold: 0.9,
    contactSlop: 0.012,
    cockedDot: 0.86,
    stepsPerFrame: 2,
};
const SOLVER_EXPORTS = [
    "input_data",
    "start",
    "advance",
    "finish",
    "frames",
    "frame_numbers",
    "impacts",
    "impact_numbers",
    "face",
    "flags",
];
const PACKED_POSE_SIZE = 7;
const PACKED_IMPACT_SIZE = 3;
const IMPACT_SURFACES = ["ground", "wall", "die"];
let module;
let solver;
let solving = false;
function createSolver(compiled) {
    const exports = new WebAssembly.Instance(compiled).exports;
    if (!isDiceWasm(exports))
        throw new Error("Unexpected dice physics WASM exports");
    return exports;
}
function isDiceWasm(exports) {
    return (exports["memory"] instanceof WebAssembly.Memory &&
        SOLVER_EXPORTS.every((name) => typeof exports[name] === "function"));
}
export function initializeDicePhysics(source) {
    if (solver)
        return;
    const compiled = new WebAssembly.Module(source);
    solver = createSolver(compiled);
    module = compiled;
}
function writeInput(wasm, bodies, spec, bounds, obstacles) {
    let length = 22 + obstacles.length * 4;
    for (const { solid } of bodies)
        length += 19 + 3 * solid.vertices.length + 5 * solid.faces.length;
    const pointer = wasm.input_data(length);
    const data = new Float64Array(wasm.memory.buffer, pointer, length);
    data.set([
        spec.dt,
        spec.gravity,
        spec.restitution,
        spec.friction,
        spec.linearDamping,
        spec.angularDamping,
        spec.maxSpeed,
        spec.maxSpin,
        spec.sleepLinear,
        spec.sleepAngular,
        spec.sleepSteps,
        spec.maxSteps,
        spec.groundY,
        spec.contactRadius,
        spec.bounceThreshold,
        spec.contactSlop,
        spec.cockedDot,
        spec.stepsPerFrame,
        bounds?.minX ?? 0,
        bounds?.maxX ?? 0,
        bounds?.minZ ?? 0,
        bounds?.maxZ ?? 0,
    ]);
    let offset = 22;
    for (const { solid, scale, position, quaternion, linear, angular } of bodies) {
        const radius = solid.vertices.reduce((reach, [x, y, z]) => Math.max(reach, Math.hypot(x * scale, y * scale, z * scale)), 0);
        data.set([
            scale,
            solid.radius,
            radius + Math.max(1, radius) * 64 * Number.EPSILON,
            solid.flags & EDicePolyhedronFlags.CentrallySymmetric,
            solid.vertices.length,
            solid.faces.length,
        ], offset);
        offset += 6;
        data.set(position, offset);
        data.set(quaternion, offset + 3);
        data.set(linear, offset + 7);
        data.set(angular, offset + 10);
        offset += 13;
        for (const [x, y, z] of solid.vertices) {
            data[offset++] = x * scale;
            data[offset++] = y * scale;
            data[offset++] = z * scale;
        }
        for (const { normal, dist, index } of solid.faces) {
            data.set(normal, offset);
            data[offset + 3] = dist;
            data[offset + 4] = index;
            offset += 5;
        }
    }
    for (const { position, radius } of obstacles) {
        data.set(position, offset);
        data[offset + 3] = radius;
        offset += 4;
    }
}
function readPoses(wasm, index) {
    const pointer = wasm.frames(index);
    const numbers = wasm.frame_numbers(index);
    // A later solve can overwrite or grow the module's linear memory.
    return new Float64Array(wasm.memory.buffer, pointer, numbers).slice();
}
function frameAt(data, at) {
    return {
        p: [Number(data[at]), Number(data[at + 1]), Number(data[at + 2])],
        q: [Number(data[at + 3]), Number(data[at + 4]), Number(data[at + 5]), Number(data[at + 6])],
    };
}
function expandFrames(data) {
    const frames = new Array(data.length / PACKED_POSE_SIZE);
    for (let at = 0; at < data.length; at += PACKED_POSE_SIZE)
        frames[at / PACKED_POSE_SIZE] = frameAt(data, at);
    return frames;
}
function readImpacts(wasm, index, dt) {
    const pointer = wasm.impacts(index);
    const numbers = wasm.impact_numbers(index);
    const data = new Float64Array(wasm.memory.buffer, pointer, numbers);
    const impacts = new Array(numbers / PACKED_IMPACT_SIZE);
    for (let at = 0; at < numbers; at += PACKED_IMPACT_SIZE) {
        const surface = IMPACT_SURFACES[Number(data[at + 2]) - 1];
        if (surface === undefined)
            throw new Error("Unexpected dice physics impact surface");
        impacts[at / PACKED_IMPACT_SIZE] = { timeSeconds: Number(data[at]) * dt, strength: Number(data[at + 1]), surface };
    }
    return impacts;
}
function solve(wasm, bodies, spec, bounds, obstacles, checkpoint) {
    writeInput(wasm, bodies, spec, bounds, obstacles);
    wasm.start(bodies.length, obstacles.length, Number(bounds !== undefined));
    if (checkpoint && checkpoint.afterSteps > 0 && wasm.advance(checkpoint.afterSteps) === checkpoint.afterSteps)
        checkpoint.publish(bodies.map((_, index) => readPoses(wasm, index)));
    wasm.advance(spec.maxSteps);
    const steps = wasm.finish();
    const results = bodies.map((body, index) => {
        const poses = readPoses(wasm, index);
        if (poses.length < PACKED_POSE_SIZE)
            throw new Error("Dice physics returned no rest pose");
        const rest = frameAt(poses, poses.length - PACKED_POSE_SIZE);
        body.position = [...rest.p];
        body.quaternion = [...rest.q];
        body.linear = [0, 0, 0];
        body.angular = [0, 0, 0];
        return {
            poses,
            faceIndex: wasm.face(index),
            flags: wasm.flags(index),
            impacts: readImpacts(wasm, index, spec.dt),
            restPosition: rest.p,
            restQuaternion: rest.q,
        };
    });
    return { bodies: results, steps, durationMs: steps * spec.dt * 1000 };
}
export function simulatePackedDiceThrow(bodies, spec = DEFAULT_DICE_SIM, bounds, obstacles = [], checkpoint) {
    if (!solver || !module)
        throw new Error("Dice physics WASM has not been initialized");
    if (solving)
        return solve(createSolver(module), bodies, spec, bounds, obstacles, checkpoint);
    solving = true;
    try {
        return solve(solver, bodies, spec, bounds, obstacles, checkpoint);
    }
    finally {
        solving = false;
    }
}
export function simulateDiceThrow(bodies, spec = DEFAULT_DICE_SIM, bounds, obstacles = [], checkpoint) {
    const packedCheckpoint = checkpoint && {
        afterSteps: checkpoint.afterSteps,
        publish(poses) {
            checkpoint.publish(poses.map(expandFrames));
        },
    };
    const result = simulatePackedDiceThrow(bodies, spec, bounds, obstacles, packedCheckpoint);
    return { ...result, bodies: result.bodies.map(({ poses, ...body }) => ({ ...body, frames: expandFrames(poses) })) };
}
