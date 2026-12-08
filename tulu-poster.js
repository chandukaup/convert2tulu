/*
    <tulu-poster> - an embeddable Fabric.js Poster Maker with integrated Tulu Keyboard.

    Usage (Native Light-DOM Embed):
        <script src="https://convert2tulu.com/tulu-poster.js"></script>
        <tulu-poster theme="light" preset="square" font-url="/fonts/baravu_1.ttf"></tulu-poster>

    Attributes:
        theme         auto | dark | light             Color theme (default: auto)
        preset        square | portrait | story | banner   Canvas preset (default: square)
        font          baravu | baravu-mandara | mallige    Default Tulu font (default: baravu)
        font-url      URL of a Baravu font file hosted on your site
        font-urls     JSON map of font keys to host-served Baravu font URLs
        drawer-mode   fixed | contained               Slide-up keyboard drawer positioning (default: fixed)
        google-fonts  auto | off                      Auto-load curated Google Fonts for Normal Text (default: auto)

    Methods:  el.exportImage(format, triggerDownload), el.reset(), el.setPreset(key)
    Events:   "ready", "export" with detail { dataUrl, blob, format }
 */
(() => {
    if (customElements.get('tulu-poster')) return;

    const SCRIPT_URL = new URL(document.currentScript.src);
    const SCRIPT_BASE = new URL('.', SCRIPT_URL);
    const FABRIC_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/fabric.js/5.3.1/fabric.min.js';
    const GOOGLE_FONTS_URL = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Montserrat:wght@500;700;800&family=Noto+Sans+Kannada:wght@400;700&family=Oswald:wght@500;700&family=Pacifico&family=Playfair+Display:ital,wght@0,600;0,700;1,600&display=swap';

    function loadScript(src) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.charset = 'utf-8';
            script.onload = resolve;
            script.onerror = () => reject(new Error(`tulu-poster: could not load ${src}`));
            document.head.appendChild(script);
        });
    }

    function ensureStylesheet(href, matchSubstring) {
        const existing = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
            .some(link => link.href && link.href.includes(matchSubstring));
        if (existing) return;
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        document.head.appendChild(link);
    }

    const DEPENDENCIES = [
        { src: () => FABRIC_CDN, loaded: () => typeof window.fabric !== 'undefined' },
        { src: () => new URL('js/baravu/mapping.js' + SCRIPT_URL.search, SCRIPT_BASE).href, loaded: () => typeof KB_CONSONANTS_MAPPING !== 'undefined' },
        { src: () => new URL('js/baravu/converter.js' + SCRIPT_URL.search, SCRIPT_BASE).href, loaded: () => typeof window.convertKannadaToASCII === 'function' },
        { src: () => new URL('js/unicode/mapping.js' + SCRIPT_URL.search, SCRIPT_BASE).href, loaded: () => typeof KANNADA_TO_TULU_UNICODE !== 'undefined' },
        { src: () => new URL('js/unicode/converter.js' + SCRIPT_URL.search, SCRIPT_BASE).href, loaded: () => typeof window.convertKannadaToTuluUnicode === 'function' },
        { src: () => new URL('tulu-keyboard.js' + SCRIPT_URL.search, SCRIPT_BASE).href, loaded: () => Boolean(customElements.get('tulu-keyboard')) },
        { src: () => new URL('js/poster/curve.js' + SCRIPT_URL.search, SCRIPT_BASE).href, loaded: () => Boolean(window.TuluPosterCurve) },
        { src: () => new URL('js/poster/history.js' + SCRIPT_URL.search, SCRIPT_BASE).href, loaded: () => Boolean(window.TuluPosterHistory) },
        { src: () => new URL('js/poster/tuluText.js' + SCRIPT_URL.search, SCRIPT_BASE).href, loaded: () => Boolean(window.TuluPosterTuluText) },
        { src: () => new URL('js/poster/shareState.js' + SCRIPT_URL.search, SCRIPT_BASE).href, loaded: () => Boolean(window.TuluPosterShare) },
        { src: () => new URL('js/poster/greeting.js' + SCRIPT_URL.search, SCRIPT_BASE).href, loaded: () => Boolean(window.TuluPosterGreeting) },
        { src: () => new URL('js/watermark.js' + SCRIPT_URL.search, SCRIPT_BASE).href, loaded: () => typeof window.stampConvert2TuluWatermark === 'function' },
        { src: () => new URL('js/poster/studio.js' + SCRIPT_URL.search, SCRIPT_BASE).href, loaded: () => Boolean(window.TuluPosterStudio) }
    ];

    let depsPromise = null;
    function loadDependencies(includeGoogleFonts) {
        ensureStylesheet(new URL('css/poster.css' + SCRIPT_URL.search, SCRIPT_BASE).href, 'poster.css');
        if (includeGoogleFonts) {
            ensureStylesheet(GOOGLE_FONTS_URL, 'fonts.googleapis.com/css2?family=Inter');
        }
        if (!depsPromise) {
            depsPromise = DEPENDENCIES.reduce(
                (chain, dep) => chain.then(() => dep.loaded() ? null : loadScript(dep.src())),
                Promise.resolve()
            );
        }
        return depsPromise;
    }

    class TuluPoster extends HTMLElement {
        static get observedAttributes() {
            return ['theme', 'preset', 'font', 'font-url', 'font-urls'];
        }

        constructor() {
            super();
            this._studio = null;
            this._mounted = false;
            this._resolveReady = null;
            this.ready = new Promise(resolve => {
                this._resolveReady = resolve;
            });
        }

        connectedCallback() {
            this._applyThemeAttr();
            if (this._mounted) return;
            this._mounted = true;

            const includeGoogleFonts = this.getAttribute('google-fonts') !== 'off';
            loadDependencies(includeGoogleFonts)
                .then(() => {
                    if (!this.isConnected) return;
                    const customFontMap = this._buildCustomFontMap();
                    const regPromises = Object.values(customFontMap || {}).map(entry =>
                        window.TuluPosterTuluText.registerFontFace(entry.family, entry.url)
                    );
                    return Promise.all(regPromises).then(() => {
                        const unicodeFontUrl = new URL('assets/fonts/MalligeUnicode-v2.woff2', SCRIPT_BASE).href;
                        if (window.TuluPosterTuluText && typeof window.TuluPosterTuluText.configureUnicodeFont === 'function') {
                            window.TuluPosterTuluText.configureUnicodeFont(unicodeFontUrl);
                        }
                        this._studio = window.TuluPosterStudio.mount(this, {
                            hostEl: this,
                            preset: this.getAttribute('preset') || 'square',
                            font: this.getAttribute('font') || 'baravu',
                            customFontMap,
                            shareUrl: this.getAttribute('share-url') === 'page' ? 'page' : null
                        });
                        const pending = this._studio && this._studio.whenReady ? this._studio.whenReady : Promise.resolve();
                        return pending.then(() => {
                            if (this._resolveReady) this._resolveReady(this._studio);
                            this.dispatchEvent(new CustomEvent('ready', { bubbles: true, composed: true }));
                        });
                    });
                })
                .catch(err => {
                    console.error(err);
                    this.innerHTML = `<div style="padding:16px;color:#e55353;font-family:sans-serif;">Could not load Tulu Poster Maker: ${err.message}</div>`;
                });
        }

        disconnectedCallback() {
            if (this._studio) {
                this._studio.destroy();
                this._studio = null;
                this._mounted = false;
            }
        }

        attributeChangedCallback(name, _oldVal, newVal) {
            if (name === 'theme') {
                this._applyThemeAttr();
            } else if (name === 'preset' && this._studio && newVal) {
                this._studio.setPreset(newVal);
            }
        }

        _applyThemeAttr() {
            const theme = this.getAttribute('theme');
            if (theme === 'light' || theme === 'dark') {
                this.setAttribute('data-resolved-theme', theme);
            } else {
                this.removeAttribute('data-resolved-theme');
            }
        }

        _buildCustomFontMap() {
            const map = {};
            const defaultFont = this.getAttribute('font') || 'baravu';
            const singleUrl = this.getAttribute('font-url');
            if (singleUrl) {
                map[defaultFont] = {
                    family: `tulu-keyboard-${defaultFont}`,
                    url: singleUrl
                };
            }
            const rawUrls = this.getAttribute('font-urls');
            if (rawUrls) {
                try {
                    const parsed = JSON.parse(rawUrls);
                    Object.entries(parsed).forEach(([key, url]) => {
                        if (typeof url === 'string' && url.trim()) {
                            map[key] = {
                                family: `tulu-keyboard-${key}`,
                                url: url.trim()
                            };
                        }
                    });
                } catch {
                    console.warn('tulu-poster: invalid JSON in font-urls attribute');
                }
            }
            return Object.keys(map).length ? map : null;
        }

        exportImage(format = 'png', triggerDownload = false) {
            return this._studio ? this._studio.exportImage(format, triggerDownload) : null;
        }

        reset() {
            if (this._studio) this._studio.reset();
        }

        setPreset(key) {
            if (this._studio) this._studio.setPreset(key);
        }
    }

    customElements.define('tulu-poster', TuluPoster);
})();
