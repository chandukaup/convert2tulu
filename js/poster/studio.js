/*
    Self-contained Fabric.js Poster Maker Studio.
    Mountable inside any container (poster.html, ?embed=1 iframe, or <tulu-poster>).
    Exposes window.TuluPosterStudio.
 */
(() => {
    const PRESETS = {
        square:   { label: 'Square 1:1 (1080×1080)',   width: 1080, height: 1080 },
        portrait: { label: 'Portrait 4:5 (1080×1350)', width: 1080, height: 1350 },
        story:    { label: 'Story 9:16 (1080×1920)',   width: 1080, height: 1920 },
        banner:   { label: 'Banner 16:9 (1920×1080)',  width: 1920, height: 1080 }
    };

    const NORMAL_FONTS = [
        { value: 'Inter',             label: 'Inter (Clean Sans)' },
        { value: 'Montserrat',        label: 'Montserrat (Bold Display)' },
        { value: 'Playfair Display',  label: 'Playfair Display (Serif)' },
        { value: 'Oswald',            label: 'Oswald (Poster Condensed)' },
        { value: 'Pacifico',          label: 'Pacifico (Script)' },
        { value: 'Noto Sans Kannada', label: 'Noto Sans Kannada' },
        { value: 'Georgia',           label: 'Georgia (System Serif)' },
        { value: 'Arial',             label: 'Arial (System Sans)' }
    ];

    const BG_SWATCHES = [
        '#1b2838', '#0f172a', '#1e293b', '#2d1b2e',
        '#1b3a2f', '#3b1d1d', '#f8fafc', '#fef3c7',
        '#fde68a', '#0ea5e9', '#10b981', '#f97316'
    ];

    let instanceSeq = 0;

    function buildMarkup(uid, initialPreset) {
        const presetOptions = Object.entries(PRESETS)
            .map(([key, p]) => `<option value="${key}"${key === initialPreset ? ' selected' : ''}>${p.label}</option>`)
            .join('');

        const normalFontOptions = NORMAL_FONTS
            .map(f => `<option value="${f.value}">${f.label}</option>`)
            .join('');

        const swatches = BG_SWATCHES
            .map(c => `<button type="button" class="tp-swatch" data-action="bg-swatch" data-color="${c}" style="background:${c}" title="${c}" aria-label="Background color ${c}"></button>`)
            .join('');

        return `
        <div class="tp-studio" data-role="studio">
            <!-- Top Action Bar -->
            <div class="tp-topbar">
                <div class="tp-topbar-group">
                    <select class="tp-select" data-role="presetSelect" aria-label="Canvas size preset">
                        ${presetOptions}
                    </select>
                    <select class="tp-select" data-role="templateSelect" aria-label="Poster template">
                        <option value="">Blank canvas</option>
                        <option value="newyear">New Year</option>
                    </select>
                    <button type="button" class="tp-btn tp-btn-icon" data-role="undoBtn" title="Undo (Ctrl/Cmd+Z)" disabled>↶ Undo</button>
                    <button type="button" class="tp-btn tp-btn-icon" data-role="redoBtn" title="Redo (Ctrl/Cmd+Shift+Z)" disabled>↷ Redo</button>
                    <span class="tp-zoom-badge" data-role="zoomBadge">100%</span>
                </div>
                <div class="tp-topbar-group">
                    <button type="button" class="tp-btn" data-role="clearCanvasBtn" title="Reset poster">Reset</button>
                    <button type="button" class="tp-btn" data-role="copyImgBtn" title="Copy poster image to clipboard">Copy Image</button>
                    <button type="button" class="tp-btn" data-role="downloadJpgBtn" title="Download JPG">JPG</button>
                    <button type="button" class="tp-btn" data-role="shareLinkBtn" title="Copy a link to this poster">Share link</button>
                    <button type="button" class="tp-btn" data-role="shareBtn" title="Share the poster image and link">Share</button>
                    <button type="button" class="tp-btn tp-btn-primary" data-role="downloadPngBtn" title="Download full-resolution PNG">Download PNG</button>
                </div>
            </div>

            <div class="tp-share-note" data-role="shareNote" hidden>
                <span data-role="shareNoteText">Type a name, then share your poster.</span>
                <a data-role="makeYourOwn" href="/poster?template=newyear">Make your own</a>
            </div>

            <!-- Workspace -->
            <div class="tp-workspace">
                <!-- Left Tool Rail -->
                <aside class="tp-rail" aria-label="Add elements">
                    <div class="tp-rail-section">
                        <div class="tp-rail-heading">Text</div>
                        <button type="button" class="tp-btn tp-btn-tulu" data-role="addTuluTextBtn">+ Tulu Text</button>
                        <button type="button" class="tp-btn" data-role="addNormalTextBtn">+ Normal Text</button>
                    </div>

                    <div class="tp-rail-section">
                        <div class="tp-rail-heading">Media</div>
                        <button type="button" class="tp-btn" data-role="addImagesBtn">+ Upload Images</button>
                        <input type="file" accept="image/*" multiple hidden data-role="overlayImagesInput">
                        <button type="button" class="tp-btn" data-role="focusBgBtn">Background</button>
                    </div>

                    <div class="tp-rail-section">
                        <div class="tp-rail-heading">Shapes</div>
                        <div class="tp-shape-row">
                            <button type="button" class="tp-btn" data-role="addRectBtn" title="Add Rectangle">Rect</button>
                            <button type="button" class="tp-btn" data-role="addCircleBtn" title="Add Circle">Circle</button>
                            <button type="button" class="tp-btn" data-role="addLineBtn" title="Add Divider Line">Line</button>
                        </div>
                    </div>
                </aside>

                <!-- Center Stage -->
                <main class="tp-stage-wrap" data-role="stageWrap">
                    <div class="tp-canvas-shell" data-role="canvasShell">
                        <canvas data-role="fabricCanvas"></canvas>
                    </div>
                    <div class="tp-stage-hint" data-role="stageHint">
                        Double-click Tulu text to open the Tulu keyboard · Double-click Normal text to type · Drag &amp; drop images here
                    </div>
                </main>

                <!-- Right Context Inspector + Layers -->
                <aside class="tp-inspector" aria-label="Properties and layers">
                    <div class="tp-panel-block" data-role="greetingPanel" hidden>
                        <div class="tp-panel-title"><span>Greeting</span></div>
                        <div class="tp-field">
                            <div class="tp-field-label"><span>Script</span></div>
                            <div class="tp-seg" role="group" aria-label="Tulu script">
                                <button type="button" data-action="greeting-script" data-value="baravu" aria-pressed="true">Baravu</button>
                                <button type="button" data-action="greeting-script" data-value="unicode" aria-pressed="false">Unicode</button>
                            </div>
                            <p class="tp-hint" data-role="unicodeHint" hidden>Tulu Unicode has no short e, so ಎ and ೆ stay in Kannada letters.</p>
                        </div>
                        <div class="tp-field">
                            <div class="tp-field-label"><span>Greeting</span></div>
                            <textarea class="tp-input" data-role="greetingInput" rows="2" maxlength="120" aria-label="Greeting in Kannada"></textarea>
                            <button type="button" class="tp-btn tp-btn-tulu tp-btn-block" data-role="editGreetingBtn">Tulu keyboard</button>
                        </div>
                        <div class="tp-field">
                            <div class="tp-field-label"><span>From</span></div>
                            <input type="text" class="tp-input" data-role="nameInput" maxlength="80" placeholder="Your name" autocomplete="name" aria-label="Your name">
                            <button type="button" class="tp-btn tp-btn-sm tp-btn-block" data-role="nameTuluBtn">Type name in Tulu</button>
                        </div>
                        <div class="tp-field">
                            <div class="tp-field-label"><span>Message</span></div>
                            <input type="text" class="tp-input" data-role="messageInput" maxlength="120" placeholder="Optional message" aria-label="Optional message">
                        </div>
                        <div class="tp-field">
                            <div class="tp-field-label"><span>Year</span></div>
                            <input type="text" class="tp-input" data-role="yearInput" maxlength="16" placeholder="2027" aria-label="Year">
                        </div>
                    </div>

                    <!-- Background Panel (shown when nothing selected) -->
                    <div class="tp-panel-block" data-role="bgPanel">
                        <div class="tp-panel-title"><span>Background</span></div>
                        <div class="tp-field">
                            <div class="tp-seg" role="group" aria-label="Background mode">
                                <button type="button" data-action="bg-mode" data-value="solid" aria-pressed="true">Solid</button>
                                <button type="button" data-action="bg-mode" data-value="gradient" aria-pressed="false">Gradient</button>
                                <button type="button" data-action="bg-mode" data-value="photo" aria-pressed="false">Photo</button>
                            </div>
                        </div>

                        <div data-role="bgSolidControls">
                            <div class="tp-field">
                                <div class="tp-field-label"><span>Color</span></div>
                                <div class="tp-row">
                                    <input type="color" class="tp-color" data-role="bgColorInput" value="#1b2838">
                                    <div class="tp-swatches">${swatches}</div>
                                </div>
                            </div>
                        </div>

                        <div data-role="bgGradientControls" hidden>
                            <div class="tp-field tp-grid-2">
                                <div>
                                    <div class="tp-field-label"><span>Start</span></div>
                                    <input type="color" class="tp-color" data-role="bgGrad1Input" value="#0f2027" style="width:100%">
                                </div>
                                <div>
                                    <div class="tp-field-label"><span>End</span></div>
                                    <input type="color" class="tp-color" data-role="bgGrad2Input" value="#2c5364" style="width:100%">
                                </div>
                            </div>
                            <div class="tp-field">
                                <div class="tp-field-label"><span>Angle</span></div>
                                <select class="tp-select" data-role="bgGradAngleSelect">
                                    <option value="0">Left → Right (0°)</option>
                                    <option value="45">Diagonal (45°)</option>
                                    <option value="90">Top → Bottom (90°)</option>
                                    <option value="135" selected>Diagonal (135°)</option>
                                    <option value="180">Right → Left (180°)</option>
                                </select>
                            </div>
                        </div>

                        <div data-role="bgPhotoControls" hidden>
                            <div class="tp-field">
                                <div class="tp-row">
                                    <button type="button" class="tp-btn" data-role="uploadBgPhotoBtn" style="flex:1">Choose BG Photo</button>
                                    <button type="button" class="tp-btn tp-btn-sm" data-role="removeBgPhotoBtn" hidden>Remove</button>
                                </div>
                                <input type="file" accept="image/*" hidden data-role="bgPhotoInput">
                            </div>
                            <div class="tp-field">
                                <div class="tp-field-label"><span>Dim Overlay</span><strong data-role="bgDimVal">0%</strong></div>
                                <input type="range" class="tp-range" data-role="bgDimRange" min="0" max="80" value="0">
                            </div>
                        </div>
                    </div>

                    <!-- Selected Object Common Actions -->
                    <div class="tp-panel-block" data-role="selectionActions" hidden>
                        <div class="tp-panel-title">
                            <span data-role="selectionTitle">Layer</span>
                            <span class="tp-badge" data-role="tuluBadge" hidden>Tulu Script</span>
                        </div>
                        <div class="tp-row-wrap">
                            <button type="button" class="tp-btn tp-btn-sm" data-role="bringForwardBtn" title="Bring Forward">↑ Front</button>
                            <button type="button" class="tp-btn tp-btn-sm" data-role="sendBackwardBtn" title="Send Backward">↓ Back</button>
                            <button type="button" class="tp-btn tp-btn-sm" data-role="duplicateBtn" title="Duplicate">Duplicate</button>
                            <button type="button" class="tp-btn tp-btn-sm" data-role="lockBtn" aria-pressed="false" title="Lock / Unlock">Lock</button>
                            <button type="button" class="tp-btn tp-btn-sm tp-btn-danger" data-role="deleteBtn" title="Delete">Delete</button>
                        </div>
                    </div>

                    <!-- Text Inspector -->
                    <div class="tp-panel-block" data-role="textPanel" hidden>
                        <div class="tp-field" data-role="tuluEditRow" hidden>
                            <button type="button" class="tp-btn tp-btn-tulu" data-role="openTuluKeyboardBtn">Edit with Tulu Keyboard</button>
                        </div>

                        <div class="tp-field" data-role="tuluFontRow" hidden>
                            <div class="tp-field-label"><span>Tulu Font</span></div>
                            <select class="tp-select" data-role="tuluFontSelect">
                                <option value="baravu">Baravu</option>
                                <option value="baravu-mandara">Baravu Mandara</option>
                                <option value="mallige">Mallige</option>
                                <option value="mallige-unicode">Mallige Unicode</option>
                            </select>
                        </div>

                        <div class="tp-field" data-role="normalFontRow" hidden>
                            <div class="tp-field-label"><span>Font</span></div>
                            <select class="tp-select" data-role="normalFontSelect">
                                ${normalFontOptions}
                            </select>
                        </div>

                        <div class="tp-field tp-grid-2">
                            <div>
                                <div class="tp-field-label"><span>Color</span></div>
                                <input type="color" class="tp-color" data-role="textColorInput" value="#ffffff" style="width:100%">
                            </div>
                            <div>
                                <div class="tp-field-label"><span>Size</span><strong data-role="fontSizeVal">72</strong></div>
                                <input type="range" class="tp-range" data-role="fontSizeRange" min="16" max="240" value="72">
                            </div>
                        </div>

                        <div class="tp-field" data-role="normalStyleRow" hidden>
                            <div class="tp-row-wrap">
                                <button type="button" class="tp-btn tp-btn-sm" data-role="boldBtn" aria-pressed="false"><strong>B</strong></button>
                                <button type="button" class="tp-btn tp-btn-sm" data-role="italicBtn" aria-pressed="false"><em>I</em></button>
                                <button type="button" class="tp-btn tp-btn-sm" data-role="underlineBtn" aria-pressed="false"><u>U</u></button>
                            </div>
                        </div>

                        <div class="tp-field">
                            <div class="tp-field-label"><span>Alignment</span></div>
                            <div class="tp-seg" role="group" aria-label="Text alignment">
                                <button type="button" data-action="text-align" data-value="left" aria-pressed="false">Left</button>
                                <button type="button" data-action="text-align" data-value="center" aria-pressed="true">Center</button>
                                <button type="button" data-action="text-align" data-value="right" aria-pressed="false">Right</button>
                            </div>
                        </div>

                        <div class="tp-field">
                            <div class="tp-field-label"><span>Letter Spacing</span><strong data-role="charSpacingVal">0</strong></div>
                            <input type="range" class="tp-range" data-role="charSpacingRange" min="-50" max="400" step="10" value="0">
                        </div>

                        <div class="tp-field">
                            <div class="tp-field-label"><span>Line Height</span><strong data-role="lineHeightVal">1.3</strong></div>
                            <input type="range" class="tp-range" data-role="lineHeightRange" min="0.8" max="2.4" step="0.05" value="1.3">
                        </div>
                    </div>

                    <!-- Curved / Circular Text Panel -->
                    <div class="tp-panel-block" data-role="curvePanel" hidden>
                        <div class="tp-panel-title">
                            <span>Curve &amp; Circular Text</span>
                            <button type="button" class="tp-btn tp-btn-sm" data-role="resetCurveBtn">Reset</button>
                        </div>
                        <div class="tp-field">
                            <div class="tp-field-label"><span>Curvature</span><strong data-role="curveVal">0</strong></div>
                            <input type="range" class="tp-range" data-role="curveRange" min="-100" max="100" value="0">
                        </div>
                        <div class="tp-field tp-row-wrap">
                            <label class="tp-checkbox-row">
                                <input type="checkbox" data-role="fullCircleCheck">
                                <span>Full Circle</span>
                            </label>
                            <label class="tp-checkbox-row">
                                <input type="checkbox" data-role="flipCurveCheck">
                                <span>Flip Side</span>
                            </label>
                        </div>
                    </div>

                    <!-- Stroke & Shadow Panel (Text) -->
                    <div class="tp-panel-block" data-role="effectsPanel" hidden>
                        <div class="tp-panel-title"><span>Outline &amp; Shadow</span></div>
                        <div class="tp-field">
                            <div class="tp-field-label"><span>Outline</span><strong data-role="strokeWidthVal">0px</strong></div>
                            <div class="tp-row">
                                <input type="color" class="tp-color" data-role="strokeColorInput" value="#000000">
                                <input type="range" class="tp-range" data-role="strokeWidthRange" min="0" max="16" step="0.5" value="0">
                            </div>
                        </div>
                        <div class="tp-field">
                            <label class="tp-checkbox-row">
                                <input type="checkbox" data-role="shadowEnableCheck">
                                <span>Drop Shadow</span>
                            </label>
                        </div>
                        <div data-role="shadowControls" hidden>
                            <div class="tp-field">
                                <div class="tp-row">
                                    <input type="color" class="tp-color" data-role="shadowColorInput" value="#000000">
                                    <div style="flex:1">
                                        <div class="tp-field-label"><span>Blur</span><strong data-role="shadowBlurVal">12</strong></div>
                                        <input type="range" class="tp-range" data-role="shadowBlurRange" min="0" max="45" value="12">
                                    </div>
                                </div>
                            </div>
                            <div class="tp-field tp-grid-2">
                                <div>
                                    <div class="tp-field-label"><span>Offset X</span><strong data-role="shadowXVal">4</strong></div>
                                    <input type="range" class="tp-range" data-role="shadowXRange" min="-30" max="30" value="4">
                                </div>
                                <div>
                                    <div class="tp-field-label"><span>Offset Y</span><strong data-role="shadowYVal">4</strong></div>
                                    <input type="range" class="tp-range" data-role="shadowYRange" min="-30" max="30" value="4">
                                </div>
                            </div>
                        </div>
                        <div class="tp-field">
                            <div class="tp-field-label"><span>Opacity</span><strong data-role="textOpacityVal">100%</strong></div>
                            <input type="range" class="tp-range" data-role="textOpacityRange" min="10" max="100" value="100">
                        </div>
                        <div class="tp-field">
                            <label class="tp-checkbox-row">
                                <input type="checkbox" data-role="textBgEnableCheck">
                                <span>Text Box Background</span>
                            </label>
                        </div>
                        <div data-role="textBgControls" hidden>
                            <div class="tp-field">
                                <div class="tp-row">
                                    <input type="color" class="tp-color" data-role="textBgColorInput" value="#000000">
                                    <div style="flex:1">
                                        <div class="tp-field-label"><span>Box Padding</span><strong data-role="textBgPaddingVal">18px</strong></div>
                                        <input type="range" class="tp-range" data-role="textBgPaddingRange" min="0" max="60" value="18">
                                    </div>
                                </div>
                            </div>
                            <div class="tp-field">
                                <div class="tp-field-label"><span>Box Radius</span><strong data-role="textBgRadiusVal">12px</strong></div>
                                <input type="range" class="tp-range" data-role="textBgRadiusRange" min="0" max="60" value="12">
                            </div>
                        </div>
                    </div>

                    <!-- Shape Panel -->
                    <div class="tp-panel-block" data-role="shapePanel" hidden>
                        <div class="tp-panel-title"><span>Shape Style</span></div>
                        <div class="tp-field tp-grid-2">
                            <div>
                                <div class="tp-field-label"><span>Fill</span></div>
                                <input type="color" class="tp-color" data-role="shapeFillInput" value="#26a69a" style="width:100%">
                            </div>
                            <div>
                                <div class="tp-field-label"><span>Stroke</span></div>
                                <input type="color" class="tp-color" data-role="shapeStrokeInput" value="#ffffff" style="width:100%">
                            </div>
                        </div>
                        <div class="tp-field">
                            <div class="tp-field-label"><span>Stroke Width</span><strong data-role="shapeStrokeWidthVal">0px</strong></div>
                            <input type="range" class="tp-range" data-role="shapeStrokeWidthRange" min="0" max="24" value="0">
                        </div>
                        <div class="tp-field" data-role="shapeRadiusRow">
                            <div class="tp-field-label"><span>Corner Radius</span><strong data-role="shapeRadiusVal">0px</strong></div>
                            <input type="range" class="tp-range" data-role="shapeRadiusRange" min="0" max="120" value="0">
                        </div>
                        <div class="tp-field">
                            <div class="tp-field-label"><span>Opacity</span><strong data-role="shapeOpacityVal">100%</strong></div>
                            <input type="range" class="tp-range" data-role="shapeOpacityRange" min="10" max="100" value="100">
                        </div>
                    </div>

                    <!-- Image Panel -->
                    <div class="tp-panel-block" data-role="imagePanel" hidden>
                        <div class="tp-panel-title"><span>Image Style</span></div>
                        <div class="tp-field">
                            <div class="tp-field-label"><span>Opacity</span><strong data-role="imgOpacityVal">100%</strong></div>
                            <input type="range" class="tp-range" data-role="imgOpacityRange" min="10" max="100" value="100">
                        </div>
                        <div class="tp-field tp-row-wrap">
                            <button type="button" class="tp-btn tp-btn-sm" data-role="imgFlipXBtn">Flip H</button>
                            <button type="button" class="tp-btn tp-btn-sm" data-role="imgFlipYBtn">Flip V</button>
                            <button type="button" class="tp-btn tp-btn-sm" data-role="imgCircleClipBtn" aria-pressed="false">Circle Mask</button>
                            <button type="button" class="tp-btn tp-btn-sm" data-role="imgFitBtn">Fit Canvas</button>
                        </div>
                    </div>

                    <!-- Layers Panel -->
                    <div class="tp-panel-block">
                        <div class="tp-panel-title">
                            <span>Layers</span>
                            <span data-role="layerCount">0</span>
                        </div>
                        <div class="tp-layers-list" data-role="layersList"></div>
                    </div>
                </aside>
            </div>

            <!-- Slide-Up Tulu Keyboard Drawer -->
            <div class="tp-drawer" data-role="tuluDrawer" aria-hidden="true" inert>
                <div class="tp-drawer-inner">
                    <div class="tp-drawer-header">
                        <span class="tp-drawer-title">
                            <span class="tp-badge">Tulu</span>
                            <span>Tulu Script Editor</span>
                        </span>
                        <div class="tp-drawer-controls">
                            <select class="tp-select" data-role="drawerFontSelect" aria-label="Tulu font">
                                <option value="baravu">Baravu</option>
                                <option value="baravu-mandara">Baravu Mandara</option>
                                <option value="mallige">Mallige</option>
                            </select>
                            <button type="button" class="tp-btn tp-btn-sm" data-role="drawerKannadaToggle" aria-pressed="false" title="Type or paste Kannada directly">ಕನ್ನಡ Input</button>
                            <button type="button" class="tp-btn tp-btn-sm tp-btn-primary" data-role="drawerDoneBtn">Done</button>
                        </div>
                    </div>
                    <div class="tp-drawer-preview-wrap tulu-output-wrap">
                        <textarea id="${uid}-tulu-input" class="tp-drawer-preview" rows="2"
                            placeholder="Tap keys below…" aria-readonly="true" autocomplete="off"
                            autocorrect="off" spellcheck="false" inputmode="none"
                            data-role="drawerPreviewInput"></textarea>
                    </div>
                    <div class="tp-drawer-kannada-wrap" data-role="drawerKannadaWrap" hidden>
                        <input type="text" class="tp-drawer-kannada" data-role="drawerKannadaInput"
                            placeholder="Type or paste Kannada (Google Input Tools / Kannada keyboard)…">
                    </div>
                    <tulu-keyboard data-role="tuluKeyboard" target="#${uid}-tulu-input" layout="auto"></tulu-keyboard>
                </div>
            </div>
        </div>
        `;
    }

    function angleToGradientCoords(angleDeg, width, height) {
        const rad = (Number(angleDeg) || 0) * (Math.PI / 180);
        const x = Math.cos(rad);
        const y = Math.sin(rad);
        return {
            x1: (0.5 - x * 0.5) * width,
            y1: (0.5 - y * 0.5) * height,
            x2: (0.5 + x * 0.5) * width,
            y2: (0.5 + y * 0.5) * height
        };
    }

    function rgbToHex(color, fallback = '#ffffff') {
        if (!color || typeof color !== 'string') return fallback;
        if (color.startsWith('#') && (color.length === 7 || color.length === 4)) {
            if (color.length === 4) {
                return '#' + color[1] + color[1] + color[2] + color[2] + color[3] + color[3];
            }
            return color;
        }
        const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (!match) return fallback;
        const hex = n => Number(n).toString(16).padStart(2, '0');
        return `#${hex(match[1])}${hex(match[2])}${hex(match[3])}`;
    }

    function escapeHtml(str) {
        return String(str ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
    }

    function mount(container, options = {}) {
        const fabricRef = options.fabricLib || window.fabric;
        if (!fabricRef) {
            throw new Error('TuluPosterStudio: Fabric.js is not loaded.');
        }

        const uid = `tp-${++instanceSeq}`;
        const requestedPreset = PRESETS[options.preset] ? options.preset : 'square';
        let bootParsed = null;
        if (options.shareUrl === 'page' && window.TuluPosterShare) {
            bootParsed = window.TuluPosterShare.parseLocation(window.location.href, {
                fallbackPreset: requestedPreset
            });
        }
        const initialPreset = bootParsed && bootParsed.active && PRESETS[bootParsed.state.preset]
            ? bootParsed.state.preset
            : requestedPreset;
        const defaultTuluFont = options.font || 'baravu';
        const customFontMap = options.customFontMap || null;
        const hostEl = options.hostEl || container;

        container.innerHTML = buildMarkup(uid, initialPreset);
        const $ = role => container.querySelector(`[data-role="${role}"]`);

        const studioEl = $('studio');
        const stageWrapEl = $('stageWrap');
        const canvasEl = $('fabricCanvas');
        const zoomBadge = $('zoomBadge');

        let currentPresetKey = initialPreset;
        const bootBg = bootParsed && bootParsed.active && bootParsed.state.template
            ? bootParsed.state.background
            : null;
        const bgState = {
            mode: bootBg ? bootBg.mode : 'solid',
            color: bootBg ? bootBg.color : '#1b2838',
            grad1: bootBg ? bootBg.grad1 : '#0f2027',
            grad2: bootBg ? bootBg.grad2 : '#2c5364',
            gradAngle: bootBg ? bootBg.angle : 135,
            dimOpacity: 0,
            hasPhoto: false
        };

        const preset = PRESETS[currentPresetKey];
        const canvas = new fabricRef.Canvas(canvasEl, {
            width: preset.width,
            height: preset.height,
            backgroundColor: bgState.color,
            preserveObjectStacking: true,
            selectionColor: 'rgba(38, 166, 154, 0.16)',
            selectionBorderColor: '#26a69a',
            selectionLineWidth: 2
        });

        // Nicer selection handles for high-res canvas
        fabricRef.Object.prototype.set({
            transparentCorners: false,
            cornerColor: '#ffffff',
            cornerStrokeColor: '#26a69a',
            borderColor: '#26a69a',
            cornerSize: 18,
            touchCornerSize: 32,
            cornerStyle: 'circle',
            padding: 8
        });

        let toastEl = null;
        let toastTimer = null;
        function showStudioToast(msg) {
            if (typeof window.showToast === 'function' && document.body.dataset.help === 'poster') {
                window.showToast(msg);
                return;
            }
            if (!toastEl) {
                toastEl = document.createElement('div');
                toastEl.className = 'tp-toast';
                studioEl.appendChild(toastEl);
            }
            toastEl.textContent = msg;
            toastEl.classList.add('tp-show');
            if (toastTimer) clearTimeout(toastTimer);
            toastTimer = setTimeout(() => toastEl.classList.remove('tp-show'), 2200);
        }

        // ---------- Responsive Display Fit ----------
        let lastDisplayW = 0;
        let lastDisplayH = 0;
        function fitCanvasToStage() {
            const p = PRESETS[currentPresetKey];
            const availW = Math.max(240, stageWrapEl.clientWidth - 36);
            const drawerOpen = studioEl.classList.contains('tp-drawer-open');
            const maxH = drawerOpen
                ? Math.max(240, Math.min(window.innerHeight * 0.42, 460))
                : Math.max(300, Math.min(window.innerHeight * 0.64, 620));
            const scale = Math.min(availW / p.width, maxH / p.height, 1);
            const displayW = Math.max(160, Math.round(p.width * scale));
            const displayH = Math.max(160, Math.round(p.height * scale));
            if (displayW !== lastDisplayW || displayH !== lastDisplayH) {
                lastDisplayW = displayW;
                lastDisplayH = displayH;
                canvas.setDimensions({ width: `${displayW}px`, height: `${displayH}px` }, { cssOnly: true });
                canvas.calcOffset();
                canvas.requestRenderAll();
            }
            zoomBadge.textContent = `${Math.round(scale * 100)}%`;
        }

        const resizeObserver = new ResizeObserver(() => fitCanvasToStage());
        resizeObserver.observe(stageWrapEl);

        // ---------- Background & Dim Overlay ----------
        function getBgOverlay() {
            return canvas.getObjects().find(o => o.isBgOverlay) || null;
        }

        function ensureBgOverlay(opacityFraction) {
            let overlay = getBgOverlay();
            if (opacityFraction <= 0) {
                if (overlay) canvas.remove(overlay);
                return;
            }
            if (!overlay) {
                overlay = new fabricRef.Rect({
                    left: 0,
                    top: 0,
                    width: canvas.getWidth(),
                    height: canvas.getHeight(),
                    fill: '#000000',
                    opacity: opacityFraction,
                    selectable: false,
                    evented: false,
                    excludeFromExport: false
                });
                overlay.isBgOverlay = true;
                canvas.add(overlay);
            } else {
                overlay.set({
                    width: canvas.getWidth(),
                    height: canvas.getHeight(),
                    opacity: opacityFraction
                });
            }
            canvas.sendToBack(overlay);
        }

        function scaleBgImageToCover() {
            const bgImg = canvas.backgroundImage;
            if (!bgImg || typeof bgImg === 'string') return;
            const cw = canvas.getWidth();
            const ch = canvas.getHeight();
            const scale = Math.max(cw / bgImg.width, ch / bgImg.height);
            bgImg.set({
                originX: 'center',
                originY: 'center',
                left: cw / 2,
                top: ch / 2,
                scaleX: scale,
                scaleY: scale
            });
        }

        function applyBackground(recordHistory = true) {
            if (bgState.mode === 'solid') {
                canvas.setBackgroundImage(null, () => {});
                ensureBgOverlay(0);
                bgState.hasPhoto = false;
                $('removeBgPhotoBtn').hidden = true;
                canvas.setBackgroundColor(bgState.color, () => {
                    canvas.renderAll();
                    if (recordHistory) history.saveDebounced(180);
                    rememberBackground();
                });
            } else if (bgState.mode === 'gradient') {
                canvas.setBackgroundImage(null, () => {});
                ensureBgOverlay(0);
                bgState.hasPhoto = false;
                $('removeBgPhotoBtn').hidden = true;
                const grad = new fabricRef.Gradient({
                    type: 'linear',
                    gradientUnits: 'pixels',
                    coords: angleToGradientCoords(bgState.gradAngle, canvas.getWidth(), canvas.getHeight()),
                    colorStops: [
                        { offset: 0, color: bgState.grad1 },
                        { offset: 1, color: bgState.grad2 }
                    ]
                });
                canvas.setBackgroundColor(grad, () => {
                    canvas.renderAll();
                    if (recordHistory) history.saveDebounced(180);
                    rememberBackground();
                });
            } else if (bgState.mode === 'photo') {
                ensureBgOverlay(bgState.dimOpacity / 100);
                canvas.renderAll();
                if (recordHistory) history.saveDebounced(180);
            }
        }

        function setBgModeUI(mode) {
            bgState.mode = mode;
            studioEl.querySelectorAll('[data-action="bg-mode"]').forEach(btn => {
                btn.setAttribute('aria-pressed', String(btn.dataset.value === mode));
            });
            $('bgSolidControls').hidden = mode !== 'solid';
            $('bgGradientControls').hidden = mode !== 'gradient';
            $('bgPhotoControls').hidden = mode !== 'photo';
        }

        function syncBgInputsFromState() {
            setBgModeUI(bgState.mode);
            $('bgColorInput').value = bgState.color;
            $('bgGrad1Input').value = bgState.grad1;
            $('bgGrad2Input').value = bgState.grad2;
            $('bgGradAngleSelect').value = String(bgState.gradAngle);
            $('bgDimRange').value = String(bgState.dimOpacity);
            $('bgDimVal').textContent = `${bgState.dimOpacity}%`;
            $('removeBgPhotoBtn').hidden = !bgState.hasPhoto;
        }

        // ---------- Greeting share state (versioned URL) ----------
        let shareState = null;
        let greetingModel = { slots: {}, forceTuluName: false };
        let suppressShare = false;
        let shareTimer = null;

        // ---------- Undo / Redo History ----------
        const history = window.TuluPosterHistory.createHistory(canvas, {
            maxStates: 40,
            getMeta: () => ({
                preset: currentPresetKey,
                bgState: { ...bgState },
                shareState: shareState ? window.TuluPosterShare.normalize(shareState) : null
            }),
            onRestore: meta => {
                if (meta && meta.preset && PRESETS[meta.preset] && meta.preset !== currentPresetKey) {
                    currentPresetKey = meta.preset;
                    const p = PRESETS[currentPresetKey];
                    canvas.setWidth(p.width);
                    canvas.setHeight(p.height);
                    $('presetSelect').value = currentPresetKey;
                    fitCanvasToStage();
                }
                if (meta && meta.bgState) {
                    Object.assign(bgState, meta.bgState);
                    syncBgInputsFromState();
                }
                if (meta && meta.shareState && window.TuluPosterShare && window.TuluPosterGreeting) {
                    shareState = window.TuluPosterShare.normalize(meta.shareState);
                    window.TuluPosterGreeting.rebind(canvas, greetingModel);
                    window.TuluPosterGreeting.sync(canvas, fabricRef, shareState, greetingModel);
                    syncGreetingForm();
                    queueShareSync();
                }
                // Re-apply curved paths cleanly if Fabric deserialized curveSettings
                canvas.getObjects().forEach(obj => {
                    if (obj.curveSettings && obj.curveSettings.mode && obj.curveSettings.mode !== 'none') {
                        window.TuluPosterCurve.applyCurveToObject(obj, obj.curveSettings, fabricRef);
                    }
                });
                drawer.close();
                refreshInspector();
                renderLayers();
                canvas.requestRenderAll();
            },
            onChange: state => {
                $('undoBtn').disabled = !state.canUndo;
                $('redoBtn').disabled = !state.canRedo;
            }
        });

        // ---------- Slide-Up Tulu Keyboard Drawer ----------
        const drawer = window.TuluPosterTuluText.createTuluDrawerController({
            rootEl: studioEl,
            drawerEl: $('tuluDrawer'),
            keyboardEl: $('tuluKeyboard'),
            previewInputEl: $('drawerPreviewInput'),
            kannadaWrapEl: $('drawerKannadaWrap'),
            kannadaInputEl: $('drawerKannadaInput'),
            kannadaToggleBtn: $('drawerKannadaToggle'),
            fontSelectEl: $('drawerFontSelect'),
            doneBtn: $('drawerDoneBtn'),
            canvas,
            customFontMap,
            fabricLib: fabricRef,
            onLiveChange: (obj, kannada) => {
                if (obj && obj.posterSlot && shareState && window.TuluPosterGreeting) {
                    if (obj.posterSlot === 'greeting') shareState.greeting = kannada;
                    else if (obj.posterSlot === 'name') shareState.name = kannada;
                    else if (obj.posterSlot === 'message') shareState.message = kannada;
                    shareState = window.TuluPosterShare.normalize(shareState);
                    window.TuluPosterGreeting.sync(canvas, fabricRef, shareState, greetingModel);
                    syncGreetingForm();
                    queueShareSync();
                    history.saveDebounced(280);
                }
                renderLayers();
            },
            onFontChange: (obj, fontKey) => {
                $('tuluFontSelect').value = fontKey;
                history.saveDebounced(200);
            },
            onClose: (obj, wasDirty) => {
                if (obj && obj.posterSlot === 'name' && shareState && !window.TuluPosterShare.hasKannada(shareState.name)) {
                    greetingModel.forceTuluName = false;
                    if (window.TuluPosterGreeting) {
                        window.TuluPosterGreeting.sync(canvas, fabricRef, shareState, greetingModel);
                    }
                }
                fitCanvasToStage();
                refreshInspector();
                renderLayers();
                if (wasDirty) history.save();
            }
        });

        function openTuluDrawer(obj) {
            if (!obj || !obj.tuluObject) return;
            drawer.openForObject(obj);
            fitCanvasToStage();
            // Ensure poster stays visible above the drawer
            stageWrapEl.scrollTop = 0;
        }

        // ---------- Center Snap Guides ----------
        const SNAP_THRESHOLD = 12;
        const activeGuides = { v: false, h: false };

        canvas.on('object:moving', e => {
            const obj = e.target;
            if (!obj) return;
            const center = obj.getCenterPoint();
            const midX = canvas.getWidth() / 2;
            const midY = canvas.getHeight() / 2;
            let snappedX = center.x;
            let snappedY = center.y;

            activeGuides.v = Math.abs(center.x - midX) <= SNAP_THRESHOLD;
            activeGuides.h = Math.abs(center.y - midY) <= SNAP_THRESHOLD;
            if (activeGuides.v) snappedX = midX;
            if (activeGuides.h) snappedY = midY;

            if (activeGuides.v || activeGuides.h) {
                obj.setPositionByOrigin(new fabricRef.Point(snappedX, snappedY), 'center', 'center');
            }
        });

        canvas.on('after:render', () => {
            if (!activeGuides.v && !activeGuides.h) return;
            const ctx = canvas.getContext();
            ctx.save();
            ctx.strokeStyle = '#26a69a';
            ctx.lineWidth = 2;
            ctx.setLineDash([10, 8]);
            if (activeGuides.v) {
                const x = canvas.getWidth() / 2;
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, canvas.getHeight());
                ctx.stroke();
            }
            if (activeGuides.h) {
                const y = canvas.getHeight() / 2;
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(canvas.getWidth(), y);
                ctx.stroke();
            }
            ctx.restore();
        });

        function clearGuides() {
            if (activeGuides.v || activeGuides.h) {
                activeGuides.v = false;
                activeGuides.h = false;
                canvas.requestRenderAll();
            }
        }
        canvas.on('mouse:up', clearGuides);
        canvas.on('object:modified', () => {
            clearGuides();
            history.save();
            refreshInspector();
            renderLayers();
        });

        // Flatten curved Normal text temporarily while inline-editing so cursor aligns cleanly
        canvas.on('text:editing:entered', e => {
            const obj = e.target;
            if (obj && !obj.tuluObject && obj.curveSettings && obj.curveSettings.mode !== 'none') {
                obj._savedCurveDuringEdit = { ...obj.curveSettings };
                window.TuluPosterCurve.applyCurveToObject(obj, { mode: 'none', strength: 0, flip: false }, fabricRef);
                canvas.requestRenderAll();
            }
        });

        canvas.on('text:editing:entered', e => {
            const obj = e.target;
            if (obj && obj.posterPlaceholder && window.TuluPosterGreeting && !window.TuluPosterGreeting.isPainting()) {
                obj.posterPlaceholder = false;
                obj.set('text', '');
                obj.set('opacity', 1);
                canvas.requestRenderAll();
            }
        });

        canvas.on('text:changed', e => {
            const obj = e.target;
            if (!obj || !obj.posterSlot || !shareState) return;
            if (window.TuluPosterGreeting && window.TuluPosterGreeting.isPainting()) return;
            if (obj.posterSlot === 'name' && !obj.tuluObject) shareState.name = obj.text === 'Your name' ? '' : obj.text;
            else if (obj.posterSlot === 'message' && !obj.tuluObject) shareState.message = obj.text;
            else if (obj.posterSlot === 'year') shareState.year = obj.text;
            else return;
            shareState = window.TuluPosterShare.normalize(shareState);
            syncGreetingForm();
            queueShareSync();
        });

        canvas.on('text:editing:exited', e => {
            const obj = e.target;
            if (obj && obj._savedCurveDuringEdit) {
                const saved = obj._savedCurveDuringEdit;
                delete obj._savedCurveDuringEdit;
                window.TuluPosterCurve.applyCurveToObject(obj, saved, fabricRef);
                canvas.requestRenderAll();
            }
            if (obj && obj.posterSlot && shareState && window.TuluPosterGreeting && !window.TuluPosterGreeting.isPainting()) {
                if (obj.posterSlot === 'name' && !obj.tuluObject) {
                    shareState.name = obj.text === 'Your name' ? '' : obj.text;
                } else if (obj.posterSlot === 'message' && !obj.tuluObject) {
                    shareState.message = obj.text;
                } else if (obj.posterSlot === 'year') {
                    shareState.year = obj.text;
                }
                shareState = window.TuluPosterShare.normalize(shareState);
                window.TuluPosterGreeting.sync(canvas, fabricRef, shareState, greetingModel);
                syncGreetingForm();
                queueShareSync();
            }
            history.save();
            renderLayers();
        });

        canvas.on('mouse:dblclick', e => {
            const obj = e.target;
            if (obj && obj.tuluObject) {
                openTuluDrawer(obj);
            }
        });

        // ---------- Inspector & Layers Sync ----------
        function getUserObjects() {
            return canvas.getObjects().filter(o => {
                if (!o || o.isBgOverlay || o.posterDecor) return false;
                if (o.posterSlot && o.visible === false) return false;
                return true;
            });
        }

        function getLayerLabel(obj) {
            if (obj.posterSlot && obj.layerName) return obj.layerName;
            if (obj.layerName) return obj.layerName;
            if (obj.tuluObject) {
                const preview = (obj.tuluKannada || '').trim().replace(/\s+/g, ' ');
                return preview ? `Tulu: ${preview.slice(0, 18)}` : 'Tulu Script';
            }
            if (obj.type === 'i-text' || obj.type === 'text' || obj.type === 'textbox') {
                const txt = (obj.text || '').trim().replace(/\s+/g, ' ');
                return txt ? `Text: ${txt.slice(0, 18)}` : 'Text';
            }
            if (obj.type === 'image') return 'Image';
            if (obj.type === 'circle') return 'Circle';
            if (obj.type === 'rect') return obj.height <= 24 ? 'Divider Line' : 'Rectangle';
            return obj.type || 'Layer';
        }

        function isTextObject(obj) {
            return Boolean(obj && (obj.type === 'i-text' || obj.type === 'text' || obj.type === 'textbox' || obj.posterShaped));
        }

        function isShapeObject(obj) {
            return Boolean(obj && (obj.type === 'rect' || obj.type === 'circle'));
        }

        function isLocked(obj) {
            return Boolean(obj && obj.lockMovementX && obj.lockMovementY);
        }

        function setObjectLocked(obj, locked) {
            if (!obj) return;
            obj.set({
                lockMovementX: locked,
                lockMovementY: locked,
                lockScalingX: locked,
                lockScalingY: locked,
                lockRotation: locked,
                hasControls: !locked
            });
            canvas.requestRenderAll();
        }

        function refreshInspector() {
            const obj = canvas.getActiveObject();
            const isMulti = obj && obj.type === 'activeSelection';

            $('bgPanel').hidden = Boolean(obj);
            $('selectionActions').hidden = !obj;
            $('textPanel').hidden = true;
            $('curvePanel').hidden = true;
            $('effectsPanel').hidden = true;
            $('shapePanel').hidden = true;
            $('imagePanel').hidden = true;

            if (!obj) {
                syncBgInputsFromState();
                return;
            }

            const locked = isLocked(obj);
            $('lockBtn').setAttribute('aria-pressed', String(locked));
            $('lockBtn').textContent = locked ? 'Unlock' : 'Lock';
            $('tuluBadge').hidden = !obj.tuluObject;
            $('selectionTitle').textContent = isMulti ? 'Multiple Layers' : getLayerLabel(obj);

            if (isMulti) return;

            if (isTextObject(obj)) {
                $('textPanel').hidden = false;
                $('curvePanel').hidden = Boolean(obj.posterSlot);
                $('effectsPanel').hidden = Boolean(obj.posterSlot);

                const isTulu = Boolean(obj.tuluObject);
                $('tuluEditRow').hidden = !isTulu;
                $('tuluFontRow').hidden = !isTulu || Boolean(obj.posterSlot);
                $('normalFontRow').hidden = isTulu || Boolean(obj.posterSlot);
                $('normalStyleRow').hidden = isTulu || Boolean(obj.posterSlot);

                if (isTulu) {
                    $('tuluFontSelect').value = obj.tuluFont || 'baravu';
                } else {
                    const knownFont = NORMAL_FONTS.some(f => f.value === obj.fontFamily);
                    $('normalFontSelect').value = knownFont ? obj.fontFamily : 'Inter';
                    $('boldBtn').setAttribute('aria-pressed', String(obj.fontWeight === 'bold' || Number(obj.fontWeight) >= 700));
                    $('italicBtn').setAttribute('aria-pressed', String(obj.fontStyle === 'italic'));
                    $('underlineBtn').setAttribute('aria-pressed', String(Boolean(obj.underline)));
                }

                $('textColorInput').value = rgbToHex(obj.fill, '#ffffff');
                const size = Math.round(obj.fontSize || 72);
                $('fontSizeRange').value = String(size);
                $('fontSizeVal').textContent = String(size);

                studioEl.querySelectorAll('[data-action="text-align"]').forEach(btn => {
                    btn.setAttribute('aria-pressed', String(btn.dataset.value === (obj.textAlign || 'center')));
                });

                const charSpacing = Math.round(obj.charSpacing || 0);
                $('charSpacingRange').value = String(charSpacing);
                $('charSpacingVal').textContent = String(charSpacing);

                const lh = Number(obj.lineHeight || 1.3);
                $('lineHeightRange').value = String(lh);
                $('lineHeightVal').textContent = lh.toFixed(2).replace(/0$/, '');

                // Curve controls
                const curve = window.TuluPosterCurve.normalizeCurveSettings(obj.curveSettings);
                $('curveRange').value = String(curve.mode === 'none' ? 0 : curve.strength);
                $('curveVal').textContent = curve.mode === 'circle' ? 'Circle' : String(curve.strength);
                $('fullCircleCheck').checked = curve.mode === 'circle';
                $('flipCurveCheck').checked = Boolean(curve.flip);

                // Stroke & Shadow
                $('strokeColorInput').value = rgbToHex(obj.stroke, '#000000');
                const sw = Number(obj.strokeWidth || 0);
                $('strokeWidthRange').value = String(sw);
                $('strokeWidthVal').textContent = `${sw}px`;

                const hasShadow = Boolean(obj.shadow);
                $('shadowEnableCheck').checked = hasShadow;
                $('shadowControls').hidden = !hasShadow;
                if (hasShadow) {
                    $('shadowColorInput').value = rgbToHex(obj.shadow.color, '#000000');
                    $('shadowBlurRange').value = String(Math.round(obj.shadow.blur || 0));
                    $('shadowBlurVal').textContent = String(Math.round(obj.shadow.blur || 0));
                    $('shadowXRange').value = String(Math.round(obj.shadow.offsetX || 0));
                    $('shadowXVal').textContent = String(Math.round(obj.shadow.offsetX || 0));
                    $('shadowYRange').value = String(Math.round(obj.shadow.offsetY || 0));
                    $('shadowYVal').textContent = String(Math.round(obj.shadow.offsetY || 0));
                }

                const op = Math.round((obj.opacity ?? 1) * 100);
                $('textOpacityRange').value = String(op);
                $('textOpacityVal').textContent = `${op}%`;

                const hasTextBg = Boolean(obj.backgroundColor);
                $('textBgEnableCheck').checked = hasTextBg;
                $('textBgControls').hidden = !hasTextBg;
                if (hasTextBg) {
                    $('textBgColorInput').value = rgbToHex(obj.backgroundColor, '#000000');
                    const pad = Math.round(obj.boxBgPadding ?? 0);
                    const rad = Math.round(obj.boxBgRadius ?? 0);
                    $('textBgPaddingRange').value = String(pad);
                    $('textBgPaddingVal').textContent = `${pad}px`;
                    $('textBgRadiusRange').value = String(rad);
                    $('textBgRadiusVal').textContent = `${rad}px`;
                } else {
                    $('textBgPaddingRange').value = '18';
                    $('textBgPaddingVal').textContent = '18px';
                    $('textBgRadiusRange').value = '12';
                    $('textBgRadiusVal').textContent = '12px';
                }
            } else if (isShapeObject(obj)) {
                $('shapePanel').hidden = false;
                $('shapeFillInput').value = rgbToHex(obj.fill, '#26a69a');
                $('shapeStrokeInput').value = rgbToHex(obj.stroke, '#ffffff');
                const sw = Math.round(obj.strokeWidth || 0);
                $('shapeStrokeWidthRange').value = String(sw);
                $('shapeStrokeWidthVal').textContent = `${sw}px`;

                const isRect = obj.type === 'rect';
                $('shapeRadiusRow').hidden = !isRect;
                if (isRect) {
                    const rx = Math.round(obj.rx || 0);
                    $('shapeRadiusRange').value = String(rx);
                    $('shapeRadiusVal').textContent = `${rx}px`;
                }

                const op = Math.round((obj.opacity ?? 1) * 100);
                $('shapeOpacityRange').value = String(op);
                $('shapeOpacityVal').textContent = `${op}%`;
            } else if (obj.type === 'image') {
                $('imagePanel').hidden = false;
                const op = Math.round((obj.opacity ?? 1) * 100);
                $('imgOpacityRange').value = String(op);
                $('imgOpacityVal').textContent = `${op}%`;
                $('imgCircleClipBtn').setAttribute('aria-pressed', String(Boolean(obj.clipPath)));
            }
        }

        function renderLayers() {
            const listEl = $('layersList');
            const objs = getUserObjects();
            $('layerCount').textContent = String(objs.length);
            if (!objs.length) {
                listEl.innerHTML = '<div class="tp-layers-empty">No layers yet. Add Tulu text, normal text, images, or shapes.</div>';
                return;
            }
            const active = canvas.getActiveObject();
            // Render top-most layer first
            const items = objs.slice().reverse().map((obj, revIdx) => {
                const realIdx = objs.length - 1 - revIdx;
                const isSelected = obj === active;
                const badge = obj.tuluObject ? '<span class="tp-badge">T</span>' : '';
                const lockMark = isLocked(obj) ? '🔒' : '🔓';
                return `
                    <div class="tp-layer-item${isSelected ? ' tp-active' : ''}" data-layer-idx="${realIdx}">
                        ${badge}
                        <span class="tp-layer-name">${escapeHtml(getLayerLabel(obj))}</span>
                        <span class="tp-layer-actions">
                            <button type="button" data-layer-action="up" data-layer-idx="${realIdx}" title="Move Up">↑</button>
                            <button type="button" data-layer-action="down" data-layer-idx="${realIdx}" title="Move Down">↓</button>
                            <button type="button" data-layer-action="lock" data-layer-idx="${realIdx}" title="Toggle Lock">${lockMark}</button>
                            <button type="button" data-layer-action="delete" data-layer-idx="${realIdx}" title="Delete">×</button>
                        </span>
                    </div>
                `;
            }).join('');
            listEl.innerHTML = items;
        }

        function handleSelectionChange() {
            const obj = canvas.getActiveObject();
            if (drawer.isOpen()) {
                if (obj && obj.tuluObject) {
                    if (drawer.getActiveObject() !== obj) {
                        openTuluDrawer(obj);
                    }
                } else {
                    drawer.close();
                }
            }
            refreshInspector();
            renderLayers();
        }

        canvas.on('selection:created', handleSelectionChange);
        canvas.on('selection:updated', handleSelectionChange);
        canvas.on('selection:cleared', handleSelectionChange);

        // ---------- Add Elements ----------
        function addTuluText() {
            const fontKey = defaultTuluFont;
            const family = window.TuluPosterTuluText.getFontFamily(fontKey, customFontMap);
            const customEntry = customFontMap && customFontMap[fontKey];
            const loadReg = customEntry && customEntry.url
                ? window.TuluPosterTuluText.registerFontFace(family, customEntry.url)
                : Promise.resolve();

            loadReg
                .then(() => window.TuluPosterTuluText.ensureFontLoaded(family, 88, fabricRef))
                .then(() => {
                    const obj = window.TuluPosterTuluText.createTuluTextObject({
                        kannada: window.TuluPosterTuluText.DEFAULT_TULU_KANNADA,
                        fontKey,
                        fontFamily: family,
                        fontSize: Math.round(canvas.getWidth() * 0.085),
                        fill: '#ffffff',
                        left: canvas.getWidth() / 2,
                        top: canvas.getHeight() * 0.44,
                        fabricLib: fabricRef
                    });
                    canvas.add(obj);
                    canvas.setActiveObject(obj);
                    canvas.requestRenderAll();
                    history.save();
                    refreshInspector();
                    renderLayers();
                    openTuluDrawer(obj);
                });
        }

        function addNormalText() {
            drawer.close();
            const family = 'Inter';
            window.TuluPosterTuluText.ensureFontLoaded(family, 64, fabricRef).then(() => {
                const obj = new fabricRef.IText('Your Text Here', {
                    left: canvas.getWidth() / 2,
                    top: canvas.getHeight() * 0.56,
                    originX: 'center',
                    originY: 'center',
                    fontFamily: family,
                    fontSize: Math.round(canvas.getWidth() * 0.062),
                    fill: '#ffffff',
                    textAlign: 'center',
                    lineHeight: 1.3,
                    paintFirst: 'stroke'
                });
                obj.curveSettings = { mode: 'none', strength: 0, flip: false };
                window.TuluPosterCurve.attachTextEnhancements(obj);
                canvas.add(obj);
                canvas.setActiveObject(obj);
                canvas.requestRenderAll();
                history.save();
                refreshInspector();
                renderLayers();
            });
        }

        function addImageFiles(fileList) {
            const files = Array.from(fileList || []).filter(f => f && f.type.startsWith('image/'));
            if (!files.length) return;
            drawer.close();
            let loadedCount = 0;

            files.forEach((file, idx) => {
                const reader = new FileReader();
                reader.onload = ev => {
                    fabricRef.Image.fromURL(ev.target.result, img => {
                        if (!img) return;
                        const maxDim = Math.min(canvas.getWidth(), canvas.getHeight()) * 0.52;
                        const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
                        const offset = (idx % 5) * 28;
                        img.set({
                            left: canvas.getWidth() / 2 + offset,
                            top: canvas.getHeight() / 2 + offset,
                            originX: 'center',
                            originY: 'center',
                            scaleX: scale,
                            scaleY: scale
                        });
                        img.layerName = file.name.replace(/\.[^.]+$/, '').slice(0, 22);
                        canvas.add(img);
                        canvas.setActiveObject(img);
                        canvas.requestRenderAll();
                        loadedCount++;
                        if (loadedCount === files.length) {
                            history.save();
                            refreshInspector();
                            renderLayers();
                        }
                    });
                };
                reader.readAsDataURL(file);
            });
        }

        function addShape(kind) {
            drawer.close();
            const cx = canvas.getWidth() / 2;
            const cy = canvas.getHeight() / 2;
            let shape;
            if (kind === 'rect') {
                shape = new fabricRef.Rect({
                    left: cx,
                    top: cy,
                    originX: 'center',
                    originY: 'center',
                    width: Math.round(canvas.getWidth() * 0.36),
                    height: Math.round(canvas.getHeight() * 0.22),
                    fill: '#26a69a',
                    rx: 16,
                    ry: 16
                });
                shape.layerName = 'Rectangle';
            } else if (kind === 'circle') {
                shape = new fabricRef.Circle({
                    left: cx,
                    top: cy,
                    originX: 'center',
                    originY: 'center',
                    radius: Math.round(Math.min(canvas.getWidth(), canvas.getHeight()) * 0.16),
                    fill: '#f59e0b'
                });
                shape.layerName = 'Circle';
            } else {
                shape = new fabricRef.Rect({
                    left: cx,
                    top: cy,
                    originX: 'center',
                    originY: 'center',
                    width: Math.round(canvas.getWidth() * 0.55),
                    height: 8,
                    fill: '#ffffff',
                    rx: 4,
                    ry: 4
                });
                shape.layerName = 'Divider Line';
            }
            canvas.add(shape);
            canvas.setActiveObject(shape);
            canvas.requestRenderAll();
            history.save();
            refreshInspector();
            renderLayers();
        }

        // ---------- Wire Left Rail & Top Bar ----------
        $('addTuluTextBtn').addEventListener('click', addTuluText);
        $('addNormalTextBtn').addEventListener('click', addNormalText);
        $('addRectBtn').addEventListener('click', () => addShape('rect'));
        $('addCircleBtn').addEventListener('click', () => addShape('circle'));
        $('addLineBtn').addEventListener('click', () => addShape('line'));

        $('addImagesBtn').addEventListener('click', () => $('overlayImagesInput').click());
        $('overlayImagesInput').addEventListener('change', e => {
            addImageFiles(e.target.files);
            e.target.value = '';
        });

        $('focusBgBtn').addEventListener('click', () => {
            drawer.close();
            canvas.discardActiveObject();
            canvas.requestRenderAll();
            refreshInspector();
            renderLayers();
        });

        // Drag and drop image files onto stage
        stageWrapEl.addEventListener('dragover', e => {
            e.preventDefault();
            stageWrapEl.classList.add('tp-drag-over');
        });
        stageWrapEl.addEventListener('dragleave', e => {
            if (!stageWrapEl.contains(e.relatedTarget)) {
                stageWrapEl.classList.remove('tp-drag-over');
            }
        });
        stageWrapEl.addEventListener('drop', e => {
            e.preventDefault();
            stageWrapEl.classList.remove('tp-drag-over');
            if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
                addImageFiles(e.dataTransfer.files);
            }
        });

        // Preset switching
        $('presetSelect').addEventListener('change', e => {
            const key = e.target.value;
            if (!PRESETS[key]) return;
            currentPresetKey = key;
            const p = PRESETS[key];
            canvas.setWidth(p.width);
            canvas.setHeight(p.height);
            lastDisplayW = 0;
            lastDisplayH = 0;
            scaleBgImageToCover();
            if (bgState.mode === 'gradient') {
                applyBackground(false);
            } else if (bgState.mode === 'photo' && bgState.dimOpacity > 0) {
                ensureBgOverlay(bgState.dimOpacity / 100);
            }
            fitCanvasToStage();
            canvas.requestRenderAll();
            onPresetChanged();
            history.save();
        });

        $('undoBtn').addEventListener('click', () => history.undo());
        $('redoBtn').addEventListener('click', () => history.redo());

        function resetCanvas(skipConfirm = false) {
            if (shareState && shareState.template && window.TuluPosterShare) {
                if (!skipConfirm && !confirm('Reset this greeting to the template?')) return;
                drawer.close();
                const fresh = window.TuluPosterShare.defaults(shareState.template, currentPresetKey);
                applyShareState(fresh, { record: true, writeUrl: true });
                return;
            }
            if (!skipConfirm && getUserObjects().length > 0 && !confirm('Clear all layers and reset the poster?')) {
                return;
            }
            drawer.close();
            canvas.clear();
            bgState.mode = 'solid';
            bgState.color = '#1b2838';
            bgState.dimOpacity = 0;
            bgState.hasPhoto = false;
            canvas.setBackgroundColor(bgState.color, () => {
                canvas.renderAll();
                syncBgInputsFromState();
                refreshInspector();
                renderLayers();
                history.save();
            });
        }
        $('clearCanvasBtn').addEventListener('click', () => resetCanvas(false));

        // ---------- Background Controls ----------
        studioEl.querySelectorAll('[data-action="bg-mode"]').forEach(btn => {
            btn.addEventListener('click', () => {
                setBgModeUI(btn.dataset.value);
                if (btn.dataset.value !== 'photo') {
                    applyBackground(true);
                }
            });
        });

        $('bgColorInput').addEventListener('input', e => {
            bgState.mode = 'solid';
            bgState.color = e.target.value;
            applyBackground(true);
        });

        studioEl.querySelectorAll('[data-action="bg-swatch"]').forEach(btn => {
            btn.addEventListener('click', () => {
                bgState.mode = 'solid';
                bgState.color = btn.dataset.color;
                $('bgColorInput').value = bgState.color;
                applyBackground(true);
            });
        });

        $('bgGrad1Input').addEventListener('input', e => {
            bgState.grad1 = e.target.value;
            applyBackground(true);
        });
        $('bgGrad2Input').addEventListener('input', e => {
            bgState.grad2 = e.target.value;
            applyBackground(true);
        });
        $('bgGradAngleSelect').addEventListener('change', e => {
            bgState.gradAngle = Number(e.target.value);
            applyBackground(true);
        });

        $('uploadBgPhotoBtn').addEventListener('click', () => $('bgPhotoInput').click());
        $('bgPhotoInput').addEventListener('change', e => {
            const file = e.target.files && e.target.files[0];
            e.target.value = '';
            if (!file) return;
            const reader = new FileReader();
            reader.onload = ev => {
                fabricRef.Image.fromURL(ev.target.result, img => {
                    if (!img) return;
                    bgState.mode = 'photo';
                    bgState.hasPhoto = true;
                    canvas.setBackgroundImage(img, () => {
                        scaleBgImageToCover();
                        ensureBgOverlay(bgState.dimOpacity / 100);
                        $('removeBgPhotoBtn').hidden = false;
                        canvas.renderAll();
                        history.save();
                    });
                });
            };
            reader.readAsDataURL(file);
        });

        $('removeBgPhotoBtn').addEventListener('click', () => {
            bgState.hasPhoto = false;
            bgState.dimOpacity = 0;
            $('bgDimRange').value = '0';
            $('bgDimVal').textContent = '0%';
            $('removeBgPhotoBtn').hidden = true;
            canvas.setBackgroundImage(null, () => {
                ensureBgOverlay(0);
                setBgModeUI('solid');
                applyBackground(true);
            });
        });

        $('bgDimRange').addEventListener('input', e => {
            bgState.dimOpacity = Number(e.target.value);
            $('bgDimVal').textContent = `${bgState.dimOpacity}%`;
            ensureBgOverlay(bgState.dimOpacity / 100);
            canvas.requestRenderAll();
            history.saveDebounced(200);
        });

        // ---------- Selection Actions ----------
        function keepBgOverlayAtBottom() {
            const overlay = getBgOverlay();
            if (overlay) canvas.sendToBack(overlay);
        }

        $('bringForwardBtn').addEventListener('click', () => {
            const obj = canvas.getActiveObject();
            if (!obj) return;
            canvas.bringForward(obj);
            keepBgOverlayAtBottom();
            canvas.requestRenderAll();
            renderLayers();
            history.save();
        });

        $('sendBackwardBtn').addEventListener('click', () => {
            const obj = canvas.getActiveObject();
            if (!obj) return;
            canvas.sendBackwards(obj);
            keepBgOverlayAtBottom();
            canvas.requestRenderAll();
            renderLayers();
            history.save();
        });

        $('duplicateBtn').addEventListener('click', () => {
            const obj = canvas.getActiveObject();
            if (!obj || obj.type === 'activeSelection') return;
            obj.clone(cloned => {
                cloned.set({
                    left: (obj.left || 0) + 32,
                    top: (obj.top || 0) + 32
                });
                if (obj.tuluObject) {
                    cloned.tuluObject = true;
                    cloned.tuluKannada = obj.tuluKannada;
                    cloned.tuluFont = obj.tuluFont;
                    cloned.editable = false;
                }
                if (cloned.posterSlot) {
                    delete cloned.posterSlot;
                    cloned.layerName = 'Copy';
                }
                if (isTextObject(cloned)) {
                    window.TuluPosterCurve.attachTextEnhancements(cloned);
                    if (cloned.boxBgPadding > 0) cloned.objectCaching = false;
                }
                if (obj.curveSettings) {
                    cloned.curveSettings = { ...obj.curveSettings };
                    if (cloned.curveSettings.mode !== 'none') {
                        window.TuluPosterCurve.applyCurveToObject(cloned, cloned.curveSettings, fabricRef);
                    }
                }
                canvas.add(cloned);
                canvas.setActiveObject(cloned);
                canvas.requestRenderAll();
                refreshInspector();
                renderLayers();
                history.save();
            }, window.TuluPosterHistory.CUSTOM_PROPS);
        });

        $('lockBtn').addEventListener('click', () => {
            const obj = canvas.getActiveObject();
            if (!obj) return;
            setObjectLocked(obj, !isLocked(obj));
            refreshInspector();
            renderLayers();
            history.save();
        });

        function deleteSelected() {
            const active = canvas.getActiveObjects();
            if (!active.length) return;
            if (active.some(o => o.posterSlot)) {
                showStudioToast('That line is part of the greeting. Clear it in the Greeting panel.');
                return;
            }
            drawer.close();
            active.forEach(o => {
                if (!o.isBgOverlay) canvas.remove(o);
            });
            canvas.discardActiveObject();
            canvas.requestRenderAll();
            refreshInspector();
            renderLayers();
            history.save();
        }
        $('deleteBtn').addEventListener('click', deleteSelected);

        // ---------- Text Inspector Wiring ----------
        function reCurveIfNeeded(obj) {
            if (obj && obj.curveSettings && obj.curveSettings.mode !== 'none') {
                window.TuluPosterCurve.applyCurveToObject(obj, obj.curveSettings, fabricRef);
            }
        }

        $('openTuluKeyboardBtn').addEventListener('click', () => {
            const obj = canvas.getActiveObject();
            if (obj && obj.tuluObject) openTuluDrawer(obj);
        });

        $('tuluFontSelect').addEventListener('change', e => {
            const obj = canvas.getActiveObject();
            if (!obj || !obj.tuluObject) return;
            const fontKey = e.target.value;
            drawer.syncFontFromInspector(fontKey);
            window.TuluPosterTuluText.setTuluObjectFont(obj, fontKey, {
                canvas,
                customFontMap,
                fabricLib: fabricRef
            }).then(() => history.save());
        });

        $('normalFontSelect').addEventListener('change', e => {
            const obj = canvas.getActiveObject();
            if (!obj || obj.tuluObject || !isTextObject(obj)) return;
            const family = e.target.value;
            window.TuluPosterTuluText.ensureFontLoaded(family, obj.fontSize || 64, fabricRef).then(() => {
                obj.set('fontFamily', family);
                reCurveIfNeeded(obj);
                canvas.requestRenderAll();
                history.save();
            });
        });

        $('textColorInput').addEventListener('input', e => {
            const obj = canvas.getActiveObject();
            if (!isTextObject(obj)) return;
            obj.set('fill', e.target.value);
            if (obj.posterSlot === 'name' && greetingModel.slots && greetingModel.slots.from) {
                greetingModel.slots.from.set('fill', e.target.value);
            }
            captureSlotPaint(obj);
            if (shareState && shareState.script === 'unicode' && obj.posterSlot && window.TuluPosterGreeting) {
                window.TuluPosterGreeting.sync(canvas, fabricRef, shareState, greetingModel);
            }
            canvas.requestRenderAll();
            history.saveDebounced(200);
        });

        $('fontSizeRange').addEventListener('input', e => {
            const obj = canvas.getActiveObject();
            if (!isTextObject(obj)) return;
            const size = Number(e.target.value);
            $('fontSizeVal').textContent = String(size);
            obj.set('fontSize', size);
            reCurveIfNeeded(obj);
            captureSlotPaint(obj);
            if (obj.posterSlot && window.TuluPosterGreeting && shareState) {
                if (shareState.script === 'unicode') {
                    window.TuluPosterGreeting.sync(canvas, fabricRef, shareState, greetingModel);
                } else {
                    window.TuluPosterGreeting.layout(canvas, shareState, greetingModel);
                }
            }
            canvas.requestRenderAll();
            history.saveDebounced(200);
        });

        $('boldBtn').addEventListener('click', () => {
            const obj = canvas.getActiveObject();
            if (!isTextObject(obj) || obj.tuluObject) return;
            const next = obj.fontWeight === 'bold' ? 'normal' : 'bold';
            obj.set('fontWeight', next);
            $('boldBtn').setAttribute('aria-pressed', String(next === 'bold'));
            reCurveIfNeeded(obj);
            canvas.requestRenderAll();
            history.save();
        });

        $('italicBtn').addEventListener('click', () => {
            const obj = canvas.getActiveObject();
            if (!isTextObject(obj) || obj.tuluObject) return;
            const next = obj.fontStyle === 'italic' ? 'normal' : 'italic';
            obj.set('fontStyle', next);
            $('italicBtn').setAttribute('aria-pressed', String(next === 'italic'));
            canvas.requestRenderAll();
            history.save();
        });

        $('underlineBtn').addEventListener('click', () => {
            const obj = canvas.getActiveObject();
            if (!isTextObject(obj) || obj.tuluObject) return;
            const next = !obj.underline;
            obj.set('underline', next);
            $('underlineBtn').setAttribute('aria-pressed', String(next));
            canvas.requestRenderAll();
            history.save();
        });

        studioEl.querySelectorAll('[data-action="text-align"]').forEach(btn => {
            btn.addEventListener('click', () => {
                const obj = canvas.getActiveObject();
                if (!isTextObject(obj)) return;
                obj.set('textAlign', btn.dataset.value);
                studioEl.querySelectorAll('[data-action="text-align"]').forEach(b => {
                    b.setAttribute('aria-pressed', String(b === btn));
                });
                canvas.requestRenderAll();
                history.save();
            });
        });

        $('charSpacingRange').addEventListener('input', e => {
            const obj = canvas.getActiveObject();
            if (!isTextObject(obj)) return;
            const val = Number(e.target.value);
            $('charSpacingVal').textContent = String(val);
            obj.set('charSpacing', val);
            reCurveIfNeeded(obj);
            canvas.requestRenderAll();
            history.saveDebounced(200);
        });

        $('lineHeightRange').addEventListener('input', e => {
            const obj = canvas.getActiveObject();
            if (!isTextObject(obj)) return;
            const val = Number(e.target.value);
            $('lineHeightVal').textContent = val.toFixed(2).replace(/0$/, '');
            obj.set('lineHeight', val);
            canvas.requestRenderAll();
            history.saveDebounced(200);
        });

        // ---------- Curve Controls ----------
        function applyCurveFromUI(saveNow = false) {
            const obj = canvas.getActiveObject();
            if (!isTextObject(obj)) return;
            const isCircle = $('fullCircleCheck').checked;
            const strength = Number($('curveRange').value);
            const flip = $('flipCurveCheck').checked;
            const mode = isCircle ? 'circle' : (strength === 0 ? 'none' : 'arc');

            $('curveVal').textContent = isCircle ? 'Circle' : String(strength);
            window.TuluPosterCurve.applyCurveToObject(obj, { mode, strength, flip }, fabricRef);
            canvas.requestRenderAll();
            if (saveNow) history.save();
            else history.saveDebounced(200);
        }

        $('curveRange').addEventListener('input', () => applyCurveFromUI(false));
        $('fullCircleCheck').addEventListener('change', () => {
            if ($('fullCircleCheck').checked && Number($('curveRange').value) === 0) {
                $('curveRange').value = '50';
            }
            applyCurveFromUI(true);
        });
        $('flipCurveCheck').addEventListener('change', () => applyCurveFromUI(true));
        $('resetCurveBtn').addEventListener('click', () => {
            $('curveRange').value = '0';
            $('fullCircleCheck').checked = false;
            $('flipCurveCheck').checked = false;
            applyCurveFromUI(true);
        });

        // ---------- Stroke, Shadow & Opacity (Text) ----------
        function updateTextStroke() {
            const obj = canvas.getActiveObject();
            if (!isTextObject(obj)) return;
            const width = Number($('strokeWidthRange').value);
            $('strokeWidthVal').textContent = `${width}px`;
            obj.set({
                stroke: width > 0 ? $('strokeColorInput').value : '',
                strokeWidth: width,
                paintFirst: 'stroke'
            });
            canvas.requestRenderAll();
            history.saveDebounced(200);
        }
        $('strokeColorInput').addEventListener('input', updateTextStroke);
        $('strokeWidthRange').addEventListener('input', updateTextStroke);

        function updateTextShadow(saveNow = false) {
            const obj = canvas.getActiveObject();
            if (!isTextObject(obj)) return;
            const enabled = $('shadowEnableCheck').checked;
            $('shadowControls').hidden = !enabled;
            if (!enabled) {
                obj.set('shadow', null);
            } else {
                const blur = Number($('shadowBlurRange').value);
                const ox = Number($('shadowXRange').value);
                const oy = Number($('shadowYRange').value);
                $('shadowBlurVal').textContent = String(blur);
                $('shadowXVal').textContent = String(ox);
                $('shadowYVal').textContent = String(oy);
                obj.set('shadow', new fabricRef.Shadow({
                    color: $('shadowColorInput').value,
                    blur,
                    offsetX: ox,
                    offsetY: oy
                }));
            }
            canvas.requestRenderAll();
            if (saveNow) history.save();
            else history.saveDebounced(200);
        }
        $('shadowEnableCheck').addEventListener('change', () => updateTextShadow(true));
        $('shadowColorInput').addEventListener('input', () => updateTextShadow(false));
        $('shadowBlurRange').addEventListener('input', () => updateTextShadow(false));
        $('shadowXRange').addEventListener('input', () => updateTextShadow(false));
        $('shadowYRange').addEventListener('input', () => updateTextShadow(false));

        $('textOpacityRange').addEventListener('input', e => {
            const obj = canvas.getActiveObject();
            if (!isTextObject(obj)) return;
            const pct = Number(e.target.value);
            $('textOpacityVal').textContent = `${pct}%`;
            obj.set('opacity', pct / 100);
            canvas.requestRenderAll();
            history.saveDebounced(200);
        });

        function updateTextBoxBg(saveNow = false) {
            const obj = canvas.getActiveObject();
            if (!isTextObject(obj)) return;
            const enabled = $('textBgEnableCheck').checked;
            $('textBgControls').hidden = !enabled;
            if (!enabled) {
                obj.set({
                    backgroundColor: '',
                    boxBgPadding: 0,
                    boxBgRadius: 0,
                    objectCaching: true,
                    dirty: true
                });
            } else {
                const pad = Number($('textBgPaddingRange').value);
                const rad = Number($('textBgRadiusRange').value);
                $('textBgPaddingVal').textContent = `${pad}px`;
                $('textBgRadiusVal').textContent = `${rad}px`;
                obj.set({
                    backgroundColor: $('textBgColorInput').value,
                    boxBgPadding: pad,
                    boxBgRadius: rad,
                    objectCaching: pad === 0,
                    dirty: true
                });
            }
            canvas.requestRenderAll();
            if (saveNow) history.save();
            else history.saveDebounced(200);
        }
        $('textBgEnableCheck').addEventListener('change', () => updateTextBoxBg(true));
        $('textBgColorInput').addEventListener('input', () => updateTextBoxBg(false));
        $('textBgPaddingRange').addEventListener('input', () => updateTextBoxBg(false));
        $('textBgRadiusRange').addEventListener('input', () => updateTextBoxBg(false));

        // ---------- Shape Panel Wiring ----------
        $('shapeFillInput').addEventListener('input', e => {
            const obj = canvas.getActiveObject();
            if (!isShapeObject(obj)) return;
            obj.set('fill', e.target.value);
            canvas.requestRenderAll();
            history.saveDebounced(200);
        });
        $('shapeStrokeInput').addEventListener('input', e => {
            const obj = canvas.getActiveObject();
            if (!isShapeObject(obj)) return;
            obj.set('stroke', e.target.value);
            canvas.requestRenderAll();
            history.saveDebounced(200);
        });
        $('shapeStrokeWidthRange').addEventListener('input', e => {
            const obj = canvas.getActiveObject();
            if (!isShapeObject(obj)) return;
            const w = Number(e.target.value);
            $('shapeStrokeWidthVal').textContent = `${w}px`;
            obj.set('strokeWidth', w);
            canvas.requestRenderAll();
            history.saveDebounced(200);
        });
        $('shapeRadiusRange').addEventListener('input', e => {
            const obj = canvas.getActiveObject();
            if (!obj || obj.type !== 'rect') return;
            const r = Number(e.target.value);
            $('shapeRadiusVal').textContent = `${r}px`;
            obj.set({ rx: r, ry: r });
            canvas.requestRenderAll();
            history.saveDebounced(200);
        });
        $('shapeOpacityRange').addEventListener('input', e => {
            const obj = canvas.getActiveObject();
            if (!isShapeObject(obj)) return;
            const pct = Number(e.target.value);
            $('shapeOpacityVal').textContent = `${pct}%`;
            obj.set('opacity', pct / 100);
            canvas.requestRenderAll();
            history.saveDebounced(200);
        });

        // ---------- Image Panel Wiring ----------
        $('imgOpacityRange').addEventListener('input', e => {
            const obj = canvas.getActiveObject();
            if (!obj || obj.type !== 'image') return;
            const pct = Number(e.target.value);
            $('imgOpacityVal').textContent = `${pct}%`;
            obj.set('opacity', pct / 100);
            canvas.requestRenderAll();
            history.saveDebounced(200);
        });
        $('imgFlipXBtn').addEventListener('click', () => {
            const obj = canvas.getActiveObject();
            if (!obj || obj.type !== 'image') return;
            obj.set('flipX', !obj.flipX);
            canvas.requestRenderAll();
            history.save();
        });
        $('imgFlipYBtn').addEventListener('click', () => {
            const obj = canvas.getActiveObject();
            if (!obj || obj.type !== 'image') return;
            obj.set('flipY', !obj.flipY);
            canvas.requestRenderAll();
            history.save();
        });
        $('imgCircleClipBtn').addEventListener('click', () => {
            const obj = canvas.getActiveObject();
            if (!obj || obj.type !== 'image') return;
            if (obj.clipPath) {
                obj.set('clipPath', null);
                $('imgCircleClipBtn').setAttribute('aria-pressed', 'false');
            } else {
                const r = Math.min(obj.width, obj.height) / 2;
                obj.set('clipPath', new fabricRef.Circle({
                    radius: r,
                    originX: 'center',
                    originY: 'center'
                }));
                $('imgCircleClipBtn').setAttribute('aria-pressed', 'true');
            }
            obj.dirty = true;
            canvas.requestRenderAll();
            history.save();
        });
        $('imgFitBtn').addEventListener('click', () => {
            const obj = canvas.getActiveObject();
            if (!obj || obj.type !== 'image') return;
            const scale = Math.min(canvas.getWidth() / obj.width, canvas.getHeight() / obj.height);
            obj.set({
                left: canvas.getWidth() / 2,
                top: canvas.getHeight() / 2,
                originX: 'center',
                originY: 'center',
                scaleX: scale,
                scaleY: scale,
                angle: 0
            });
            obj.setCoords();
            canvas.requestRenderAll();
            history.save();
        });

        // ---------- Layers Panel Click Delegation ----------
        $('layersList').addEventListener('click', e => {
            const actionBtn = e.target.closest('button[data-layer-action]');
            const row = e.target.closest('[data-layer-idx]');
            if (!row) return;
            const objs = getUserObjects();
            const obj = objs[Number(row.dataset.layerIdx)];
            if (!obj) return;

            if (actionBtn) {
                e.stopPropagation();
                const action = actionBtn.dataset.layerAction;
                if (action === 'up') {
                    canvas.bringForward(obj);
                    keepBgOverlayAtBottom();
                } else if (action === 'down') {
                    canvas.sendBackwards(obj);
                    keepBgOverlayAtBottom();
                } else if (action === 'lock') {
                    setObjectLocked(obj, !isLocked(obj));
                } else if (action === 'delete') {
                    if (obj.posterSlot) {
                        showStudioToast('That line is part of the greeting. Clear it in the Greeting panel.');
                        return;
                    }
                    if (drawer.getActiveObject() === obj) drawer.close();
                    canvas.remove(obj);
                    if (canvas.getActiveObject() === obj) canvas.discardActiveObject();
                }
                canvas.requestRenderAll();
                refreshInspector();
                renderLayers();
                history.save();
                return;
            }

            canvas.setActiveObject(obj);
            canvas.requestRenderAll();
            refreshInspector();
            renderLayers();
        });

        // ---------- Export (PNG / JPG / Clipboard / CustomEvent / postMessage) ----------
        function dataUrlToBlob(dataUrl) {
            const [header, b64] = dataUrl.split(',');
            const mime = (header.match(/:(.*?);/) || [])[1] || 'image/png';
            const bin = atob(b64);
            const arr = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            return new Blob([arr], { type: mime });
        }

        function renderCleanDataUrl(format = 'png') {
            const prevActive = canvas.getActiveObject();
            clearGuides();
            canvas.discardActiveObject();
            canvas.renderAll();

            const fabricFormat = format === 'jpg' || format === 'jpeg' ? 'jpeg' : 'png';
            const dataUrl = canvas.toDataURL({
                format: fabricFormat,
                quality: fabricFormat === 'jpeg' ? 0.94 : 1,
                multiplier: 1
            });

            if (prevActive && canvas.getObjects().includes(prevActive)) {
                canvas.setActiveObject(prevActive);
                canvas.requestRenderAll();
            }
            return { dataUrl, format: fabricFormat };
        }

        function emitExport(detail) {
            hostEl.dispatchEvent(new CustomEvent('export', {
                bubbles: true,
                composed: true,
                detail
            }));
            if (window.parent && window.parent !== window) {
                try {
                    window.parent.postMessage({
                        type: 'tulu-poster:export',
                        format: detail.format,
                        dataUrl: detail.dataUrl
                    }, '*');
                } catch {
                    /* cross-origin restriction */
                }
            }
        }

        function deliverExport(dataUrl, fmt, triggerDownload) {
            const blob = dataUrlToBlob(dataUrl);
            if (triggerDownload) {
                const ext = fmt === 'jpeg' ? 'jpg' : 'png';
                const link = document.createElement('a');
                link.href = dataUrl;
                link.download = `tulu-poster.${ext}`;
                link.click();
                showStudioToast(`Downloaded ${ext.toUpperCase()}!`);
            }
            const detail = { dataUrl, blob, format: fmt };
            emitExport(detail);
            return detail;
        }

        function exportImage(format = 'png', triggerDownload = true) {
            try {
                const { dataUrl, format: fmt } = renderCleanDataUrl(format);
                const mime = fmt === 'jpeg' ? 'image/jpeg' : 'image/png';
                if (triggerDownload && typeof window.stampConvert2TuluWatermark === 'function') {
                    return window.stampConvert2TuluWatermark(dataUrl, mime)
                        .then(stamped => deliverExport(stamped, fmt, true))
                        .catch(err => {
                            console.error('tulu-poster: watermark failed', err);
                            return deliverExport(dataUrl, fmt, true);
                        });
                }
                return deliverExport(dataUrl, fmt, triggerDownload);
            } catch (err) {
                console.error('tulu-poster: export failed', err);
                showStudioToast('Export failed — check if any external image blocked CORS.');
                return null;
            }
        }

        $('downloadPngBtn').addEventListener('click', () => exportImage('png', true));
        $('downloadJpgBtn').addEventListener('click', () => exportImage('jpg', true));

        $('copyImgBtn').addEventListener('click', () => {
            try {
                const { dataUrl } = renderCleanDataUrl('png');
                const blob = dataUrlToBlob(dataUrl);
                if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
                    showStudioToast('Clipboard image copy not supported here — use Download PNG.');
                    return;
                }
                navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
                    .then(() => {
                        showStudioToast('Poster copied to clipboard!');
                        emitExport({ dataUrl, blob, format: 'png' });
                    })
                    .catch(() => {
                        showStudioToast('Clipboard blocked — use Download PNG instead.');
                    });
            } catch (err) {
                console.error('tulu-poster: copy failed', err);
                showStudioToast('Copy failed — use Download PNG instead.');
            }
        });

        // ---------- Keyboard Shortcuts ----------
        function onKeydown(e) {
            // Only handle shortcuts when focus isn't inside form inputs or inline Fabric IText
            const target = e.target;
            const inInput = target && (
                target.tagName === 'INPUT' ||
                target.tagName === 'TEXTAREA' ||
                target.tagName === 'SELECT' ||
                target.isContentEditable
            );
            const active = canvas.getActiveObject();
            const isEditingText = Boolean(active && active.isEditing);

            if (e.key === 'Escape') {
                if (drawer.isOpen()) {
                    drawer.close();
                } else if (active && !isEditingText) {
                    canvas.discardActiveObject();
                    canvas.requestRenderAll();
                    refreshInspector();
                    renderLayers();
                }
                return;
            }

            if (inInput || isEditingText || drawer.isOpen()) return;

            const mod = e.metaKey || e.ctrlKey;
            if (mod && e.key.toLowerCase() === 'z') {
                e.preventDefault();
                if (e.shiftKey) history.redo();
                else history.undo();
                return;
            }
            if (mod && e.key.toLowerCase() === 'y') {
                e.preventDefault();
                history.redo();
                return;
            }
            if ((e.key === 'Delete' || e.key === 'Backspace') && active) {
                e.preventDefault();
                deleteSelected();
            }
        }
        document.addEventListener('keydown', onKeydown);

        function ensureShareState() {
            if (!window.TuluPosterShare) return null;
            if (!shareState) shareState = window.TuluPosterShare.defaults('', currentPresetKey);
            return shareState;
        }

        function addressPath(state) {
            const full = window.TuluPosterShare.writeUrl(window.location.href, state, {
                keep: ['embed', 'theme', 'accent']
            });
            const url = new URL(full);
            return url.pathname + url.search;
        }

        function posterBase() {
            const here = new URL(window.location.href);
            if (/\/poster(\.html)?$/.test(here.pathname)) return here.origin + here.pathname;
            return 'https://convert2tulu.com/poster';
        }

        function publicShareHref(state) {
            const safe = state || (window.TuluPosterShare
                ? window.TuluPosterShare.defaults('', currentPresetKey)
                : null);
            if (!window.TuluPosterShare || !safe) return window.location.href;
            return window.TuluPosterShare.writeUrl(posterBase(), safe, { keep: [] });
        }

        function writeAddressNow() {
            if (options.shareUrl !== 'page' || !shareState || !window.TuluPosterShare) return;
            const path = addressPath(shareState);
            const current = window.location.pathname + window.location.search;
            if (path !== current) window.history.replaceState(null, '', path);
        }

        function queueShareSync() {
            if (suppressShare || options.shareUrl !== 'page' || !shareState || !window.TuluPosterShare) return;
            if (shareTimer) clearTimeout(shareTimer);
            shareTimer = setTimeout(() => {
                shareTimer = null;
                writeAddressNow();
            }, 200);
        }

        function setControlValue(el, value) {
            if (el && el.value !== value) el.value = value;
        }

        function syncGreetingForm() {
            const panel = $('greetingPanel');
            const note = $('shareNote');
            if (!panel || !note || !$('templateSelect')) return;
            const active = Boolean(shareState && shareState.template === 'newyear');
            panel.hidden = !active;
            note.hidden = !active;
            $('templateSelect').value = active ? 'newyear' : (shareState && shareState.template) || '';
            if (!active || !shareState || !window.TuluPosterShare) return;
            setControlValue($('greetingInput'), shareState.greeting);
            setControlValue($('nameInput'), shareState.name);
            setControlValue($('messageInput'), shareState.message);
            setControlValue($('yearInput'), shareState.year);
            studioEl.querySelectorAll('[data-action="greeting-script"]').forEach(btn => {
                btn.setAttribute('aria-pressed', String(btn.dataset.value === shareState.script));
            });
            if ($('unicodeHint')) $('unicodeHint').hidden = shareState.script !== 'unicode';
            const base = window.TuluPosterShare.defaults(shareState.template, shareState.preset);
            const custom = Boolean(shareState.name || shareState.message
                || shareState.greeting !== base.greeting
                || shareState.script !== base.script
                || shareState.year !== base.year);
            if ($('shareNoteText')) {
                $('shareNoteText').textContent = custom
                    ? 'This greeting is ready to share.'
                    : 'Type a name, then share your poster.';
            }
            if ($('makeYourOwn')) {
                const own = window.TuluPosterShare.writeUrl(
                    window.location.href,
                    window.TuluPosterShare.defaults('newyear', 'square'),
                    { keep: ['embed', 'theme', 'accent'] }
                );
                const ownUrl = new URL(own);
                $('makeYourOwn').setAttribute('href', ownUrl.pathname + ownUrl.search);
            }
        }

        function captureSlotPaint(obj) {
            if (!obj || !obj.posterSlot || !shareState || !window.TuluPosterShare) return;
            const color = rgbToHex(typeof obj.fill === 'string' ? obj.fill : '', '');
            const size = Math.round(Number(obj.fontSize) || 0);
            const map = {
                greeting: ['greetingColor', 'greetingSize'],
                name: ['nameColor', 'nameSize'],
                message: ['messageColor', 'messageSize'],
                year: ['yearColor', 'yearSize']
            };
            const keys = map[obj.posterSlot];
            if (!keys) return;
            if (color) shareState[keys[0]] = color;
            if (size) shareState[keys[1]] = size;
            shareState = window.TuluPosterShare.normalize(shareState);
            queueShareSync();
        }

        function rememberBackground() {
            if (suppressShare || !shareState || !shareState.template || !window.TuluPosterShare) return;
            const mode = bgState.mode === 'gradient' ? 'gradient' : 'solid';
            shareState.background = {
                mode: mode,
                color: bgState.color,
                grad1: bgState.grad1,
                grad2: bgState.grad2,
                angle: bgState.gradAngle
            };
            shareState = window.TuluPosterShare.normalize(shareState);
            queueShareSync();
        }

        function prepareFonts(state) {
            const TT = window.TuluPosterTuluText;
            if (!TT) return Promise.resolve();
            const jobs = [
                TT.ensureFontLoaded('Playfair Display', 64, fabricRef),
                TT.ensureFontLoaded('baravu_1', 88, fabricRef),
                TT.ensureFontLoaded('Noto Sans Kannada', 64, fabricRef)
            ];
            if (document.fonts && document.fonts.load) {
                jobs.push(document.fonts.load("italic 600 42px 'Playfair Display'").catch(() => null));
                jobs.push(document.fonts.load("700 48px 'Playfair Display'").catch(() => null));
            }
            if (state && state.script === 'unicode') {
                jobs.push(TT.ensureFontLoaded('Mallige Unicode', 88, fabricRef));
                if (document.fonts && document.fonts.load) {
                    const shaped = '78px "Mallige Unicode", "Noto Sans Kannada"';
                    jobs.push(document.fonts.load(shaped).then(function () {
                        const ctx = document.createElement('canvas').getContext('2d');
                        ctx.font = shaped;
                        ctx.measureText('ಪೊಸ');
                    }).catch(function () { return null; }));
                }
            }
            const ready = document.fonts && document.fonts.ready ? document.fonts.ready.catch(function () { return null; }) : Promise.resolve();
            return Promise.all(jobs).then(function () { return ready; });
        }

        function applyShareState(next, opts) {
            const flags = opts || {};
            if (!window.TuluPosterShare || !window.TuluPosterGreeting) return Promise.resolve();
            shareState = window.TuluPosterShare.normalize(next, currentPresetKey);
            if (PRESETS[shareState.preset] && shareState.preset !== currentPresetKey) {
                currentPresetKey = shareState.preset;
                const p = PRESETS[currentPresetKey];
                canvas.setWidth(p.width);
                canvas.setHeight(p.height);
                $('presetSelect').value = currentPresetKey;
                lastDisplayW = 0;
                lastDisplayH = 0;
                fitCanvasToStage();
            }
            suppressShare = true;
            if (shareState.template) {
                bgState.mode = shareState.background.mode === 'gradient' ? 'gradient' : 'solid';
                bgState.color = shareState.background.color;
                bgState.grad1 = shareState.background.grad1;
                bgState.grad2 = shareState.background.grad2;
                bgState.gradAngle = shareState.background.angle;
                bgState.hasPhoto = false;
                bgState.dimOpacity = 0;
                if ($('removeBgPhotoBtn')) $('removeBgPhotoBtn').hidden = true;
                canvas.setBackgroundImage(null, () => {});
                syncBgInputsFromState();
                applyBackground(false);
                greetingModel.decorKey = '';
            }
            return prepareFonts(shareState).then(() => {
                if (shareState.template) {
                    window.TuluPosterGreeting.sync(canvas, fabricRef, shareState, greetingModel);
                } else if (flags.clearTemplate) {
                    window.TuluPosterGreeting.clear(canvas, greetingModel);
                }
                syncGreetingForm();
                refreshInspector();
                renderLayers();
                suppressShare = false;
                if (flags.writeUrl) writeAddressNow();
                if (flags.record) history.save();
            }).catch(err => {
                suppressShare = false;
                console.error('tulu-poster: greeting failed', err);
            });
        }

        function onPresetChanged() {
            if (!window.TuluPosterShare) return;
            if (!shareState) {
                shareState = window.TuluPosterShare.defaults('', currentPresetKey);
                queueShareSync();
                return;
            }
            const previous = shareState.preset;
            const oldDefaults = window.TuluPosterShare.defaults(shareState.template, previous);
            const nextDefaults = window.TuluPosterShare.defaults(shareState.template, currentPresetKey);
            window.TuluPosterShare.SIZE_KEYS.forEach(key => {
                if (shareState[key] === oldDefaults[key]) shareState[key] = nextDefaults[key];
            });
            shareState.preset = currentPresetKey;
            shareState = window.TuluPosterShare.normalize(shareState);
            if (shareState.template && window.TuluPosterGreeting) {
                greetingModel.decorKey = '';
                prepareFonts(shareState).then(() => {
                    window.TuluPosterGreeting.sync(canvas, fabricRef, shareState, greetingModel);
                    syncGreetingForm();
                    refreshInspector();
                    renderLayers();
                });
            }
            queueShareSync();
        }

        function watchGreetingField(el, apply) {
            if (!el) return;
            const run = () => {
                if (!shareState || suppressShare || !window.TuluPosterShare) return;
                apply(el.value);
                shareState = window.TuluPosterShare.normalize(shareState);
                if (window.TuluPosterGreeting && shareState.template) {
                    window.TuluPosterGreeting.sync(canvas, fabricRef, shareState, greetingModel);
                }
                syncGreetingForm();
                queueShareSync();
                history.saveDebounced(300);
            };
            el.addEventListener('input', run);
        }

        function wireGreetingForm() {
            if (!window.TuluPosterShare) return;
            watchGreetingField($('greetingInput'), value => { shareState.greeting = value; });
            watchGreetingField($('nameInput'), value => {
                shareState.name = value;
                if (!window.TuluPosterShare.hasKannada(value)) greetingModel.forceTuluName = false;
            });
            watchGreetingField($('messageInput'), value => { shareState.message = value; });
            watchGreetingField($('yearInput'), value => { shareState.year = value; });

            studioEl.querySelectorAll('[data-action="greeting-script"]').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (!shareState) return;
                    shareState.script = btn.dataset.value === 'unicode' ? 'unicode' : 'baravu';
                    applyShareState(shareState, { record: true, writeUrl: true });
                });
            });

            if ($('editGreetingBtn')) {
                $('editGreetingBtn').addEventListener('click', () => {
                    const obj = greetingModel.slots && greetingModel.slots.greeting;
                    if (obj) openTuluDrawer(obj);
                });
            }
            if ($('nameTuluBtn')) {
                $('nameTuluBtn').addEventListener('click', () => {
                    if (!shareState || !window.TuluPosterGreeting) return;
                    greetingModel.forceTuluName = true;
                    window.TuluPosterGreeting.sync(canvas, fabricRef, shareState, greetingModel);
                    const obj = greetingModel.slots && greetingModel.slots.name;
                    if (obj) openTuluDrawer(obj);
                });
            }
            if ($('templateSelect')) {
                $('templateSelect').addEventListener('change', () => {
                    const id = $('templateSelect').value;
                    if (shareState && shareState.template && id !== shareState.template && (shareState.name || shareState.message)) {
                        if (!confirm('Leave this greeting? The name and message on it will be cleared.')) {
                            $('templateSelect').value = shareState.template;
                            return;
                        }
                    }
                    if (!id) {
                        drawer.close();
                        shareState = window.TuluPosterShare.defaults('', currentPresetKey);
                        if (window.TuluPosterGreeting) window.TuluPosterGreeting.clear(canvas, greetingModel);
                        bgState.mode = 'solid';
                        bgState.color = '#1b2838';
                        bgState.grad1 = '#0f2027';
                        bgState.grad2 = '#2c5364';
                        bgState.gradAngle = 135;
                        bgState.hasPhoto = false;
                        bgState.dimOpacity = 0;
                        syncBgInputsFromState();
                        applyBackground(false);
                        syncGreetingForm();
                        writeAddressNow();
                        refreshInspector();
                        renderLayers();
                        history.save();
                        return;
                    }
                    const fresh = window.TuluPosterShare.defaults(id, currentPresetKey);
                    applyShareState(fresh, { record: true, writeUrl: true });
                });
            }

            if ($('shareLinkBtn')) {
                $('shareLinkBtn').addEventListener('click', () => {
                    const link = publicShareHref(ensureShareState());
                    copyPosterText(link).then(ok => {
                        if (ok) {
                            flashButton($('shareLinkBtn'), 'Link copied');
                            showStudioToast('Link copied');
                        } else {
                            showStudioToast('Could not copy the link');
                        }
                    });
                });
            }
            if ($('shareBtn')) {
                $('shareBtn').addEventListener('click', () => { sharePosterFile(); });
            }
        }

        function flashButton(btn, text) {
            if (!btn) return;
            const previous = btn.textContent;
            btn.textContent = text;
            setTimeout(() => { btn.textContent = previous; }, 2000);
        }

        function copyPosterText(text) {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                return navigator.clipboard.writeText(text).then(() => true).catch(() => copyPosterTextFallback(text));
            }
            return Promise.resolve(copyPosterTextFallback(text));
        }

        function copyPosterTextFallback(text) {
            try {
                const area = document.createElement('textarea');
                area.value = text;
                area.setAttribute('readonly', '');
                area.style.position = 'fixed';
                area.style.left = '-9999px';
                document.body.appendChild(area);
                area.select();
                const ok = document.execCommand('copy');
                area.remove();
                return ok;
            } catch (err) {
                return false;
            }
        }

        function downloadBlobFile(blob, name) {
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = name;
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 2500);
        }

        function posterFileName() {
            return shareState && shareState.template === 'newyear' ? 'tulu-new-year.png' : 'tulu-poster.png';
        }

        function watermarkedPng() {
            const rendered = renderCleanDataUrl('png');
            const finish = dataUrl => ({ dataUrl: dataUrl, blob: dataUrlToBlob(dataUrl) });
            if (typeof window.stampConvert2TuluWatermark !== 'function') {
                return Promise.resolve(finish(rendered.dataUrl));
            }
            return window.stampConvert2TuluWatermark(rendered.dataUrl, 'image/png')
                .then(finish)
                .catch(err => {
                    console.error('tulu-poster: watermark failed', err);
                    return finish(rendered.dataUrl);
                });
        }

        function sharePosterFile() {
            const link = publicShareHref(ensureShareState());
            return watermarkedPng().then(stamped => {
                const file = new File([stamped.blob], posterFileName(), { type: 'image/png' });
                let canFiles = false;
                try {
                    canFiles = Boolean(navigator.canShare && navigator.canShare({ files: [file] }));
                } catch (err) {
                    canFiles = false;
                }
                if (canFiles) {
                    return navigator.share({
                        files: [file],
                        title: 'Posa varsada eddeppulu',
                        text: 'Posa varsada eddeppulu\n' + link,
                        url: link
                    }).catch(err => {
                        if (err && err.name === 'AbortError') return null;
                        downloadBlobFile(file, file.name);
                        return copyPosterText(link).then(ok => {
                            showStudioToast(ok ? 'Image downloaded and link copied' : 'Image downloaded');
                        });
                    });
                }
                downloadBlobFile(file, file.name);
                return copyPosterText(link).then(ok => {
                    showStudioToast(ok ? 'Image downloaded and link copied' : 'Image downloaded');
                });
            }).catch(err => {
                console.error('tulu-poster: share failed', err);
                showStudioToast('Could not prepare the image');
            });
        }

        const whenReady = (async () => {
            wireGreetingForm();
            if (bootParsed && bootParsed.reason === 'unknown-version') {
                showStudioToast('This share link is from a newer poster, so it opened with the default poster.');
            }
            if (bootParsed && bootParsed.active) {
                await applyShareState(bootParsed.state, { record: false, writeUrl: true });
            }
            fitCanvasToStage();
            canvas.renderAll();
            syncBgInputsFromState();
            refreshInspector();
            renderLayers();
            history.save(true);
        })();

        return {
            canvas,
            history,
            drawer,
            whenReady,
            exportImage,
            reset: () => resetCanvas(true),
            setPreset: key => {
                if (!PRESETS[key]) return;
                $('presetSelect').value = key;
                $('presetSelect').dispatchEvent(new Event('change'));
            },
            destroy: () => {
                resizeObserver.disconnect();
                document.removeEventListener('keydown', onKeydown);
                canvas.dispose();
            }
        };
    }

    window.TuluPosterStudio = {
        PRESETS,
        NORMAL_FONTS,
        mount
    };
})();
