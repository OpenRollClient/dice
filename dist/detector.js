import { DiceApiFlags } from './flags.js';
import { normalizeNotation } from './normalizer.js';
const DICE_DETECTION_RE = /(?<![A-Za-z0-9_])(\d*d\([^)]+\)|\d*d\d+)(?:\s*[+\-*/]\s*(?:\d*d\([^)]+\)|\d*d\d+|\d+|[A-Za-z_]\w*))*((?:\s*(?:kh|kl|dh|dl|rr)\d+)|(?:\s*crit(?:>=|<=|<>|>|<)?\d+))*/gi;
const dedupe = (matches) => {
    const seen = new Set();
    return matches.filter(match => {
        const key = `${match.range.start}:${match.range.end}:${match.normalized}`;
        if (seen.has(key))
            return false;
        seen.add(key);
        return true;
    });
};
export const detectNotations = (text, flags = DiceApiFlags.None, options = {}) => {
    if (!text)
        return [];
    const matches = [];
    let index = 0;
    let current = DICE_DETECTION_RE.exec(text);
    while (current) {
        const notation = current[0];
        const start = current.index;
        const end = start + notation.length;
        const normalized = normalizeNotation(notation);
        const prev = start > 0 ? text[start - 1] : '';
        const next = end < text.length ? text[end] : '';
        const hasBadBoundary = (prev && /[A-Za-z0-9_]/.test(prev)) || (next && /[A-Za-z0-9_]/.test(next));
        if (!hasBadBoundary) {
            matches.push({
                notation,
                normalized,
                range: {
                    start,
                    end,
                },
                index,
                validFlags: DiceApiFlags.Valid,
                reason: '',
            });
            index += 1;
        }
        current = DICE_DETECTION_RE.exec(text);
        if (options.maxMatches && matches.length >= options.maxMatches)
            break;
    }
    return flags & DiceApiFlags.UniqueOnly ? dedupe(matches) : matches;
};
