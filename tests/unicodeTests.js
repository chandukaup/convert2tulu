const K = TuluUnicodeKeyboard;
let failed = 0;

function assert(condition, name, detail) {
    if (condition) {
        console.log('PASS ' + name);
    } else {
        failed += 1;
        console.log('FAIL ' + name + (detail ? ' — ' + detail : ''));
    }
}

function cps(text) {
    return Array.from(text).map(ch => 'U+' + ch.codePointAt(0).toString(16).toUpperCase()).join(' ');
}

function typeConsonants(kannadaChars, signs) {
    let text = '';
    let caret = 0;
    kannadaChars.forEach((ch, i) => {
        if (signs && signs[i] != null && i > 0 && signs[i - 1] === 'virama-then') {
            const vir = K.setSignAt(text, caret, K.VIRAMA);
            text = vir.text;
            caret = vir.caret;
        }
        const step = K.addConsonantAt(text, caret, caret, K.MAP[ch]);
        text = step.text;
        caret = step.caret;
        if (signs && signs[i] && signs[i] !== 'virama-then') {
            const signed = K.setSignAt(text, caret, K.MAP[signs[i]]);
            text = signed.text;
            caret = signed.caret;
        }
    });
    return text;
}

// Direct map samples from the Unicode name-stem table.
assert(convertKannadaToTuluUnicode('ತುಳು') === '𑎡𑎻𑎳𑎻', 'ತುಳು maps to TA U LLA U', cps(convertKannadaToTuluUnicode('ತುಳು')));
assert(convertKannadaToTuluUnicode('ಕನ್ನಡ') === '𑎒𑎥𑏐𑎥𑎞', 'ಕನ್ನಡ joins with the conjoiner', cps(convertKannadaToTuluUnicode('ಕನ್ನಡ')));
assert(
    convertKannadaToTuluUnicode('ಕ್ ನ') === '\u{11392}\u{113CE} \u{113A5}',
    'virama before a space stays a virama',
    cps(convertKannadaToTuluUnicode('ಕ್ ನ'))
);
assert(
    convertKannadaToTuluUnicode('ಕ್.') === '\u{11392}\u{113CE}.',
    'virama before punctuation stays a virama',
    cps(convertKannadaToTuluUnicode('ಕ್.'))
);
assert(convertKannadaToTuluUnicode('ಆನೆ') === '𑎁𑎥ೆ', 'short vowel sign e is left unchanged', cps(convertKannadaToTuluUnicode('ಆನೆ')));
assert(
    convertKannadaToTuluUnicode('ತುಳುನಾಡ್') === '𑎡𑎻𑎳𑎻𑎥𑎸𑎞𑏎',
    'ತುಳುನಾಡ್ final virama',
    cps(convertKannadaToTuluUnicode('ತುಳುನಾಡ್'))
);
assert(convertKannadaToTuluUnicode('ೞ') === '𑎵', 'FA/LLLA maps to U+113B5', cps(convertKannadaToTuluUnicode('ೞ')));
assert(convertKannadaToTuluUnicode('೧೨') === '೧೨', 'Kannada digits stay Kannada');
assert(convertKannadaToTuluUnicode('ಎಒೆೊ') === 'ಎಒೆೊ', 'short e/o stay unmapped');
assert(Object.keys(KANNADA_TO_TULU_UNICODE).length === 67, 'map has 67 entries');

const deltas = new Set();
Object.keys(KANNADA_TO_TULU_UNICODE).forEach(kannada => {
    deltas.add(KANNADA_TO_TULU_UNICODE[kannada].codePointAt(0) - kannada.codePointAt(0));
});
assert(deltas.size > 1, 'map is not a fixed offset', 'unique deltas ' + deltas.size);

// Every value is one Tulu-Tigalari code point. Every key is one Kannada-block code point.
Object.keys(KANNADA_TO_TULU_UNICODE).forEach(kannada => {
    const tulu = KANNADA_TO_TULU_UNICODE[kannada];
    const kc = kannada.codePointAt(0);
    const tc = tulu.codePointAt(0);
    if (Array.from(kannada).length !== 1 || kc < 0x0C80 || kc > 0x0CFF) {
        assert(false, 'kannada key ' + cps(kannada));
    }
    if (Array.from(tulu).length !== 1 || tc < 0x11380 || tc > 0x113FF) {
        assert(false, 'tulu value ' + cps(tulu));
    }
});
assert(true, 'every pair is one Kannada code point to one Tulu-Tigalari code point');

