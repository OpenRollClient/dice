import { expandRollShorthand } from './shorthand.js';
/**
 * Roll references — the two user-facing sigils, layered so neither collides
 * with plain notation: `#name` expands TEXTUALLY before any parsing (so
 * `#smite+2d6` aggregates; recursive, cycle-guarded); `@path` resolves to a
 * number at roll time via the resolver registry (dots are path separators,
 * deliberately not identifier characters). Bare identifiers stay the parser's
 * own VARIABLE channel (`1d20+str` + options.variables).
 *
 * Failed expansion reports the exact unknown token.
 */
const MACRO_NAME = /^[A-Za-z][\w-]*$/;
const MACRO_PATTERN = /(\d*)#([A-Za-z][\w-]*)/g;
const REF_PATTERN = /@([A-Za-z][\w-]*(?:\.[A-Za-z][\w-]*)*)/g;
const MAX_MACRO_DEPTH = 8;
const MAX_MACRO_REPEAT = 20;
export class DiceReferences {
    #macros = new Map();
    #resolvers = new Map();
    registerMacro(macro) {
        if (!MACRO_NAME.test(macro.name) || macro.notation.trim() === '')
            return;
        this.#macros.set(macro.name.toLowerCase(), { ...macro, name: macro.name.toLowerCase() });
    }
    unregisterMacro(name) {
        this.#macros.delete(name.toLowerCase());
    }
    listMacros() {
        return [...this.#macros.values()];
    }
    /** Resolvers are keyed so a client reset REPLACES instead of stacking stale
     *  closures. First resolver returning a number wins, registration order.
     *  `paths` (optional) advertises completable references for the palette. */
    registerResolver(id, resolver, paths) {
        this.#resolvers.set(id, { resolver, paths: paths ?? null, previous: null, retired: 0 });
    }
    /** Only internal owners retain live predecessors; ordinary keyed replacements
     *  and explicit unregister remain authoritative and never acquire history. */
    registerOwnedResolver(id, resolver, paths) {
        const registration = { resolver, paths: paths ?? null, previous: this.#resolvers.get(id) ?? null, retired: 0 };
        this.#resolvers.set(id, registration);
        return () => {
            if (registration.retired === 1)
                return;
            registration.retired = 1;
            if (this.#resolvers.get(id) !== registration)
                return;
            let previous = registration.previous;
            while (previous !== null && previous.retired === 1)
                previous = previous.previous;
            if (previous === null)
                this.#resolvers.delete(id);
            else
                this.#resolvers.set(id, previous);
        };
    }
    unregisterResolver(id) {
        this.#resolvers.delete(id);
    }
    /** Every advertised `@path` across the registered resolvers. */
    listReferencePaths() {
        const out = new Set();
        for (const registration of this.#resolvers.values()) {
            if (registration.paths !== null)
                for (const path of registration.paths())
                    out.add(path);
        }
        return [...out].sort();
    }
    /** Expand every `#macro` textually (recursive, cycle-guarded). A count
     *  prefix REPEATS the macro additively — `2#coin` → '1d2+1d2', like NdX
     *  multiplies dice. Repetition needs a pure-notation macro (a repeated
     *  `--flag` would be ambiguous), and counts cap at {@link MAX_MACRO_REPEAT}. */
    expandMacros(input) {
        let expanded = input;
        for (let depth = 0; depth <= MAX_MACRO_DEPTH; depth += 1) {
            if (!expanded.includes('#'))
                return expanded;
            if (depth === MAX_MACRO_DEPTH)
                throw new Error(`Roll macros nest too deep (cycle?): ${input}`);
            expanded = expanded.replace(MACRO_PATTERN, (_token, countRaw, name) => {
                const macro = this.#macros.get(name.toLowerCase());
                if (!macro)
                    throw new Error(`Unknown roll macro: #${name}`);
                const count = countRaw === '' ? 1 : Number(countRaw);
                if (count < 1 || count > MAX_MACRO_REPEAT)
                    throw new Error(`Macro repeat out of range (1-${MAX_MACRO_REPEAT}): ${countRaw}#${name}`);
                if (count === 1)
                    return macro.notation;
                if (macro.notation.includes('--'))
                    throw new Error(`#${name} carries --flags and cannot be repeated with a count prefix`);
                return Array.from({ length: count }, () => macro.notation).join('+');
            });
        }
        return expanded;
    }
    /** Resolve every `@path` to its number and fold the signs the substitution
     *  may produce ('+-3' → '-3') so the notation parser sees clean arithmetic. */
    resolveValues(notation) {
        let resolved = notation.replace(REF_PATTERN, (_token, path) => {
            for (const registration of this.#resolvers.values()) {
                const value = registration.resolver(path);
                if (typeof value === 'number' && Number.isFinite(value))
                    return String(value);
            }
            throw new Error(`Unknown roll reference: @${path}`);
        });
        for (let pass = 0; pass < 2; pass += 1) {
            resolved = resolved.replace(/\+\s*-/g, '-').replace(/-\s*-/g, '+');
        }
        return resolved;
    }
    /**
     * The full roll-input pipeline: `#macros` expand first (they may add
     * `--flags`), the shorthand layer then splits flags/repeats, and `@values`
     * resolve last on each resulting notation. This is THE path `/roll`, the
     * builtins and the intent preview all share.
     */
    prepare(rest, transformExpanded = notation => notation) {
        const expanded = this.expandMacros(rest);
        const shaped = expandRollShorthand(transformExpanded(expanded));
        return Array.isArray(shaped) ? shaped.map(notation => this.resolveValues(notation)) : this.resolveValues(shaped);
    }
}
