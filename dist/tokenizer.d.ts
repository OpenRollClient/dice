import type { IDiceRollError, IDiceToken } from './types.js';
export declare const tokenizeNotation: (input: string) => {
    tokens: IDiceToken[];
    errors: IDiceRollError[];
};
