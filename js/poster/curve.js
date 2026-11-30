/*
    Curved and circular SVG path geometry, Kannada/Baravu syllable splitting,
    and padded text-box background helpers for Fabric.js text objects.
    Exposes window.TuluPosterCurve.
 */
(() => {
    const DEFAULT_CURVE = Object.freeze({
        mode: 'none', // 'none' | 'arc' | 'circle'
        strength: 0,  // -100..100 for arc; 10..100 (radius tightness) for circle
        flip: false
    });

    // Keeps Kannada consonant clusters + virama + vowel signs + anusvara/visarga as one syllable unit
    const KANNADA_AKSHARA_RE = /(?:[\u0C95-\u0CB9\u0CDE\u0CB1](?:\u0CCD[\u200C\u200D]?[\u0C95-\u0CB9\u0CDE\u0CB1])*|[\u0C85-\u0C94\u0CE0\u0CE1])[\u0CBE-\u0CCD\u0CE2\u0CE3]*[\u200C\u200D]?[\u0C82\u0C83]?|[\u0CE6-\u0CEF]|[\uD800-\uDBFF][\uDC00-\uDFFF]|./g;

    function splitKannadaAksharas(text) {
        const str = String(text ?? '');
        if (!str) return [];
        return str.match(KANNADA_AKSHARA_RE) || [];
    }

    function splitBaravuByKannada(kannadaLine, baravuLine, convertFn) {
        const bLine = String(baravuLine ?? '');
        if (!bLine) return [];
        const kLine = String(kannadaLine ?? '');
        const converter = convertFn || (typeof window !== 'undefined' && typeof window.convertKannadaToASCII === 'function' ? window.convertKannadaToASCII : null);
        if (!kLine || !converter) {
            return bLine.split('');
        }
        const aksharas = splitKannadaAksharas(kLine);
        if (!aksharas.length) return bLine.split('');

        const clusters = [];
        let prevOffset = 0;
        let prefixK = '';
        for (let i = 0; i < aksharas.length; i++) {
            prefixK += aksharas[i];
            const nextOffset = converter(prefixK).length;
            if (nextOffset > prevOffset && nextOffset <= bLine.length) {
                clusters.push(bLine.slice(prevOffset, nextOffset));
                prevOffset = nextOffset;
            }
        }
        if (prevOffset < bLine.length) {
            if (clusters.length) clusters[clusters.length - 1] += bLine.slice(prevOffset);
            else clusters.push(bLine.slice(prevOffset));
        }
        return clusters.length ? clusters : bLine.split('');
    }

    function attachTextEnhancements(obj) {
        if (!obj || obj._tpEnhanced) return obj;
        obj._tpEnhanced = true;

        obj._splitTextIntoLines = function(text) {
            const reNewline = this._reNewline || /\r?\n/;
            const lines = String(text ?? '').split(reNewline);
            const graphemeLines = new Array(lines.length);
            const graphemeText = [];
            const kLines = this.tuluObject ? String(this.tuluKannada ?? '').split(reNewline) : null;

            for (let s = 0; s < lines.length; s++) {
                if (this.tuluObject && kLines && kLines.length === lines.length) {
                    graphemeLines[s] = splitBaravuByKannada(kLines[s], lines[s]);
                } else {
                    graphemeLines[s] = splitKannadaAksharas(lines[s]);
                }
                graphemeText.push(...graphemeLines[s]);
                if (s < lines.length - 1) graphemeText.push('\n');
            }
            return {
                _unwrappedLines: graphemeLines,
                lines,
                graphemeText,
                graphemeLines
            };
        };

        if (!obj.tuluObject) {
            obj.fromStringToGraphemeSelection = function(start, end, text) {
                const str = String(text ?? '');
                const startLen = this._splitTextIntoLines(str.slice(0, start)).graphemeText.length;
                if (start === end) {
                    return { selectionStart: startLen, selectionEnd: startLen };
                }
                const midLen = this._splitTextIntoLines(str.slice(start, end)).graphemeText.length;
                return { selectionStart: startLen, selectionEnd: startLen + midLen };
            };

            const origCompEnd = obj.onCompositionEnd;
            obj.onCompositionEnd = function(e) {
                if (typeof origCompEnd === 'function') origCompEnd.call(this, e);
                else this.inCompositionMode = false;
                setTimeout(() => {
                    if (this.isEditing && this.hiddenTextarea && this.hiddenTextarea.value !== this.text) {
                        this.onInput(e);
                    }
                }, 20);
            };

            const origKeyUp = obj.onKeyUp;
            obj.onKeyUp = function(e) {
                if (typeof origKeyUp === 'function') origKeyUp.call(this, e);
                if (this.isEditing && !this.inCompositionMode && this.hiddenTextarea && this.hiddenTextarea.value !== this.text) {
                    this.onInput(e);
                }
            };
        }

        obj._renderBackground = function(ctx) {
            if (!this.backgroundColor) return;
            const dim = this._getNonTransformedDimensions();
            const padX = Number(this.boxBgPadding) || 0;
            const padY = padX ? Math.round(padX * 0.65) : 0;
            const x = -dim.x / 2 - padX;
            const y = -dim.y / 2 - padY;
            const w = dim.x + padX * 2;
            const h = dim.y + padY * 2;
            const r = Math.min(Number(this.boxBgRadius) || 0, w / 2, h / 2);

            ctx.fillStyle = this.backgroundColor;
            if (r > 0) {
                ctx.beginPath();
                ctx.moveTo(x + r, y);
                ctx.lineTo(x + w - r, y);
                ctx.quadraticCurveTo(x + w, y, x + w, y + r);
                ctx.lineTo(x + w, y + h - r);
                ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
                ctx.lineTo(x + r, y + h);
                ctx.quadraticCurveTo(x, y + h, x, y + h - r);
                ctx.lineTo(x, y + r);
                ctx.quadraticCurveTo(x, y, x + r, y);
                ctx.closePath();
                ctx.fill();
            } else {
                ctx.fillRect(x, y, w, h);
            }
            this._removeShadow(ctx);
        };

        return obj;
    }

    function normalizeCurveSettings(settings) {
        if (!settings || typeof settings !== 'object') {
            return { ...DEFAULT_CURVE };
        }
        const mode = ['none', 'arc', 'circle'].includes(settings.mode) ? settings.mode : 'none';
        const rawStrength = Number(settings.strength);
        const strength = Number.isFinite(rawStrength)
            ? Math.max(-100, Math.min(100, Math.round(rawStrength)))
            : 0;
        const flip = Boolean(settings.flip);
        if (mode === 'arc' && strength === 0) {
            return { mode: 'none', strength: 0, flip };
        }
        return { mode, strength, flip };
    }

    function round(n) {
        return Math.round(n * 100) / 100;
    }

    /**
     * Pure geometry helper: returns { pathData, pathSide, pathAlign, radius } or null when flat.
     */
    function buildCurveSpec({ mode, strength, flip, textWidth, fontSize }) {
        const cfg = normalizeCurveSettings({ mode, strength, flip });
        if (cfg.mode === 'none') return null;

        const safeFontSize = Math.max(12, Number(fontSize) || 48);
        const safeWidth = Math.max(safeFontSize * 2.5, Number(textWidth) || 240);

        if (cfg.mode === 'circle') {
            // Map |strength| (default ~50) to a pleasant padding factor around the text circumference.
            // Lower strength -> roomier circle; higher strength -> tighter circle.
            const tightness = Math.abs(cfg.strength) || 50;
            const paddingFactor = 1.75 - (tightness / 100) * 0.55; // 1.75 down to 1.20
            const circumference = Math.max(safeWidth * paddingFactor, safeFontSize * 12, 320);
            const r = round(circumference / (2 * Math.PI));

            // Start at bottom (0, r) so 50% midpoint is at 12 o'clock (0, -r) for centered text.
            // Flipping reverses sweep from top (0, -r) so text reads upright inside the bottom half.
            const pathData = cfg.flip
                ? `M 0 ${-r} A ${r} ${r} 0 1 0 0 ${r} A ${r} ${r} 0 1 0 0 ${-r}`
                : `M 0 ${r} A ${r} ${r} 0 1 1 0 ${-r} A ${r} ${r} 0 1 1 0 ${r}`;

            return {
                pathData,
                pathSide: 'left',
                pathAlign: 'center',
                radius: r
            };
        }

        // Arc mode: strength in [-100, 100] \ {0}
        const absStrength = Math.abs(cfg.strength);
        const fraction = absStrength / 100;
        // Sweep from ~10 deg up to ~280 deg
        const theta = 0.175 + fraction * (Math.PI * 1.45);
        const arcLength = Math.max(safeWidth * 1.08, safeWidth + safeFontSize * 0.5);
        const r = round(Math.max(safeFontSize * 2.1, arcLength / theta));

        const halfTheta = theta / 2;
        const dx = round(r * Math.sin(halfTheta));
        const dy = round(r * (1 - Math.cos(halfTheta)));
        const largeArc = theta > Math.PI ? 1 : 0;

        let pathData;
        if (cfg.strength > 0) {
            // Upward rainbow arch: left -> top -> right (clockwise)
            pathData = `M ${-dx} ${dy} A ${r} ${r} 0 ${largeArc} 1 ${dx} ${dy}`;
        } else {
            // Downward smile arch: left -> bottom -> right (counter-clockwise)
            pathData = `M ${-dx} ${-dy} A ${r} ${r} 0 ${largeArc} 0 ${dx} ${-dy}`;
        }

        return {
            pathData,
            pathSide: cfg.flip ? 'right' : 'left',
            pathAlign: 'center',
            radius: r
        };
    }

    function measureTextWidth(obj) {
        if (!obj) return 240;
        const hadPath = obj.path;
        if (hadPath) {
            obj.path = null;
            if (typeof obj.initDimensions === 'function') obj.initDimensions();
        }
        let width = 0;
        if (typeof obj.calcTextWidth === 'function') {
            width = obj.calcTextWidth();
        } else if (typeof obj.width === 'number') {
            width = obj.width;
        }
        if (hadPath) {
            obj.path = hadPath;
        }
        return width;
    }

    function applyCurveToObject(obj, settings, fabricLib) {
        if (!obj) return;
        const fabricRef = fabricLib || (typeof window !== 'undefined' ? window.fabric : null);
        const cfg = normalizeCurveSettings(settings);
        const center = typeof obj.getCenterPoint === 'function' ? obj.getCenterPoint() : null;

        obj.curveSettings = cfg;

        if (cfg.mode === 'none' || !fabricRef) {
            obj.set({
                path: null,
                pathSide: 'left',
                pathAlign: 'center',
                pathStartOffset: 0
            });
            if (typeof obj.initDimensions === 'function') obj.initDimensions();
        } else {
            const textWidth = measureTextWidth(obj);
            const spec = buildCurveSpec({
                mode: cfg.mode,
                strength: cfg.strength,
                flip: cfg.flip,
                textWidth,
                fontSize: obj.fontSize
            });
            if (!spec) {
                obj.set({ path: null });
            } else {
                const pathObj = new fabricRef.Path(spec.pathData, {
                    visible: false,
                    fill: '',
                    stroke: '',
                    strokeWidth: 0
                });
                obj.set({
                    path: pathObj,
                    pathSide: spec.pathSide,
                    pathAlign: spec.pathAlign,
                    pathStartOffset: 0,
                    textAlign: 'center',
                    dirty: true
                });
                if (typeof obj.setPathInfo === 'function') obj.setPathInfo();
                if (typeof obj.initDimensions === 'function') obj.initDimensions();
            }
        }

        if (center && typeof obj.setPositionByOrigin === 'function') {
            obj.setPositionByOrigin(center, 'center', 'center');
        }
        if (typeof obj.setCoords === 'function') obj.setCoords();
    }

    window.TuluPosterCurve = {
        DEFAULT_CURVE,
        normalizeCurveSettings,
        splitKannadaAksharas,
        splitBaravuByKannada,
        attachTextEnhancements,
        buildCurveSpec,
        measureTextWidth,
        applyCurveToObject
    };
})();
