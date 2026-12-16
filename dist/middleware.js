import { DiceApiFlags, DiceComparatorFlags, DiceCriticalFlags, DiceErrorSeverityFlags } from './flags.js';
import { hasFlag } from './has-flag.js';
const makeError = (context, code, message, details) => {
    const err = {
        code,
        message,
        severityFlags: DiceErrorSeverityFlags.Error,
        input: context.notation,
        notationIndex: context.notationIndex,
        recoverableFlags: DiceApiFlags.Recoverable,
        details: details ?? {},
        range: {
            start: context.notationIndex,
            end: context.notationIndex + context.notation.length,
        },
    };
    return err;
};
const sortMiddlewares = (list) => list.sort((a, b) => {
    const pa = a.priority;
    const pb = b.priority;
    if (pa !== pb)
        return pa - pb;
    return a.id.localeCompare(b.id);
});
const isDiceRollError = (value) => {
    if (!value || typeof value !== 'object')
        return false;
    return typeof Reflect.get(value, 'code') === 'string' && typeof Reflect.get(value, 'message') === 'string';
};
const ensureArg = (modifier, fallback, min, max) => {
    const value = modifier.args[0] ?? fallback;
    if (Number.isNaN(value))
        return fallback;
    return Math.max(min, Math.min(max, Math.floor(value)));
};
const builtinDefinitions = (defaultRng) => [
    {
        id: 'builtin-rr',
        modifier: 'rr',
        priority: 10,
        parse: modifier => {
            const threshold = ensureArg(modifier, 1, 1, 1000);
            return {
                ...modifier,
                args: [threshold],
            };
        },
        postRoll: (modifier, runtime, context) => {
            const threshold = ensureArg(modifier, 1, 1, runtime.sides);
            const before = runtime.rerolled.length;
            const rng = context.options.rng ?? defaultRng;
            runtime.rolled = runtime.rolled.map(value => {
                if (value <= threshold) {
                    // The ORIGINAL stays on record — it hit the table too, and views
                    // show it dead beside its replacement.
                    runtime.rerolled.push(value);
                    return rng(1, runtime.sides);
                }
                return value;
            });
            runtime.kept = [...runtime.rolled];
            runtime.dropped = [];
            if (runtime.rerolled.length > before) {
                runtime.tags.push(`rr${threshold}`);
            }
        },
    },
    {
        id: 'builtin-kh',
        modifier: 'kh',
        priority: 20,
        parse: modifier => ({
            ...modifier,
            args: [ensureArg(modifier, 1, 1, 1000)],
        }),
        postRoll: modifier => {
            modifier.args[0] = ensureArg(modifier, 1, 1, 1000);
        },
    },
    {
        id: 'builtin-kl',
        modifier: 'kl',
        priority: 20,
        parse: modifier => ({
            ...modifier,
            args: [ensureArg(modifier, 1, 1, 1000)],
        }),
        postRoll: modifier => {
            modifier.args[0] = ensureArg(modifier, 1, 1, 1000);
        },
    },
    {
        id: 'builtin-dh',
        modifier: 'dh',
        priority: 20,
        parse: modifier => ({
            ...modifier,
            args: [ensureArg(modifier, 1, 1, 1000)],
        }),
        postRoll: modifier => {
            modifier.args[0] = ensureArg(modifier, 1, 1, 1000);
        },
    },
    {
        id: 'builtin-dl',
        modifier: 'dl',
        priority: 20,
        parse: modifier => ({
            ...modifier,
            args: [ensureArg(modifier, 1, 1, 1000)],
        }),
        postRoll: modifier => {
            modifier.args[0] = ensureArg(modifier, 1, 1, 1000);
        },
    },
    {
        id: 'builtin-crit',
        modifier: 'crit',
        priority: 40,
        parse: (modifier, context) => {
            const target = ensureArg(modifier, 20, 1, 1000);
            const comparatorFlags = modifier.comparatorFlags ?? DiceComparatorFlags.GreaterOrEqual;
            if (!hasFlag(comparatorFlags, DiceComparatorFlags.GreaterOrEqual) &&
                !hasFlag(comparatorFlags, DiceComparatorFlags.LessOrEqual) &&
                !hasFlag(comparatorFlags, DiceComparatorFlags.GreaterThan) &&
                !hasFlag(comparatorFlags, DiceComparatorFlags.LessThan) &&
                !hasFlag(comparatorFlags, DiceComparatorFlags.NotEqual)) {
                return makeError(context, 'MIDDLEWARE_CRIT_COMPARATOR_INVALID', 'Invalid crit comparator flag');
            }
            return {
                ...modifier,
                args: [target],
                comparatorFlags,
                value: target,
            };
        },
    },
];
const applyKeepDrop = (rolled, key, amount) => {
    const entries = rolled.map((value, idx) => ({
        value,
        idx,
    }));
    const sorted = [...entries].sort((a, b) => a.value - b.value);
    if (key === 'kh') {
        const keep = new Set(sorted.slice(-amount).map(item => item.idx));
        return {
            kept: entries.filter(item => keep.has(item.idx)).map(item => item.value),
            dropped: entries.filter(item => !keep.has(item.idx)).map(item => item.value),
        };
    }
    if (key === 'kl') {
        const keep = new Set(sorted.slice(0, amount).map(item => item.idx));
        return {
            kept: entries.filter(item => keep.has(item.idx)).map(item => item.value),
            dropped: entries.filter(item => !keep.has(item.idx)).map(item => item.value),
        };
    }
    if (key === 'dh') {
        const drop = new Set(sorted.slice(-amount).map(item => item.idx));
        return {
            kept: entries.filter(item => !drop.has(item.idx)).map(item => item.value),
            dropped: entries.filter(item => drop.has(item.idx)).map(item => item.value),
        };
    }
    const drop = new Set(sorted.slice(0, amount).map(item => item.idx));
    return {
        kept: entries.filter(item => !drop.has(item.idx)).map(item => item.value),
        dropped: entries.filter(item => drop.has(item.idx)).map(item => item.value),
    };
};
export const matchesCrit = (value, comparatorFlags, target) => {
    if (hasFlag(comparatorFlags, DiceComparatorFlags.GreaterOrEqual)) {
        return value >= target;
    }
    if (hasFlag(comparatorFlags, DiceComparatorFlags.LessOrEqual)) {
        return value <= target;
    }
    if (hasFlag(comparatorFlags, DiceComparatorFlags.GreaterThan)) {
        return value > target;
    }
    if (hasFlag(comparatorFlags, DiceComparatorFlags.LessThan)) {
        return value < target;
    }
    if (hasFlag(comparatorFlags, DiceComparatorFlags.NotEqual)) {
        return value !== target;
    }
    return false;
};
export const applyBuiltinPostRollModifier = (modifier, runtime) => {
    const key = modifier.key.toLowerCase();
    if (key === 'kh' || key === 'kl' || key === 'dh' || key === 'dl') {
        const amount = ensureArg(modifier, 1, 1, runtime.rolled.length);
        const updated = applyKeepDrop(runtime.rolled, key, amount);
        runtime.kept = updated.kept;
        runtime.dropped = updated.dropped;
        runtime.tags.push(`${key}${amount}`);
    }
    if (key === 'crit') {
        const comparatorFlags = modifier.comparatorFlags ?? DiceComparatorFlags.GreaterOrEqual;
        const target = ensureArg(modifier, 20, 1, 1000);
        const matchedValues = runtime.kept.filter(value => matchesCrit(value, comparatorFlags, target));
        runtime.critical = {
            flags: (matchedValues.length > 0 ? DiceCriticalFlags.IsCritical : DiceCriticalFlags.None) |
                (runtime.kept.length > 0 && runtime.kept.every(value => value === 1) ? DiceCriticalFlags.IsFumble : DiceCriticalFlags.None),
            comparatorFlags,
            target,
            matchedValues,
        };
    }
};
export class DiceMiddlewareRegistry {
    #registry = new Map();
    #rng;
    constructor(rng) {
        this.#rng = rng;
    }
    initializeBuiltins() {
        for (const definition of builtinDefinitions(this.#rng))
            this.register(definition);
    }
    register(definition) {
        this.#registry.set(definition.id, definition);
    }
    unregister(id) {
        this.#registry.delete(id);
    }
    list() {
        return sortMiddlewares(Array.from(this.#registry.values()));
    }
    find(modifier) {
        const key = modifier.toLowerCase();
        return sortMiddlewares(Array.from(this.#registry.values()).filter(entry => entry.modifier.toLowerCase() === key));
    }
    runParse(modifier, context) {
        const handlers = this.find(modifier.key);
        let nextModifier = modifier;
        const errors = [];
        for (const handler of handlers) {
            try {
                const output = handler.parse(nextModifier, context);
                if (!output)
                    continue;
                if (isDiceRollError(output)) {
                    errors.push(output);
                }
                else {
                    nextModifier = output;
                }
            }
            catch (error) {
                const message = error instanceof Error ? error.message : 'Unknown error';
                errors.push(makeError(context, 'MIDDLEWARE_PARSE_FAILURE', `Middleware '${handler.id}' parse hook failed: ${message}`));
            }
        }
        return {
            modifier: nextModifier,
            errors,
        };
    }
    runPreRoll(modifier, runtime, context) {
        const handlers = this.find(modifier.key);
        const errors = [];
        for (const handler of handlers) {
            try {
                const output = handler.preRoll ? handler.preRoll(modifier, runtime, context) : undefined;
                if (output)
                    errors.push(output);
            }
            catch (error) {
                const message = error instanceof Error ? error.message : 'Unknown error';
                errors.push(makeError(context, 'MIDDLEWARE_PREROLL_FAILURE', `Middleware '${handler.id}' preRoll hook failed: ${message}`));
            }
        }
        return errors;
    }
    runPostRoll(modifier, runtime, context) {
        const handlers = this.find(modifier.key);
        const errors = [];
        for (const handler of handlers) {
            try {
                const output = handler.postRoll ? handler.postRoll(modifier, runtime, context) : undefined;
                if (output)
                    errors.push(output);
            }
            catch (error) {
                const message = error instanceof Error ? error.message : 'Unknown error';
                errors.push(makeError(context, 'MIDDLEWARE_POSTROLL_FAILURE', `Middleware '${handler.id}' postRoll hook failed: ${message}`));
            }
        }
        return errors;
    }
}
