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

// ============================================
// SUITE 5: Greeting share links (v1)
// ============================================
function testShareState() {
    console.log('\n🧪 Testing greeting share link encode/decode...\n');
    const S = window.TuluPosterShare;
    PosterTestRunner.assert(Boolean(S && S.parse && S.encode), 'Share state module is loaded', 'TuluPosterShare missing');
    if (!S) return;

    const check = S.newYearBaravuCheck(convertKannadaToASCII);
    PosterTestRunner.assert(
        check.match === true && check.actual === 'epas vsfd eAewAwpApulu' && check.kannada === 'ಪೊಸ ವರ್ಸದ ಎಡ್ಡೆಪ್ಪುಲು',
        'New Year Kannada converts to the owner Baravu string epas vsfd eAewAwpApulu',
        `expected ${check.expected}, got ${check.actual}`
    );

    const fresh = S.defaults('newyear', 'square');
    PosterTestRunner.assert(
        S.encode(fresh) === 'v=1&t=newyear',
        'Default New Year link is v=1&t=newyear',
        `got ${S.encode(fresh)}`
    );

    const friendly = S.parse('?template=newyear');
    PosterTestRunner.assert(
        friendly.active && friendly.state.template === 'newyear' && friendly.state.greeting === S.NEW_YEAR_KANNADA && friendly.state.script === 'baravu',
        'template=newyear opens the New Year greeting',
        JSON.stringify(friendly)
    );

    const story = S.parse('?template=newyear&preset=story');
    PosterTestRunner.assert(
        story.state.preset === 'story' && story.state.greetingSize === S.defaults('newyear', 'story').greetingSize,
        'Legacy preset=story is kept when the share link has no p',
        `preset=${story.state.preset} size=${story.state.greetingSize}`
    );

    const named = S.normalize(Object.assign({}, fresh, {
        name: 'ರವಿ & A+B',
        message: 'See you in Kudla',
        script: 'unicode',
        preset: 'story',
        greetingColor: '#ffcc00'
    }));
    const query = S.encode(named);
    const round = S.parse(query);
    PosterTestRunner.assert(
        round.active && S.stateEquals(round.state, named) && query.indexOf('sc=u') !== -1 && query.indexOf('p=st') !== -1,
        'Kannada name, ampersand, plus, unicode script, and story size survive a round trip',
        `query=${query} parsed=${JSON.stringify(round.state)}`
    );

    const hashLink = S.parseLocation('https://convert2tulu.com/poster#v=1&t=newyear&n=' + encodeURIComponent('ಮೀರಾ'));
    PosterTestRunner.assert(
        hashLink.active && hashLink.state.name === 'ಮೀರಾ' && hashLink.state.template === 'newyear',
        'Hash form of a share link restores Kannada text',
        JSON.stringify(hashLink.state && hashLink.state.name)
    );

    const badVersion = S.parse('?v=9&t=newyear&n=Nope');
    PosterTestRunner.assert(
        badVersion.active === false && badVersion.reason === 'unknown-version' && badVersion.state === null,
        'Unknown version is ignored instead of half-applied',
        JSON.stringify(badVersion)
    );

    const bad = S.parse('?v=1&t=not-a-template&gc=zzzz&gs=nope&bg=notacolor&n=' + encodeURIComponent('ಅ'));
    PosterTestRunner.assert(
        bad.active && bad.reason === 'unknown-template' && bad.state.template === '' && bad.state.name === 'ಅ' && bad.state.greetingSize === 72 && bad.state.greetingColor === '#ffffff',
        'Unknown template and bad color, size, and background fall back to defaults',
        JSON.stringify(bad)
    );

    const clamped = S.parse('?v=1&t=newyear&gs=99999&nz=1&gc=zzzz');
    PosterTestRunner.assert(
        clamped.state.greetingSize === 240 && clamped.state.nameSize === 16 && clamped.state.greetingColor === S.defaults('newyear', 'square').greetingColor,
        'Huge size is clamped to 240, a tiny size is clamped to 16, and a bad color falls back',
        `gs=${clamped.state.greetingSize} nz=${clamped.state.nameSize} gc=${clamped.state.greetingColor}`
    );

    const hiddenYear = S.normalize(Object.assign({}, fresh, { year: '' }));
    const hidden = S.parse(S.encode(hiddenYear));
    PosterTestRunner.assert(
        hidden.state.year === '' && S.encode(hiddenYear).indexOf('y=') !== -1,
        'An empty year is stored and restored so the year line can be hidden',
        S.encode(hiddenYear)
    );

    const longName = 'ನ'.repeat(200);
    const clipped = S.parse('?v=1&t=newyear&n=' + encodeURIComponent(longName));
    PosterTestRunner.assert(
        Array.from(clipped.state.name).length === S.LIMITS.name && clipped.state.name === 'ನ'.repeat(S.LIMITS.name),
        'Over-long Kannada text is clipped on character boundaries',
        `len=${Array.from(clipped.state.name).length}`
    );

    const junk = S.parse('%%%');
    PosterTestRunner.assert(
        junk.active === false && junk.reason === 'none',
        'Broken query text does not throw and does not activate a poster',
        JSON.stringify(junk)
    );

    const none = S.parse('?embed=1&theme=light&preset=portrait');
    PosterTestRunner.assert(
        none.active === false,
        'Existing embed query embed, theme, and preset is not treated as a greeting link',
        JSON.stringify(none)
    );

    const kept = S.writeUrl('https://convert2tulu.com/poster?embed=1&theme=light&preset=portrait', fresh, { keep: ['embed', 'theme', 'accent'] });
    PosterTestRunner.assert(
        kept.indexOf('embed=1') !== -1 && kept.indexOf('theme=light') !== -1 && kept.indexOf('v=1') !== -1 && kept.indexOf('preset=') === -1,
        'Writing a greeting link keeps embed and theme and drops the old preset param',
        kept
    );

    if (typeof convertKannadaToTuluUnicode === 'function') {
        const unicode = convertKannadaToTuluUnicode(S.NEW_YEAR_KANNADA);
        const hasTulu = Array.from(unicode).some(ch => {
            const cp = ch.codePointAt(0);
            return cp >= 0x11380 && cp <= 0x113FF;
        });
        const hasShortE = unicode.indexOf('ಎ') !== -1 && unicode.indexOf('ೆ') !== -1;
        PosterTestRunner.assert(
            hasTulu && hasShortE && unicode !== S.NEW_YEAR_BARAVU,
            'Tulu Unicode version keeps Tulu letters and leaves short e in Kannada',
            unicode
        );
    } else {
        PosterTestRunner.assert(false, 'Unicode converter is available for the New Year line', 'convertKannadaToTuluUnicode missing');
    }

    if (window.TuluPosterGreeting && window.TuluPosterGreeting.yFractions) {
        const square = window.TuluPosterGreeting.yFractions(1080, 1080);
        const tall = window.TuluPosterGreeting.yFractions(1080, 1920);
        PosterTestRunner.assert(
            tall.year > square.year && tall.name !== square.name && tall.message !== square.message,
            'Story size uses a different vertical layout from the square poster',
            JSON.stringify({ square: square, story: tall })
        );
    }
}

function runAllPosterTests() {
    PosterTestRunner.stats = { passed: 0, failed: 0 };
    testCurveGeometry();
    testHistoryManager();
    testTuluTextSync();
    testSyllableSplitting();
    testShareState();
    PosterTestRunner.printSummary();
}
