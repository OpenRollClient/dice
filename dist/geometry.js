import { EDicePolyhedronFlags } from './physics-flags.js';
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const length = (a) => Math.sqrt(dot(a, a));
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
function normalize(a) {
    const len = length(a);
    return len > 1e-12 ? scale(a, 1 / len) : [0, 1, 0];
}
/** Round toward a clean zero so mirrored solids produce identical magnitudes. */
const tidy = (value) => (Math.abs(value) < 1e-9 ? 0 : value);
/** Tuple-preserving `tidy` — `.map()` would widen TVec3 to number[]. */
const tidy3 = (v) => [tidy(v[0]), tidy(v[1]), tidy(v[2])];
const PLANE_EPSILON = 1e-6;
/**
 * Derive the convex faces of a centered vertex cloud: every vertex triple
 * spanning a plane that leaves all other vertices on one side is a support
 * plane, and the vertices ON that plane form the face polygon.
 */
function facesOf(vertices) {
    const planes = [];
    for (let a = 0; a < vertices.length; a += 1) {
        for (let b = a + 1; b < vertices.length; b += 1) {
            for (let c = b + 1; c < vertices.length; c += 1) {
                const va = vertices[a];
                const vb = vertices[b];
                const vc = vertices[c];
                if (!va || !vb || !vc)
                    continue;
                const raw = cross(sub(vb, va), sub(vc, va));
                if (length(raw) < PLANE_EPSILON)
                    continue;
                // The triple's winding is arbitrary, so the raw normal may point INWARD
                // — flip it outward rather than discarding the face (that silently cost
                // every solid half its faces).
                let normal = normalize(raw);
                let offset = dot(normal, va);
                if (offset < 0) {
                    normal = scale(normal, -1);
                    offset = -offset;
                }
                // A plane through the center can't bound a centered solid.
                if (offset <= PLANE_EPSILON)
                    continue;
                let supports = true;
                const members = [];
                for (let i = 0; i < vertices.length; i += 1) {
                    const vi = vertices[i];
                    if (!vi)
                        continue;
                    const d = dot(normal, vi) - offset;
                    if (d > PLANE_EPSILON) {
                        supports = false;
                        break;
                    }
                    if (d > -PLANE_EPSILON)
                        members.push(i);
                }
                if (!supports || members.length < 3)
                    continue;
                // Same plane already found (a face is hit by many triples).
                const seen = planes.some(plane => Math.abs(plane.offset - offset) < 1e-6 && dot(plane.normal, normal) > 1 - 1e-9);
                if (!seen)
                    planes.push({ normal, offset, members });
            }
        }
    }
    return planes.map((plane, index) => {
        // Face center = centroid of its corners (planar polygon ⇒ on the plane).
        let center = [0, 0, 0];
        for (const i of plane.members) {
            const v = vertices[i];
            if (v)
                center = [center[0] + v[0], center[1] + v[1], center[2] + v[2]];
        }
        center = scale(center, 1 / plane.members.length);
        // UV frame: U toward the first corner, V completes a right-handed basis
        // with the outward normal, so face-local UV reads upright from outside.
        const first = vertices[plane.members[0] ?? 0] ?? center;
        const uAxis = normalize(sub(first, center));
        const vAxis = normalize(cross(plane.normal, uAxis));
        // Order the loop CCW about the outward normal.
        const loop = [...plane.members].sort((i, j) => {
            const vi = sub(vertices[i] ?? center, center);
            const vj = sub(vertices[j] ?? center, center);
            return Math.atan2(dot(vi, vAxis), dot(vi, uAxis)) - Math.atan2(dot(vj, vAxis), dot(vj, uAxis));
        });
        let radius = 0;
        for (const i of loop)
            radius = Math.max(radius, length(sub(vertices[i] ?? center, center)));
        return {
            index,
            loop,
            normal: tidy3(plane.normal),
            center: tidy3(center),
            dist: plane.offset,
            uAxis: tidy3(uAxis),
            vAxis: tidy3(vAxis),
            radius,
        };
    });
}
/** Scale a vertex cloud so its circumradius is exactly 1. */
function unitize(vertices) {
    let max = 0;
    for (const v of vertices)
        max = Math.max(max, length(v));
    return vertices.map(v => tidy3(scale(v, 1 / max)));
}
function solidOf(key, rawVertices) {
    const vertices = unitize(rawVertices);
    const faces = facesOf(vertices);
    // Deterministic face order: a stable ordering keeps face INDICES identical
    // on every client, which is what the symbol map and the network agree on.
    faces.sort((a, b) => b.normal[1] - a.normal[1] || a.normal[0] - b.normal[0] || a.normal[2] - b.normal[2]);
    faces.forEach((face, index) => {
        face.index = index;
    });
    let inradius = Infinity;
    for (const face of faces)
        inradius = Math.min(inradius, face.dist);
    const flags = faces.every(face => faces.some(other => dot(face.normal, other.normal) < -0.999)) ? EDicePolyhedronFlags.CentrallySymmetric : EDicePolyhedronFlags.None;
    return { key, sides: faces.length, vertices, faces, radius: 1, inradius, flags };
}
const PHI = (1 + Math.sqrt(5)) / 2;
const TETRAHEDRON = [
    [1, 1, 1],
    [1, -1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
];
const CUBE = [
    [1, 1, 1],
    [1, 1, -1],
    [1, -1, 1],
    [1, -1, -1],
    [-1, 1, 1],
    [-1, 1, -1],
    [-1, -1, 1],
    [-1, -1, -1],
];
const OCTAHEDRON = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
];
const DODECAHEDRON = [
    ...CUBE,
    [0, 1 / PHI, PHI],
    [0, 1 / PHI, -PHI],
    [0, -1 / PHI, PHI],
    [0, -1 / PHI, -PHI],
    [1 / PHI, PHI, 0],
    [1 / PHI, -PHI, 0],
    [-1 / PHI, PHI, 0],
    [-1 / PHI, -PHI, 0],
    [PHI, 0, 1 / PHI],
    [PHI, 0, -1 / PHI],
    [-PHI, 0, 1 / PHI],
    [-PHI, 0, -1 / PHI],
];
const ICOSAHEDRON = [
    [0, 1, PHI],
    [0, 1, -PHI],
    [0, -1, PHI],
    [0, -1, -PHI],
    [1, PHI, 0],
    [1, -PHI, 0],
    [-1, PHI, 0],
    [-1, -PHI, 0],
    [PHI, 0, 1],
    [PHI, 0, -1],
    [-PHI, 0, 1],
    [-PHI, 0, -1],
];
/**
 * Pentagonal trapezohedron (the d10): two apexes plus two staggered rings of
 * five. The apex height is SOLVED for planarity — a kite whose four corners
 * aren't coplanar would give the hull a bent face and a wrong resting normal.
 */
