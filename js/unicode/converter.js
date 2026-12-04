/*
    Kannada → Tulu-Tigalari.
    Each Kannada character in the map is replaced. Short e/o and Kannada digits
    have no Tulu letter and are left as-is.
    A virama (U+113CE) with a consonant on both sides becomes the conjoiner
    (U+113D0), the same rule as the Unicode keyboard. A virama at the end of a
    word, or before anything that is not a Tulu consonant, stays U+113CE.
 */
const TULU_VIRAMA = '\u{113CE}';
const TULU_CONJOINER = '\u{113D0}';

function tuluConsonantSet() {
    return new Set(KANNADA_TULU_CONSONANTS.map(ch => KANNADA_TO_TULU_UNICODE[ch]));
}

function joinTuluConjuncts(tulu) {
    const consonants = tuluConsonantSet();
    const chars = Array.from(String(tulu ?? ''));
    for (let i = 1; i < chars.length - 1; i++) {
        if (chars[i] === TULU_VIRAMA && consonants.has(chars[i - 1]) && consonants.has(chars[i + 1])) {
            chars[i] = TULU_CONJOINER;
        }
    }
    return chars.join('');
}

function convertKannadaToTuluUnicode(text) {
    const input = String(text ?? '');
    let mapped = '';
    for (const ch of input) {
        mapped += Object.prototype.hasOwnProperty.call(KANNADA_TO_TULU_UNICODE, ch)
            ? KANNADA_TO_TULU_UNICODE[ch]
            : ch;
    }
    return joinTuluConjuncts(mapped);
}
