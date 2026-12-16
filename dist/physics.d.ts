import type { IDicePolyhedron, TVec3 } from "./geometry.js";
import type { EDiceSimBodyFlags } from "./physics-flags.js";
export type TQuat = [number, number, number, number];
/** One simulated die. `solid` carries the hull AND the face set — custom
 *  shapes pass their own, which is what keeps user-composed dice possible. */
export interface IDiceBody {
    solid: IDicePolyhedron;
    /** Uniform scale applied to the unit solid. */
    scale: number;
    position: TVec3;
    quaternion: TQuat;
    linear: TVec3;
    angular: TVec3;
}
/** The table box a throw must stay inside. */
export interface IDiceSimBounds {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
}
/** Solver policy — all DATA, so feel is tunable without touching the math. */
export interface IDiceSimSpec {
    /** Fixed timestep. NEVER a frame delta. */
    dt: number;
    gravity: number;
    restitution: number;
    friction: number;
    linearDamping: number;
    angularDamping: number;
    /** Speed ceiling — the anti-tunnelling guard. */
    maxSpeed: number;
    maxSpin: number;
    /** Rest thresholds, and how many consecutive steps they must hold. */
    sleepLinear: number;
    sleepAngular: number;
    sleepSteps: number;
    /** Hard cap: past this the throw force-settles rather than hanging. */
    maxSteps: number;
    groundY: number;
    /** Die↔die contact radius as a fraction of the circumradius (sphere-approx). */
    contactRadius: number;
    /** Below this approach speed a contact is inelastic — kills micro-bouncing,
     *  which is the classic reason a die never gets to sleep. */
    bounceThreshold: number;
    /** Penetration tolerated at rest before a contact counts as a real collision. */
    contactSlop: number;
    /** Minimum up-face dot to accept a rest as "not cocked". */
    cockedDot: number;
    /** Simulation steps per recorded frame (2 ⇒ 60 Hz frames at dt = 1/120). */
    stepsPerFrame: number;
}
export declare const DEFAULT_DICE_SIM: IDiceSimSpec;
export interface IDiceSimFrame {
    p: TVec3;
    q: TQuat;
}
/** What a die struck. Settled dice from OTHER rolls (obstacles) read as 'die'.
 *  A string union, not an enum — the front consumes these as values. */
export type TDiceImpactSurface = "ground" | "wall" | "die";
/**
 * One REAL contact during the throw — a bounce, a knock, never the continuous
 * micro-contact of a resting body. Pure playback data: SFX and impact VFX fire
 * off these instead of re-deriving hits from the frames.
 */
export interface IDiceImpact {
    /** Sim time of the hit, seconds from the throw's start. */
    timeSeconds: number;
    /** Approach speed along the contact normal, world units/s — maps to gain. */
    strength: number;
    surface: TDiceImpactSurface;
}
export interface IDiceSimBodyResult {
    /** Which face ended up — the index the rolled value binds onto. */
    faceIndex: number;
    frames: IDiceSimFrame[];
    /** Real hits, in time order — at most one per solver step (the hardest). */
    impacts: IDiceImpact[];
    restPosition: TVec3;
    restQuaternion: TQuat;
    /** Carries {@link EDiceSimBodyFlags.Forced} when the body needed the force-settle escape hatch. */
    flags: EDiceSimBodyFlags;
}
export interface IDiceSimResult {
    bodies: IDiceSimBodyResult[];
    steps: number;
    /** Simulated duration — what a caller uses to time the reveal. */
    durationMs: number;
}
export interface IDiceObstacle {
    position: TVec3;
    radius: number;
}
export interface IDiceFrameCheckpoint {
    afterSteps: number;
    publish(frames: IDiceSimFrame[][]): void;
}
export interface IDicePackedCheckpoint {
    afterSteps: number;
    publish(poses: Float64Array<ArrayBuffer>[]): void;
}
interface IDicePackedBodyResult extends Omit<IDiceSimBodyResult, "frames"> {
    poses: Float64Array<ArrayBuffer>;
}
export interface IDicePackedSimResult extends Omit<IDiceSimResult, "bodies"> {
    bodies: IDicePackedBodyResult[];
}
export declare function initializeDicePhysics(source: BufferSource): void;
export declare function simulatePackedDiceThrow(bodies: IDiceBody[], spec?: IDiceSimSpec, bounds?: IDiceSimBounds, obstacles?: readonly IDiceObstacle[], checkpoint?: IDicePackedCheckpoint): IDicePackedSimResult;
export declare function simulateDiceThrow(bodies: IDiceBody[], spec?: IDiceSimSpec, bounds?: IDiceSimBounds, obstacles?: readonly IDiceObstacle[], checkpoint?: IDiceFrameCheckpoint): IDiceSimResult;
export {};
