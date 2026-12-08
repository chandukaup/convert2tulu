/*
    Undo/redo snapshot history manager for Fabric.js canvas.
    Preserves custom Tulu text, curve, background, and lock metadata.
    Exposes window.TuluPosterHistory.
 */
(() => {
    const CUSTOM_PROPS = [
        'tuluObject',
        'tuluKannada',
        'tuluFont',
        'curveSettings',
        'backgroundColor',
        'boxBgPadding',
        'boxBgRadius',
        'objectCaching',
        'layerName',
        'isBgOverlay',
        'editable',
        'selectable',
        'evented',
        'lockMovementX',
        'lockMovementY',
        'lockScalingX',
        'lockScalingY',
        'lockRotation',
        'hasControls',
        'posterSlot',
        'posterDecor',
        'posterRule',
        'posterPlaceholder',
        'posterShaped'
    ];

    function createHistory(canvas, options = {}) {
        const maxStates = Math.max(2, Number(options.maxStates) || 40);
        const getMeta = typeof options.getMeta === 'function' ? options.getMeta : () => null;
        const onRestore = typeof options.onRestore === 'function' ? options.onRestore : () => {};
        const onChange = typeof options.onChange === 'function' ? options.onChange : () => {};

        let stack = [];
        let index = -1;
        let restoring = false;
        let debounceTimer = null;

        function serialize() {
            const canvasJson = canvas.toJSON(CUSTOM_PROPS);
            // Strip serialized text.path (Fabric v5 can't revive plain JSON path before renderAll);
            // curveSettings is the source of truth and is re-applied during loadFromJSON reviver.
            if (canvasJson && Array.isArray(canvasJson.objects)) {
                canvasJson.objects = canvasJson.objects.filter(o => o && !o.posterDecor && !o.posterShaped);
                canvasJson.objects.forEach(o => {
                    if (o && o.curveSettings && o.path) {
                        delete o.path;
                    }
                });
            }
            return JSON.stringify({
                canvas: canvasJson,
                meta: getMeta()
            });
        }

        function notify() {
            onChange({
                canUndo: index > 0,
                canRedo: index >= 0 && index < stack.length - 1,
                index,
                length: stack.length
            });
        }

        function save(force = false) {
            if (restoring) return false;
            if (debounceTimer) {
                clearTimeout(debounceTimer);
                debounceTimer = null;
            }
            const snapshot = serialize();
            if (!force && index >= 0 && stack[index] === snapshot) {
                return false;
            }
            // Truncate redo tail
            if (index < stack.length - 1) {
                stack = stack.slice(0, index + 1);
            }
            stack.push(snapshot);
            if (stack.length > maxStates) {
                stack.shift();
            }
            index = stack.length - 1;
            notify();
            return true;
        }

        function saveDebounced(delayMs = 250) {
            if (restoring) return;
            if (debounceTimer) clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                debounceTimer = null;
                save();
            }, delayMs);
        }

        function restoreAt(targetIndex, done) {
            if (targetIndex < 0 || targetIndex >= stack.length) return false;
            if (debounceTimer) {
                clearTimeout(debounceTimer);
                debounceTimer = null;
            }
            const raw = stack[targetIndex];
            const parsed = JSON.parse(raw);
            restoring = true;
            index = targetIndex;

            const reviver = (_o, instance) => {
                if (!instance) return;
                if (instance.tuluObject) {
                    instance.editable = false;
                }
                if (instance.path && typeof instance.path.isNotVisible !== 'function') {
                    instance.path = null;
                }
                const isText = instance.type === 'i-text' || instance.type === 'text' || instance.type === 'textbox';
                if (isText && window.TuluPosterCurve && typeof window.TuluPosterCurve.attachTextEnhancements === 'function') {
                    window.TuluPosterCurve.attachTextEnhancements(instance);
                    if (instance.boxBgPadding > 0) instance.objectCaching = false;
                }
                if (instance.curveSettings && instance.curveSettings.mode && instance.curveSettings.mode !== 'none' && window.TuluPosterCurve) {
                    window.TuluPosterCurve.applyCurveToObject(instance, instance.curveSettings);
                }
            };

            const finalize = () => {
                if (typeof canvas.getObjects === 'function') {
                    canvas.getObjects().forEach(obj => {
                        if (obj.tuluObject) obj.editable = false;
                    });
                }
                restoring = false;
                onRestore(parsed.meta);
                if (typeof canvas.renderAll === 'function') {
                    canvas.renderAll();
                }
                notify();
                if (typeof done === 'function') done(parsed.meta);
            };

            const maybePromise = canvas.loadFromJSON(parsed.canvas, finalize, reviver);
            // Support Fabric v6 promise-based loadFromJSON as a safeguard
            if (maybePromise && typeof maybePromise.then === 'function' && canvas.loadFromJSON.length < 2) {
                maybePromise.then(finalize);
            }
            return true;
        }

        function undo(done) {
            if (index <= 0) return false;
            return restoreAt(index - 1, done);
        }

        function redo(done) {
            if (index < 0 || index >= stack.length - 1) return false;
            return restoreAt(index + 1, done);
        }

        function clear(captureCurrent = false) {
            if (debounceTimer) {
                clearTimeout(debounceTimer);
                debounceTimer = null;
            }
            stack = [];
            index = -1;
            if (captureCurrent) {
                save(true);
            } else {
                notify();
            }
        }

        return {
            save,
            saveDebounced,
            undo,
            redo,
            clear,
            canUndo: () => index > 0,
            canRedo: () => index >= 0 && index < stack.length - 1,
            length: () => stack.length,
            isRestoring: () => restoring
        };
    }

    window.TuluPosterHistory = {
        CUSTOM_PROPS,
        createHistory
    };
})();
