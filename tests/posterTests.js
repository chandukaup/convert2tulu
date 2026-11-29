// ============================================
// TEST UTILITIES
// ============================================
const PosterTestRunner = {
    stats: { passed: 0, failed: 0 },

    assert(condition, testName, message) {
        if (condition) {
            console.log(`✅ ${testName}: PASSED`);
            this.stats.passed++;
        } else {
            console.log(`❌ ${testName}: FAILED - ${message}`);
            this.stats.failed++;
        }
    },

    printSummary() {
        console.log('\n' + '='.repeat(50));
        console.log(`Results: ${this.stats.passed} passed, ${this.stats.failed} failed`);
        console.log('='.repeat(50));
    }
};

// ============================================
// SUITE 1: Curve & Circular Path Geometry
// ============================================
function testCurveGeometry() {
    console.log('\n🧪 Testing curve & circular SVG path geometry...\n');
    const C = window.TuluPosterCurve;

    const flat1 = C.buildCurveSpec({ mode: 'none', strength: 0, flip: false, textWidth: 300, fontSize: 60 });
    PosterTestRunner.assert(flat1 === null, 'Flat mode returns null spec', `got ${JSON.stringify(flat1)}`);

    const flat2 = C.buildCurveSpec({ mode: 'arc', strength: 0, flip: false, textWidth: 300, fontSize: 60 });
    PosterTestRunner.assert(flat2 === null, 'Arc mode with strength 0 normalizes to null', `got ${JSON.stringify(flat2)}`);

    const upArc = C.buildCurveSpec({ mode: 'arc', strength: 50, flip: false, textWidth: 320, fontSize: 64 });
    PosterTestRunner.assert(
        upArc && /^M -?\d/.test(upArc.pathData) && upArc.pathData.includes(' 1 ') && upArc.pathSide === 'left',
        'Positive arc generates clockwise SVG arc on left side',
        `got ${JSON.stringify(upArc)}`
    );

    const downArc = C.buildCurveSpec({ mode: 'arc', strength: -50, flip: false, textWidth: 320, fontSize: 64 });
    PosterTestRunner.assert(
        downArc && downArc.pathData.includes(' 0 ') && downArc.pathSide === 'left',
        'Negative arc generates counter-clockwise SVG arc',
        `got ${JSON.stringify(downArc)}`
    );

    const flippedArc = C.buildCurveSpec({ mode: 'arc', strength: 50, flip: true, textWidth: 320, fontSize: 64 });
    PosterTestRunner.assert(
        flippedArc && flippedArc.pathSide === 'right',
        'Flipping arc sets pathSide to right',
        `got ${JSON.stringify(flippedArc)}`
    );

    const circle = C.buildCurveSpec({ mode: 'circle', strength: 50, flip: false, textWidth: 400, fontSize: 60 });
    const arcCount = circle ? (circle.pathData.match(/ A /g) || []).length : 0;
    PosterTestRunner.assert(
        circle && arcCount === 2 && circle.radius > 0 && circle.pathData.startsWith('M 0 '),
        'Full circle mode generates 2-arc closed circle starting at bottom (midpoint at 12 oclock)',
        `got ${JSON.stringify(circle)}`
    );

    const flippedCircle = C.buildCurveSpec({ mode: 'circle', strength: 50, flip: true, textWidth: 400, fontSize: 60 });
    PosterTestRunner.assert(
        flippedCircle && flippedCircle.pathData.startsWith('M 0 -') && flippedCircle.pathData.includes(' 0 1 0 '),
        'Flipped circle reverses sweep direction from top',
        `got ${JSON.stringify(flippedCircle)}`
    );

    // Stronger curvature should produce smaller radius (tighter bend)
    const gentle = C.buildCurveSpec({ mode: 'arc', strength: 20, flip: false, textWidth: 320, fontSize: 60 });
    const tight = C.buildCurveSpec({ mode: 'arc', strength: 90, flip: false, textWidth: 320, fontSize: 60 });
    PosterTestRunner.assert(
        gentle.radius > tight.radius,
        'Higher arc strength produces tighter radius',
        `gentle=${gentle.radius}, tight=${tight.radius}`
    );
}

