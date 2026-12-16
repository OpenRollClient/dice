import { DiceApiFlags, DiceAstNodeFlags, DiceComparatorFlags, DiceErrorSeverityFlags, DiceOperatorFlags, DiceTokenTypeFlags } from './flags.js';
import { hasFlag } from './has-flag.js';
import { normalizeNotation } from './normalizer.js';
import { tokenizeNotation } from './tokenizer.js';
const isModifierIdentifier = (token) => hasFlag(token.typeFlags, DiceTokenTypeFlags.Identifier);
const splitCompactModifiers = (raw) => {
    const chunks = raw.match(/(kh\d*|kl\d*|dh\d*|dl\d*|rr\d*|crit(?:>=|<=|<>|>|<)?\d*)/gi);
    if (!chunks)
        return [raw];
    if (chunks.join('').toLowerCase() !== raw.toLowerCase())
        return [raw];
    return chunks;
};
const comparatorFromRaw = (value) => {
    if (value === '>=')
        return DiceComparatorFlags.GreaterOrEqual;
    if (value === '<=')
        return DiceComparatorFlags.LessOrEqual;
    if (value === '>')
        return DiceComparatorFlags.GreaterThan;
    if (value === '<')
        return DiceComparatorFlags.LessThan;
    if (value === '<>')
        return DiceComparatorFlags.NotEqual;
    return undefined;
};
const newError = (input, code, message, token) => {
    const error = {
        code,
        message,
        severityFlags: DiceErrorSeverityFlags.Error,
        input,
        notationIndex: 0,
        recoverableFlags: DiceApiFlags.None,
        details: {},
        range: { start: token?.start ?? 0, end: token?.end ?? 0 },
    };
    return error;
};
const makeNumberNode = (value, raw) => ({
    nodeFlags: DiceAstNodeFlags.Number,
    value,
    raw,
});
const EOF_TOKEN = {
    typeFlags: DiceTokenTypeFlags.Eof,
    value: '',
    start: 0,
    end: 0,
};
const current = (state) => state.tokens[state.index] ?? EOF_TOKEN;
const peek = (state, offset) => state.tokens[state.index + offset] ?? EOF_TOKEN;
const advance = (state) => {
    const token = current(state);
    if (!hasFlag(token.typeFlags, DiceTokenTypeFlags.Eof))
        state.index += 1;
    return token;
};
const check = (state, typeFlags) => hasFlag(current(state).typeFlags, typeFlags);
const match = (state, ...types) => {
    const token = current(state);
    if (types.some(type => hasFlag(token.typeFlags, type))) {
        advance(state);
        return true;
    }
    return false;
};
const parseModifierFromRaw = (raw, _token, state) => {
    const lower = raw.toLowerCase();
    if (lower.startsWith('crit')) {
        const compact = lower.replace(/^crit/, '');
        const comparatorMatch = compact.match(/^(>=|<=|<>|>|<)?(\d+)$/);
        if (comparatorMatch) {
            return {
                nodeFlags: DiceAstNodeFlags.Modifier,
                key: 'crit',
                raw,
                args: [Number(comparatorMatch[2])],
                comparatorFlags: comparatorFromRaw(comparatorMatch[1]) ?? DiceComparatorFlags.GreaterOrEqual,
                value: Number(comparatorMatch[2]),
            };
        }
        const comparatorToken = current(state);
        if (hasFlag(comparatorToken.typeFlags, DiceTokenTypeFlags.Comparator)) {
            advance(state);
            const numberToken = current(state);
            if (hasFlag(numberToken.typeFlags, DiceTokenTypeFlags.Number)) {
                advance(state);
                return {
                    nodeFlags: DiceAstNodeFlags.Modifier,
                    key: 'crit',
                    raw: `${raw}${comparatorToken.value}${numberToken.value}`,
                    args: [Number(numberToken.value)],
                    comparatorFlags: comparatorFromRaw(comparatorToken.value) ?? DiceComparatorFlags.GreaterOrEqual,
                    value: Number(numberToken.value),
                };
            }
            state.errors.push(newError(state.input, 'PARSE_CRIT_TARGET_MISSING', 'Expected crit target number', comparatorToken));
        }
        return {
            nodeFlags: DiceAstNodeFlags.Modifier,
            key: 'crit',
            raw,
            args: [],
            comparatorFlags: DiceComparatorFlags.GreaterOrEqual,
        };
    }
    const simpleMatch = lower.match(/^(kh|kl|dh|dl|rr)(\d+)?$/);
    if (simpleMatch) {
        const argStr = simpleMatch[2];
        const arg = argStr !== undefined ? Number(argStr) : undefined;
        let args = [];
        if (arg !== undefined) {
            args = [arg];
        }
        else if (hasFlag(current(state).typeFlags, DiceTokenTypeFlags.Number)) {
            args = [Number(advance(state).value)];
        }
        return {
            nodeFlags: DiceAstNodeFlags.Modifier,
            key: simpleMatch[1] ?? lower,
            raw,
            args,
        };
    }
    return {
        nodeFlags: DiceAstNodeFlags.Modifier,
        key: lower,
        raw,
        args: [],
    };
};
const parseDiceModifiers = (state) => {
    const modifiers = [];
    while (isModifierIdentifier(current(state))) {
        const modifierToken = advance(state);
        const chunks = splitCompactModifiers(modifierToken.value);
        for (const chunk of chunks) {
            modifiers.push(parseModifierFromRaw(chunk, modifierToken, state));
        }
    }
    return modifiers;
};
const parseDiceNode = (state, diceToken, count, raw) => {
    const sides = parsePrimary(state);
    if (!sides) {
        state.errors.push(newError(state.input, 'PARSE_EXPECTED_SIDES', 'Expected dice sides after d', current(state)));
        return {
            nodeFlags: DiceAstNodeFlags.Dice,
            raw,
            count,
            sides: makeNumberNode(0, '0'),
            modifiers: [],
        };
    }
    return {
        nodeFlags: DiceAstNodeFlags.Dice,
        raw: `${raw}${state.input.slice(diceToken.end)}`,
        count,
        sides,
        modifiers: parseDiceModifiers(state),
    };
};
const parsePrimary = (state) => {
    const token = current(state);
    // Count-prefixed dice ('1d20').
    if (check(state, DiceTokenTypeFlags.Number) && hasFlag(peek(state, 1).typeFlags, DiceTokenTypeFlags.Dice)) {
        const countToken = advance(state);
        const diceToken = advance(state);
        return parseDiceNode(state, diceToken, makeNumberNode(Number(countToken.value), countToken.value), countToken.value);
    }
    if (match(state, DiceTokenTypeFlags.Number)) {
        return makeNumberNode(Number(token.value), token.value);
    }
    if (match(state, DiceTokenTypeFlags.Identifier)) {
        return {
            nodeFlags: DiceAstNodeFlags.Variable,
            name: token.value,
            raw: token.value,
        };
    }
    if (match(state, DiceTokenTypeFlags.LeftParen)) {
        const expr = parseExpression(state);
        if (!match(state, DiceTokenTypeFlags.RightParen)) {
            state.errors.push(newError(state.input, 'PARSE_EXPECTED_RPAREN', 'Expected )', current(state)));
        }
        return expr;
    }
    if (match(state, DiceTokenTypeFlags.Dice)) {
        return parseDiceNode(state, token, makeNumberNode(1, '1'), 'd');
    }
    state.errors.push(newError(state.input, 'PARSE_UNEXPECTED_TOKEN', `Unexpected token '${token.value}'`, token));
    advance(state);
    return makeNumberNode(0, '0');
};
const parseFactor = (state) => {
    let node = parsePrimary(state);
    while (check(state, DiceTokenTypeFlags.Operator) && ['*', '/'].includes(current(state).value)) {
        const operatorFlags = toOperator(advance(state).value);
        const right = parsePrimary(state);
        if (!node || !right)
            return node;
        node = {
            nodeFlags: DiceAstNodeFlags.Binary,
            operatorFlags,
            left: node,
            right,
            raw: '*',
        };
    }
    return node;
};
const toOperator = (value) => {
    if (value === '+')
        return DiceOperatorFlags.Add;
    if (value === '-')
        return DiceOperatorFlags.Subtract;
    if (value === '*')
        return DiceOperatorFlags.Multiply;
    if (value === '/')
        return DiceOperatorFlags.Divide;
    return DiceOperatorFlags.None;
};
const parseExpression = (state) => {
    let node = parseFactor(state);
    while (check(state, DiceTokenTypeFlags.Operator) && ['+', '-'].includes(current(state).value)) {
        const operatorFlags = toOperator(advance(state).value);
        const right = parseFactor(state);
        if (!node || !right)
            return node;
        node = {
            nodeFlags: DiceAstNodeFlags.Binary,
            operatorFlags,
            left: node,
            right,
            raw: '+',
        };
    }
    return node;
};
export const parseNotation = (notation, flags = DiceApiFlags.None, _options = {}) => {
    const normalized = normalizeNotation(notation);
    const tokenized = tokenizeNotation(normalized);
    const state = {
        input: normalized,
        tokens: tokenized.tokens,
        index: 0,
        errors: [...tokenized.errors],
    };
    const root = parseExpression(state);
    if (!root) {
        state.errors.push(newError(normalized, 'PARSE_EMPTY', 'Could not parse notation expression'));
    }
    if (!check(state, DiceTokenTypeFlags.Eof)) {
        state.errors.push(newError(normalized, 'PARSE_TRAILING_TOKENS', 'Unexpected trailing tokens in notation', current(state)));
    }
    if (hasFlag(flags, DiceApiFlags.Strict) && state.errors.length > 0) {
        return {
            input: notation,
            normalized,
            errors: state.errors,
            successFlags: DiceApiFlags.None,
        };
    }
    const ast = root
        ? {
            nodeFlags: DiceAstNodeFlags.Expression,
            input: notation,
            normalized,
            root,
        }
        : null;
    return {
        input: notation,
        normalized,
        ...(ast ? { ast } : {}),
        errors: state.errors,
        successFlags: ast && state.errors.length === 0 ? DiceApiFlags.Success : DiceApiFlags.None,
    };
};
