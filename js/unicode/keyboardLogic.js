/*
    Unicode Tulu keyboard: edits a string of real Tulu-Tigalari characters.

    Virama (U+113CE) is the visible vowel-killer. The font does not build a
    conjunct from it. When a consonant is typed after a consonant+virama, the
    virama is replaced with the Tulu conjoiner (U+113D0) so OpenType shaping
    can draw the conjunct. A virama with nothing after it stays a virama
    (a word-final halant). Repha is not a key: ra + conjoiner + consonant is
    what the font turns into repha.

    Short e/o are omitted. Tulu-Tigalari encodes only EE and OO.
    Digits are ASCII. The block has no digits.
 */
const TuluUnicodeKeyboard = (() => {
    const MAP = KANNADA_TO_TULU_UNICODE;
    const VIRAMA = MAP['\u0CCD'];
    const CONJOINER = '\u{113D0}';
    const ANUSVARA = MAP['\u0C82'];
    const VISARGA = MAP['\u0C83'];
    const ZWNJ = '\u200C';
    const DANDA = '\u{113D4}';
    const DOUBLE_DANDA = '\u{113D5}';

    // Same consonant order as the Baravu keyboard, which leaves ಱ and ೞ off
    // because those Baravu fonts have no glyphs for them.
    const CONSONANT_ROWS = [
        ['\u0C95', '\u0C96', '\u0C97', '\u0C98', '\u0C99', '\u0C9A', '\u0C9B', '\u0C9C', '\u0C9D', '\u0C9E'],
        ['\u0C9F', '\u0CA0', '\u0CA1', '\u0CA2', '\u0CA3', '\u0CA4', '\u0CA5', '\u0CA6', '\u0CA7', '\u0CA8'],
        ['\u0CAA', '\u0CAB', '\u0CAC', '\u0CAD', '\u0CAE', '\u0CAF', '\u0CB0', '\u0CB2', '\u0CB5', '\u0CB6']
    ];
    const CONSONANTS_LAST = ['\u0CB7', '\u0CB8', '\u0CB9', '\u0CB3'];
    // ಱ (RRA) and ೞ (Kannada LETTER FA, the ḻ / LLLA used for Tulu).
    const CONSONANTS_EXTRA = ['\u0CB1', '\u0CDE'];

    // No short e/o: ಎ ಒ ೆ ೊ are not encoded in Tulu-Tigalari.
    const VOWELS = [
        '\u0C85', '\u0C86', '\u0C87', '\u0C88', '\u0C89', '\u0C8A', '\u0C8B', '\u0CE0',
        '\u0C8F', '\u0C90', '\u0C93', '\u0C94'
    ];
    // '' is the bare consonant (inherent vowel). The last entry is virama.
    const SIGNS = [
        '', '\u0CBE', '\u0CBF', '\u0CC0', '\u0CC1', '\u0CC2', '\u0CC3', '\u0CC4',
        '\u0CC7', '\u0CC8', '\u0CCB', '\u0CCC', '\u0CCD'
    ];

    const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
    const PUNCTUATION = [
        { tulu: '.', kannada: '.' },
        { tulu: ',', kannada: ',' },
        { tulu: '?', kannada: '?' },
        { tulu: '!', kannada: '!' },
        { tulu: DANDA, kannada: '\u0964' },
        { tulu: '-', kannada: '-' },
        { tulu: '(', kannada: '(' },
        { tulu: ')', kannada: ')' },
        { tulu: ':', kannada: ':' },
        { tulu: ';', kannada: ';' },
        { tulu: '"', kannada: '"' },
        { tulu: "'", kannada: "'" }
    ];

    const PHRASES = [
        { kannada: '\u0C93\u0C82', tulu: MAP['\u0C93'] + MAP['\u0C82'] },
        {
            kannada: '\u0CB6\u0CCD\u0CB0\u0CC0',
            tulu: MAP['\u0CB6'] + CONJOINER + MAP['\u0CB0'] + MAP['\u0CC0']
        }
    ];

    const consonantList = CONSONANT_ROWS.flat().concat(CONSONANTS_LAST, CONSONANTS_EXTRA);
    const CONSONANT_SET = new Set(consonantList.map(ch => MAP[ch]));
    const signList = SIGNS.filter(Boolean).map(ch => MAP[ch]);
    const SIGN_SET = new Set(signList);

    const CLUSTER_RE = new RegExp(
        `((?:[${[...CONSONANT_SET].join('')}]${CONJOINER})*[${[...CONSONANT_SET].join('')}])([${signList.join('')}])?$`,
        'u'
    );

    function clampIndex(text, index) {
        let i = Math.max(0, Math.min(index == null ? text.length : index, text.length));
        if (i > 0 && i < text.length) {
            const code = text.charCodeAt(i);
            if (code >= 0xDC00 && code <= 0xDFFF) i -= 1;
        }
        return i;
    }

    function cpBefore(text, index) {
        if (index <= 0) return { ch: '', start: 0 };
        let start = index - 1;
        const code = text.charCodeAt(start);
        if (code >= 0xDC00 && code <= 0xDFFF && start > 0) start -= 1;
        return { ch: text.slice(start, index), start };
    }

    function activeClusterAt(text, index) {
        const caret = clampIndex(text, index);
        const before = text.slice(0, caret);
        const match = before.match(CLUSTER_RE);
        if (!match) return null;
        return {
            start: match.index,
            end: caret,
            cluster: match[1],
            sign: match[2] || ''
        };
    }

    function insertAt(text, index, addition) {
        const caret = clampIndex(text, index);
        return {
            text: text.slice(0, caret) + addition + text.slice(caret),
            caret: caret + addition.length
        };
    }

    function addConsonantAt(text, start, end, consonant) {
        if (end != null && end !== start) {
            const cleared = deleteRange(text, start, end);
            return addConsonantAt(cleared.text, cleared.caret, cleared.caret, consonant);
        }
        const index = clampIndex(text, start);
        const before = text.slice(0, index);
        const vir = cpBefore(before, before.length);
        if (vir.ch === VIRAMA) {
            const base = cpBefore(before, vir.start);
            if (CONSONANT_SET.has(base.ch)) {
                const joined = before.slice(0, vir.start) + CONJOINER + consonant + text.slice(index);
                return {
                    text: joined,
                    caret: vir.start + CONJOINER.length + consonant.length
                };
            }
        }
        return insertAt(text, index, consonant);
    }

    function setSignAt(text, index, sign) {
        const caret = clampIndex(text, index);
        const active = activeClusterAt(text, caret);
        if (!active) return { text, caret };
        const next = text.slice(0, active.start) + active.cluster + sign + text.slice(active.end);
        return {
            text: next,
            caret: active.start + active.cluster.length + sign.length
        };
    }

    function deleteRange(text, start, end) {
        let from = clampIndex(text, Math.min(start, end));
        let to = clampIndex(text, Math.max(start, end));
        if (to < from) {
            const swap = from;
            from = to;
            to = swap;
        }
        let next = text.slice(0, from) + text.slice(to);
        let caret = from;
        const left = cpBefore(next, caret);
        if (left.ch === CONJOINER) {
            next = next.slice(0, left.start) + next.slice(caret);
            caret = left.start;
        }
        return { text: next, caret };
    }

    function deleteBefore(text, index) {
        const caret = clampIndex(text, index);
        if (caret <= 0) return { text, caret: 0 };
        const prev = cpBefore(text, caret);
        return deleteRange(text, prev.start, caret);
    }

    /**
     * After a direct map, a virama sitting between two consonants becomes the
     * conjoiner so the font can draw a conjunct. A final virama is left alone.
     * Used when pasting Kannada into the keyboard, not by the side-by-side converter.
     */
    function joinConjuncts(tulu) {
        const chars = Array.from(tulu);
        for (let i = 1; i < chars.length - 1; i++) {
            if (chars[i] === VIRAMA && CONSONANT_SET.has(chars[i - 1]) && CONSONANT_SET.has(chars[i + 1])) {
                chars[i] = CONJOINER;
            }
        }
        return chars.join('');
    }

    function vowelRow(text, index) {
        const active = activeClusterAt(text, index == null ? text.length : index);
        if (!active) {
            return VOWELS.map(kannada => ({
                action: 'add',
                value: MAP[kannada],
                tulu: MAP[kannada],
                kannada,
                active: false
            }));
        }
        return SIGNS.map(kannada => {
            const sign = kannada ? MAP[kannada] : '';
            const tulu = active.cluster + sign;
            return {
                action: 'sign',
                value: sign,
                tulu,
                kannada: toKannada(tulu),
                active: active.sign === sign
            };
        });
    }

    const TULU_TO_KANNADA = {};
    Object.keys(MAP).forEach(kannada => {
        TULU_TO_KANNADA[MAP[kannada]] = kannada;
    });
    TULU_TO_KANNADA[CONJOINER] = '\u0CCD';
    TULU_TO_KANNADA[DANDA] = '\u0964';
    TULU_TO_KANNADA[DOUBLE_DANDA] = '\u0965';

    function toKannada(tulu) {
        let out = '';
        for (const ch of tulu) out += TULU_TO_KANNADA[ch] || ch;
        return out;
    }

    const IAST_CONSONANTS = {
        '\u0C95': 'k', '\u0C96': 'kh', '\u0C97': 'g', '\u0C98': 'gh', '\u0C99': 'ṅ',
        '\u0C9A': 'c', '\u0C9B': 'ch', '\u0C9C': 'j', '\u0C9D': 'jh', '\u0C9E': 'ñ',
        '\u0C9F': 'ṭ', '\u0CA0': 'ṭh', '\u0CA1': 'ḍ', '\u0CA2': 'ḍh', '\u0CA3': 'ṇ',
        '\u0CA4': 't', '\u0CA5': 'th', '\u0CA6': 'd', '\u0CA7': 'dh', '\u0CA8': 'n',
        '\u0CAA': 'p', '\u0CAB': 'ph', '\u0CAC': 'b', '\u0CAD': 'bh', '\u0CAE': 'm',
        '\u0CAF': 'y', '\u0CB0': 'r', '\u0CB1': 'ṟ', '\u0CB2': 'l', '\u0CB3': 'ḷ',
        '\u0CB5': 'v', '\u0CB6': 'ś', '\u0CB7': 'ṣ', '\u0CB8': 's', '\u0CB9': 'h',
        '\u0CDE': 'ḻ'
    };
    const IAST_SIGNS = {
        '\u0CBE': 'ā', '\u0CBF': 'i', '\u0CC0': 'ī', '\u0CC1': 'u', '\u0CC2': 'ū',
        '\u0CC3': 'ṛ', '\u0CC4': 'ṝ', '\u0CC7': 'ē', '\u0CC8': 'ai', '\u0CCB': 'ō',
        '\u0CCC': 'au', '\u0CCD': ''
    };
    const IAST_VOWELS = {
        '\u0C85': 'a', '\u0C86': 'ā', '\u0C87': 'i', '\u0C88': 'ī', '\u0C89': 'u',
        '\u0C8A': 'ū', '\u0C8B': 'ṛ', '\u0CE0': 'ṝ', '\u0C8F': 'ē', '\u0C90': 'ai',
        '\u0C93': 'ō', '\u0C94': 'au'
    };

    function toIast(kannada) {
        let out = '';
        const chars = Array.from(kannada);
        for (let i = 0; i < chars.length; i++) {
            const ch = chars[i];
            if (IAST_CONSONANTS[ch]) {
                out += IAST_CONSONANTS[ch];
                const next = chars[i + 1];
                if (next in IAST_SIGNS) {
                    out += IAST_SIGNS[next];
                    i += 1;
                } else {
                    out += 'a';
                }
            } else if (IAST_VOWELS[ch]) {
                out += IAST_VOWELS[ch];
            } else if (ch === '\u0C82') {
                out += 'ṁ';
            } else if (ch === '\u0C83') {
                out += 'ḥ';
            } else {
                out += ch;
            }
        }
        return out;
    }

    function codePoints(text) {
        return Array.from(text).map(ch => {
            const hex = ch.codePointAt(0).toString(16).toUpperCase();
            return 'U+' + hex.padStart(4, '0');
        }).join(' ');
    }

    function letterKey(kannada) {
        return {
            action: 'consonant',
            value: MAP[kannada],
            tulu: MAP[kannada],
            kannada
        };
    }

    return {
        VIRAMA, CONJOINER, ANUSVARA, VISARGA, ZWNJ, DANDA, DOUBLE_DANDA,
        CONSONANT_ROWS, CONSONANTS_LAST, CONSONANTS_EXTRA, VOWELS, SIGNS,
        DIGITS, PUNCTUATION, PHRASES, MAP,
        clampIndex, activeClusterAt, insertAt, addConsonantAt, setSignAt,
        deleteBefore, deleteRange, joinConjuncts, vowelRow, toKannada, toIast,
        codePoints, letterKey
    };
})();