// ============================================
// SUITE 2: History Undo/Redo + Custom Tulu Metadata
// ============================================
function testHistoryManager() {
    console.log('\n🧪 Testing undo/redo history with custom Tulu metadata...\n');
    const H = window.TuluPosterHistory;

    // Minimal mock Fabric canvas
    let objects = [];
    let currentBg = '#111111';
    const mockCanvas = {
        getObjects: () => objects,
        toJSON(extraProps) {
            return {
                background: currentBg,
                objects: objects.map(o => {
                    const copy = { type: o.type, text: o.text };
                    if (o.path) copy.path = JSON.parse(JSON.stringify(o.path));
                    (extraProps || []).forEach(k => {
                        if (o[k] !== undefined) copy[k] = JSON.parse(JSON.stringify(o[k]));
                    });
                    return copy;
                })
            };
        },
        loadFromJSON(data, cb) {
            currentBg = data.background;
            objects = data.objects.map(o => JSON.parse(JSON.stringify(o)));
            if (cb) cb();
        },
        renderAll() {}
    };

    let metaVal = { preset: 'square' };
    let restoredMeta = null;
    const history = H.createHistory(mockCanvas, {
        maxStates: 5,
        getMeta: () => ({ ...metaVal }),
        onRestore: meta => { restoredMeta = meta; }
    });

    // State 0: empty
    history.save(true);
    PosterTestRunner.assert(!history.canUndo() && !history.canRedo(), 'Initial state cannot undo or redo', '');

    // State 1: add Tulu object with custom metadata and a mock path
    objects.push({
        type: 'i-text',
        text: convertKannadaToASCII('ತುಳು'),
        tuluObject: true,
        tuluKannada: 'ತುಳು',
        tuluFont: 'baravu-mandara',
        editable: true, // intentionally wrong to test restore enforces editable: false
        path: { type: 'path', path: [['M', 0, 0]] }, // should be stripped on serialize
        curveSettings: { mode: 'arc', strength: 40, flip: false }
    });
    history.save();
    PosterTestRunner.assert(history.canUndo() && !history.canRedo(), 'After adding layer, canUndo is true', '');

    // Duplicate save should be ignored
    const dupSaved = history.save();
    PosterTestRunner.assert(dupSaved === false && history.length() === 2, 'Identical snapshot is deduplicated', `len=${history.length()}`);

    // State 2: mutate text and preset
    objects[0].tuluKannada = 'ಕನ್ನಡ';
    objects[0].text = convertKannadaToASCII('ಕನ್ನಡ');
    metaVal = { preset: 'story' };
    history.save();

    // Undo to State 1
    history.undo();
    PosterTestRunner.assert(
        objects.length === 1 &&
        objects[0].tuluObject === true &&
        objects[0].tuluKannada === 'ತುಳು' &&
        objects[0].tuluFont === 'baravu-mandara' &&
        objects[0].curveSettings.strength === 40 &&
        objects[0].path === undefined &&
        objects[0].editable === false &&
        restoredMeta.preset === 'square',
        'Undo restores custom Tulu metadata, curveSettings, preset meta, strips plain JSON path, and enforces editable=false',
        `got ${JSON.stringify({ obj: objects[0], meta: restoredMeta })}`
    );

    // Redo back to State 2
    history.redo();
    PosterTestRunner.assert(
        objects[0].tuluKannada === 'ಕನ್ನಡ' && restoredMeta.preset === 'story',
        'Redo restores updated Kannada source and preset meta',
        `got ${JSON.stringify({ obj: objects[0], meta: restoredMeta })}`
    );

    // Undo and branch (truncates redo)
    history.undo();
    objects[0].tuluKannada = 'ನಮಸ್ಕಾರ';
    history.save();
    PosterTestRunner.assert(!history.canRedo(), 'New edit after undo clears redo branch', '');
}

