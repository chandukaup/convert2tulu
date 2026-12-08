/*
    Tulu canvas text object factory, Baravu font loader, and slide-up
    <tulu-keyboard> drawer controller for the Poster Maker.
    Exposes window.TuluPosterTuluText.
 */
(() => {
    const TULU_FONTS = {
        'baravu': { family: 'baravu_1', label: 'Baravu' },
        'baravu-mandara': { family: 'baravu_mandara', label: 'Baravu Mandara' },
        'mallige': { family: 'mallige_v1_4', label: 'Mallige' },
        'mallige-unicode': { family: 'Mallige Unicode', label: 'Mallige Unicode' }
    };

    const DEFAULT_TULU_KANNADA = 'ತುಳು';
    const UNICODE_FONT_KEY = 'mallige-unicode';
    let unicodeFontUrl = '';
    const registeredCustomFonts = new Map();

    function configureUnicodeFont(url) {
        unicodeFontUrl = url || '';
    }

    function displayTextFor(kannada, fontKey) {
        const source = String(kannada ?? '');
        if (fontKey === UNICODE_FONT_KEY && typeof convertKannadaToTuluUnicode === 'function') {
            return convertKannadaToTuluUnicode(source);
        }
        return kannadaToBaravu(source);
    }

    function unicodeStyles(text) {
        const styles = {};
        String(text || '').split('\n').forEach((line, lineIndex) => {
            const chars = Array.from(line);
            chars.forEach((ch, charIndex) => {
                const cp = ch.codePointAt(0);
                const isTulu = cp >= 0x11380 && cp <= 0x113FF;
                if (isTulu || ch === ' ' || ch === '\t') return;
                if (!styles[lineIndex]) styles[lineIndex] = {};
                styles[lineIndex][charIndex] = { fontFamily: 'Noto Sans Kannada' };
            });
        });
        return styles;
    }

    function applyScriptStyles(obj) {
        if (!obj) return;
        if (obj.tuluFont === UNICODE_FONT_KEY) {
            obj.set('styles', unicodeStyles(obj.text));
        } else if (obj.styles && Object.keys(obj.styles).length) {
            obj.set('styles', {});
        }
    }

    function getFontFamily(fontKey, customFontMap) {
        if (customFontMap && customFontMap[fontKey] && customFontMap[fontKey].family) {
            return customFontMap[fontKey].family;
        }
        return (TULU_FONTS[fontKey] || TULU_FONTS.baravu).family;
    }

    function registerFontFace(family, url) {
        if (!family || !url || typeof FontFace === 'undefined') return Promise.resolve();
        const cacheKey = `${family}::${url}`;
        if (!registeredCustomFonts.has(cacheKey)) {
            const face = new FontFace(family, `url(${url})`);
            document.fonts.add(face);
            registeredCustomFonts.set(
                cacheKey,
                face.load().catch(() => console.warn(`tulu-poster: could not load font ${url}`))
            );
        }
        return registeredCustomFonts.get(cacheKey);
    }

    function ensureFontLoaded(fontFamily, sizePx = 48, fabricLib) {
        const fabricRef = fabricLib || (typeof window !== 'undefined' ? window.fabric : null);
        const clearCache = () => {
            if (fabricRef && fabricRef.util && typeof fabricRef.util.clearFabricFontCache === 'function') {
                fabricRef.util.clearFabricFontCache(fontFamily);
            }
        };
        if (!fontFamily || typeof document === 'undefined' || !document.fonts || !document.fonts.load) {
            clearCache();
            return Promise.resolve();
        }
        return document.fonts.load(`${sizePx}px '${fontFamily}'`)
            .catch(() => {})
            .then(() => {
                clearCache();
            });
    }

    function kannadaToBaravu(kannada) {
        const text = String(kannada ?? '');
        if (typeof window !== 'undefined' && typeof window.convertKannadaToASCII === 'function') {
            return window.convertKannadaToASCII(text);
        }
        return text;
    }

    function createTuluTextObject(options = {}) {
        const fabricRef = options.fabricLib || window.fabric;
        const kannada = options.kannada !== undefined ? String(options.kannada) : DEFAULT_TULU_KANNADA;
        const fontKey = TULU_FONTS[options.fontKey] ? options.fontKey : 'baravu';
        const fontFamily = options.fontFamily || getFontFamily(fontKey, options.customFontMap);
        const display = displayTextFor(kannada, fontKey);
        const TextClass = options.textbox && fabricRef.Textbox ? fabricRef.Textbox : fabricRef.IText;

        const obj = new TextClass(display, {
            left: options.left ?? 540,
            top: options.top ?? 540,
            originX: 'center',
            originY: 'center',
            fontFamily,
            fontSize: options.fontSize || 84,
            fill: options.fill || '#ffffff',
            textAlign: 'center',
            lineHeight: options.lineHeight || 1.35,
            charSpacing: options.charSpacing || 0,
            width: options.width,
            splitByGrapheme: false,
            editable: false,
            stroke: options.stroke || '',
            strokeWidth: options.strokeWidth || 0,
            paintFirst: 'stroke'
        });
        if (options.shadow) obj.set('shadow', options.shadow);

        obj.tuluObject = true;
        obj.tuluKannada = kannada;
        obj.tuluFont = fontKey;
        applyScriptStyles(obj);
        obj.curveSettings = { mode: 'none', strength: 0, flip: false };
        obj.layerName = '';
        if (typeof window !== 'undefined' && window.TuluPosterCurve && typeof window.TuluPosterCurve.attachTextEnhancements === 'function') {
            window.TuluPosterCurve.attachTextEnhancements(obj);
        }

        return obj;
    }

    function syncKannadaToObject(obj, kannada, { canvas, fabricLib } = {}) {
        if (!obj || !obj.tuluObject) return '';
        const safeKannada = String(kannada ?? '');
        const baravu = displayTextFor(safeKannada, obj.tuluFont);
        const center = typeof obj.getCenterPoint === 'function' ? obj.getCenterPoint() : null;

        obj.tuluKannada = safeKannada;
        obj.set('text', baravu);
        applyScriptStyles(obj);

        if (obj.curveSettings && obj.curveSettings.mode && obj.curveSettings.mode !== 'none' && window.TuluPosterCurve) {
            window.TuluPosterCurve.applyCurveToObject(obj, obj.curveSettings, fabricLib);
        } else {
            if (typeof obj.initDimensions === 'function') obj.initDimensions();
            if (center && typeof obj.setPositionByOrigin === 'function') {
                obj.setPositionByOrigin(center, 'center', 'center');
            }
            if (typeof obj.setCoords === 'function') obj.setCoords();
        }

        if (canvas && typeof canvas.requestRenderAll === 'function') {
            canvas.requestRenderAll();
        }
        return baravu;
    }

    function setTuluObjectFont(obj, fontKey, { canvas, customFontMap, fabricLib } = {}) {
        if (!obj || !obj.tuluObject) return Promise.resolve();
        const validKey = TULU_FONTS[fontKey] ? fontKey : 'baravu';
        const family = getFontFamily(validKey, customFontMap);
        obj.tuluFont = validKey;

        const customEntry = customFontMap && customFontMap[validKey];
        const unicodePromise = validKey === UNICODE_FONT_KEY && unicodeFontUrl
            ? registerFontFace(family, unicodeFontUrl)
            : Promise.resolve();
        const regPromise = customEntry && customEntry.url
            ? registerFontFace(family, customEntry.url)
            : unicodePromise;

        return regPromise
            .then(() => ensureFontLoaded(family, obj.fontSize || 48, fabricLib))
            .then(() => {
                const center = typeof obj.getCenterPoint === 'function' ? obj.getCenterPoint() : null;
                obj.set('fontFamily', family);
                obj.set('text', displayTextFor(obj.tuluKannada, validKey));
                applyScriptStyles(obj);
                if (obj.curveSettings && obj.curveSettings.mode !== 'none' && window.TuluPosterCurve) {
                    window.TuluPosterCurve.applyCurveToObject(obj, obj.curveSettings, fabricLib);
                } else {
                    if (typeof obj.initDimensions === 'function') obj.initDimensions();
                    if (center && typeof obj.setPositionByOrigin === 'function') {
                        obj.setPositionByOrigin(center, 'center', 'center');
                    }
                    if (typeof obj.setCoords === 'function') obj.setCoords();
                }
                if (canvas && typeof canvas.requestRenderAll === 'function') {
                    canvas.requestRenderAll();
                }
            });
    }

    function waitForKeyboardReady(keyboardEl, timeoutMs = 4000) {
        return new Promise(resolve => {
            const start = Date.now();
            const check = () => {
                if (keyboardEl && keyboardEl._ready) {
                    resolve(true);
                    return;
                }
                if (Date.now() - start >= timeoutMs) {
                    resolve(false);
                    return;
                }
                requestAnimationFrame(check);
            };
            if (typeof customElements !== 'undefined' && customElements.whenDefined) {
                customElements.whenDefined('tulu-keyboard').then(check);
            } else {
                check();
            }
        });
    }

    function createTuluDrawerController({
        rootEl,
        drawerEl,
        keyboardEl,
        previewInputEl,
        kannadaWrapEl,
        kannadaInputEl,
        kannadaToggleBtn,
        fontSelectEl,
        doneBtn,
        canvas,
        customFontMap,
        fabricLib,
        onLiveChange,
        onFontChange,
        onClose
    }) {
        let activeObj = null;
        let isOpen = false;
        let isSyncing = false;
        let dirtySinceOpen = false;

        function applyKeyboardFont(fontKey) {
            const validKey = TULU_FONTS[fontKey] ? fontKey : 'baravu';
            // The on-screen keyboard draws Baravu. Unicode posters still edit
            // the Kannada source through that keyboard; the canvas shows Mallige Unicode.
            const keyboardKey = validKey === UNICODE_FONT_KEY ? 'baravu' : validKey;
            const customEntry = customFontMap && customFontMap[keyboardKey];
            if (customEntry && customEntry.url) {
                keyboardEl.setAttribute('font', keyboardKey);
                keyboardEl.setAttribute('font-url', customEntry.url);
            } else {
                keyboardEl.removeAttribute('font-url');
                keyboardEl.setAttribute('font', keyboardKey);
            }
            if (fontSelectEl && validKey !== UNICODE_FONT_KEY && fontSelectEl.value !== validKey) {
                fontSelectEl.value = keyboardKey;
            }
            if (previewInputEl) {
                const family = getFontFamily(keyboardKey, customFontMap);
                previewInputEl.style.fontFamily = `'${family}', Arial, sans-serif`;
            }
        }

        function setKeyboardKannadaSafely(kannada) {
            const targetText = String(kannada ?? '');
            const syncNow = () => {
                isSyncing = true;
                try {
                    if (keyboardEl._ready) {
                        // Set directly even if equal to ensure target textarea mirrors current object
                        keyboardEl._kannada = targetText;
                        keyboardEl._pendingCaretKannada = targetText.length;
                        keyboardEl._render();
                    } else {
                        keyboardEl.kannada = targetText;
                    }
                    if (previewInputEl) {
                        previewInputEl.value = kannadaToBaravu(targetText);
                    }
                    if (kannadaInputEl) {
                        kannadaInputEl.value = targetText;
                    }
                } finally {
                    isSyncing = false;
                }
            };

            if (keyboardEl._ready) {
                syncNow();
            } else {
                waitForKeyboardReady(keyboardEl).then(() => {
                    if (activeObj && isOpen) syncNow();
                });
            }
        }

        function openForObject(obj) {
            if (!obj || !obj.tuluObject) return;
            activeObj = obj;
            dirtySinceOpen = false;
            isOpen = true;

            drawerEl.inert = false;
            drawerEl.classList.add('tp-open');
            drawerEl.setAttribute('aria-hidden', 'false');
            rootEl.classList.add('tp-drawer-open');

            const fontKey = obj.tuluFont || 'baravu';
            applyKeyboardFont(fontKey);
            setKeyboardKannadaSafely(obj.tuluKannada || '');
        }

        function close() {
            if (!isOpen) return;
            const closingObj = activeObj;
            const wasDirty = dirtySinceOpen;

            isOpen = false;
            activeObj = null;
            dirtySinceOpen = false;

            drawerEl.classList.remove('tp-open');
            drawerEl.setAttribute('aria-hidden', 'true');
            drawerEl.inert = true;
            rootEl.classList.remove('tp-drawer-open');

            // Remove completely empty Tulu layer so ghost zero-width objects aren't left behind
            if (closingObj && (!closingObj.tuluKannada || closingObj.tuluKannada.trim() === '')) {
                if (canvas && canvas.getObjects().includes(closingObj)) {
                    canvas.remove(closingObj);
                    canvas.discardActiveObject();
                    canvas.requestRenderAll();
                }
            }

            if (typeof onClose === 'function') {
                onClose(closingObj, wasDirty);
            }
        }

        keyboardEl.addEventListener('change', event => {
            if (isSyncing || !activeObj) return;
            const kannada = event.detail ? event.detail.kannada : keyboardEl.kannada;
            dirtySinceOpen = true;
            if (kannadaInputEl && document.activeElement !== kannadaInputEl) {
                kannadaInputEl.value = kannada;
            }
            syncKannadaToObject(activeObj, kannada, { canvas, fabricLib });
            if (typeof onLiveChange === 'function') {
                onLiveChange(activeObj, kannada);
            }
        });

        if (kannadaInputEl) {
            let compTimer = null;

            const syncFromKannadaInput = () => {
                if (isSyncing || !activeObj) return;
                const kannada = kannadaInputEl.value;
                if (kannada === activeObj.tuluKannada) return;
                dirtySinceOpen = true;
                syncKannadaToObject(activeObj, kannada, { canvas, fabricLib });
                isSyncing = true;
                try {
                    if (keyboardEl._ready) {
                        keyboardEl._kannada = kannada;
                        keyboardEl._pendingCaretKannada = kannada.length;
                        keyboardEl._render();
                    }
                } finally {
                    isSyncing = false;
                }
                if (typeof onLiveChange === 'function') {
                    onLiveChange(activeObj, kannada);
                }
            };

            kannadaInputEl.addEventListener('input', syncFromKannadaInput);
            kannadaInputEl.addEventListener('change', syncFromKannadaInput);
            kannadaInputEl.addEventListener('keyup', syncFromKannadaInput);
            kannadaInputEl.addEventListener('compositionend', () => {
                if (compTimer) clearTimeout(compTimer);
                compTimer = setTimeout(syncFromKannadaInput, 20);
            });
        }

        if (kannadaToggleBtn && kannadaWrapEl) {
            kannadaToggleBtn.addEventListener('click', () => {
                const expanded = !kannadaWrapEl.hidden;
                kannadaWrapEl.hidden = expanded;
                kannadaToggleBtn.setAttribute('aria-pressed', String(!expanded));
                if (!expanded && kannadaInputEl) {
                    kannadaInputEl.focus();
                }
            });
        }

        if (fontSelectEl) {
            fontSelectEl.addEventListener('change', () => {
                if (!activeObj) return;
                const fontKey = fontSelectEl.value;
                dirtySinceOpen = true;
                applyKeyboardFont(fontKey);
                setTuluObjectFont(activeObj, fontKey, { canvas, customFontMap, fabricLib }).then(() => {
                    if (typeof onFontChange === 'function') onFontChange(activeObj, fontKey);
                });
            });
        }

        if (doneBtn) {
            doneBtn.addEventListener('click', close);
        }

        return {
            openForObject,
            close,
            isOpen: () => isOpen,
            getActiveObject: () => activeObj,
            syncFontFromInspector: fontKey => {
                if (isOpen && activeObj) applyKeyboardFont(fontKey);
            }
        };
    }

    window.TuluPosterTuluText = {
        TULU_FONTS,
        DEFAULT_TULU_KANNADA,
        UNICODE_FONT_KEY,
        getFontFamily,
        configureUnicodeFont,
        registerFontFace,
        ensureFontLoaded,
        kannadaToBaravu,
        displayTextFor,
        applyScriptStyles,
        createTuluTextObject,
        syncKannadaToObject,
        setTuluObjectFont,
        createTuluDrawerController
    };
})();
