import type { IDiceRollMacro, TDiceRequestInput, TDiceRollValueResolver } from './types.js';
export declare class DiceReferences {
    #private;
    registerMacro(macro: IDiceRollMacro): void;
    unregisterMacro(name: string): void;
    listMacros(): IDiceRollMacro[];
    /** Resolvers are keyed so a client reset REPLACES instead of stacking stale
     *  closures. First resolver returning a number wins, registration order.
     *  `paths` (optional) advertises completable references for the palette. */
    registerResolver(id: string, resolver: TDiceRollValueResolver, paths?: () => string[]): void;
    /** Only internal owners retain live predecessors; ordinary keyed replacements
     *  and explicit unregister remain authoritative and never acquire history. */
    registerOwnedResolver(id: string, resolver: TDiceRollValueResolver, paths?: () => string[]): () => void;
    unregisterResolver(id: string): void;
    /** Every advertised `@path` across the registered resolvers. */
    listReferencePaths(): string[];
    /** Expand every `#macro` textually (recursive, cycle-guarded). A count
     *  prefix REPEATS the macro additively — `2#coin` → '1d2+1d2', like NdX
     *  multiplies dice. Repetition needs a pure-notation macro (a repeated
     *  `--flag` would be ambiguous), and counts cap at {@link MAX_MACRO_REPEAT}. */
    expandMacros(input: string): string;
    /** Resolve every `@path` to its number and fold the signs the substitution
     *  may produce ('+-3' → '-3') so the notation parser sees clean arithmetic. */
    resolveValues(notation: string): string;
    /**
     * The full roll-input pipeline: `#macros` expand first (they may add
     * `--flags`), the shorthand layer then splits flags/repeats, and `@values`
     * resolve last on each resulting notation. This is THE path `/roll`, the
     * builtins and the intent preview all share.
     */
    prepare(rest: string, transformExpanded?: (notation: string) => string): TDiceRequestInput;
}
