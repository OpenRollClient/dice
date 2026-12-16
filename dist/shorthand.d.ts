import type { TDiceRequestInput } from './types.js';
/**
 * Split `--flags` out of a /roll remainder and expand them into notation.
 * Returns the dice-service input (a string, or N copies for `--xN`). Unknown
 * or contradictory flags THROW — surfaced as a failed command execution.
 */
export declare function expandRollShorthand(rest: string): TDiceRequestInput;
