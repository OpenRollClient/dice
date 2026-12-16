/**
 * Table-talk shorthand for `/roll`: `--flags` expand into the notation
 * modifiers the evaluator already speaks. Pure text → text, so the EXPANDED
 * notation is what lands in the request store — history, peers and the 3D
 * dice all see real notation, never a flag.
 *
 *   /roll 1d20+5 --a      → 2d20kh1+5        (advantage)
 *   /roll 4d6 --rr1       → 4d6rr1           (reroll 1s once)
 *   /roll 1d20+5 --crit19 → 1d20crit>=19+5   (crit range)
 *   /roll 4d6dl1 --x6     → six separate results
 */
/** First `XdY` occurrence — the "check die" advantage/crit anchor to. */
const FIRST_DICE_TERM = /(\d*)[dD](\d+)/;
/** How many times a roll may be repeated via --xN (a handful, not a script). */
const MAX_REPEAT = 12;
/** Advantage/disadvantage: the first term rolls DOUBLE and keeps the original
 *  count from the top (kh) or bottom (kl) — 1d20 → 2d20kh1, 2d20 → 4d20kh2. */
function rewriteFirstTerm(notation, keep) {
    return notation.replace(FIRST_DICE_TERM, (_match, countRaw, sides) => {
        const count = countRaw === '' ? 1 : Number(countRaw);
        return `${count * 2}d${sides}${keep}${count}`;
    });
}
function appendToFirstDiceTerm(notation, suffix) {
    return notation.replace(FIRST_DICE_TERM, match => `${match}${suffix}`);
}
function appendToAllDiceTerms(notation, suffix) {
    return notation.replace(new RegExp(FIRST_DICE_TERM.source, 'g'), match => `${match}${suffix}`);
}
/**
 * Split `--flags` out of a /roll remainder and expand them into notation.
 * Returns the dice-service input (a string, or N copies for `--xN`). Unknown
 * or contradictory flags THROW — surfaced as a failed command execution.
 */
export function expandRollShorthand(rest) {
    const tokens = rest
        .trim()
        .split(/\s+/)
        .filter(token => token !== '');
    let notation = tokens.filter(token => !token.startsWith('--')).join(' ');
    let repeat = 1;
    let advantage = '';
    for (const raw of tokens.filter(token => token.startsWith('--'))) {
        const flag = raw.slice(2).toLowerCase();
        if (flag === 'a' || flag === 'adv' || flag === 'advantage' || flag === 'd' || flag === 'dis' || flag === 'disadvantage') {
            const keep = flag.startsWith('a') ? 'kh' : 'kl';
            if (advantage !== '' && advantage !== keep)
                throw new Error('Cannot combine advantage and disadvantage');
            if (advantage === '')
                notation = rewriteFirstTerm(notation, keep);
            advantage = keep;
            continue;
        }
        const reroll = flag.match(/^rr(\d*)$/);
        if (reroll) {
            notation = appendToAllDiceTerms(notation, `rr${reroll[1] === '' || reroll[1] === undefined ? 1 : Number(reroll[1])}`);
            continue;
        }
        const crit = flag.match(/^crit(\d+)$/);
        if (crit) {
            notation = appendToFirstDiceTerm(notation, `crit>=${Number(crit[1])}`);
            continue;
        }
        const times = flag.match(/^x(\d+)$/);
        if (times) {
            repeat = Math.max(1, Math.min(MAX_REPEAT, Number(times[1])));
            continue;
        }
        throw new Error(`Unknown roll flag ${raw} — try --a, --d, --rr1, --crit19, --x6`);
    }
    if (notation === '')
        throw new Error('Nothing to roll');
    return repeat > 1 ? Array.from({ length: repeat }, () => notation) : notation;
}
