/** Geometry facts about a solid that decide how a die is READ. */
export declare enum EDicePolyhedronFlags {
    None = 0,
    /** Every face has an opposing face (d6, d8, d10, d12, d20): the die rests on one
     *  face with another pointing up, so the result is the TOP face. A d4 has none —
     *  resting on a face puts a vertex up — so it reads from the face it rests ON. */
    CentrallySymmetric = 1
}
/** Runtime and result state of one simulated die body. */
export declare enum EDiceSimBodyFlags {
    None = 0,
    /** The body needed the force-settle escape hatch to land on a face. */
    Forced = 1,
    /** The solver has put the body to rest; it stays out of the step until a hit wakes it. */
    Asleep = 2
}
