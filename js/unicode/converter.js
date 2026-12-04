/*
    Direct Kannada → Tulu-Tigalari conversion.
    Each Kannada character in the map is replaced. Everything else is left as-is,
    including short e/o (the Tulu block has no short E or O) and Kannada digits
    (the block has no digits). A Kannada virama stays Tulu virama U+113CE.
    Conjunct shaping is not applied here.
 */
function convertKannadaToTuluUnicode(text) {
    const input = String(text ?? '');
    let out = '';
    for (const ch of input) {
        out += Object.prototype.hasOwnProperty.call(KANNADA_TO_TULU_UNICODE, ch)
            ? KANNADA_TO_TULU_UNICODE[ch]
            : ch;
    }
    return out;
}
