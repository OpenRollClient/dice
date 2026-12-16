import type { DiceRng, IDiceFullRollResult, IDiceProcessOptions, IDiceProcessResult } from './types.js';
import { DiceApiFlags } from './flags.js';
import { DiceMiddlewareRegistry } from './middleware.js';
import { DiceReferences } from './references.js';
export declare class DiceRoller {
    #private;
    readonly middleware: DiceMiddlewareRegistry;
    readonly references: DiceReferences;
    constructor(rng?: DiceRng);
    roll(notation: string, options?: IDiceProcessOptions, flags?: DiceApiFlags, notationIndex?: number): IDiceFullRollResult;
    process(input: string | string[], flags?: DiceApiFlags, options?: IDiceProcessOptions): IDiceProcessResult;
}
