/** Geometry facts about a solid that decide how a die is READ. */
export var EDicePolyhedronFlags;
(function (EDicePolyhedronFlags) {
    EDicePolyhedronFlags[EDicePolyhedronFlags["None"] = 0] = "None";
    /** Every face has an opposing face (d6, d8, d10, d12, d20): the die rests on one
     *  face with another pointing up, so the result is the TOP face. A d4 has none —
     *  resting on a face puts a vertex up — so it reads from the face it rests ON. */
    EDicePolyhedronFlags[EDicePolyhedronFlags["CentrallySymmetric"] = 1] = "CentrallySymmetric";
})(EDicePolyhedronFlags || (EDicePolyhedronFlags = {}));
/** Runtime and result state of one simulated die body. */
export var EDiceSimBodyFlags;
(function (EDiceSimBodyFlags) {
    EDiceSimBodyFlags[EDiceSimBodyFlags["None"] = 0] = "None";
    /** The body needed the force-settle escape hatch to land on a face. */
    EDiceSimBodyFlags[EDiceSimBodyFlags["Forced"] = 1] = "Forced";
    /** The solver has put the body to rest; it stays out of the step until a hit wakes it. */
    EDiceSimBodyFlags[EDiceSimBodyFlags["Asleep"] = 2] = "Asleep";
})(EDiceSimBodyFlags || (EDiceSimBodyFlags = {}));
