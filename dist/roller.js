import { detectNotations } from './detector.js';
import { evaluateNotation } from './evaluator.js';
import { DiceApiFlags } from './flags.js';
import { hasFlag } from './has-flag.js';
import { DiceMiddlewareRegistry } from './middleware.js';
import { DiceReferences } from './references.js';
import { transformText } from './transformer.js';
const defaultRng = (minInclusive, maxInclusive) => {
    const min = Math.ceil(minInclusive);
    const max = Math.floor(maxInclusive);
    return max < min ? min : min + Math.floor(Math.random() * (max - min + 1));
};
export class DiceRoller {
    #rng;
    middleware;
    references = new DiceReferences();
    constructor(rng = defaultRng) {
        this.#rng = rng;
        this.middleware = new DiceMiddlewareRegistry(rng);
        this.middleware.initializeBuiltins();
    }
    roll(notation, options = {}, flags = DiceApiFlags.Parse | DiceApiFlags.Roll, notationIndex = 0) {
        return evaluateNotation(notation, flags, options, notationIndex, this.#rng, this.middleware);
    }
    process(input, flags = DiceApiFlags.Detect | DiceApiFlags.Parse | DiceApiFlags.Roll | DiceApiFlags.ReturnResults, options = {}) {
        const items = Array.isArray(input) ? input : [input];
        const allMatches = [];
        const allResults = [];
        const allErrors = [];
        const transformed = [];
        let shouldStop = false;
        for (let inputIndex = 0; inputIndex < items.length; inputIndex += 1) {
            const item = items[inputIndex];
            if (item === undefined)
                continue;
            const matches = hasFlag(flags, DiceApiFlags.Detect)
                ? detectNotations(item, flags, options.detect)
                : [
                    {
                        notation: item,
                        normalized: item,
                        range: { start: 0, end: item.length },
                        index: 0,
                        validFlags: DiceApiFlags.Valid,
                        reason: '',
                    },
                ];
            if (hasFlag(flags, DiceApiFlags.Transform)) {
                transformed.push(transformText(item, flags, options.transform));
            }
            if (matches.length === 0) {
                if (hasFlag(flags, DiceApiFlags.Roll)) {
                    const result = this.roll(item, options, flags, inputIndex);
                    allResults.push(result);
                    allErrors.push(result.errors);
                    if (!result.success && !hasFlag(flags, DiceApiFlags.ContinueOnError)) {
                        shouldStop = true;
                    }
                }
                if (shouldStop)
                    break;
                continue;
            }
            allMatches.push(...matches);
            for (const match of matches) {
                if (!hasFlag(flags, DiceApiFlags.Roll))
                    continue;
                const result = this.roll(match.normalized, options, flags, match.index);
                allResults.push(result);
                allErrors.push(result.errors);
                if (!result.success && !hasFlag(flags, DiceApiFlags.ContinueOnError)) {
                    shouldStop = true;
                    break;
                }
            }
            if (shouldStop)
                break;
        }
        const errors = allErrors.flat();
        return {
            input: items,
            results: allResults,
            matches: allMatches,
            transformed,
            errors,
            flags,
            success: errors.length === 0,
        };
    }
}
