import type { TDiceAstNode } from './types.js';
/** Validate every deterministically known value without consuming RNG or running
 * roll middleware. A value depending on an unrolled die remains unknown: this
 * deliberately makes no promise about later roll-dependent division/errors. */
export declare function preflightDiceValues(root: TDiceAstNode, variables: Readonly<Record<string, number>>): string;
