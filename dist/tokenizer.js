import { DiceApiFlags, DiceErrorSeverityFlags, DiceTokenTypeFlags } from './flags.js';
const isAlpha = (char) => /[A-Za-z_]/.test(char);
const isNumeric = (char) => /[0-9]/.test(char);
export const tokenizeNotation = (input) => {
    const tokens = [];
    const errors = [];
    let i = 0;
    while (i < input.length) {
        const start = i;
        const char = input[i];
        if (!char)
            break;
        if (/\s/.test(char)) {
            i += 1;
            continue;
        }
        if (char === '(') {
            tokens.push({
                typeFlags: DiceTokenTypeFlags.LeftParen,
                value: '(',
                start,
                end: start + 1,
            });
            i += 1;
            continue;
        }
        if (char === ')') {
            tokens.push({
                typeFlags: DiceTokenTypeFlags.RightParen,
                value: ')',
                start,
                end: start + 1,
            });
            i += 1;
            continue;
        }
        // Only a dice separator when it isn't the start of a longer word (e.g. "dice", "damage") —
        // real notation always has 'd' followed by a digit ("1d20", "d20") or nothing alnum.
        if ((char === 'd' || char === 'D') && !isAlpha(input[i + 1] ?? '')) {
            tokens.push({
                typeFlags: DiceTokenTypeFlags.Dice,
                value: 'd',
                start,
                end: start + 1,
            });
            i += 1;
            continue;
        }
        if ('+-*/'.includes(char)) {
            tokens.push({
                typeFlags: DiceTokenTypeFlags.Operator,
                value: char,
                start,
                end: start + 1,
            });
            i += 1;
            continue;
        }
        if (char === '>' || char === '<') {
            const two = input.slice(i, i + 2);
            if (two === '>=' || two === '<=' || two === '<>') {
                tokens.push({
                    typeFlags: DiceTokenTypeFlags.Comparator,
                    value: two,
                    start,
                    end: start + 2,
                });
                i += 2;
                continue;
            }
            tokens.push({
                typeFlags: DiceTokenTypeFlags.Comparator,
                value: char,
                start,
                end: start + 1,
            });
            i += 1;
            continue;
        }
        if (isNumeric(char)) {
            let j = i + 1;
            while (j < input.length) {
                const nextChar = input[j];
                if (!nextChar || !isNumeric(nextChar))
                    break;
                j += 1;
            }
            tokens.push({
                typeFlags: DiceTokenTypeFlags.Number,
                value: input.slice(i, j),
                start,
                end: j,
            });
            i = j;
            continue;
        }
        if (isAlpha(char)) {
            let j = i + 1;
            while (j < input.length) {
                const nextChar = input[j];
                if (!nextChar || !/[A-Za-z0-9_]/.test(nextChar))
                    break;
                j += 1;
            }
            tokens.push({
                typeFlags: DiceTokenTypeFlags.Identifier,
                value: input.slice(i, j),
                start,
                end: j,
            });
            i = j;
            continue;
        }
        tokens.push({
            typeFlags: DiceTokenTypeFlags.Unknown,
            value: char,
            start,
            end: start + 1,
        });
        errors.push({
            code: 'TOKEN_UNKNOWN',
            message: `Unknown token '${char}'`,
            severityFlags: DiceErrorSeverityFlags.Warning,
            input,
            notationIndex: 0,
            recoverableFlags: DiceApiFlags.Recoverable,
            details: {},
            range: {
                start,
                end: start + 1,
            },
        });
        i += 1;
    }
    tokens.push({
        typeFlags: DiceTokenTypeFlags.Eof,
        value: '',
        start: input.length,
        end: input.length,
    });
    return {
        tokens,
        errors,
    };
};