// ============================================
// SUITE 3: Tulu Canvas Text Object & Kannada -> Baravu Sync
// ============================================
function testTuluTextSync() {
    console.log('\n🧪 Testing Tulu text creation & Kannada-to-Baravu syncing...\n');
    const TT = window.TuluPosterTuluText;

    // Minimal mock Fabric namespace
    class MockIText {
        constructor(text, opts) {
            this.type = 'i-text';
            this.text = text;
            Object.assign(this, opts);
        }
        set(key, val) {
            if (typeof key === 'object') Object.assign(this, key);
            else this[key] = val;
        }
        getCenterPoint() { return { x: this.left, y: this.top }; }
        setPositionByOrigin(pt) { this.left = pt.x; this.top = pt.y; }
        initDimensions() {}
        setCoords() {}
        calcTextWidth() { return Math.max(100, (this.text || '').length * 24); }
    }
    class MockPath {
        constructor(d, opts) { this.pathData = d; Object.assign(this, opts); }
    }
    const mockFabric = { IText: MockIText, Path: MockPath };

    const obj = TT.createTuluTextObject({
        kannada: 'ತುಳು',
        fontKey: 'mallige',
        left: 540,
        top: 500,
        fabricLib: mockFabric
    });

    PosterTestRunner.assert(
        obj.tuluObject === true &&
        obj.editable === false &&
        obj.tuluKannada === 'ತುಳು' &&
        obj.tuluFont === 'mallige' &&
        obj.fontFamily === 'mallige_v1_4' &&
        obj.text === convertKannadaToASCII('ತುಳು'),
        'createTuluTextObject stores Kannada source, Baravu text, Mallige family, and editable=false',
        `got ${JSON.stringify(obj)}`
    );

    let renderCalls = 0;
    const mockCanvas = { requestRenderAll: () => { renderCalls++; } };

    // Sync new Kannada including Tulu-only vowel (ZWJ) and conjunct
    const sampleKannada = 'ಕನ್ನಡ\u200d';
    const baravu = TT.syncKannadaToObject(obj, sampleKannada, { canvas: mockCanvas, fabricLib: mockFabric });
    PosterTestRunner.assert(
        obj.tuluKannada === sampleKannada &&
        obj.text === convertKannadaToASCII(sampleKannada) &&
        baravu === obj.text &&
        renderCalls === 1,
        'syncKannadaToObject updates Baravu text and triggers canvas render',
        `got text=${obj.text}, renderCalls=${renderCalls}`
    );

    // Apply curve, then type more Kannada and verify path recomputes smoothly
    window.TuluPosterCurve.applyCurveToObject(obj, { mode: 'arc', strength: 60, flip: false }, mockFabric);
    const prevPath = obj.path && obj.path.pathData;
    TT.syncKannadaToObject(obj, 'ತುಳುನಾಡ್ ಪೊರ್ಲುದ ನಾಡ್ ಆದ್ ಉಂಡು', { canvas: mockCanvas, fabricLib: mockFabric });
    const nextPath = obj.path && obj.path.pathData;
    PosterTestRunner.assert(
        Boolean(prevPath) && Boolean(nextPath) && prevPath !== nextPath,
        'Typing into a curved Tulu object recomputes SVG arc path for updated width',
        `prev=${prevPath}, next=${nextPath}`
    );

    // Sync empty string safely
    const emptyBaravu = TT.syncKannadaToObject(obj, '', { canvas: mockCanvas, fabricLib: mockFabric });
    PosterTestRunner.assert(
        emptyBaravu === '' && obj.tuluKannada === '' && obj.text === '',
        'syncKannadaToObject handles empty string cleanly',
        `got "${emptyBaravu}"`
    );
}

// ============================================
// SUITE 4: Kannada & Baravu Syllable Splitting
// ============================================
function testSyllableSplitting() {
    console.log('\n🧪 Testing Kannada & Baravu syllable splitting...\n');
    const C = window.TuluPosterCurve;

    const kn1 = C.splitKannadaAksharas('ತುಳುನಾಡ್');
    PosterTestRunner.assert(
        JSON.stringify(kn1) === JSON.stringify(['ತು', 'ಳು', 'ನಾ', 'ಡ್']),
        'Splits ತುಳುನಾಡ್ into 4 intact Kannada aksharas',
        `got ${JSON.stringify(kn1)}`
    );

    const kn2 = C.splitKannadaAksharas('ಕನ್ನಡ');
    PosterTestRunner.assert(
        JSON.stringify(kn2) === JSON.stringify(['ಕ', 'ನ್ನ', 'ಡ']),
        'Keeps conjunct ನ್ನ together in ಕನ್ನಡ',
        `got ${JSON.stringify(kn2)}`
    );

    const en = C.splitKannadaAksharas('Hi!');
    PosterTestRunner.assert(
        JSON.stringify(en) === JSON.stringify(['H', 'i', '!']),
        'Keeps English ASCII character-by-character for normal letter spacing',
        `got ${JSON.stringify(en)}`
    );

    const baravu1 = C.splitBaravuByKannada('ತುಳುನಾಡ್', convertKannadaToASCII('ತುಳುನಾಡ್'));
    PosterTestRunner.assert(
        JSON.stringify(baravu1) === JSON.stringify(['tu', 'Lu', 'na', 'wA']) && baravu1.join('') === 'tuLunawA',
        'Splits Baravu tuLunawA into syllable clusters [tu, Lu, na, wA]',
        `got ${JSON.stringify(baravu1)}`
    );

    const baravu2 = C.splitBaravuByKannada('ಪರ್ರೆ', convertKannadaToASCII('ಪರ್ರೆ'));
    PosterTestRunner.assert(
        JSON.stringify(baravu2) === JSON.stringify(['p', 'erAr']) && baravu2.join('') === 'perAr',
        'Keeps pre-positioned Baravu vowel + conjunct [p, erAr] intact for ಪರ್ರೆ',
        `got ${JSON.stringify(baravu2)}`
    );

    const baravu3 = C.splitBaravuByKannada('ಕ್ಲೆ', convertKannadaToASCII('ಕ್ಲೆ'));
    PosterTestRunner.assert(
        JSON.stringify(baravu3) === JSON.stringify(['ekAl']),
        'Keeps ಕ್ಲೆ (ekAl) as a single atomic Baravu syllable',
        `got ${JSON.stringify(baravu3)}`
    );
}

function runAllPosterTests() {
    PosterTestRunner.stats = { passed: 0, failed: 0 };
    testCurveGeometry();
    testHistoryManager();
    testTuluTextSync();
    testSyllableSplitting();
    PosterTestRunner.printSummary();
}
