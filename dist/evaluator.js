import { DiceApiFlags, DiceAstNodeFlags, DiceBehaviorFlags, DiceComparatorFlags, DiceCriticalFlags, DiceErrorSeverityFlags, DiceOperatorFlags, DiceTermFlags, DiceVisibilityFlags } from './flags.js';
import { hasFlag } from './has-flag.js';
import { applyBuiltinPostRollModifier, matchesCrit } from './middleware.js';
import { parseNotation } from './parser.js';
const MAX_EXTRA_DICE_PER_EXPLOSION = 1_000;
const hasDiceAstNode = (value) => {
    return typeof value === 'object' && value !== null && 'nodeFlags' in value && typeof value.nodeFlags === 'number';
};
const isDiceNumberNode = (value) => {
    return hasFlag(value.nodeFlags, DiceAstNodeFlags.Number);
};
const isDiceVariableNode = (value) => {
    return hasFlag(value.nodeFlags, DiceAstNodeFlags.Variable);
};
const isDiceBinaryNode = (value) => {
    return hasFlag(value.nodeFlags, DiceAstNodeFlags.Binary);
};
const isDiceDiceNode = (value) => {
    return hasFlag(value.nodeFlags, DiceAstNodeFlags.Dice);
};
const requireDiceAstNode = (value, context, field) => {
    if (hasDiceAstNode(value))
        return value;
    context.errors.push(makeError(context, 'INVALID_AST_NODE', `Invalid dice AST node for ${field}`));
    return {
        nodeFlags: DiceAstNodeFlags.Number,
        raw: '0',
        value: 0,
    };
};
const toInt = (value) => (Number.isFinite(value) ? Math.trunc(value) : 0);
const makeError = (context, code, message, details) => ({
    code,
    message,
    severityFlags: DiceErrorSeverityFlags.Error,
    input: context.notation,
    range: { start: 0, end: context.notation.length },
    notationIndex: context.notationIndex,
    recoverableFlags: DiceApiFlags.Recoverable,
    details: details ?? {},
});
const evaluateNode = (node, context) => {
    if (isDiceNumberNode(node)) {
        context.terms.push({
            termFlags: DiceTermFlags.Number,
            label: node.raw,
            value: node.value,
            count: 0,
            sides: 0,
            rolled: [],
            kept: [],
            dropped: [],
            rerolled: [],
            subtotal: node.value,
            modifiers: [],
        });
        return node.value;
    }
    if (isDiceVariableNode(node)) {
        const variableName = node.name;
        const variables = context.options.variables;
        const value = variables !== undefined ? variables[variableName] : undefined;
        if (typeof value !== 'number') {
            context.errors.push(makeError(context, 'VARIABLE_MISSING', `Unknown variable '${variableName}'`, {
                variable: variableName,
            }));
            context.terms.push({
                termFlags: DiceTermFlags.Variable,
                label: variableName,
                value: 0,
                count: 0,
                sides: 0,
                rolled: [],
                kept: [],
                dropped: [],
                rerolled: [],
                subtotal: 0,
                modifiers: [],
            });
            return 0;
        }
        context.terms.push({
            termFlags: DiceTermFlags.Variable,
            label: variableName,
            value,
            count: 0,
            sides: 0,
            rolled: [],
            kept: [],
            dropped: [],
            rerolled: [],
            subtotal: value,
            modifiers: [],
        });
        return value;
    }
    if (isDiceBinaryNode(node)) {
        const left = evaluateNode(requireDiceAstNode(node.left, context, 'left'), context);
        const right = evaluateNode(requireDiceAstNode(node.right, context, 'right'), context);
        if (hasFlag(node.operatorFlags, DiceOperatorFlags.Add)) {
            return left + right;
        }
        if (hasFlag(node.operatorFlags, DiceOperatorFlags.Subtract)) {
            return left - right;
        }
        if (hasFlag(node.operatorFlags, DiceOperatorFlags.Multiply)) {
            return left * right;
        }
        if (hasFlag(node.operatorFlags, DiceOperatorFlags.Divide)) {
            if (right === 0) {
                context.errors.push(makeError(context, 'DIVIDE_BY_ZERO', 'Division by zero in notation'));
                return 0;
            }
            return left / right;
        }
        return 0;
    }
    if (!isDiceDiceNode(node))
        return 0;
    const countRaw = toInt(evaluateNode(requireDiceAstNode(node.count, context, 'count'), context));
    const sidesRaw = toInt(evaluateNode(requireDiceAstNode(node.sides, context, 'sides'), context));
    if (countRaw <= 0) {
        context.errors.push(makeError(context, 'INVALID_DICE_COUNT', 'Dice count must be greater than 0', {
            count: countRaw,
        }));
    }
    if (sidesRaw <= 0) {
        context.errors.push(makeError(context, 'INVALID_DICE_SIDES', 'Dice sides must be greater than 0', {
            sides: sidesRaw,
        }));
    }
    let count = Math.max(0, countRaw);
    const sides = Math.max(0, sidesRaw);
    const behaviorFlags = context.options.behaviorFlags ?? DiceBehaviorFlags.None;
    const modifiers = [...node.modifiers];
    if (hasFlag(behaviorFlags, DiceBehaviorFlags.Advantage) && sides === 20 && count === 1) {
        count = 2;
        modifiers.push({
            nodeFlags: DiceAstNodeFlags.Modifier,
            key: 'kh',
            raw: 'kh1',
            args: [1],
        });
    }
    if (hasFlag(behaviorFlags, DiceBehaviorFlags.Disadvantage) && sides === 20 && count === 1) {
        count = 2;
        modifiers.push({
            nodeFlags: DiceAstNodeFlags.Modifier,
            key: 'kl',
            raw: 'kl1',
            args: [1],
        });
    }
    const rng = context.options.rng ?? context.defaultRng;
    const rolled = [];
    for (let i = 0; i < count; i += 1) {
        let value = rng(1, sides);
        if (hasFlag(behaviorFlags, DiceBehaviorFlags.ReRollOnes) && value === 1) {
            value = rng(1, sides);
        }
        rolled.push(value);
        if (hasFlag(behaviorFlags, DiceBehaviorFlags.Explode)) {
            for (let extra = 0; value === sides && extra < MAX_EXTRA_DICE_PER_EXPLOSION; extra += 1) {
                value = rng(1, sides);
                rolled.push(value);
            }
            if (value === sides) {
                context.errors.push(makeError(context, 'EXPLOSION_LIMIT', 'Exploding die exceeded the reroll limit'));
                break;
            }
        }
    }
    const runtime = {
        count,
        sides,
        rolled,
        kept: [...rolled],
        dropped: [],
        rerolled: [],
        critical: {
            flags: DiceCriticalFlags.None,
            comparatorFlags: DiceComparatorFlags.None,
            target: 0,
            matchedValues: [],
        },
        tags: [],
    };
    for (let i = 0; i < modifiers.length; i += 1) {
        const modifier = modifiers[i];
        if (!modifier)
            continue;
        const middlewareContext = {
            input: context.notation,
            notation: context.notation,
            notationIndex: context.notationIndex,
            flags: context.flags,
            behaviorFlags,
            visibilityFlags: context.options.visibilityFlags ?? 0,
            options: context.options,
        };
        const parseResult = context.middleware.runParse(modifier, middlewareContext);
        modifiers[i] = parseResult.modifier;
        context.errors.push(...parseResult.errors);
        const nextModifier = modifiers[i];
        if (!nextModifier)
            continue;
        const preErrors = context.middleware.runPreRoll(nextModifier, runtime, middlewareContext);
        context.errors.push(...preErrors);
    }
    for (const modifier of modifiers) {
        const middlewareContext = {
            input: context.notation,
            notation: context.notation,
            notationIndex: context.notationIndex,
            flags: context.flags,
            behaviorFlags,
            visibilityFlags: context.options.visibilityFlags ?? 0,
            options: context.options,
        };
        const postErrors = context.middleware.runPostRoll(modifier, runtime, middlewareContext);
        context.errors.push(...postErrors);
        applyBuiltinPostRollModifier(modifier, runtime);
        context.appliedModifiers.push(modifier.raw);
    }
    const subtotal = runtime.kept.reduce((sum, value) => sum + value, 0);
    if (runtime.critical.comparatorFlags === DiceComparatorFlags.None && sides === 20) {
        runtime.critical = {
            flags: (runtime.kept.some(value => matchesCrit(value, DiceComparatorFlags.GreaterOrEqual, 20)) ? DiceCriticalFlags.IsCritical : DiceCriticalFlags.None) |
                (runtime.kept.length > 0 && runtime.kept.every(value => value === 1) ? DiceCriticalFlags.IsFumble : DiceCriticalFlags.None),
            comparatorFlags: DiceComparatorFlags.GreaterOrEqual,
            target: 20,
            matchedValues: runtime.kept.filter(value => value >= 20),
        };
    }
    context.critical = runtime.critical;
    context.terms.push({
        termFlags: DiceTermFlags.Dice,
        label: `${countRaw}d${sidesRaw}`,
        value: subtotal,
        count,
        sides,
        rolled: runtime.rolled,
        kept: runtime.kept,
        dropped: runtime.dropped,
        rerolled: runtime.rerolled,
        subtotal,
        modifiers: [...runtime.tags],
    });
    return subtotal;
};
export const evaluateNotation = (notation, flags, options, notationIndex, defaultRng, middleware) => {
    const parse = parseNotation(notation, flags, options.parse);
    const context = {
        defaultRng,
        middleware,
        notation,
        notationIndex,
        flags,
        options,
        errors: [...parse.errors],
        terms: [],
        appliedModifiers: [],
        critical: {
            flags: DiceCriticalFlags.None,
            comparatorFlags: DiceComparatorFlags.None,
            target: 0,
            matchedValues: [],
        },
    };
    let total = null;
    if (parse.ast) {
        total = evaluateNode(parse.ast.root, context);
    }
    else {
        context.errors.push(makeError(context, 'EVAL_PARSE_REQUIRED', 'Cannot evaluate invalid notation'));
    }
    return {
        input: notation,
        notation,
        normalized: parse.normalized,
        total,
        terms: context.terms,
        appliedModifiers: context.appliedModifiers,
        critical: context.critical,
        flags,
        behaviorFlags: options.behaviorFlags ?? DiceBehaviorFlags.None,
        visibilityFlags: options.visibilityFlags ?? DiceVisibilityFlags.None,
        errors: context.errors,
        success: context.errors.length === 0,
    };
};
