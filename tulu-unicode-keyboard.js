/*
    <tulu-unicode-keyboard> — on-screen keyboard for Unicode Tulu-Tigalari.

    The text is the characters themselves (U+11380–U+113FF), not a legacy font encoding.
    Keys and the output use Mallige Unicode, which shapes conjuncts from the conjoiner.

    Attributes:
        labels        tulu | kannada | iast
        label-switch  show | hide
        layout        auto | wide | compact
        theme         light | dark            Same values as the iframe ?theme= query. Dark matches the site default.
        target        CSS selector of the output box
        persist       localStorage key
        actions       show | hide             Copy Text, Download Image, Copy as Image, Debug, Styling.
                                              Default show when this element owns the text box.
                                              Hidden when target is set, unless actions="show".

    One script tag is enough. If the mapping scripts are not already on the page,
    this file loads them from the same origin as itself, then defines the element.
    Mallige Unicode is loaded from that same origin (OFL; see assets/fonts/OFL-MalligeUnicode.txt).
 */
(() => {
    if (customElements.get('tulu-unicode-keyboard')) return;

    const script = document.currentScript;
    const base = new URL('.', (script && script.src) || location.href);
    const FONT_URL = new URL('assets/fonts/MalligeUnicode-v2.woff2', base).href;

    function loadScript(src) {
        return new Promise((resolve, reject) => {
            const el = document.createElement('script');
            el.src = src;
            el.onload = () => resolve();
            el.onerror = () => reject(new Error('tulu-unicode-keyboard: could not load ' + src));
            document.head.appendChild(el);
        });
    }

    function defineElement() {
    if (customElements.get('tulu-unicode-keyboard')) return;
    const TuluUnicodeLogic = TuluUnicodeKeyboard;
    try {
        const face = new FontFace('Mallige Unicode', `url(${JSON.stringify(FONT_URL)})`);
        document.fonts.add(face);
        face.load().catch(() => {});
    } catch (err) {
        console.warn('tulu-unicode-keyboard: font failed', err);
    }

    const FONT_STACK = "'Mallige Unicode', 'Noto Serif Tulu', serif";
    const WIDE_LAYOUT_MIN_WIDTH = 600;

    const STYLES = `
        @font-face {
            font-family: 'Mallige Unicode';
            src: url(${JSON.stringify(FONT_URL)}) format('woff2');
            font-weight: 400;
            font-style: normal;
            font-display: swap;
        }
        :host {
            display: block;
            max-width: var(--tk-max-width, 720px);
            margin: 0 auto;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
            color: var(--tk-key-color, #3C4043);
            outline: none;
        }
        .toolbar { display: flex; justify-content: space-between; align-items: center; gap: 6px 12px; flex-wrap: wrap; margin-bottom: var(--tk-gap, 6px); }
        .action-row { margin: 16px 0 0; }
        .action-row:empty { display: none; margin: 0; }
        .tools { display: flex; gap: 6px; margin-left: auto; }
        .group { display: flex; align-items: center; gap: 6px; }
        .caption { font-size: 13px; opacity: 0.75; }
        .seg { display: inline-flex; border: 1px solid var(--tk-key-border, #ccc); border-radius: var(--tk-radius, 8px); overflow: hidden; }
        .seg button, .tool {
            background: var(--tk-key-bg, #fff); color: var(--tk-key-color, #3C4043);
            border: 0; padding: 8px 12px; font: inherit; font-size: 14px; cursor: pointer;
        }
        .tool { border: 1px solid var(--tk-key-border, #ccc); border-radius: var(--tk-radius, 8px); }
        .seg button[aria-pressed="true"] { background: var(--tk-accent, #4DB6AC); color: #fff; }
        .output {
            display: block; width: 100%; box-sizing: border-box; resize: none;
            min-height: 120px; max-height: 40vh; overflow-y: auto;
            padding: 12px; margin-bottom: var(--tk-gap, 6px);
            background: var(--tk-output-bg, #fff); color: var(--tk-output-color, #222);
            border: 1px solid var(--tk-key-border, #ccc); border-radius: var(--tk-radius, 8px);
            font: inherit; font-family: ${FONT_STACK}; font-size: var(--tk-output-size, 28px); line-height: 1.7;
            cursor: text;
            caret-color: var(--tk-caret, #00838f);
        }
        :host([theme="dark"]) .output { caret-color: var(--tk-caret, #26c6da); }
        .output::placeholder {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
            color: rgba(0, 0, 0, 0.45);
        }
        :host([theme="dark"]) .output::placeholder { color: rgba(255, 255, 255, 0.5); }
        .keyboard {
            --gap: var(--tk-gap, 6px);
            --unit: calc((100% - 9 * var(--gap)) / 10);
            position: relative;
            background: var(--tk-bg, #F0F4F9); border-radius: calc(var(--tk-radius, 6px) + 4px);
            padding: 6px 4px 8px; user-select: none; -webkit-user-select: none;
        }
        .row { display: flex; justify-content: center; gap: var(--gap); margin-top: 10px; }
        .key {
            position: relative; flex: 0 0 var(--unit); min-width: 0; height: var(--tk-key-size, 46px);
            display: flex; align-items: center; justify-content: center; padding: 0;
            background: var(--tk-key-bg, #fff); color: var(--tk-key-color, #3C4043);
            border: 0; border-radius: var(--tk-radius, 6px);
            box-shadow: 0 1px 0 var(--tk-key-shadow, rgba(0, 0, 0, 0.35));
            font: inherit; font-size: calc(var(--tk-label-size, 22px) * 0.8); cursor: pointer;
            touch-action: manipulation; -webkit-tap-highlight-color: transparent;
            overflow: hidden;
        }
        .key:active { filter: brightness(0.88); }
        .key.fn { background: var(--tk-fn-key-bg, #E4E7E9); font-size: 15px; }
        .key.enter { background: var(--tk-enter-bg, #4DB6AC); color: var(--tk-enter-color, #fff); }
        .key.w15 { flex-basis: calc(var(--unit) * 1.5 + var(--gap) * 0.5); }
        .key.w3 { flex-basis: calc(var(--unit) * 3 + var(--gap) * 2); }
        .key .tulu { font-family: ${FONT_STACK}; font-size: var(--tk-label-size, 22px); line-height: 1; }
        .key .iast { font-size: calc(var(--tk-label-size, 22px) * 0.65); }
        .preview {
            position: absolute; z-index: 1; pointer-events: none;
            display: flex; align-items: center; justify-content: center;
            background: var(--tk-key-bg, #fff); color: var(--tk-key-color, #3C4043);
            border-radius: var(--tk-radius, 6px); box-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
        }
        .preview .tulu { font-family: ${FONT_STACK}; font-size: calc(var(--tk-label-size, 22px) * 1.6); }
        .vowels { display: flex; gap: 2px; }
        .vowels .key {
            background: transparent; box-shadow: none; height: calc(var(--tk-key-size, 46px) - 4px);
            border-radius: var(--tk-radius, 6px);
        }
        .vowels .key[aria-pressed="true"] { background: var(--tk-key-bg, #fff); box-shadow: inset 0 -3px 0 var(--tk-accent, #4DB6AC); }
        .vowels .key:hover { background: var(--tk-vowel-hover-bg, rgba(255, 255, 255, 0.25)); }
        .compact .vowels { overflow-x: auto; scrollbar-width: none; }
        .compact .vowels::-webkit-scrollbar { display: none; }
        .compact .vowels .key { flex: 0 0 auto; min-width: 46px; padding: 0 4px; }
        .wide .vowels { flex-wrap: wrap; }
        .wide .vowels .key { flex: 0 0 calc((100% - 16px) / 9); }
    `;

    class UnicodeKeyboardElement extends HTMLElement {
        static get observedAttributes() {
            return ['labels', 'label-switch', 'layout', 'target', 'theme', 'actions'];
        }

        constructor() {
            super();
            this._text = '';
            this._caretIndex = 0;
            this._page = 'letters';
            this._width = 0;
            this.attachShadow({ mode: 'open' });
            this.shadowRoot.innerHTML = `
                <style>${STYLES}</style>
                <textarea class="output" part="output" aria-label="Tulu Unicode text" aria-readonly="true"
                    placeholder="Tap the keys below…" autocomplete="off" autocorrect="off" spellcheck="false"
                    inputmode="none"></textarea>
                <div class="toolbar" part="toolbar"></div>
                <div class="keyboard" part="keyboard"></div>
                <div class="action-row" part="actions"></div>
                <div class="action-panels"></div>
            `;
            this._toolbar = this.shadowRoot.querySelector('.toolbar');
            this._actionRow = this.shadowRoot.querySelector('.action-row');
            this._panels = this.shadowRoot.querySelector('.action-panels');
            this._output = this.shadowRoot.querySelector('.output');
            this._keyboard = this.shadowRoot.querySelector('.keyboard');
            this.shadowRoot.addEventListener('click', event => this._onClick(event));
            this.shadowRoot.addEventListener('mousedown', event => {
                if (event.target.closest('.c2t-actions button, button[data-action]')) event.preventDefault();
            });
            this._keyboard.addEventListener('pointerdown', event => this._showPreview(event));
            ['pointerup', 'pointercancel', 'pointerleave'].forEach(type =>
                this._keyboard.addEventListener(type, () => this._hidePreview()));
            this._onKeydown = this._onKeydown.bind(this);
            this._onTargetCaret = this._onTargetCaret.bind(this);
            this._onTargetBeforeInput = event => event.preventDefault();
            this._onTargetPaste = event => this._onPaste(event);
            this.addEventListener('keydown', this._onKeydown);
            this._resizeObserver = new ResizeObserver(entries => {
                const width = entries[0].contentRect.width;
                const wasWide = this._width >= WIDE_LAYOUT_MIN_WIDTH;
                this._width = width;
                if (wasWide !== width >= WIDE_LAYOUT_MIN_WIDTH) this._renderKeys();
            });
        }

        connectedCallback() {
            if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
            this._applyTheme();
            this._resizeObserver.observe(this);
            const key = this.getAttribute('persist');
            if (key) {
                try {
                    const saved = localStorage.getItem(key);
                    if (saved) {
                        this._text = saved;
                        this._caretIndex = saved.length;
                    }
                } catch {
                    /* storage unavailable */
                }
            }
            this._attachTarget();
            this._applyFont();
            this._render();
            document.fonts.load(`28px "Mallige Unicode"`).then(() => this._renderKeys()).catch(() => {});
        }

        disconnectedCallback() {
            this._resizeObserver.disconnect();
            this._detachTargetListeners();
        }

        attributeChangedCallback(name) {
            if (name === 'theme') this._applyTheme();
            if (!this.isConnected) return;
            if (name === 'theme') return;
            if (name === 'target') this._attachTarget();
            this._applyFont();
            this._render();
        }

        get text() {
            return this._text;
        }

        set text(value) {
            this._setText(String(value ?? ''), String(value ?? '').length);
        }

        clear() {
            this._setText('', 0);
        }

        get _labels() {
            const labels = this.getAttribute('labels');
            return ['tulu', 'kannada', 'iast'].includes(labels) ? labels : 'tulu';
        }

        get _layout() {
            const layout = this.getAttribute('layout');
            if (layout === 'wide' || layout === 'compact') return layout;
            return this._width >= WIDE_LAYOUT_MIN_WIDTH ? 'wide' : 'compact';
        }

        _applyTheme() {
            const theme = this.getAttribute('theme');
            const sets = {
                dark: {
                    '--tk-bg': '#263238',
                    '--tk-key-bg': '#3B464C',
                    '--tk-fn-key-bg': '#2E3A40',
                    '--tk-key-color': '#FFFFFF',
                    '--tk-key-border': '#4A565C',
                    '--tk-key-shadow': 'rgba(0, 0, 0, 0.4)',
                    '--tk-vowel-hover-bg': '#2E3A40',
                    '--tk-accent': '#4DB6AC',
                    '--tk-enter-bg': '#4DB6AC',
                    '--tk-enter-color': '#FFFFFF',
                    '--tk-output-bg': '#2d2d2d',
                    '--tk-output-color': '#e0e0e0'
                },
                light: {
                    '--tk-bg': '#F0F4F9',
                    '--tk-key-bg': '#FFFFFF',
                    '--tk-fn-key-bg': '#E4E7E9',
                    '--tk-key-color': '#3C4043',
                    '--tk-key-border': '#DADCE0',
                    '--tk-key-shadow': 'rgba(60, 64, 67, 0.2)',
                    '--tk-vowel-hover-bg': '#E4E7E9',
                    '--tk-accent': '#4DB6AC',
                    '--tk-enter-bg': '#4DB6AC',
                    '--tk-enter-color': '#FFFFFF',
                    '--tk-output-bg': '#ffffff',
                    '--tk-output-color': '#222222'
                }
            };
            const chosen = sets[theme];
            const names = Object.keys(sets.dark);
            if (!chosen) {
                names.forEach(name => this.style.removeProperty(name));
                return;
            }
            names.forEach(name => this.style.setProperty(name, chosen[name]));
        }

        _applyFont() {
            this._output.style.fontFamily = FONT_STACK;
            if (this._target) this._target.style.fontFamily = FONT_STACK;
            if (window.Convert2TuluOutput) Convert2TuluOutput.registerCaptureFont('Mallige Unicode', FONT_URL);
        }

        _field() {
            return this._target || this._output;
        }

        // document.activeElement is the host while focus is inside the shadow tree.
        _fieldFocused(el) {
            const node = el || this._field();
            if (!node) return false;
            const root = node.getRootNode();
            return root instanceof ShadowRoot ? root.activeElement === node : document.activeElement === node;
        }

        _detachTargetListeners() {
            const el = this._boundField;
            if (!el) return;
            el.removeEventListener('keydown', this._onKeydown);
            el.removeEventListener('beforeinput', this._onTargetBeforeInput);
            el.removeEventListener('paste', this._onTargetPaste);
            ['click', 'keyup', 'select'].forEach(type =>
                el.removeEventListener(type, this._onTargetCaret));
            this._boundField = null;
        }

        _attachTarget() {
            this._detachTargetListeners();
            const selector = this.getAttribute('target');
            this._target = selector ? document.querySelector(selector) : null;
            if (selector && !this._target) console.warn(`tulu-unicode-keyboard: no element matches target "${selector}"`);
            if (this._output) this._output.hidden = Boolean(this._target);
            const field = this._field();
            if (!field) return;
            this._boundField = field;
            field.addEventListener('keydown', this._onKeydown);
            field.addEventListener('beforeinput', this._onTargetBeforeInput);
            field.addEventListener('paste', this._onTargetPaste);
            ['click', 'keyup', 'select'].forEach(type =>
                field.addEventListener(type, this._onTargetCaret));
        }

        _selection() {
            const el = this._field();
            if (el && 'selectionStart' in el) {
                const start = el.selectionStart;
                const end = el.selectionEnd;
                if (this._fieldFocused(el) || start !== end) {
                    return { start, end };
                }
            }
            const caret = Math.min(this._caretIndex, this._text.length);
            return { start: caret, end: caret };
        }

        _onTargetCaret() {
            const el = this._field();
            if (!el || !('selectionStart' in el)) return;
            this._caretIndex = el.selectionStart;
            this._renderKeys();
        }

        _onPaste(event) {
            event.preventDefault();
            const raw = event.clipboardData ? event.clipboardData.getData('text') : '';
            if (!raw || typeof convertKannadaToTuluUnicode !== 'function') return;
            const converted = TuluUnicodeLogic.joinConjuncts(convertKannadaToTuluUnicode(raw));
            const sel = this._selection();
            const cleared = sel.start === sel.end
                ? { text: this._text, caret: TuluUnicodeLogic.clampIndex(this._text, sel.start) }
                : TuluUnicodeLogic.deleteRange(this._text, sel.start, sel.end);
            const next = TuluUnicodeLogic.insertAt(cleared.text, cleared.caret, converted);
            this._setText(next.text, next.caret);
        }

        _setText(text, caret) {
            this._text = text;
            this._caretIndex = caret;
            const key = this.getAttribute('persist');
            if (key) {
                try {
                    localStorage.setItem(key, text);
                } catch {
                    /* storage unavailable */
                }
            }
            this._render();
            this.dispatchEvent(new CustomEvent('change', {
                bubbles: true,
                composed: true,
                detail: { text, codePoints: TuluUnicodeLogic.codePoints(text) }
            }));
        }

        _edit(change) {
            const sel = this._selection();
            const result = change(this._text, sel.start, sel.end);
            if (!result || result.text === this._text) {
                this._restoreCaret(result ? result.caret : sel.start);
                return;
            }
            this._setText(result.text, result.caret);
        }

        _focusField(el) {
            if (this._fieldFocused(el)) return;
            // A key press should bring the caret back, including after the visitor
            // used a button elsewhere on the page.
            el.focus({ preventScroll: true });
        }

        _restoreCaret(offset) {
            const el = this._field();
            if (!el || !('setSelectionRange' in el)) return;
            const place = () => {
                try {
                    el.setSelectionRange(offset, offset);
                } catch {
                    /* not focusable yet */
                }
                if (offset >= el.value.length) el.scrollTop = el.scrollHeight;
            };
            this._focusField(el);
            place();
            requestAnimationFrame(() => {
                this._focusField(el);
                place();
            });
        }

        _onClick(event) {
            const button = event.target.closest('button[data-action]');
            if (!button) return;
            const K = TuluUnicodeLogic;
            const { action } = button.dataset;
            const value = button.dataset.value || '';
            switch (action) {
                case 'consonant':
                    this._edit((text, start, end) => K.addConsonantAt(text, start, end, value));
                    break;
                case 'add':
                    this._edit((text, start, end) => {
                        const cleared = start === end ? { text, caret: K.clampIndex(text, start) } : K.deleteRange(text, start, end);
                        return K.insertAt(cleared.text, cleared.caret, value);
                    });
                    break;
                case 'sign':
                    this._edit((text, start, end) => {
                        const base = start === end ? { text, caret: K.clampIndex(text, start) } : K.deleteRange(text, start, end);
                        return K.setSignAt(base.text, base.caret, value);
                    });
                    break;
                case 'backspace':
                    this._edit((text, start, end) => start === end
                        ? K.deleteBefore(text, start)
                        : K.deleteRange(text, start, end));
                    break;
                case 'page':
                    this._page = this._page === 'letters' ? 'numbers' : 'letters';
                    this._renderKeys();
                    break;
                case 'labels':
                    this.setAttribute('labels', value);
                    break;
                case 'copy':
                    if (window.Convert2TuluOutput) {
                        Convert2TuluOutput.copyPlainText(this._text).catch(() => console.warn('tulu-unicode-keyboard: copy failed'));
                    }
                    break;
                case 'clear':
                    if (this._text && confirm('Clear all text?')) this.clear();
                    break;
                default:
                    break;
            }
        }

        _onKeydown(event) {
            if (event.currentTarget !== this) event.stopPropagation();
            if (event.ctrlKey || event.metaKey || event.altKey) return;
            const K = TuluUnicodeLogic;
            if (event.key === 'Backspace') {
                event.preventDefault();
                this._edit((text, start, end) => start === end ? K.deleteBefore(text, start) : K.deleteRange(text, start, end));
                return;
            }
            if (event.key === ' ') {
                event.preventDefault();
                this._edit((text, start, end) => {
                    const cleared = start === end ? { text, caret: K.clampIndex(text, start) } : K.deleteRange(text, start, end);
                    return K.insertAt(cleared.text, cleared.caret, ' ');
                });
                return;
            }
            if (event.key === 'Enter') {
                event.preventDefault();
                this._edit((text, start, end) => {
                    const cleared = start === end ? { text, caret: K.clampIndex(text, start) } : K.deleteRange(text, start, end);
                    return K.insertAt(cleared.text, cleared.caret, '\n');
                });
                return;
            }
            const nav = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
            if (nav.includes(event.key)) {
                queueMicrotask(() => this._onTargetCaret());
                return;
            }
            const field = this._field();
            if (event.target === field && event.key.length === 1) event.preventDefault();
        }

        _render() {
            const output = this._field();
            if ('value' in output) {
                output.value = this._text;
                this._restoreCaret(this._caretIndex);
            } else {
                output.textContent = this._text;
            }
            this._renderToolbar();
            this._renderKeys();
        }

        _actionsMode() {
            const value = (this.getAttribute('actions') || '').toLowerCase();
            if (value === 'hide' || value === '0' || value === 'false') return 'hide';
            if (value === 'show' || value === '1' || value === 'true') return 'show';
            return this._target ? 'hide' : 'show';
        }

        _syncLabelSwitch() {
            const show = this.getAttribute('label-switch') !== 'hide';
            let group = this._toolbar.querySelector(':scope > .group');
            if (!show) {
                if (group) group.remove();
                return;
            }
            const options = [['tulu', 'Tulu'], ['kannada', 'ಕನ್ನಡ'], ['iast', 'IAST']];
            if (!group) {
                group = document.createElement('div');
                group.className = 'group';
                group.innerHTML = `<span class="caption">Key labels:</span><div class="seg" role="group" aria-label="Key labels">${options.map(([value, text]) => `<button type="button" data-action="labels" data-value="${value}">${text}</button>`).join('')}</div>`;
                this._toolbar.prepend(group);
            }
            group.querySelectorAll('button[data-action="labels"]').forEach(button => {
                button.setAttribute('aria-pressed', String(button.dataset.value === this._labels));
            });
        }

        _syncTools() {
            if (this._toolbar.querySelector(':scope > .tools')) return;
            const tools = document.createElement('div');
            tools.className = 'tools';
            const clear = document.createElement('button');
            clear.type = 'button';
            clear.className = 'tool';
            clear.dataset.action = 'clear';
            clear.textContent = 'Clear';
            tools.appendChild(clear);
            this._toolbar.appendChild(tools);
        }

        _syncActions() {
            const mode = this._actionsMode();
            if (mode !== 'show') {
                if (this._actionsMounted !== 'hide') {
                    this._actionRow.replaceChildren();
                    this._panels.replaceChildren();
                    this._actionsApi = null;
                }
                this._actionsMounted = 'hide';
                return;
            }
            if (typeof Convert2TuluOutput === 'undefined') return;
            if (this._actionsMounted === 'show') return;
            this._actionsMounted = 'show';
            this._actionRow.replaceChildren();
            this._panels.replaceChildren();
            this._actionsApi = Convert2TuluOutput.mountActionBar(this._actionRow, {
                panels: this._panels,
                getText: () => this._text,
                getNode: () => this._target || this._output,
                debugText: () => (this._text ? TuluUnicodeLogic.codePoints(this._text) : 'Code points show up here.')
            });
        }

        _renderToolbar() {
            this._syncLabelSwitch();
            this._syncTools();
            this._syncActions();
            if (this._actionsApi) this._actionsApi.refreshDebug();
        }

        _label(kannada, tulu) {
            if (this._labels === 'kannada') return `<span>${escapeHtml(kannada)}</span>`;
            if (this._labels === 'iast') return `<span class="iast">${escapeHtml(TuluUnicodeLogic.toIast(kannada) || kannada)}</span>`;
            return `<span class="tulu">${escapeHtml(tulu)}</span>`;
        }

        _key(opts) {
            const classes = ['key', opts.fn ? 'fn' : 'char', opts.width || ''].filter(Boolean).join(' ');
            const pressed = opts.active === undefined ? '' : ` aria-pressed="${opts.active}"`;
            const inner = opts.label
                ? `<span class="fn">${escapeHtml(opts.label)}</span>`
                : this._label(opts.kannada || '', opts.tulu || opts.value || '');
            let ariaText = opts.ariaLabel || TuluUnicodeLogic.toIast(opts.kannada || '') || opts.kannada || opts.label || '';
            if (!opts.ariaLabel && opts.action === 'sign' && opts.value === TuluUnicodeLogic.VIRAMA) {
                ariaText = (ariaText ? ariaText + ' ' : '') + 'virama';
            }
            const aria = escapeHtml(ariaText);
            return `<button type="button" part="key" class="${classes}" data-action="${opts.action}" data-value="${escapeAttr(opts.value || '')}" aria-label="${aria}"${pressed}>${inner}</button>`;
        }

        _renderKeys() {
            const K = TuluUnicodeLogic;
            const sel = this._selection();
            const caret = sel.start;
            const row = keys => `<div class="row">${keys.join('')}</div>`;
            const add = item => this._key({ action: 'add', value: item.tulu, tulu: item.tulu, kannada: item.kannada });
            const consonant = kannada => {
                const key = K.letterKey(kannada);
                return this._key(key);
            };

            const vowelRow = K.vowelRow(this._text, caret).map(item => this._key(item));
            const splitter = this._key({ action: 'add', value: K.ZWNJ, label: 'split', ariaLabel: 'Splitter', fn: true, width: 'w15' });
            const backspace = this._key({ action: 'backspace', label: '⌫', ariaLabel: 'Backspace', fn: true, width: 'w15' });

            let rows = `<div class="vowels" part="vowel-row">${vowelRow.join('')}</div>`;
            if (this._page === 'letters') {
                K.CONSONANT_ROWS.forEach(line => {
                    rows += row(line.map(consonant));
                });
                rows += row(K.CONSONANTS_EXTRA.map(consonant));
                rows += row([
                    splitter,
                    ...K.CONSONANTS_LAST.map(consonant),
                    this._key({ action: 'add', value: K.ANUSVARA, tulu: '\u25CC' + K.ANUSVARA, kannada: 'ಂ' }),
                    this._key({ action: 'add', value: K.VISARGA, tulu: '\u25CC' + K.VISARGA, kannada: 'ಃ' }),
                    backspace
                ]);
            } else {
                const marks = K.PUNCTUATION.filter(item => item.tulu !== '.' && item.tulu !== ',');
                rows += row(K.DIGITS.map(digit => this._key({ action: 'add', value: digit, tulu: digit, kannada: digit })));
                rows += row(marks.map(add));
                rows += row([
                    splitter,
                    this._key({ action: 'add', value: K.ANUSVARA, tulu: '\u25CC' + K.ANUSVARA, kannada: 'ಂ' }),
                    this._key({ action: 'add', value: K.VISARGA, tulu: '\u25CC' + K.VISARGA, kannada: 'ಃ' }),
                    backspace
                ]);
            }
            const pageKey = this._page === 'letters'
                ? this._key({ action: 'page', label: '123', ariaLabel: 'Numbers and punctuation', fn: true, width: 'w15' })
                : this._key({ action: 'page', tulu: K.MAP['ಕ'] + K.MAP['ಖ'], kannada: 'ಕಖ', ariaLabel: 'Letters', fn: true, width: 'w15' });
            rows += row([
                pageKey,
                ...K.PHRASES.map(item => this._key({ action: 'add', value: item.tulu, tulu: item.tulu, kannada: item.kannada })),
                this._key({ action: 'add', value: ',', tulu: ',', kannada: ',' }),
                this._key({ action: 'add', value: ' ', label: 'space', ariaLabel: 'Space', width: 'w3' }),
                this._key({ action: 'add', value: '.', tulu: '.', kannada: '.' }),
                this._key({ action: 'add', value: '\n', label: '↵', ariaLabel: 'New line', fn: true, width: 'w15 enter' })
            ]);

            this._keyboard.className = `keyboard ${this._layout}`;
            this._keyboard.innerHTML = rows;
        }

        _showPreview(event) {
            const button = event.target.closest('.row .key.char');
            if (!button) return;
            this._hidePreview();
            const preview = document.createElement('div');
            preview.className = 'preview';
            preview.innerHTML = button.innerHTML;
            const width = button.offsetWidth * 1.4;
            const height = button.offsetHeight * 1.3;
            preview.style.width = `${width}px`;
            preview.style.height = `${height}px`;
            preview.style.left = `${button.offsetLeft - (width - button.offsetWidth) / 2}px`;
            preview.style.top = `${button.offsetTop - height - 4}px`;
            this._keyboard.appendChild(preview);
            this._preview = preview;
        }

        _hidePreview() {
            if (this._preview) this._preview.remove();
            this._preview = null;
        }
    }

    function escapeHtml(text) {
        return String(text).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
    }

    function escapeAttr(text) {
        return escapeHtml(text).replace(/\n/g, '&#10;');
    }

    customElements.define('tulu-unicode-keyboard', UnicodeKeyboardElement);
    }

    const actionsReady = typeof Convert2TuluOutput !== 'undefined'
        ? Promise.resolve()
        : loadScript(new URL('js/outputActions.js', base).href);
    const logicReady = (typeof TuluUnicodeKeyboard !== 'undefined' && typeof joinTuluConjuncts === 'function')
        ? Promise.resolve()
        : loadScript(new URL('js/unicode/mapping.js', base).href)
            .then(() => loadScript(new URL('js/unicode/converter.js', base).href))
            .then(() => loadScript(new URL('js/unicode/keyboardLogic.js', base).href));
    Promise.all([actionsReady, logicReady]).then(defineElement).catch(err => console.error(err));
})();
