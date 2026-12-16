import { polyhedronFor, simulateDiceThrow } from '@openrollclient/dice/physics'

const solid = polyhedronFor(6)
const { bodies } = simulateDiceThrow([{
  solid, scale: 1, position: [0, 2, 0], quaternion: [0, 0, 0, 1],
  linear: [1, 0, 0], angular: [1, 2, 3]
}])
const { faceIndex, frames } = bodies[0]
console.log({ faceIndex, samples: frames.length })
