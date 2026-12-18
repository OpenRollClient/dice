# OpenRollClient Dice

`npm install @openrollclient/dice`

Parse, evaluate, and format dice notation in JavaScript or TypeScript. Each roller
owns its modifier, macro, and value-resolver registrations. The package has no
runtime dependencies.

## Visual assets

The [Dice asset pack](https://github.com/OpenRollClient/orc-content-package-dice) tracks upcoming skins and materials. You can use notation and throw simulation without the pack. Browse the [ORC content catalog](https://github.com/OpenRollClient/orc-content) for related projects.

## Roll notation

```js
import { DiceRoller, parseNotation } from '@openrollclient/dice'

const rolls = [3, 18]
const dice = new DiceRoller(min => rolls.shift() ?? min)
const parsed = parseNotation('2d20kh1 + bonus')
const result = dice.roll(parsed.normalized, { variables: { bonus: 5 } })

console.log(result.total) // 23
```

`new DiceRoller()` uses ordinary pseudorandom draws. Supply an RNG for testing,
simulation, or a server-authoritative stream. The callback receives inclusive
minimum and maximum values and returns an integer in that range. An individual
roll can override the roller's source through its options.

The result includes the total, evaluated terms, original rerolled dice, kept and
dropped dice, critical metadata, and diagnostics. `roll` accepts plain notation
with arithmetic, variables, keep/drop modifiers, rerolls, and critical thresholds.
`process` supports batch inputs and detection or replacement of notation in text.

## Macros and extensions

Register command macros and value resolvers on `dice.references`. Call
`dice.references.prepare(input)` to expand `#name` macros, `@path` references,
and shorthand such as `--a`, `--rr1`, or `--x6`. The prepared value is a
string or a repeat batch. Register dice modifier hooks through
`dice.middleware.register(definition)`.

## Optional throw simulation

[Try the interactive physics guide](https://openrollclient.github.io/orc-dice-physics-wasm/) or [run the variable-count Node example](https://github.com/OpenRollClient/orc-dice-physics-wasm#choose-a-count).

`@openrollclient/dice/physics` exposes die geometry and the deterministic throw
solver. Simulate the initial bodies to get playback frames and their landed face
indices. Use `bindDiceSymbols` to assign an already rolled value to a landed face.
The solver and geometry have no renderer dependency.

Node and Bun load the packaged WASM on the first solve. In a browser, fetch
`@openrollclient/dice/physics.wasm` as a bundler asset and pass its bytes to
`initializeDicePhysics` before solving. `simulatePackedDiceThrow` returns
position and quaternion samples as owned buffers for worker transfer. 

## Run the example

From this repository run `node examples/throw.mjs` with Node.js 22.17 or newer. The compiled WASM is included.

## Release archive

[Download the built npm archive](https://github.com/OpenRollClient/dice/releases/tag/v0.1.1). Install the downloaded file with `npm install ./openrollclient-dice-0.1.1.tgz`.

