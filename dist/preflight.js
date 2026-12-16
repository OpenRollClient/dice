import { DiceOperatorFlags } from './flags.js';
var EDiceValueStatus;
(function (EDiceValueStatus) {
    EDiceValueStatus[EDiceValueStatus["Known"] = 0] = "Known";
    EDiceValueStatus[EDiceValueStatus["Deferred"] = 1] = "Deferred";
    EDiceValueStatus[EDiceValueStatus["Failure"] = 2] = "Failure";
})(EDiceValueStatus || (EDiceValueStatus = {}));
function knownValue(value) {
    return Number.isFinite(value) ? { status: EDiceValueStatus.Known, value, error: '' } : { status: EDiceValueStatus.Failure, error: 'Nonfinite dice value' };
}
function inspectValue(node, variables) {
    if ('name' in node) {
        const value = Object.hasOwn(variables, node.name) ? variables[node.name] : undefined;
        return value === undefined ? { status: EDiceValueStatus.Failure, error: `Unknown dice variable '${node.name}'` } : knownValue(value);
    }
    if ('left' in node) {
        const left = inspectValue(node.left, variables);
        if (left.error !== '')
            return left;
        const right = inspectValue(node.right, variables);
        if (right.error !== '')
            return right;
        if (node.operatorFlags === DiceOperatorFlags.Divide && right.status === EDiceValueStatus.Known && right.value === 0)
            return { status: EDiceValueStatus.Failure, error: 'Division by zero in notation' };
        if (left.status !== EDiceValueStatus.Known || right.status !== EDiceValueStatus.Known)
            return { status: EDiceValueStatus.Deferred, error: '' };
        switch (node.operatorFlags) {
            case DiceOperatorFlags.Add:
                return knownValue(left.value + right.value);
            case DiceOperatorFlags.Subtract:
                return knownValue(left.value - right.value);
            case DiceOperatorFlags.Multiply:
                return knownValue(left.value * right.value);
            case DiceOperatorFlags.Divide:
                return knownValue(left.value / right.value);
            case DiceOperatorFlags.None:
            default:
                return { status: EDiceValueStatus.Failure, error: 'Unknown dice operator' };
        }
    }
    if ('count' in node) {
        const count = inspectValue(node.count, variables);
        if (count.error !== '')
            return count;
        const sides = inspectValue(node.sides, variables);
        if (sides.error !== '')
            return sides;
        if (count.status === EDiceValueStatus.Known && Math.trunc(count.value) <= 0)
            return { status: EDiceValueStatus.Failure, error: 'Dice count must be greater than 0' };
        if (sides.status === EDiceValueStatus.Known && Math.trunc(sides.value) <= 0)
            return { status: EDiceValueStatus.Failure, error: 'Dice sides must be greater than 0' };
        return { status: EDiceValueStatus.Deferred, error: '' };
    }
    if ('value' in node && typeof node.value === 'number')
        return knownValue(node.value);
    return { status: EDiceValueStatus.Failure, error: 'Unsupported numeric dice expression' };
}
/** Validate every deterministically known value without consuming RNG or running
 * roll middleware. A value depending on an unrolled die remains unknown: this
 * deliberately makes no promise about later roll-dependent division/errors. */
export function preflightDiceValues(root, variables) {
    return inspectValue(root, variables).error;
}
