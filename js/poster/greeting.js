/*
    Paints the New Year greeting onto the Fabric poster canvas.
    Decorative marks are drawn here (stars, firework bursts, frame).
    They are not photos and they are not part of the share URL:
    the same template id always redraws them.
    Exposes window.TuluPosterGreeting.
*/
(function (root) {
    let painting = false;

    function isPainting() {
        return painting;
    }

    function hasKannada(text) {
        if (root.TuluPosterShare && typeof root.TuluPosterShare.hasKannada === 'function') {
            return root.TuluPosterShare.hasKannada(text);
        }
        return /[\u0C80-\u0CFF]/.test(String(text || ''));
    }

    function fontKeyFor(script) {
        return script === 'unicode' ? 'mallige-unicode' : 'baravu';
    }

    function yFractions(width, height) {
        const ratio = height / Math.max(1, width);
        if (ratio > 1.55) return { year: 0.30, greeting: 0.44, name: 0.58, message: 0.66 };
        if (ratio < 0.8) return { year: 0.26, greeting: 0.48, name: 0.70, message: 0.84 };
        if (ratio > 1.15) return { year: 0.22, greeting: 0.42, name: 0.62, message: 0.72 };
        return { year: 0.20, greeting: 0.43, name: 0.64, message: 0.75 };
    }

    function mulberry32(seed) {
        let a = seed >>> 0;
        return function () {
            a |= 0;
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function markDecor(obj) {
        obj.posterDecor = true;
        obj.selectable = false;
        obj.evented = false;
        obj.hoverCursor = 'default';
        return obj;
    }

    function buildDecor(fabricRef, width, height) {
        const objects = [];
        const rand = mulberry32(2027);
        const glow = new fabricRef.Circle({
            left: width / 2,
            top: height * 0.95,
            originX: 'center',
            originY: 'center',
            radius: Math.max(width, height) * 0.42,
            fill: 'rgba(190, 120, 48, 0.13)'
        });
        objects.push(markDecor(glow));

        const wash = new fabricRef.Circle({
            left: width / 2,
            top: height * 0.42,
            originX: 'center',
            originY: 'center',
            radius: width * 0.46,
            fill: 'rgba(246, 215, 138, 0.05)'
        });
        objects.push(markDecor(wash));

        const count = Math.round(Math.min(120, Math.max(48, (width * height) / 18000)));
        for (let i = 0; i < count; i++) {
            const x = rand() * width;
            const y = rand() * height;
            const bright = rand() < 0.12;
            const star = new fabricRef.Circle({
                left: x,
                top: y,
                originX: 'center',
                originY: 'center',
                radius: bright ? 1.7 + rand() * 1.5 : 0.45 + rand() * 1.05,
                fill: rand() < 0.18 ? '#f6d78a' : '#f7f4ea',
                opacity: 0.28 + rand() * 0.62
            });
            objects.push(markDecor(star));
        }

        burst(fabricRef, objects, width * 0.16, height * 0.15, Math.min(width, height) * 0.15, ['#f6d78a', '#fff4d2', '#ffb086'], 11);
        burst(fabricRef, objects, width * 0.84, height * 0.18, Math.min(width, height) * 0.17, ['#f3c96a', '#fff8e4', '#ffffff'], 29);
        burst(fabricRef, objects, width * 0.74, height * 0.80, Math.min(width, height) * 0.09, ['#e7c8ff', '#f6d78a'], 47);
        if (height / width > 1.4) {
            burst(fabricRef, objects, width * 0.20, height * 0.74, Math.min(width, height) * 0.11, ['#f6d78a', '#ffd0a8'], 71);
        }

        const inset = Math.round(Math.min(width, height) * 0.045);
        objects.push(markDecor(new fabricRef.Rect({
            left: inset,
            top: inset,
            width: width - inset * 2,
            height: height - inset * 2,
            fill: 'transparent',
            stroke: 'rgba(246, 215, 138, 0.55)',
            strokeWidth: 2,
            rx: 28,
            ry: 28
        })));
        const inner = inset + 10;
        objects.push(markDecor(new fabricRef.Rect({
            left: inner,
            top: inner,
            width: width - inner * 2,
            height: height - inner * 2,
            fill: 'transparent',
            stroke: 'rgba(246, 215, 138, 0.28)',
            strokeWidth: 1,
            rx: 22,
            ry: 22
        })));

        const rule = markDecor(new fabricRef.Rect({
            left: width / 2,
            top: height * 0.56,
            originX: 'center',
            originY: 'center',
            width: Math.min(160, width * 0.16),
            height: 2,
            fill: '#f6d78a',
            opacity: 0.85,
            rx: 1,
            ry: 1
        }));
        rule.posterRule = true;
        objects.push(rule);
        return objects;
    }

    function burst(fabricRef, objects, cx, cy, radius, colors, seed) {
        const rand = mulberry32(seed);
        const spokes = 16;
        for (let i = 0; i < spokes; i++) {
            const angle = (Math.PI * 2 * i) / spokes + (rand() - 0.5) * 0.12;
            const inner = radius * (0.08 + rand() * 0.12);
            const outer = radius * (0.68 + rand() * 0.32);
            const x1 = cx + Math.cos(angle) * inner;
            const y1 = cy + Math.sin(angle) * inner;
            const x2 = cx + Math.cos(angle) * outer;
            const y2 = cy + Math.sin(angle) * outer;
            const color = colors[i % colors.length];
            objects.push(markDecor(new fabricRef.Line([x1, y1, x2, y2], {
                stroke: color,
                strokeWidth: 2,
                strokeLineCap: 'round',
                opacity: 0.8
            })));
            objects.push(markDecor(new fabricRef.Circle({
                left: x2,
                top: y2,
                originX: 'center',
                originY: 'center',
                radius: 2 + rand() * 2.2,
                fill: color,
                opacity: 0.92
            })));
        }
        objects.push(markDecor(new fabricRef.Circle({
            left: cx,
            top: cy,
            originX: 'center',
            originY: 'center',
            radius: Math.max(3, radius * 0.045),
            fill: colors[0]
        })));
        objects.push(markDecor(new fabricRef.Circle({
            left: cx,
            top: cy,
            originX: 'center',
            originY: 'center',
            radius: radius * 0.22,
            fill: 'transparent',
            stroke: colors[0],
            strokeWidth: 1.25,
            opacity: 0.55
        })));
    }

    function lockSlot(obj, slot) {
        const labels = {
            greeting: 'Greeting',
            name: 'Name',
            from: 'From',
            message: 'Message',
            year: 'Year'
        };
        obj.posterSlot = slot;
        obj.layerName = labels[slot] || 'Greeting';
        obj.set({
            lockMovementX: true,
            lockMovementY: true,
            lockScalingX: true,
            lockScalingY: true,
            lockRotation: true,
            hasControls: false,
            hoverCursor: 'pointer',
            objectCaching: false,
            editable: obj.tuluObject ? false : obj.editable !== false
        });
        return obj;
    }

    function onCanvas(canvas, obj) {
        return Boolean(obj && canvas.getObjects().indexOf(obj) !== -1);
    }

    function drop(canvas, obj) {
        if (onCanvas(canvas, obj)) canvas.remove(obj);
    }

    function ensureDecor(canvas, fabricRef, model) {
        const width = canvas.getWidth();
        const height = canvas.getHeight();
        const key = width + 'x' + height + ':newyear';
        if (model.decorKey === key && canvas.getObjects().some(function (obj) { return obj.posterDecor; })) {
            model.rule = canvas.getObjects().find(function (obj) { return obj.posterRule; }) || model.rule;
            return;
        }
        canvas.getObjects().slice().forEach(function (obj) {
            if (obj.posterDecor) canvas.remove(obj);
        });
        const objects = buildDecor(fabricRef, width, height);
        objects.forEach(function (obj) { canvas.add(obj); });
        for (let i = objects.length - 1; i >= 0; i--) canvas.sendToBack(objects[i]);
        model.decorKey = key;
        model.rule = objects.find(function (obj) { return obj.posterRule; }) || null;
    }

    function greetingDisplay(kannada, fontKey) {
        const TT = root.TuluPosterTuluText;
        const share = root.TuluPosterShare;
        if (fontKey !== 'mallige-unicode' && share && kannada === share.NEW_YEAR_KANNADA && typeof root.convertKannadaToASCII === 'function') {
            const check = share.newYearBaravuCheck(root.convertKannadaToASCII);
            if (!check.match && check.expected) return check.expected;
        }
        if (TT && typeof TT.displayTextFor === 'function') return TT.displayTextFor(kannada, fontKey);
        return String(kannada || '');
    }

    function wrapShapedLines(measure, text, maxWidth) {
        const words = String(text || '').split(' ');
        const lines = [];
        let current = '';
        words.forEach(function (word) {
            const trial = current ? current + ' ' + word : word;
            if (current && measure.measureText(trial).width > maxWidth) {
                lines.push(current);
                current = word;
            } else {
                current = trial;
            }
        });
        if (current) lines.push(current);
        return lines.length ? lines : [''];
    }

    function makeShaped(canvas, fabricRef, spec) {
        const fontSize = Math.max(16, Number(spec.fontSize) || 48);
        const maxWidth = Math.max(80, spec.maxWidth || 640);
        const font = (spec.fontStyle || 'normal') + ' ' + (spec.fontWeight || 'normal') + ' ' + fontSize + 'px "Mallige Unicode", "Noto Sans Kannada"';
        const measure = document.createElement('canvas').getContext('2d');
        measure.font = font;
        const lines = wrapShapedLines(measure, spec.text || '', maxWidth);
        const lineHeight = Math.round(fontSize * 1.35);
        let widest = 8;
        lines.forEach(function (line) {
            widest = Math.max(widest, measure.measureText(line).width);
        });
        // Centered lines use the full measure so a late-loading font cannot clip.
        // Left-aligned lines stay tight so "From" sits against the name.
        const width = spec.fillWidth
            ? maxWidth
            : Math.ceil(widest + fontSize * 1.25);
        const height = Math.ceil(lines.length * lineHeight + fontSize * 0.45);
        const pixel = 2;
        const board = document.createElement('canvas');
        board.width = Math.max(2, width * pixel);
        board.height = Math.max(2, height * pixel);
        const ctx = board.getContext('2d');
        ctx.scale(pixel, pixel);
        ctx.font = font;
        ctx.fillStyle = spec.fill || '#ffffff';
        ctx.textBaseline = 'alphabetic';
        if (spec.shadow) {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
            ctx.shadowBlur = Math.max(8, fontSize * 0.18);
            ctx.shadowOffsetY = Math.max(3, fontSize * 0.06);
        }
        lines.forEach(function (line, index) {
            const lineWidth = measure.measureText(line).width;
            const x = spec.align === 'left' ? fontSize * 0.08 : (width - lineWidth) / 2;
            ctx.fillText(line, x, fontSize + index * lineHeight);
        });
        const img = new fabricRef.Image(board, {
            left: spec.left,
            top: spec.top,
            originX: spec.originX || 'center',
            originY: 'center',
            objectCaching: false
        });
        img.set({
            scaleX: width / (img.width || width),
            scaleY: height / (img.height || height)
        });
        img.posterShaped = true;
        img.tuluObject = true;
        img.tuluKannada = spec.kannada || '';
        img.tuluFont = 'mallige-unicode';
        img.fontSize = fontSize;
        img.fill = spec.fill || '#ffffff';
        lockSlot(img, spec.slot);
        img.editable = false;
        canvas.add(img);
        return img;
    }

    function makeTulu(canvas, fabricRef, spec) {
        const TT = root.TuluPosterTuluText;
        const obj = TT.createTuluTextObject({
            kannada: spec.kannada || '',
            fontKey: spec.fontKey,
            fontSize: spec.fontSize,
            fill: spec.fill,
            left: spec.left,
            top: spec.top,
            width: spec.width,
            textbox: Boolean(spec.textbox),
            fabricLib: fabricRef,
            lineHeight: spec.lineHeight || 1.2,
            shadow: spec.shadow || null,
            charSpacing: spec.charSpacing || 0
        });
        if (spec.textbox) obj.set('width', spec.width);
        lockSlot(obj, spec.slot);
        obj.editable = false;
        canvas.add(obj);
        return obj;
    }

    function makePlain(canvas, fabricRef, spec) {
        const Klass = spec.textbox && fabricRef.Textbox ? fabricRef.Textbox : fabricRef.IText;
        const obj = new Klass(spec.text || '', {
            left: spec.left,
            top: spec.top,
            originX: spec.originX || 'center',
            originY: 'center',
            fontFamily: spec.fontFamily,
            fontSize: spec.fontSize,
            fontStyle: spec.fontStyle || 'normal',
            fontWeight: spec.fontWeight || 'normal',
            fill: spec.fill,
            textAlign: 'center',
            lineHeight: spec.lineHeight || 1.2,
            charSpacing: spec.charSpacing || 0,
            width: spec.width,
            editable: spec.editable !== false,
            objectCaching: false
        });
        if (root.TuluPosterCurve) root.TuluPosterCurve.attachTextEnhancements(obj);
        obj.curveSettings = { mode: 'none', strength: 0, flip: false };
        lockSlot(obj, spec.slot);
        obj.editable = spec.editable !== false;
        canvas.add(obj);
        return obj;
    }

    function applyTuluContent(obj, spec) {
        const TT = root.TuluPosterTuluText;
        obj.tuluKannada = spec.kannada;
        obj.tuluFont = spec.fontKey;
        obj.set({
            fill: spec.fill,
            fontSize: spec.fontSize,
            fontFamily: TT.getFontFamily(spec.fontKey),
            opacity: spec.opacity == null ? 1 : spec.opacity,
            lineHeight: spec.lineHeight || 1.2,
            textAlign: 'center',
            shadow: spec.shadow || null,
            visible: spec.visible !== false
        });
        if (spec.width) obj.set('width', spec.width);
        const text = greetingDisplay(spec.kannada, spec.fontKey);
        obj.set('text', text);
        if (typeof TT.applyScriptStyles === 'function') TT.applyScriptStyles(obj);
        if (typeof obj.initDimensions === 'function') obj.initDimensions();
        obj.editable = false;
    }

    function shadowFor(fabricRef) {
        return new fabricRef.Shadow({
            color: 'rgba(0, 0, 0, 0.55)',
            blur: 18,
            offsetX: 0,
            offsetY: 6
        });
    }

    function clear(canvas, model) {
        canvas.getObjects().slice().forEach(function (obj) {
            if (obj.posterDecor || obj.posterSlot) canvas.remove(obj);
        });
        model.slots = {};
        model.rule = null;
        model.decorKey = '';
        model.forceTuluName = false;
    }

    function reuse(canvas, obj, kind) {
        if (!onCanvas(canvas, obj)) return false;
        if (kind === 'shaped') return Boolean(obj.posterShaped);
        if (kind === 'tulu') return Boolean(obj.tuluObject) && !obj.posterShaped;
        if (kind === 'plain') return !obj.tuluObject && (obj.type === 'i-text' || obj.type === 'textbox' || obj.type === 'text');
        return false;
    }

    function sync(canvas, fabricRef, state, model) {
        if (!model.slots) model.slots = {};
        painting = true;
        try {
            if (!state || state.template !== 'newyear') {
                clear(canvas, model);
                return model;
            }
            ensureDecor(canvas, fabricRef, model);
            const width = canvas.getWidth();
            const height = canvas.getHeight();
            const fontKey = fontKeyFor(state.script);
            const slots = model.slots;

            if (!reuse(canvas, slots.year, 'plain')) {
                drop(canvas, slots.year);
                slots.year = makePlain(canvas, fabricRef, {
                    slot: 'year',
                    text: state.year || '2027',
                    fontFamily: 'Playfair Display',
                    fontWeight: '700',
                    fontSize: state.yearSize,
                    fill: state.yearColor,
                    charSpacing: 420,
                    left: width / 2,
                    top: height * 0.2,
                    editable: true
                });
            }
            slots.year.set({
                text: state.year || '',
                fill: state.yearColor,
                fontSize: state.yearSize,
                fontFamily: 'Playfair Display',
                fontWeight: '700',
                charSpacing: 420,
                visible: Boolean(state.year),
                opacity: 1
            });
            slots.year.editable = true;
            if (typeof slots.year.initDimensions === 'function') slots.year.initDimensions();

            const greetWidth = Math.round(width * 0.84);
            if (state.script === 'unicode') {
                drop(canvas, slots.greeting);
                const shapedText = root.TuluPosterTuluText.displayTextFor(state.greeting, 'mallige-unicode');
                slots.greeting = makeShaped(canvas, fabricRef, {
                    slot: 'greeting',
                    text: shapedText,
                    kannada: state.greeting,
                    fontSize: state.greetingSize,
                    fill: state.greetingColor,
                    maxWidth: greetWidth,
                    fillWidth: true,
                    left: width / 2,
                    top: height * 0.43,
                    shadow: true
                });
            } else if (!reuse(canvas, slots.greeting, 'tulu')) {
                drop(canvas, slots.greeting);
                slots.greeting = makeTulu(canvas, fabricRef, {
                    slot: 'greeting',
                    kannada: state.greeting,
                    fontKey: fontKey,
                    fontSize: state.greetingSize,
                    fill: state.greetingColor,
                    width: greetWidth,
                    textbox: true,
                    left: width / 2,
                    top: height * 0.43,
                    shadow: shadowFor(fabricRef),
                    lineHeight: 1.18
                });
            }
            if (state.script !== 'unicode') applyTuluContent(slots.greeting, {
                kannada: state.greeting,
                fontKey: fontKey,
                fontSize: state.greetingSize,
                fill: state.greetingColor,
                width: greetWidth,
                shadow: shadowFor(fabricRef),
                lineHeight: 1.18,
                visible: true
            });

            if (!reuse(canvas, slots.from, 'plain')) {
                drop(canvas, slots.from);
                slots.from = makePlain(canvas, fabricRef, {
                    slot: 'from',
                    text: 'From',
                    fontFamily: 'Playfair Display',
                    fontStyle: 'italic',
                    fontWeight: '600',
                    fontSize: Math.round(state.nameSize * 0.85),
                    fill: state.nameColor,
                    left: width / 2,
                    top: height * 0.64,
                    originX: 'left',
                    editable: false
                });
            }
            slots.from.editable = false;
            slots.from.set({
                text: 'From',
                fill: state.nameColor,
                fontFamily: 'Playfair Display',
                fontStyle: 'italic',
                fontWeight: '600',
                fontSize: Math.round(state.nameSize * 0.85),
                opacity: state.name ? 1 : 0.72
            });

            const nameIsTulu = hasKannada(state.name) || model.forceTuluName;
            const nameShaped = state.script === 'unicode' && hasKannada(state.name);
            const nameKind = nameShaped ? 'shaped' : (nameIsTulu ? 'tulu' : 'plain');
            if (nameShaped || !reuse(canvas, slots.name, nameKind)) {
                drop(canvas, slots.name);
                if (nameShaped) {
                    slots.name = makeShaped(canvas, fabricRef, {
                        slot: 'name',
                        text: root.TuluPosterTuluText.displayTextFor(state.name, 'mallige-unicode'),
                        kannada: state.name,
                        fontSize: state.nameSize,
                        fill: state.nameColor,
                        maxWidth: Math.round(width * 0.62),
                        left: width / 2,
                        top: height * 0.64,
                        originX: 'left',
                        align: 'left'
                    });
                } else if (nameIsTulu) {
                    slots.name = makeTulu(canvas, fabricRef, {
                        slot: 'name',
                        kannada: state.name,
                        fontKey: fontKey,
                        fontSize: state.nameSize,
                        fill: state.nameColor,
                        left: width / 2,
                        top: height * 0.64
                    });
                } else {
                    slots.name = makePlain(canvas, fabricRef, {
                        slot: 'name',
                        text: state.name || 'Your name',
                        fontFamily: 'Playfair Display',
                        fontStyle: 'italic',
                        fontWeight: '600',
                        fontSize: state.nameSize,
                        fill: state.nameColor,
                        left: width / 2,
                        top: height * 0.64,
                        originX: 'left',
                        editable: true
                    });
                }
            }
            if (nameShaped) {
                slots.name.tuluKannada = state.name || '';
                slots.name.posterPlaceholder = false;
            } else if (nameIsTulu && hasKannada(state.name)) {
                applyTuluContent(slots.name, {
                    kannada: state.name,
                    fontKey: fontKey,
                    fontSize: state.nameSize,
                    fill: state.nameColor,
                    opacity: 1,
                    visible: true
                });
                slots.name.posterPlaceholder = false;
            } else if (nameIsTulu) {
                slots.name.tuluObject = true;
                slots.name.tuluKannada = state.name || '';
                slots.name.tuluFont = fontKey;
                slots.name.set({
                    text: state.name || 'Your name',
                    fontFamily: 'Playfair Display',
                    fontStyle: 'italic',
                    fontWeight: '600',
                    fontSize: state.nameSize,
                    fill: state.nameColor,
                    opacity: state.name ? 1 : 0.58,
                    visible: true
                });
                slots.name.posterPlaceholder = !state.name;
                slots.name.editable = false;
                if (typeof slots.name.initDimensions === 'function') slots.name.initDimensions();
            } else {
                slots.name.tuluObject = false;
                slots.name.posterPlaceholder = !state.name;
                slots.name.editable = true;
                slots.name.set({
                    text: state.name || 'Your name',
                    fontFamily: 'Playfair Display',
                    fontStyle: 'italic',
                    fontWeight: '600',
                    fontSize: state.nameSize,
                    fill: state.nameColor,
                    opacity: state.name ? 1 : 0.58,
                    visible: true
                });
                if (typeof slots.name.initDimensions === 'function') slots.name.initDimensions();
            }

            const messageIsTulu = hasKannada(state.message);
            const messageShaped = state.script === 'unicode' && messageIsTulu;
            const showMessage = Boolean(String(state.message || '').trim());
            if (showMessage) {
                const messageKind = messageShaped ? 'shaped' : (messageIsTulu ? 'tulu' : 'plain');
                if (messageShaped || !reuse(canvas, slots.message, messageKind)) {
                    drop(canvas, slots.message);
                    if (messageShaped) {
                        slots.message = makeShaped(canvas, fabricRef, {
                            slot: 'message',
                            text: root.TuluPosterTuluText.displayTextFor(state.message, 'mallige-unicode'),
                            kannada: state.message,
                            fontSize: state.messageSize,
                            fill: state.messageColor,
                            maxWidth: Math.round(width * 0.78),
                            left: width / 2,
                            top: height * 0.75
                        });
                    } else if (messageIsTulu) {
                        slots.message = makeTulu(canvas, fabricRef, {
                            slot: 'message',
                            kannada: state.message,
                            fontKey: fontKey,
                            fontSize: state.messageSize,
                            fill: state.messageColor,
                            width: Math.round(width * 0.78),
                            textbox: true,
                            left: width / 2,
                            top: height * 0.75
                        });
                    } else {
                        slots.message = makePlain(canvas, fabricRef, {
                            slot: 'message',
                            text: state.message,
                            fontFamily: 'Playfair Display',
                            fontStyle: 'italic',
                            fontSize: state.messageSize,
                            fill: state.messageColor,
                            width: Math.round(width * 0.78),
                            textbox: true,
                            left: width / 2,
                            top: height * 0.75,
                            editable: true
                        });
                    }
                }
                if (messageShaped) {
                    slots.message.visible = true;
                } else if (messageIsTulu) {
                    applyTuluContent(slots.message, {
                        kannada: state.message,
                        fontKey: fontKey,
                        fontSize: state.messageSize,
                        fill: state.messageColor,
                        width: Math.round(width * 0.78),
                        visible: true,
                        opacity: 1
                    });
                } else {
                    slots.message.editable = true;
                    slots.message.set({
                        text: state.message,
                        fontFamily: 'Playfair Display',
                        fontStyle: 'italic',
                        fontSize: state.messageSize,
                        fill: state.messageColor,
                        width: Math.round(width * 0.78),
                        visible: true,
                        opacity: 1
                    });
                    if (typeof slots.message.initDimensions === 'function') slots.message.initDimensions();
                }
            } else if (slots.message) {
                slots.message.set('visible', false);
            }

            layout(canvas, state, model);
            ['year', 'greeting', 'from', 'name', 'message'].forEach(function (key) {
                const obj = slots[key];
                if (obj && onCanvas(canvas, obj) && obj.visible !== false) canvas.bringToFront(obj);
            });
            canvas.requestRenderAll();
            return model;
        } finally {
            painting = false;
        }
    }

    function layout(canvas, state, model) {
        if (!state || state.template !== 'newyear' || !model || !model.slots) return;
        const width = canvas.getWidth();
        const height = canvas.getHeight();
        const frac = yFractions(width, height);
        const slots = model.slots;
        if (slots.year) {
            slots.year.set({ left: width / 2, top: height * frac.year, originX: 'center', originY: 'center' });
            if (typeof slots.year.setCoords === 'function') slots.year.setCoords();
        }
        if (slots.greeting) {
            const greetingPatch = {
                left: width / 2,
                top: height * frac.greeting,
                originX: 'center',
                originY: 'center'
            };
            if (!slots.greeting.posterShaped) greetingPatch.width = Math.round(width * 0.84);
            slots.greeting.set(greetingPatch);
            if (typeof slots.greeting.initDimensions === 'function') slots.greeting.initDimensions();
            if (typeof slots.greeting.setCoords === 'function') slots.greeting.setCoords();
        }
        const nameTop = height * frac.name;
        if (slots.from && slots.name) {
            placePair(width, nameTop, slots.from, slots.name);
        }
        if (model.rule && slots.name) {
            const gap = Math.max(28, Math.round((state.nameSize || 42) * 0.95));
            model.rule.set({
                left: width / 2,
                top: nameTop - gap,
                originX: 'center',
                originY: 'center'
            });
            if (typeof model.rule.setCoords === 'function') model.rule.setCoords();
        }
        if (slots.message && slots.message.visible !== false) {
            const messagePatch = {
                left: width / 2,
                top: height * frac.message,
                originX: 'center',
                originY: 'center'
            };
            if (!slots.message.posterShaped) messagePatch.width = Math.round(width * 0.78);
            slots.message.set(messagePatch);
            if (typeof slots.message.initDimensions === 'function') slots.message.initDimensions();
            if (typeof slots.message.setCoords === 'function') slots.message.setCoords();
        }
    }

    function placePair(width, top, fromObj, nameObj) {
        const gap = 10;
        if (typeof fromObj.initDimensions === 'function') fromObj.initDimensions();
        if (typeof nameObj.initDimensions === 'function') nameObj.initDimensions();
        let guard = 0;
        while (guard < 14
            && fromObj.getScaledWidth() + gap + nameObj.getScaledWidth() > width * 0.86
            && nameObj.fontSize > 18) {
            nameObj.set('fontSize', nameObj.fontSize - 2);
            fromObj.set('fontSize', Math.max(16, Math.round(nameObj.fontSize * 0.85)));
            if (typeof fromObj.initDimensions === 'function') fromObj.initDimensions();
            if (typeof nameObj.initDimensions === 'function') nameObj.initDimensions();
            guard += 1;
        }
        const total = fromObj.getScaledWidth() + gap + nameObj.getScaledWidth();
        const start = Math.max(width * 0.07, (width - total) / 2);
        fromObj.set({ left: start, top: top, originX: 'left', originY: 'center' });
        nameObj.set({ left: start + fromObj.getScaledWidth() + gap, top: top, originX: 'left', originY: 'center' });
        if (typeof fromObj.setCoords === 'function') fromObj.setCoords();
        if (typeof nameObj.setCoords === 'function') nameObj.setCoords();
    }

    function rebind(canvas, model) {
        model.slots = {};
        model.rule = null;
        canvas.getObjects().forEach(function (obj) {
            if (obj.posterSlot) model.slots[obj.posterSlot] = obj;
            if (obj.posterRule) model.rule = obj;
        });
        return model;
    }

    root.TuluPosterGreeting = {
        isPainting: isPainting,
        hasKannada: hasKannada,
        fontKeyFor: fontKeyFor,
        yFractions: yFractions,
        sync: sync,
        layout: layout,
        clear: clear,
        rebind: rebind
    };
})(typeof window !== 'undefined' ? window : globalThis);
