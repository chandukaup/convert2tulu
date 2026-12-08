/*
    Greeting poster share state, version 1.

    A poster link is a normal query string. There is no account and no server:
    opening the link is enough to rebuild the greeting. simplykudla.com can
    reuse this file as-is. The contract is the state object below, not the
    Fabric canvas.

    State (v1)
      v              1
      template       '' (blank poster) or 'newyear'
      script         'baravu' or 'unicode'
      preset         'square', 'story', 'portrait', or 'banner'
      greeting       Kannada source of the main line (Unicode Tulu is derived)
      name           Sender line. Latin or Kannada. Empty shows "Your name"
      message        Optional extra line. Empty hides it
      year           Shown on the New Year design. Empty hides it
      greetingColor, greetingSize, nameColor, nameSize,
      messageColor, messageSize, yearColor, yearSize
      background     { mode: 'solid'|'gradient', color, grad1, grad2, angle }

    Query (short names, omitted when they match the template default)
      v     1
      t     template id. The friendlier name "template" is accepted on read.
      sc    b (Baravu) or u (Unicode). "script" is accepted on read.
      p     sq, st, po, ba. Full names (square, story, ...) are accepted.
            The older "preset" query is still accepted when p is absent.
      g     greeting (Kannada, UTF-8 percent-encoded)
      n     name
      m     message
      y     year. Present and empty means "hide the year".
      gc gs greeting color (hex, no #) and size in px
      nc nz name color and size
      mc mz message color and size
      yc ys year color and size
      bg    hex for a solid fill, or g:START:END:ANGLE (angle 0, 45, 90, 135, 180)

    Unknown version: the link is ignored and the poster opens as a blank canvas.
    Unknown template, bad colors, bad sizes, and broken text fall back to defaults.
    Text is clipped (greeting 120, name 80, message 120, year 16 code points).

    Photos and extra freehand layers are not part of v1 (a URL cannot hold them).
    The same fields may also be placed in the hash; writing always uses the query.
    Full notes: docs/poster-share.md
*/
(function (root) {
    const VERSION = 1;
    const LIMITS = { greeting: 120, name: 80, message: 120, year: 16 };
    const ANGLES = [0, 45, 90, 135, 180];
    const PRESETS = ['square', 'story', 'portrait', 'banner'];
    const PRESET_CODE = { square: 'sq', story: 'st', portrait: 'po', banner: 'ba' };
    const CODE_PRESET = { sq: 'square', st: 'story', po: 'portrait', ba: 'banner' };

    const NEW_YEAR_KANNADA = 'ಪೊಸ ವರ್ಸದ ಎಡ್ಡೆಪ್ಪುಲು';
    // Owner-supplied Baravu line for that Kannada greeting.
    // convertKannadaToASCII currently returns this exact string. Do not edit
    // the Baravu mapping to force a match; newYearBaravuCheck reports it.
    const NEW_YEAR_BARAVU = 'epas vsfd eAewAwpApulu';

    const SIZE_KEYS = ['greetingSize', 'nameSize', 'messageSize', 'yearSize'];

    function sizes(square, story, portrait, banner) {
        return { square: square, story: story, portrait: portrait, banner: banner };
    }

    const NEW_YEAR = {
        id: 'newyear',
        label: 'New Year',
        script: 'baravu',
        preset: 'square',
        greeting: NEW_YEAR_KANNADA,
        name: '',
        message: '',
        year: '2027',
        greetingColor: '#f6d78a',
        greetingSize: sizes(78, 92, 80, 64),
        nameColor: '#fff8ec',
        nameSize: sizes(42, 48, 44, 36),
        messageColor: '#f0e6d2',
        messageSize: sizes(28, 32, 30, 24),
        yearColor: '#f6d78a',
        yearSize: sizes(46, 64, 52, 40),
        background: {
            mode: 'gradient',
            color: '#100818',
            grad1: '#07091a',
            grad2: '#1c1038',
            angle: 90
        }
    };

    const BLANK_BG = {
        mode: 'solid',
        color: '#1b2838',
        grad1: '#0f2027',
        grad2: '#2c5364',
        angle: 135
    };

    function clip(value, limit) {
        const clean = String(value == null ? '' : value)
            .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
        return Array.from(clean).slice(0, limit).join('');
    }

    function normalizeColor(value, fallback) {
        if (typeof value !== 'string') return fallback;
        let hex = value.trim().replace(/^#/, '');
        if (/^[0-9a-fA-F]{3}$/.test(hex)) {
            hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
        }
        if (!/^[0-9a-fA-F]{6}$/.test(hex)) return fallback;
        return '#' + hex.toLowerCase();
    }

    function snapAngle(value, fallback) {
        const n = Number(value);
        if (!Number.isFinite(n)) return fallback;
        return ANGLES.indexOf(n) === -1 ? fallback : n;
    }

    function clampSize(value, fallback) {
        const n = Number(value);
        if (!Number.isFinite(n)) return fallback;
        return Math.max(16, Math.min(240, Math.round(n)));
    }

    function copyBg(bg) {
        return {
            mode: bg.mode === 'gradient' ? 'gradient' : 'solid',
            color: bg.color,
            grad1: bg.grad1,
            grad2: bg.grad2,
            angle: bg.angle
        };
    }

    function sizeTable(value, fallbackTable) {
        if (typeof value === 'number') return value;
        return fallbackTable;
    }

    function resolveSize(tableOrNumber, preset, fallback) {
        if (typeof tableOrNumber === 'number') return tableOrNumber;
        if (tableOrNumber && typeof tableOrNumber === 'object') {
            const n = tableOrNumber[preset];
            if (Number.isFinite(n)) return n;
        }
        return fallback;
    }

    function templateSpec(templateId) {
        return templateId === 'newyear' ? NEW_YEAR : null;
    }

    function defaults(templateId, preset) {
        const safePreset = PRESETS.indexOf(preset) === -1 ? 'square' : preset;
        const spec = templateSpec(templateId);
        if (!spec) {
            return {
                v: VERSION,
                template: '',
                script: 'baravu',
                preset: safePreset,
                greeting: '',
                name: '',
                message: '',
                year: '',
                greetingColor: '#ffffff',
                greetingSize: 72,
                nameColor: '#ffffff',
                nameSize: 42,
                messageColor: '#ffffff',
                messageSize: 28,
                yearColor: '#ffffff',
                yearSize: 46,
                background: copyBg(BLANK_BG)
            };
        }
        return {
            v: VERSION,
            template: spec.id,
            script: spec.script,
            preset: safePreset,
            greeting: spec.greeting,
            name: spec.name,
            message: spec.message,
            year: spec.year,
            greetingColor: spec.greetingColor,
            greetingSize: resolveSize(spec.greetingSize, safePreset, 72),
            nameColor: spec.nameColor,
            nameSize: resolveSize(spec.nameSize, safePreset, 42),
            messageColor: spec.messageColor,
            messageSize: resolveSize(spec.messageSize, safePreset, 28),
            yearColor: spec.yearColor,
            yearSize: resolveSize(spec.yearSize, safePreset, 46),
            background: copyBg(spec.background)
        };
    }

    function normalize(input, presetFallback) {
        const source = input && typeof input === 'object' ? input : {};
        const template = source.template === 'newyear' ? 'newyear' : '';
        const preset = PRESETS.indexOf(source.preset) === -1
            ? (PRESETS.indexOf(presetFallback) === -1 ? 'square' : presetFallback)
            : source.preset;
        const base = defaults(template, preset);
        const bgIn = source.background && typeof source.background === 'object' ? source.background : {};
        const bgMode = bgIn.mode === 'gradient' ? 'gradient' : (bgIn.mode === 'solid' ? 'solid' : base.background.mode);
        return {
            v: VERSION,
            template: template,
            script: source.script === 'unicode' ? 'unicode' : 'baravu',
            preset: preset,
            greeting: clip(source.greeting == null ? base.greeting : source.greeting, LIMITS.greeting),
            name: clip(source.name == null ? base.name : source.name, LIMITS.name),
            message: clip(source.message == null ? base.message : source.message, LIMITS.message),
            year: clip(source.year == null ? base.year : source.year, LIMITS.year),
            greetingColor: normalizeColor(source.greetingColor, base.greetingColor),
            greetingSize: clampSize(source.greetingSize, base.greetingSize),
            nameColor: normalizeColor(source.nameColor, base.nameColor),
            nameSize: clampSize(source.nameSize, base.nameSize),
            messageColor: normalizeColor(source.messageColor, base.messageColor),
            messageSize: clampSize(source.messageSize, base.messageSize),
            yearColor: normalizeColor(source.yearColor, base.yearColor),
            yearSize: clampSize(source.yearSize, base.yearSize),
            background: {
                mode: bgMode,
                color: normalizeColor(bgIn.color, base.background.color),
                grad1: normalizeColor(bgIn.grad1, base.background.grad1),
                grad2: normalizeColor(bgIn.grad2, base.background.grad2),
                angle: snapAngle(bgIn.angle, base.background.angle)
            }
        };
    }

    function toParams(search) {
        try {
            if (!search) return new URLSearchParams();
            if (typeof URLSearchParams !== 'undefined' && search instanceof URLSearchParams) {
                return new URLSearchParams(search.toString());
            }
            const raw = String(search);
            if (raw.indexOf('://') !== -1) {
                return new URL(raw).searchParams;
            }
            const q = raw.charAt(0) === '?' ? raw.slice(1) : raw;
            return new URLSearchParams(q);
        } catch (err) {
            return new URLSearchParams();
        }
    }

    function readPreset(params, fallback) {
        const code = params.get('p');
        if (code && CODE_PRESET[code]) return CODE_PRESET[code];
        if (code && PRESETS.indexOf(code) !== -1) return code;
        const legacy = params.get('preset');
        if (legacy && PRESETS.indexOf(legacy) !== -1) return legacy;
        return PRESETS.indexOf(fallback) === -1 ? 'square' : fallback;
    }

    function readScript(params) {
        const raw = (params.get('sc') || params.get('script') || '').toLowerCase();
        if (raw === 'u' || raw === 'unicode') return 'unicode';
        return 'baravu';
    }

    function readTemplate(params) {
        const candidates = [params.get('t'), params.get('template')].filter(function (id) {
            return typeof id === 'string' && id !== '';
        });
        if (!candidates.length) return { id: '', unknown: false };
        const known = candidates.find(function (id) { return id === 'newyear'; });
        if (known) return { id: known, unknown: false };
        return { id: '', unknown: true };
    }

    function readText(params, key, fallback, limit) {
        if (!params.has(key)) return fallback;
        return clip(params.get(key), limit);
    }

    function parse(search, options) {
        const opts = options || {};
        const params = toParams(search);
        const versionRaw = params.get('v');
        if (versionRaw && versionRaw !== String(VERSION)) {
            return { active: false, state: null, reason: 'unknown-version', unknownTemplate: false };
        }
        const templateInfo = readTemplate(params);
        const interested = Boolean(versionRaw) || params.has('t') || params.has('template')
            || params.has('g') || params.has('n') || params.has('m') || params.has('sc')
            || params.has('script') || params.has('y') || params.has('bg')
            || params.has('gc') || params.has('gs');
        if (!interested) {
            return { active: false, state: null, reason: 'none', unknownTemplate: false };
        }
        const preset = readPreset(params, opts.fallbackPreset || 'square');
        const base = defaults(templateInfo.id, preset);
        const bg = parseBg(params.get('bg'), base.background);
        const state = normalize({
            template: templateInfo.id,
            script: readScript(params),
            preset: preset,
            greeting: readText(params, 'g', base.greeting, LIMITS.greeting),
            name: readText(params, 'n', base.name, LIMITS.name),
            message: readText(params, 'm', base.message, LIMITS.message),
            year: params.has('y') ? clip(params.get('y'), LIMITS.year) : base.year,
            greetingColor: params.has('gc') ? params.get('gc') : base.greetingColor,
            greetingSize: params.has('gs') ? params.get('gs') : base.greetingSize,
            nameColor: params.has('nc') ? params.get('nc') : base.nameColor,
            nameSize: params.has('nz') ? params.get('nz') : base.nameSize,
            messageColor: params.has('mc') ? params.get('mc') : base.messageColor,
            messageSize: params.has('mz') ? params.get('mz') : base.messageSize,
            yearColor: params.has('yc') ? params.get('yc') : base.yearColor,
            yearSize: params.has('ys') ? params.get('ys') : base.yearSize,
            background: bg
        }, preset);
        return {
            active: true,
            state: state,
            reason: templateInfo.unknown ? 'unknown-template' : 'ok',
            unknownTemplate: templateInfo.unknown
        };
    }

    function parseBg(raw, fallback) {
        if (raw == null || raw === '') return copyBg(fallback);
        const text = String(raw).trim();
        const gradient = /^g:([0-9a-fA-F]{3,8}):([0-9a-fA-F]{3,8}):(-?\d+(?:\.\d+)?)$/.exec(text);
        if (gradient) {
            const grad1 = normalizeColor(gradient[1], null);
            const grad2 = normalizeColor(gradient[2], null);
            const angle = snapAngle(gradient[3], null);
            if (!grad1 || !grad2 || angle == null) return copyBg(fallback);
            return {
                mode: 'gradient',
                color: fallback.color,
                grad1: grad1,
                grad2: grad2,
                angle: angle
            };
        }
        const solid = normalizeColor(text, null);
        if (!solid) return copyBg(fallback);
        return {
            mode: 'solid',
            color: solid,
            grad1: fallback.grad1,
            grad2: fallback.grad2,
            angle: fallback.angle
        };
    }

    function parseLocation(href, options) {
        let url;
        try {
            url = new URL(String(href || ''), 'https://convert2tulu.com');
        } catch (err) {
            return { active: false, state: null, reason: 'none', unknownTemplate: false };
        }
        const fromQuery = parse(url.search, options);
        if (fromQuery.active || fromQuery.reason === 'unknown-version') return fromQuery;
        if (url.hash && url.hash.length > 1) {
            const fromHash = parse(url.hash.slice(1), options);
            if (fromHash.active) return fromHash;
        }
        return fromQuery;
    }

    function hexNoHash(color) {
        return String(color || '').replace(/^#/, '');
    }

    function sameBg(a, b) {
        if (!a || !b) return false;
        if (a.mode !== b.mode) return false;
        if (a.mode === 'gradient') {
            return a.grad1 === b.grad1 && a.grad2 === b.grad2 && a.angle === b.angle;
        }
        return a.color === b.color;
    }

    function encode(state) {
        const safe = normalize(state);
        const base = defaults(safe.template, safe.preset);
        const canonicalPreset = templateSpec(safe.template) ? templateSpec(safe.template).preset : 'square';
        const params = new URLSearchParams();
        if (!safe.template && safe.preset === 'square' && safe.script === 'baravu'
            && !safe.greeting && !safe.name && !safe.message && !safe.year
            && sameBg(safe.background, base.background)) {
            return '';
        }
        params.set('v', String(VERSION));
        if (safe.template) params.set('t', safe.template);
        if (safe.script !== base.script) params.set('sc', safe.script === 'unicode' ? 'u' : 'b');
        if (safe.preset !== canonicalPreset) params.set('p', PRESET_CODE[safe.preset] || 'sq');
        if (safe.greeting !== base.greeting) params.set('g', safe.greeting);
        if (safe.name !== base.name) params.set('n', safe.name);
        if (safe.message !== base.message) params.set('m', safe.message);
        if (safe.year !== base.year) params.set('y', safe.year);
        if (safe.greetingColor !== base.greetingColor) params.set('gc', hexNoHash(safe.greetingColor));
        if (safe.greetingSize !== base.greetingSize) params.set('gs', String(safe.greetingSize));
        if (safe.nameColor !== base.nameColor) params.set('nc', hexNoHash(safe.nameColor));
        if (safe.nameSize !== base.nameSize) params.set('nz', String(safe.nameSize));
        if (safe.messageColor !== base.messageColor) params.set('mc', hexNoHash(safe.messageColor));
        if (safe.messageSize !== base.messageSize) params.set('mz', String(safe.messageSize));
        if (safe.yearColor !== base.yearColor) params.set('yc', hexNoHash(safe.yearColor));
        if (safe.yearSize !== base.yearSize) params.set('ys', String(safe.yearSize));
        if (!sameBg(safe.background, base.background)) {
            if (safe.background.mode === 'gradient') {
                params.set('bg', 'g:' + hexNoHash(safe.background.grad1) + ':' + hexNoHash(safe.background.grad2) + ':' + safe.background.angle);
            } else {
                params.set('bg', hexNoHash(safe.background.color));
            }
        }
        return params.toString();
    }

    function writeUrl(href, state, options) {
        const opts = options || {};
        const keepNames = opts.keep || [];
        let url;
        try {
            url = new URL(String(href || ''), 'https://convert2tulu.com');
        } catch (err) {
            url = new URL('https://convert2tulu.com/poster');
        }
        const kept = [];
        keepNames.forEach(function (name) {
            if (url.searchParams.has(name)) kept.push([name, url.searchParams.get(name)]);
        });
        url.search = '';
        url.hash = '';
        const encoded = encode(state);
        if (encoded) {
            new URLSearchParams(encoded).forEach(function (value, key) {
                url.searchParams.append(key, value);
            });
        }
        kept.forEach(function (pair) {
            if (!url.searchParams.has(pair[0])) url.searchParams.set(pair[0], pair[1]);
        });
        const query = url.searchParams.toString();
        return url.origin + url.pathname + (query ? '?' + query : '');
    }

    function hasKannada(text) {
        return /[\u0C80-\u0CFF]/.test(String(text || ''));
    }

    function newYearBaravuCheck(convertFn) {
        let actual = null;
        try {
            actual = typeof convertFn === 'function' ? convertFn(NEW_YEAR_KANNADA) : null;
        } catch (err) {
            actual = null;
        }
        return {
            kannada: NEW_YEAR_KANNADA,
            expected: NEW_YEAR_BARAVU,
            actual: actual,
            match: actual === NEW_YEAR_BARAVU
        };
    }

    function stateEquals(a, b) {
        return JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));
    }

    root.TuluPosterShare = {
        VERSION: VERSION,
        NEW_YEAR_KANNADA: NEW_YEAR_KANNADA,
        NEW_YEAR_BARAVU: NEW_YEAR_BARAVU,
        LIMITS: LIMITS,
        defaults: defaults,
        normalize: normalize,
        parse: parse,
        parseLocation: parseLocation,
        encode: encode,
        writeUrl: writeUrl,
        hasKannada: hasKannada,
        newYearBaravuCheck: newYearBaravuCheck,
        stateEquals: stateEquals,
        SIZE_KEYS: SIZE_KEYS
    };
})(typeof window !== 'undefined' ? window : globalThis);