// Keyboard: ತುಳು
let text = '';
let caret = 0;
function tapConsonant(kannada) {
    const step = K.addConsonantAt(text, caret, caret, K.MAP[kannada]);
    text = step.text;
    caret = step.caret;
}
function tapSign(kannada) {
    const sign = kannada ? K.MAP[kannada] : '';
    const step = K.setSignAt(text, caret, sign);
    text = step.text;
    caret = step.caret;
}
tapConsonant('ತ');
tapSign('ು');
tapConsonant('ಳ');
tapSign('ು');
assert(text === '𑎡𑎻𑎳𑎻', 'keyboard ತುಳು', cps(text));
assert(K.codePoints(text) === 'U+113A1 U+113BB U+113B3 U+113BB', 'ತುಳು code points');

// ಕನ್ನಡ uses the conjoiner, not a visible virama, so the font can shape ನ್ನ.
text = '';
caret = 0;
tapConsonant('ಕ');
tapConsonant('ನ');
tapSign('್');
tapConsonant('ನ');
tapConsonant('ಡ');
assert(text === '𑎒𑎥𑏐𑎥𑎞', 'keyboard ಕನ್ನಡ uses conjoiner', cps(text));
assert(text.includes(K.CONJOINER) && !text.includes(K.VIRAMA), 'conjunct has conjoiner and no virama');

// Word-final halant stays virama. ಡ್
text = '';
caret = 0;
tapConsonant('ಡ');
tapSign('್');
assert(text === K.MAP['ಡ'] + K.VIRAMA, 'final halant stays virama', cps(text));

// Backspace removes a vowel sign, then the consonant and a preceding conjoiner.
text = '';
caret = 0;
tapConsonant('ಕ');
tapConsonant('ನ');
tapSign('್');
tapConsonant('ನ');
tapSign('ಾ');
let step = K.deleteBefore(text, caret);
text = step.text;
caret = step.caret;
assert(text === '𑎒𑎥𑏐𑎥', 'backspace removes the vowel sign first', cps(text));
step = K.deleteBefore(text, caret);
text = step.text;
caret = step.caret;
assert(text === '𑎒𑎥', 'backspace removes the consonant and its conjoiner', cps(text));
assert(!text.includes(K.CONJOINER), 'no dangling conjoiner');

// Short e/o are not keys. Digits are ASCII.
assert(!K.VOWELS.includes('ಎ') && !K.VOWELS.includes('ಒ'), 'no short vowel letters');
assert(!K.SIGNS.includes('ೆ') && !K.SIGNS.includes('ೊ'), 'no short vowel signs');
assert(K.DIGITS.join('') === '1234567890', 'digits are ASCII');
assert(K.VOWELS.includes('ಏ') && K.SIGNS.includes('ೇ'), 'EE is present');
assert(K.CONSONANTS_EXTRA.includes('ಱ') && K.CONSONANTS_EXTRA.includes('ೞ'), 'RRA and LLLA are keys');

assert(K.joinConjuncts(convertKannadaToTuluUnicode('ಕನ್ನಡ')) === convertKannadaToTuluUnicode('ಕನ್ನಡ'), 'keyboard and converter share the conjoiner rule');
assert(K.toKannada('\u{113CE}') === '\u0CCD' && K.toKannada('\u{113D0}') === '\u0CCD', 'virama and conjoiner both map back to Kannada virama');
assert(!K.VOWELS.some(v => v.includes('\u200D')) && !K.SIGNS.some(v => v.includes('\u200D')), 'Baravu-only vowels are not keys');

// Splitter blocks the conjunct: virama + ZWNJ + consonant.
text = '';
caret = 0;
tapConsonant('ಕ');
tapSign('್');
step = K.insertAt(text, caret, K.ZWNJ);
text = step.text;
caret = step.caret;
tapConsonant('ಕ');
assert(text === K.MAP['ಕ'] + K.VIRAMA + K.ZWNJ + K.MAP['ಕ'], 'ZWNJ keeps a visible virama', cps(text));

// ಶ್ರೀ phrase is sha + conjoiner + ra + ii.
assert(K.PHRASES[1].tulu === K.MAP['ಶ'] + K.CONJOINER + K.MAP['ರ'] + K.MAP['ೀ'], 'ಶ್ರೀ phrase uses the conjoiner');
assert(K.toIast(K.PHRASES[1].kannada) === 'śrī', 'IAST for ಶ್ರೀ', K.toIast(K.PHRASES[1].kannada));
assert(K.toIast('ತುಳು') === 'tuḷu', 'IAST for ತುಳು', K.toIast('ತುಳು'));

if (failed) {
    console.log(failed + ' failed');
    throw new Error(failed + ' unicode tests failed');
}
console.log('All unicode tests passed');
