import type { IDicePolyhedron } from './geometry.js';
/**
 * RESULT BINDING — the join between an authoritative value and a physical
 * landing. Physics decides only WHERE a die rests; this module decides WHAT
 * the faces read: the rolled value is placed on the face that landed, and the
 * remaining values spread over the other faces so the die looks real from any
 * angle. That inversion — assign the symbol instead of forcing the
 * orientation — is what lets throws be genuinely physical while still showing
 * the number core rolled. Pure: same inputs, same layout.
 *
 * When a solid is centrally symmetric and its values form a contiguous run
 * (every standard die), OPPOSITE FACES STAY COMPLEMENTARY — 1 opposite 20,
 * 2 opposite 19 — because that is the property a player checks when they pick
 * a die up, and getting it wrong is the tell that faces are painted at runtime.
 */
export interface IDiceBindingInput {
    /** Face the simulation landed on — this face MUST read `value`. */
    landedFaceIndex: number;
    /** The authoritative rolled value. Physics never chooses this. */
    value: number;
    /** Every value this die can show, in canonical order (usually 1…sides). */
    faceValues: number[];
    /** Uniform [0, 1) source used to lay out the remaining faces. */
    random: () => number;
}
/**
 * Lay the die's values across its faces for one throw.
 *
 * Returns `symbols` indexed by face: `symbols[landedFaceIndex] === value`
 * always, which is the guarantee the whole physics-first approach rests on.
 */
export declare function bindDiceSymbols(solid: IDicePolyhedron, input: IDiceBindingInput): number[];
