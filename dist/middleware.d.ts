import type { DiceRng, IDiceMiddlewareParseResult, IDiceMiddlewareContext, IDiceMiddlewareDefinition, IDiceMiddlewareRuntime, IDiceModifierNode, IDiceRollError } from './types.js';
import { DiceComparatorFlags } from './flags.js';
export declare const matchesCrit: (value: number, comparatorFlags: DiceComparatorFlags, target: number) => boolean;
export declare const applyBuiltinPostRollModifier: (modifier: IDiceModifierNode, runtime: IDiceMiddlewareRuntime) => void;
export declare class DiceMiddlewareRegistry {
    #private;
    constructor(rng: DiceRng);
    initializeBuiltins(): void;
    register(definition: IDiceMiddlewareDefinition): void;
    unregister(id: string): void;
    list(): IDiceMiddlewareDefinition[];
    find(modifier: string): IDiceMiddlewareDefinition[];
    runParse(modifier: IDiceModifierNode, context: IDiceMiddlewareContext): IDiceMiddlewareParseResult;
    runPreRoll(modifier: IDiceModifierNode, runtime: IDiceMiddlewareRuntime, context: IDiceMiddlewareContext): IDiceRollError[];
    runPostRoll(modifier: IDiceModifierNode, runtime: IDiceMiddlewareRuntime, context: IDiceMiddlewareContext): IDiceRollError[];
}
