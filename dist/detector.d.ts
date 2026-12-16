import type { IDiceDetectOptions, IDiceNotationMatch } from './types.js';
import { DiceApiFlags } from './flags.js';
export declare const detectNotations: (text: string, flags?: DiceApiFlags, options?: IDiceDetectOptions) => IDiceNotationMatch[];