function trapezohedron(n) {
    const ring = 1;
    const band = 0.35;
    const upper = [];
    const lower = [];
    for (let i = 0; i < n; i += 1) {
        const theta = (i * 2 * Math.PI) / n;
        const phi = theta + Math.PI / n;
        upper.push([ring * Math.cos(theta), band, ring * Math.sin(theta)]);
        lower.push([ring * Math.cos(phi), -band, ring * Math.sin(phi)]);
    }
    // Plane through U0, U1, L0 — the apex sits where that plane crosses the axis.
    const u0 = upper[0] ?? [0, 0, 0];
    const u1 = upper[1] ?? [0, 0, 0];
    const l0 = lower[0] ?? [0, 0, 0];
    const normal = cross(sub(u1, u0), sub(l0, u0));
    const apex = Math.abs(normal[1]) > 1e-9 ? dot(normal, u0) / normal[1] : band * 2;
    return [[0, apex, 0], [0, -apex, 0], ...upper, ...lower];
}
const CLOUDS = [
    { key: 'd4', vertices: TETRAHEDRON },
    { key: 'd6', vertices: CUBE },
    { key: 'd8', vertices: OCTAHEDRON },
    { key: 'd10', vertices: trapezohedron(5) },
    { key: 'd12', vertices: DODECAHEDRON },
    { key: 'd20', vertices: ICOSAHEDRON },
];
let _catalog;
/** Every supported solid, built once and shared (pure data — never mutated). */
export function dicePolyhedra() {
    if (!_catalog) {
        const built = {};
        for (const cloud of CLOUDS)
            built[cloud.key] = solidOf(cloud.key, cloud.vertices);
        _catalog = built;
    }
    return _catalog;
}
/** The solid for a die's side count (undefined when unsupported). */
export function polyhedronFor(sides) {
    return dicePolyhedra()[`d${sides}`];
}
/** Which face points most UP for an orientation, as a face index.
 *  `rotate` applies the die's world rotation to a body-space normal. */
export function upFaceIndex(solid, rotate) {
    let best = 0;
    let bestDot = -Infinity;
    for (const face of solid.faces) {
        const world = rotate(face.normal);
        if (world[1] > bestDot) {
            bestDot = world[1];
            best = face.index;
        }
    }
    return best;
}
