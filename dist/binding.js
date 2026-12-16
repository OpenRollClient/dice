import { hasFlag } from './has-flag.js';
import { EDicePolyhedronFlags } from './physics-flags.js';
/** Fisher–Yates into a new array; the input is never mutated. */
function shuffled(items, random) {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        const a = out[i];
        const b = out[j];
        if (a !== undefined && b !== undefined) {
            out[i] = b;
            out[j] = a;
        }
    }
    return out;
}
/** Index of the face pointing opposite `index`, or -1 when there is none. */
function oppositeFace(solid, index) {
    const face = solid.faces[index];
    if (!face)
        return -1;
    for (let i = 0; i < solid.faces.length; i += 1) {
        const other = solid.faces[i];
        if (!other || i === index)
            continue;
        const aligned = face.normal[0] * other.normal[0] + face.normal[1] * other.normal[1] + face.normal[2] * other.normal[2];
        if (aligned < -0.999)
            return i;
    }
    return -1;
}
/** True when the values are a contiguous run, so complements are meaningful. */
function isContiguousRun(values) {
    if (values.length < 2)
        return false;
    const sorted = [...values].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i += 1) {
        if ((sorted[i] ?? 0) - (sorted[i - 1] ?? 0) !== 1)
            return false;
    }
    return true;
}
/**
 * Lay the die's values across its faces for one throw.
 *
 * Returns `symbols` indexed by face: `symbols[landedFaceIndex] === value`
 * always, which is the guarantee the whole physics-first approach rests on.
 */
export function bindDiceSymbols(solid, input) {
    const sides = solid.sides;
    const symbols = Array.from({ length: sides }, () => 0);
    // A landed index outside the solid would silently mis-read the roll — clamp
    // rather than trust it, since it arrives from a simulation.
    const landed = Math.min(sides - 1, Math.max(0, Math.floor(input.landedFaceIndex)));
    // Values are padded/trimmed to the face count so a mismatched set can never
    // leave a face blank.
    const values = [];
    for (let i = 0; i < sides; i += 1)
        values.push(input.faceValues[i % Math.max(1, input.faceValues.length)] ?? i + 1);
    const complementSum = Math.min(...values) + Math.max(...values);
    const pairable = hasFlag(solid.flags, EDicePolyhedronFlags.CentrallySymmetric) && isContiguousRun(values) && values.length % 2 === 0;
    if (pairable) {
        const laidOut = layOutComplementary(solid, values, landed, input.value, complementSum, input.random);
        if (laidOut)
            return laidOut;
    }
    // Fallback (d4, or any non-standard value set): the landed face takes the
    // value, everything else is a shuffle of what remains.
    const pool = [...values];
    const taken = pool.indexOf(input.value);
    if (taken >= 0)
        pool.splice(taken, 1);
    else
        pool.pop();
    const rest = shuffled(pool, input.random);
    let cursor = 0;
    for (let face = 0; face < sides; face += 1) {
        symbols[face] = face === landed ? input.value : (rest[cursor++] ?? input.value);
    }
    return symbols;
}
/**
 * Assign values in opposing PAIRS, so every pair of opposite faces sums to the
 * same total — the arrangement a real die has. Returns undefined when the solid
 * turns out not to pair cleanly, so the caller can fall back.
 */
function layOutComplementary(solid, values, landed, value, complementSum, random) {
    const sides = solid.sides;
    const symbols = Array.from({ length: sides }, () => 0);
    // Pair the faces up first; bail if the geometry has an unmatched face.
    const facePairs = [];
    const claimed = new Set();
    for (let face = 0; face < sides; face += 1) {
        if (claimed.has(face))
            continue;
        const opposite = oppositeFace(solid, face);
        if (opposite < 0 || claimed.has(opposite))
            return undefined;
        claimed.add(face);
        claimed.add(opposite);
        facePairs.push([face, opposite]);
    }
    if (facePairs.length * 2 !== sides)
        return undefined;
    // Value pairs: (v, complement − v), each used once.
    const valuePairs = [];
    const used = new Set();
    for (const candidate of values) {
        const complement = complementSum - candidate;
        if (used.has(candidate) || used.has(complement) || complement === candidate)
            continue;
        used.add(candidate);
        used.add(complement);
        valuePairs.push([candidate, complement]);
    }
    if (valuePairs.length !== facePairs.length)
        return undefined;
    // The landed face's pair is placed FIRST and explicitly — that is the
    // guarantee. Everything else is decoration.
    const landedPairIndex = facePairs.findIndex(pair => pair[0] === landed || pair[1] === landed);
    const landedPair = facePairs[landedPairIndex];
    if (!landedPair)
        return undefined;
    const valuePairIndex = valuePairs.findIndex(pair => pair[0] === value || pair[1] === value);
    const chosenValues = valuePairs[valuePairIndex];
    if (!chosenValues)
        return undefined;
    const oppositeOfLanded = landedPair[0] === landed ? landedPair[1] : landedPair[0];
    symbols[landed] = value;
    symbols[oppositeOfLanded] = complementSum - value;
    // Remaining face pairs take the remaining value pairs, shuffled, with a
    // seeded flip so the same pair doesn't always face the same way.
    const remainingFaces = facePairs.filter((_pair, index) => index !== landedPairIndex);
    const remainingValues = shuffled(valuePairs.filter((_pair, index) => index !== valuePairIndex), random);
    for (let i = 0; i < remainingFaces.length; i += 1) {
        const faces = remainingFaces[i];
        const pair = remainingValues[i];
        if (!faces || !pair)
            return undefined;
        const flip = random() < 0.5;
        symbols[faces[0]] = flip ? pair[0] : pair[1];
        symbols[faces[1]] = flip ? pair[1] : pair[0];
    }
    return symbols;
}
