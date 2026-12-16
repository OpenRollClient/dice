import { EDicePolyhedronFlags } from './physics-flags.js';
/**
 * DICE GEOMETRY — the polyhedra every die is built from, pure headless data and
 * one source of truth for BOTH the physics hull and the rendered mesh, so a die
 * can never collide with a shape it doesn't look like.
 *
 * Each face carries a UV FRAME (center + in-plane axes + radius): the renderer
 * maps a face into a normalized [0,1] square and the shader picks WHICH symbol
 * that square samples at draw time, so numbers are never baked into a texture
 * and changing a face's symbol never affects the physical landing.
 *
 * Faces are DERIVED from the vertex cloud (support-plane extraction), so a new
 * solid only needs its vertices — no hand-authored index lists to get wrong.
 */
export type TVec3 = [number, number, number];
/** One flat face of a die: polygon, plane and the UV frame symbols map into. */
export interface IDiceFace {
    index: number;
    /** Indices into the polyhedron's `vertices`, CCW seen from OUTSIDE. */
    loop: number[];
    normal: TVec3;
    center: TVec3;
    /** Distance from the solid's center to this face's plane (resting height). */
    dist: number;
    /** In-plane U axis (unit). */
    uAxis: TVec3;
    /** In-plane V axis (unit) = normal × uAxis. */
    vAxis: TVec3;
    /** Face center → farthest corner; normalizes face-local UV into [0,1]. */
    radius: number;
}
export interface IDicePolyhedron {
    key: string;
    /** Face count — always equals the die's side count. */
    sides: number;
    vertices: TVec3[];
    faces: IDiceFace[];
    /** Circumradius — normalized to 1 for every solid. */
    radius: number;
    /** Inradius (smallest face distance) — a face-down die rests this high. */
    inradius: number;
    /** Reading geometry — see {@link EDicePolyhedronFlags.CentrallySymmetric}. */
    flags: EDicePolyhedronFlags;
}
/** Every supported solid, built once and shared (pure data — never mutated). */
export declare function dicePolyhedra(): Record<string, IDicePolyhedron>;
/** The solid for a die's side count (undefined when unsupported). */
export declare function polyhedronFor(sides: number): IDicePolyhedron | undefined;
/** Which face points most UP for an orientation, as a face index.
 *  `rotate` applies the die's world rotation to a body-space normal. */
export declare function upFaceIndex(solid: IDicePolyhedron, rotate: (normal: TVec3) => TVec3): number;
