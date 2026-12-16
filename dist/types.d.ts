import type { DiceApiFlags, DiceAstNodeFlags, DiceBehaviorFlags, DiceComparatorFlags, DiceCriticalFlags, DiceErrorSeverityFlags, DiceOperatorFlags, DiceTermFlags, DiceTokenTypeFlags, DiceTransformFlags, DiceVisibilityFlags } from './flags.js';
export interface IDiceRange {
    start: number;
    end: number;
}
export interface IDiceRollErrorBase {
    code: string;
    message: string;
}
export interface IDiceRollError extends IDiceRollErrorBase {
    severityFlags: DiceErrorSeverityFlags;
    input: string;
    range: IDiceRange;
    notationIndex: number;
    recoverableFlags: DiceApiFlags;
    details: Record<string, unknown>;
}
export interface IDiceNotationMatch {
    notation: string;
    normalized: string;
    range: IDiceRange;
    index: number;
    validFlags: DiceApiFlags;
    reason: string;
}
export interface IDiceToken {
    typeFlags: DiceTokenTypeFlags;
    value: string;
    start: number;
    end: number;
}
export interface IDiceAstNodeBase {
    nodeFlags: DiceAstNodeFlags;
    raw: string;
}
export interface IDiceNumberNode extends IDiceAstNodeBase {
    value: number;
}
export interface IDiceVariableNode extends IDiceAstNodeBase {
    name: string;
}
export interface IDiceModifierNode extends IDiceAstNodeBase {
    key: string;
    args: number[];
    comparatorFlags?: DiceComparatorFlags;
    value?: number;
}
export interface IDiceDiceNode extends IDiceAstNodeBase {
    count: TDiceAstNode;
    sides: TDiceAstNode;
    modifiers: IDiceModifierNode[];
}
export interface IDiceBinaryNode extends IDiceAstNodeBase {
    operatorFlags: DiceOperatorFlags;
    left: TDiceAstNode;
    right: TDiceAstNode;
}
export type TDiceAstNode = IDiceNumberNode | IDiceVariableNode | IDiceDiceNode | IDiceBinaryNode | IDiceModifierNode;
export interface IDiceAst {
    nodeFlags: DiceAstNodeFlags;
    input: string;
    normalized: string;
    root: TDiceAstNode;
}
export interface IDiceParseResult {
    input: string;
    normalized: string;
    ast?: IDiceAst;
    errors: IDiceRollError[];
    successFlags: DiceApiFlags;
}
export interface IDiceRollTermResult {
    termFlags: DiceTermFlags;
    label: string;
    value: number;
    count: number;
    sides: number;
    rolled: number[];
    kept: number[];
    dropped: number[];
    /** ORIGINAL values replaced by reroll modifiers (rr) — they hit the table
     *  too, so visualizations show them dead beside their replacements. */
    rerolled: number[];
    subtotal: number;
    modifiers: string[];
}
export interface IDiceCriticalMeta {
    flags: DiceCriticalFlags;
    comparatorFlags: DiceComparatorFlags;
    target: number;
    matchedValues: number[];
}
export interface IDiceFullRollResult {
    input: string;
    notation: string;
    normalized: string;
    total: number | null;
    terms: IDiceRollTermResult[];
    appliedModifiers: string[];
    critical: IDiceCriticalMeta;
    flags: DiceApiFlags;
    behaviorFlags: DiceBehaviorFlags;
    visibilityFlags: DiceVisibilityFlags;
    errors: IDiceRollError[];
    success: boolean;
}
export interface IDiceProcessResult {
    input: string[];
    results: IDiceFullRollResult[];
    matches: IDiceNotationMatch[];
    transformed: IDiceTransformResult[];
    errors: IDiceRollError[];
    flags: DiceApiFlags;
    get success(): boolean;
}
export interface IDiceTransformReplacement {
    source: string;
    replacement: string;
    range: IDiceRange;
}
export interface IDiceTransformResult {
    input: string;
    output: string;
    replacements: IDiceTransformReplacement[];
    matches: IDiceNotationMatch[];
    errors: IDiceRollError[];
    successFlags: DiceApiFlags;
}
export type DiceRng = (minInclusive: number, maxInclusive: number) => number;
export interface IDiceMiddlewareContext<TOptions extends IDiceProcessOptions = IDiceProcessOptions> {
    input: string;
    notation: string;
    notationIndex: number;
    flags: DiceApiFlags;
    behaviorFlags: DiceBehaviorFlags;
    visibilityFlags: DiceVisibilityFlags;
    options: TOptions;
}
export interface IDiceMiddlewareParseResult {
    modifier: IDiceModifierNode;
    errors: IDiceRollError[];
}
export interface IDiceMiddlewareRuntime {
    count: number;
    sides: number;
    rolled: number[];
    kept: number[];
    dropped: number[];
    /** Originals replaced by reroll middlewares (see IDiceRollTermResult). */
    rerolled: number[];
    critical: IDiceCriticalMeta;
    tags: string[];
}
export type DiceMiddlewareParseFn<TOptions extends IDiceProcessOptions = IDiceProcessOptions> = (modifier: IDiceModifierNode, context: IDiceMiddlewareContext<TOptions>) => IDiceModifierNode | IDiceRollError | void;
export type DiceMiddlewarePreRollFn<TOptions extends IDiceProcessOptions = IDiceProcessOptions> = (modifier: IDiceModifierNode, runtime: IDiceMiddlewareRuntime, context: IDiceMiddlewareContext<TOptions>) => IDiceRollError | void;
export type DiceMiddlewarePostRollFn<TOptions extends IDiceProcessOptions = IDiceProcessOptions> = (modifier: IDiceModifierNode, runtime: IDiceMiddlewareRuntime, context: IDiceMiddlewareContext<TOptions>) => IDiceRollError | void;
export interface IDiceMiddlewareDefinition<TOptions extends IDiceProcessOptions = IDiceProcessOptions> {
    id: string;
    modifier: string;
    priority: number;
    parse: DiceMiddlewareParseFn<TOptions>;
    preRoll?: DiceMiddlewarePreRollFn<TOptions>;
    postRoll?: DiceMiddlewarePostRollFn<TOptions>;
}
export interface IDiceDetectOptions {
    maxMatches?: number;
    flags?: DiceApiFlags;
}
export interface IDiceParseOptions {
    variables?: Record<string, number>;
    notationIndex?: number;
}
export type DiceTransformFormatterFn = (notation: string, match: IDiceNotationMatch, index: number) => string;
export interface IDiceTransformOptions extends IDiceDetectOptions {
    transformFlags?: DiceTransformFlags;
    formatter?: DiceTransformFormatterFn;
    templates?: Record<string, string>;
    templateKey?: string;
}
export interface IDiceProcessOptions {
    variables?: Record<string, number>;
    behaviorFlags?: DiceBehaviorFlags;
    visibilityFlags?: DiceVisibilityFlags;
    rng?: DiceRng;
    detect?: IDiceDetectOptions;
    parse?: IDiceParseOptions;
    transform?: IDiceTransformOptions;
}
export type TDiceRequestInput = string | string[];
/** A named notation snippet: `#name` expands textually into the roll input,
 *  so macros aggregate (`#smite+2d6`) and may carry `--flags` standalone. */
export interface IDiceRollMacro {
    /** Lowercase name referenced as `#name`. */
    name: string;
    notation: string;
    desc: string;
}
/** Resolves a `@path` reference (`last`, `my.str`, `me.character.str.mod`)
 *  to a number at roll time — undefined = "not mine, try the next one". */
export type TDiceRollValueResolver = (path: string) => number | undefined;
