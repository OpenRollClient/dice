import type { IDiceParseOptions, IDiceParseResult } from './types.js';
import { DiceApiFlags } from './flags.js';
export declare const parseNotation: (notation: string, flags?: DiceApiFlags, _options?: IDiceParseOptions) => IDiceParseResult;
