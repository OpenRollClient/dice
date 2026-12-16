import type { DiceMiddlewareRegistry } from './middleware.js';
import type { DiceRng, IDiceFullRollResult, IDiceProcessOptions } from './types.js';
import { DiceApiFlags } from './flags.js';
export declare const evaluateNotation: (notation: string, flags: DiceApiFlags, options: IDiceProcessOptions, notationIndex: number, defaultRng: DiceRng, middleware: DiceMiddlewareRegistry) => IDiceFullRollResult;
