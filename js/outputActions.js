/*
 * Copy Text, Download Image, and Copy as Image for the converter pages
 * and both keyboard embeds. Download matches the full site: dom-to-image
 * at 1.5×, then the convert2tulu.com watermark, saved as tulu-text.png.
 */
(function (root) {
    var scriptEl = document.currentScript;
    var scriptBase = new URL('.', (scriptEl && scriptEl.src) || location.href);
    var DOM_TO_IMAGE = 'https://cdnjs.cloudflare.com/ajax/libs/dom-to-image/2.6.0/dom-to-image.min.js';
    var domToImagePromise = null;
    var watermarkPromise = null;
    var captureFonts = Object.create(null);

    function loadScript(src) {
        return new Promise(function (resolve, reject) {
            var existing = document.querySelector('script[src="' + src + '"]');
            if (existing && existing.getAttribute('data-c2t-loaded') === '1') {
                resolve();
                return;
            }
            if (existing) {
                existing.addEventListener('load', function () { resolve(); }, { once: true });
                existing.addEventListener('error', function () { reject(new Error('Could not load ' + src)); }, { once: true });
                return;
            }
            var el = document.createElement('script');
            el.src = src;
            el.async = false;
            el.onload = function () {
                el.setAttribute('data-c2t-loaded', '1');
                resolve();
            };
            el.onerror = function () { reject(new Error('Could not load ' + src)); };
            document.head.appendChild(el);
        });
    }

    function ensureDomToImage() {
        if (root.domtoimage && typeof root.domtoimage.toPng === 'function') return Promise.resolve(root.domtoimage);
        if (!domToImagePromise) {
            domToImagePromise = loadScript(DOM_TO_IMAGE).then(function () {
                if (!root.domtoimage) throw new Error('dom-to-image missing');
                return root.domtoimage;
            }).catch(function (err) {
                domToImagePromise = null;
                throw err;
            });
        }
        return domToImagePromise;
    }

    function ensureWatermark() {
        if (typeof root.stampConvert2TuluWatermark === 'function') return Promise.resolve();
        if (!watermarkPromise) {
            watermarkPromise = loadScript(new URL('watermark.js', scriptBase).href).catch(function (err) {
                watermarkPromise = null;
                console.error('Watermark script failed:', err);
            });
        }
        return watermarkPromise || Promise.resolve();
    }

    function whenFontsReady() {
        if (root.document.fonts && root.document.fonts.ready) {
            return root.document.fonts.ready.then(function () {}, function () {});
        }
        return Promise.resolve();
    }

    function safeFontUrl(url) {
        try {
            var parsed = new URL(url, root.location.href);
            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
            return parsed.href;
        } catch (err) {
            return '';
        }
    }

    function registerCaptureFont(family, url) {
        var href = safeFontUrl(url);
        var name = String(family || '').replace(/['"\\<>]/g, '').trim();
        if (!name || !href) return;
        captureFonts[name] = href;
        var style = document.head.querySelector('style[data-c2t-capture-fonts]');
        if (!style) {
            style = document.createElement('style');
            style.setAttribute('data-c2t-capture-fonts', '');
            document.head.appendChild(style);
        }
        style.textContent = Object.keys(captureFonts).map(function (familyName) {
            var fontUrl = captureFonts[familyName];
            var format = /\.woff2(\?|#|$)/i.test(fontUrl) ? 'woff2'
                : /\.otf(\?|#|$)/i.test(fontUrl) ? 'opentype' : 'truetype';
            return "@font-face{font-family:'" + familyName + "';src:url('" + fontUrl.replace(/'/g, '%27') + "') format('" + format + "');font-display:swap;}";
        }).join('');
    }

    function legacyCopy(value) {
        var area = document.createElement('textarea');
        area.value = value;
        area.setAttribute('aria-hidden', 'true');
        area.style.cssText = 'position:fixed;top:0;left:0;width:2em;height:2em;padding:0;border:0;outline:none;box-shadow:none;background:transparent;font-size:16px;';
        document.body.appendChild(area);
        area.focus();
        area.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
        area.remove();
        return ok;
    }

    function copyPlainText(text) {
        var value = text == null ? '' : String(text);
        // execCommand runs inside the click, which is what a cross-origin iframe
        // can do without allow="clipboard-write". The clipboard API is the other path.
        var legacyOk = legacyCopy(value);
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            return navigator.clipboard.writeText(value).then(function () {}, function () {
                if (!legacyOk) throw new Error('copy failed');
            });
        }
        return legacyOk ? Promise.resolve() : Promise.reject(new Error('copy failed'));
    }

    function inShadow(node) {
        var rootNode = node.getRootNode && node.getRootNode();
        return typeof ShadowRoot !== 'undefined' && rootNode instanceof ShadowRoot;
    }

    function makeStandIn(node) {
        var cs = getComputedStyle(node);
        var box = document.createElement('div');
        box.setAttribute('aria-hidden', 'true');
        box.textContent = ('value' in node ? node.value : node.textContent) || '';
        box.style.position = 'fixed';
        box.style.left = '0';
        box.style.top = '0';
        box.style.transform = 'translateX(-10000px)';
        box.style.pointerEvents = 'none';
        box.style.boxSizing = 'border-box';
        box.style.width = node.offsetWidth + 'px';
        box.style.minHeight = Math.max(node.scrollHeight, node.offsetHeight) + 'px';
        box.style.padding = cs.padding;
        box.style.fontFamily = cs.fontFamily;
        box.style.fontSize = cs.fontSize;
        box.style.fontWeight = cs.fontWeight;
        box.style.fontStyle = cs.fontStyle;
        box.style.lineHeight = cs.lineHeight;
        box.style.letterSpacing = cs.letterSpacing;
        box.style.color = cs.color;
        box.style.backgroundColor = cs.backgroundColor;
        box.style.backgroundImage = cs.backgroundImage;
        box.style.backgroundSize = cs.backgroundSize;
        box.style.backgroundPosition = cs.backgroundPosition;
        box.style.backgroundRepeat = cs.backgroundRepeat;
        box.style.textShadow = cs.textShadow;
        box.style.whiteSpace = 'pre-wrap';
        box.style.wordBreak = 'break-word';
        box.style.borderStyle = cs.borderStyle;
        box.style.borderWidth = cs.borderWidth;
        box.style.borderColor = cs.borderColor;
        box.style.borderRadius = cs.borderRadius;
        document.body.appendChild(box);
        return { node: box, cleanup: function () { box.remove(); } };
    }

    function captureTarget(node) {
        if (!inShadow(node)) return { node: node, cleanup: function () {} };
        return makeStandIn(node);
    }

    function withLayout(node, overflow, run) {
        var originalHeight = node.style.height;
        var originalOverflow = node.style.overflow;
        var originalResize = node.style.resize;
        var height = node.scrollHeight;
        node.style.height = height + 'px';
        node.style.overflow = overflow;
        node.style.resize = 'none';
        var scale = 1.5;
        var params = {
            height: height * scale,
            width: node.offsetWidth * scale,
            quality: 1,
            style: {
                transform: 'scale(' + scale + ')',
                transformOrigin: 'top left',
                width: node.offsetWidth + 'px',
                height: height + 'px'
            }
        };
        var background = getComputedStyle(node).backgroundColor;
        if (background && background !== 'transparent' && !/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0\s*\)/.test(background)) {
            params.bgcolor = background;
        }
        function restore() {
            node.style.height = originalHeight;
            node.style.overflow = originalOverflow;
            node.style.resize = originalResize;
        }
        return Promise.resolve().then(function () {
            return run(params);
        }).then(function (value) {
            restore();
            return value;
        }, function (err) {
            restore();
            throw err;
        });
    }

    function stamp(dataUrl) {
        if (typeof root.stampConvert2TuluWatermark !== 'function') return Promise.resolve(dataUrl);
        return root.stampConvert2TuluWatermark(dataUrl, 'image/png').catch(function (error) {
            console.error('Watermark failed:', error);
            return dataUrl;
        });
    }

    function downloadDataUrl(dataUrl, filename) {
        var link = document.createElement('a');
        link.href = dataUrl;
        link.download = filename || 'tulu-text.png';
        document.body.appendChild(link);
        link.click();
        link.remove();
    }

    function renderPng(node, overflow) {
        if (!node) return Promise.reject(new Error('No output to capture'));
        var target = captureTarget(node);
        return whenFontsReady().then(ensureDomToImage).then(function (domtoimage) {
            return withLayout(target.node, overflow, function (params) {
                return domtoimage.toPng(target.node, params);
            });
        }).then(function (dataUrl) {
            target.cleanup();
            return dataUrl;
        }, function (err) {
            target.cleanup();
            throw err;
        });
    }

    function downloadOutputImage(node, filename) {
        return ensureWatermark().then(function () {
            return renderPng(node, 'hidden');
        }).then(stamp).then(function (dataUrl) {
            downloadDataUrl(dataUrl, filename || 'tulu-text.png');
            return dataUrl;
        });
    }

    function writeImage(blob) {
        try {
            if (!(navigator.clipboard && navigator.clipboard.write && typeof ClipboardItem !== 'undefined')) {
                return Promise.resolve(false);
            }
            var png = blob && blob.type === 'image/png' ? blob : new Blob([blob], { type: 'image/png' });
            return navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]).then(function () {
                return true;
            }, function () {
                return false;
            });
        } catch (err) {
            return Promise.resolve(false);
        }
    }

    function copyOutputImage(node) {
        if (!node) return Promise.reject(new Error('No output to capture'));
        var target = captureTarget(node);
        return whenFontsReady().then(ensureDomToImage).then(function (domtoimage) {
            return withLayout(target.node, 'visible', function (params) {
                return domtoimage.toBlob(target.node, params);
            });
        }).then(function (blob) {
            target.cleanup();
            return writeImage(blob);
        }, function (err) {
            target.cleanup();
            throw err;
        }).then(function (copied) {
            if (copied) return { ok: true, downloaded: false };
            return downloadOutputImage(node).then(function () {
                return { ok: false, downloaded: true };
            }, function () {
                return { ok: false, downloaded: false };
            });
        });
    }

    var ACTION_CSS = [
        '.c2t-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center;width:100%;}',
        '.c2t-actions button{appearance:none;background:#4CAF50;color:#fff;border:0;border-radius:6px;padding:12px 24px;font:inherit;font-size:16px;line-height:1.2;cursor:pointer;display:inline-flex;align-items:center;gap:8px;touch-action:manipulation;-webkit-tap-highlight-color:transparent;}',
        '.c2t-actions button:hover{background:#45a049;transform:translateY(-2px);box-shadow:0 4px 12px rgba(0,0,0,.2);}',
        '.c2t-caret{display:inline-block;font-size:12px;line-height:1;transition:transform .3s;}',
        '.c2t-actions button[aria-expanded="false"] .c2t-caret{transform:rotate(-90deg);}',
        '.c2t-panel{display:none;margin:0 0 8px;padding:10px;border:1px solid var(--tk-key-border,#ccc);border-radius:var(--tk-radius,8px);background:var(--tk-key-bg,#fff);color:var(--tk-key-color,#3C4043);}',
        '.c2t-panel.open{display:block;}',
        '.c2t-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px 12px;}',
        '.c2t-grid label{display:flex;flex-direction:column;gap:4px;font-size:12px;min-width:0;}',
        '.c2t-grid input,.c2t-grid select{font:inherit;font-size:13px;max-width:100%;color:inherit;background:var(--tk-output-bg,#fff);border:1px solid var(--tk-key-border,#ccc);border-radius:6px;padding:6px;}',
        '.c2t-grid input[type="color"]{height:36px;padding:2px;}',
        '.c2t-grid input[type="range"]{padding:0;}',
        '.c2t-file{display:flex;gap:6px;align-items:center;}',
        '.c2t-file input{flex:1;min-width:0;}',
        '.c2t-remove{background:var(--tk-fn-key-bg,#eee);color:var(--tk-key-color,#333);border:1px solid var(--tk-key-border,#ccc);border-radius:6px;min-width:32px;min-height:32px;cursor:pointer;}',
        '.c2t-debug{margin:0;font:12px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre-wrap;word-break:break-word;max-height:88px;overflow:auto;}',
        '.c2t-toast{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:#333;color:#fff;padding:10px 14px;border-radius:8px;font-size:14px;z-index:2147483646;opacity:0;pointer-events:none;transition:opacity .2s ease;max-width:min(90vw,320px);text-align:center;}',
        '.c2t-toast.show{opacity:1;}'
    ].join('');

    function ensureActionStyles(container) {
        var rootNode = container.getRootNode ? container.getRootNode() : document;
        var parent = rootNode instanceof ShadowRoot ? rootNode : document.head;
        if (parent.querySelector && parent.querySelector('style[data-c2t-actions]')) return;
        var style = document.createElement('style');
        style.setAttribute('data-c2t-actions', '');
        style.textContent = ACTION_CSS;
        parent.appendChild(style);
    }

    function toast(container, message) {
        var rootNode = container.getRootNode ? container.getRootNode() : document.body;
        var host = rootNode instanceof ShadowRoot ? rootNode : document.body;
        var el = host.querySelector('.c2t-toast');
        if (!el) {
            el = document.createElement('div');
            el.className = 'c2t-toast';
            el.setAttribute('role', 'status');
            host.appendChild(el);
        }
        el.textContent = message;
        el.classList.add('show');
        clearTimeout(el._c2tTimer);
        el._c2tTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
    }

    function rgbToHex(color) {
        var match = String(color || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
        if (!match) return '#333333';
        function hex(n) { return ('0' + Number(n).toString(16)).slice(-2); }
        return '#' + hex(match[1]) + hex(match[2]) + hex(match[3]);
    }

    function mountActionBar(container, options) {
        options = options || {};
        ensureActionStyles(container);
        var panels = options.panels;
        if (!panels) {
            panels = document.createElement('div');
            panels.className = 'c2t-panels';
            container.insertAdjacentElement('afterend', panels);
        }

        var actions = document.createElement('div');
        actions.className = 'c2t-actions';
        actions.setAttribute('role', 'group');
        actions.setAttribute('aria-label', 'Text actions');
        actions.innerHTML = [
            '<button type="button" data-c2t="copy" title="Copy Text">📋 Copy Text</button>',
            '<button type="button" data-c2t="download" title="Download Image">⬇️ Download Image</button>',
            '<button type="button" data-c2t="copy-image" title="Copy as Image">🖼️ Copy as Image</button>',
            '<button type="button" data-c2t="debug" title="Toggle Debug">🐞 Debug</button>',
            '<button type="button" data-c2t="styling" title="Apply Styling" aria-expanded="false">🎨 Styling <span class="c2t-caret" aria-hidden="true">▼</span></button>'
        ].join('');
        container.appendChild(actions);

        var stylePanel = document.createElement('div');
        stylePanel.className = 'c2t-panel';
        var grid = document.createElement('div');
        grid.className = 'c2t-grid';
        stylePanel.appendChild(grid);
        panels.appendChild(stylePanel);

        var debugPanel = document.createElement('pre');
        debugPanel.className = 'c2t-panel c2t-debug';
        panels.appendChild(debugPanel);

        var node = options.getNode ? options.getNode() : null;
        var computed = node ? getComputedStyle(node) : null;
        var size = computed ? Math.round(parseFloat(computed.fontSize)) : 20;
        if (!size || size < 12) size = 20;
        if (size > 72) size = 72;

        if (options.fonts && options.fonts.length) {
            var fontLabel = document.createElement('label');
            fontLabel.textContent = 'Font';
            var select = document.createElement('select');
            options.fonts.forEach(function (font) {
                var option = document.createElement('option');
                option.value = font.value;
                option.textContent = font.label;
                select.appendChild(option);
            });
            if (typeof options.getFont === 'function') select.value = options.getFont();
            select.addEventListener('change', function () {
                if (typeof options.setFont === 'function') options.setFont(select.value);
                log('Font changed to: ' + select.value);
            });
            fontLabel.appendChild(select);
            grid.appendChild(fontLabel);
        }

        function addColor(labelText, apply) {
            var label = document.createElement('label');
            label.textContent = labelText;
            var input = document.createElement('input');
            input.type = 'color';
            input.value = computed ? rgbToHex(computed.color) : '#333333';
            input.addEventListener('input', function () { apply(input.value); });
            label.appendChild(input);
            grid.appendChild(label);
            return input;
        }

        var sizeLabel = document.createElement('label');
        var sizeCaption = document.createElement('span');
        sizeCaption.appendChild(document.createTextNode('Size: '));
        var sizeValue = document.createElement('span');
        sizeValue.textContent = String(size);
        sizeCaption.appendChild(sizeValue);
        sizeCaption.appendChild(document.createTextNode('px'));
        sizeLabel.appendChild(sizeCaption);
        var range = document.createElement('input');
        range.type = 'range';
        range.min = '12';
        range.max = '72';
        range.value = String(size);
        range.addEventListener('input', function () {
            sizeValue.textContent = range.value;
            var current = options.getNode && options.getNode();
            if (current) current.style.fontSize = range.value + 'px';
        });
        sizeLabel.appendChild(range);
        grid.appendChild(sizeLabel);

        addColor('Text Color', function (color) {
            var current = options.getNode && options.getNode();
            if (current) current.style.color = color;
        });
        var shadowInput = addColor('Text Shadow', function (color) {
            var current = options.getNode && options.getNode();
            if (current) current.style.textShadow = '3px 3px 3px ' + color;
        });
        if (computed && computed.textShadow && computed.textShadow !== 'none') {
            shadowInput.value = rgbToHex(computed.textShadow);
        }
        var bgInput = addColor('Background', function (color) {
            var current = options.getNode && options.getNode();
            if (current) current.style.backgroundColor = color;
        });
        if (computed) bgInput.value = rgbToHex(computed.backgroundColor);

        var fileLabel = document.createElement('label');
        fileLabel.textContent = 'BG Image';
        var fileRow = document.createElement('div');
        fileRow.className = 'c2t-file';
        var file = document.createElement('input');
        file.type = 'file';
        file.accept = 'image/*';
        var remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'c2t-remove';
        remove.textContent = '×';
        remove.title = 'Remove background image';
        remove.hidden = true;
        file.addEventListener('change', function () {
            var picked = file.files && file.files[0];
            if (!picked) return;
            var reader = new FileReader();
            reader.onload = function () {
                var current = options.getNode && options.getNode();
                if (!current) return;
                current.style.backgroundImage = 'url(' + reader.result + ')';
                current.style.backgroundSize = 'cover';
                current.style.backgroundPosition = 'center';
                remove.hidden = false;
            };
            reader.readAsDataURL(picked);
        });
        remove.addEventListener('click', function () {
            var current = options.getNode && options.getNode();
            if (current) current.style.backgroundImage = 'none';
            file.value = '';
            remove.hidden = true;
        });
        fileRow.appendChild(file);
        fileRow.appendChild(remove);
        fileLabel.appendChild(fileRow);
        grid.appendChild(fileLabel);

        var lines = [];
        function log(message) {
            var time = new Date().toLocaleTimeString();
            lines.unshift('[' + time + '] ' + message);
            if (lines.length > 8) lines.length = 8;
            refreshDebug();
        }

        function refreshDebug() {
            if (!debugPanel.classList.contains('open')) return;
            var status = typeof options.debugText === 'function' ? options.debugText() : '';
            debugPanel.textContent = [status].concat(lines).filter(Boolean).join('\n');
        }

        function outputNode() {
            return options.getNode ? options.getNode() : null;
        }

        actions.addEventListener('click', function (event) {
            var button = event.target.closest('button[data-c2t]');
            if (!button || !actions.contains(button)) return;
            event.stopPropagation();
            var action = button.getAttribute('data-c2t');
            if (action === 'copy') {
                copyPlainText(options.getText ? options.getText() : '').then(function () {
                    toast(container, 'Text copied to clipboard!');
                    log('Text copied');
                }, function () {
                    toast(container, 'Could not copy. Select the text and copy it manually.');
                    log('Text copy failed');
                });
            } else if (action === 'download') {
                downloadOutputImage(outputNode()).then(function () {
                    toast(container, 'Image downloaded');
                    log('Image downloaded');
                }, function (err) {
                    console.error('Download failed:', err);
                    toast(container, 'Failed to download image');
                    log('Download failed');
                });
            } else if (action === 'copy-image') {
                copyOutputImage(outputNode()).then(function (result) {
                    if (result.ok) {
                        toast(container, 'Image copied to clipboard!');
                        log('Image copied');
                    } else if (result.downloaded) {
                        toast(container, 'Clipboard blocked. The image was downloaded instead.');
                        log('Clipboard blocked; image downloaded');
                    } else {
                        toast(container, 'Failed to copy image. Try Download.');
                        log('Image copy failed');
                    }
                }, function (err) {
                    console.error('Copy failed:', err);
                    toast(container, 'Failed to copy image. Try Download.');
                    log('Image copy failed');
                });
            } else if (action === 'debug') {
                var openDebug = !debugPanel.classList.contains('open');
                debugPanel.classList.toggle('open', openDebug);
                button.setAttribute('aria-pressed', openDebug ? 'true' : 'false');
                refreshDebug();
            } else if (action === 'styling') {
                var openStyle = !stylePanel.classList.contains('open');
                stylePanel.classList.toggle('open', openStyle);
                button.setAttribute('aria-pressed', openStyle ? 'true' : 'false');
                button.setAttribute('aria-expanded', openStyle ? 'true' : 'false');
            }
        });

        return { refreshDebug: refreshDebug, log: log };
    }

    root.Convert2TuluOutput = {
        copyPlainText: copyPlainText,
        downloadOutputImage: downloadOutputImage,
        copyOutputImage: copyOutputImage,
        registerCaptureFont: registerCaptureFont,
        mountActionBar: mountActionBar
    };
})(window);
