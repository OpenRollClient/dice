import { detectNotations } from './detector.js';
import { DiceApiFlags, DiceTransformFlags } from './flags.js';
import { hasFlag } from './has-flag.js';
const defaultFormatter = (notation) => `[[roll|${notation}]]`;
const templateFormatter = (notation, options) => {
    if (!options.templates || !options.templateKey)
        return null;
    const template = options.templates[options.templateKey];
    if (!template)
        return null;
    return template.replace(/\{\{\s*notation\s*\}\}/g, notation);
};
const shouldSkipWrapped = (text, match, transformFlags) => {
    if (!hasFlag(transformFlags, DiceTransformFlags.SkipAlreadyWrapped))
        return false;
    const before = text.slice(Math.max(0, match.range.start - 7), match.range.start);
    const after = text.slice(match.range.end, Math.min(text.length, match.range.end + 2));
    return before.endsWith('[[roll|') && after.startsWith(']]');
};
export const transformText = (text, flags = DiceApiFlags.None, options = {}) => {
    const transformFlags = options.transformFlags ?? DiceTransformFlags.None;
    const matches = detectNotations(text, flags, options);
    const replacements = [];
    const seen = new Set();
    let output = '';
    let cursor = 0;
    const list = matches.filter(match => {
        if (shouldSkipWrapped(text, match, transformFlags))
            return false;
        if (!hasFlag(transformFlags, DiceTransformFlags.TransformUniqueOnly))
            return true;
        if (seen.has(match.normalized))
            return false;
        seen.add(match.normalized);
        return true;
    });
    const finalMatches = hasFlag(transformFlags, DiceTransformFlags.TransformFirstOnly) ? list.slice(0, 1) : list;
    for (let i = 0; i < finalMatches.length; i += 1) {
        const match = finalMatches[i];
        if (!match)
            continue;
        output += text.slice(cursor, match.range.start);
        const defaultFormatterFn = (notation, _match, _index) => {
            const templated = templateFormatter(notation, options);
            return templated ? templated : defaultFormatter(notation);
        };
        const formatter = options.formatter ? options.formatter : defaultFormatterFn;
        const replacement = formatter(match.normalized, match, i);
        output += replacement;
        replacements.push({
            source: match.notation,
            replacement,
            range: match.range,
        });
        cursor = match.range.end;
    }
    output += text.slice(cursor);
    return {
        input: text,
        output,
        replacements,
        matches: finalMatches,
        errors: [],
        successFlags: DiceApiFlags.Success,
    };
};
