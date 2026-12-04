// Common UI Functions
function toggleSection(contentId, iconId) {
    const content = document.getElementById(contentId);
    const icon = document.getElementById(iconId);
    content.classList.toggle('collapsed');
    icon.classList.toggle('collapsed');
}

function changeFontSize() {
    const fontSize = document.getElementById('fontSize').value;
    document.getElementById('fontSizeValue').textContent = fontSize;
    
    if (window.kannadaInput) kannadaInput.style.fontSize = fontSize + 'px';
    tuluOutput.style.fontSize = fontSize + 'px';
}

function changeTextColor() {
    const color = document.getElementById('textColor').value;
    tuluOutput.style.color = color;
}

function changeTextShadowColor() {
    const color = document.getElementById('textShadowColor').value;
    tuluOutput.style.textShadow = '3px 3px 3px ' + color;
}

function changeBgColor() {
    const color = document.getElementById('bgColor').value;
    tuluOutput.style.backgroundColor = color;
}

function changeBgImage() {
    const file = document.getElementById('bgImage').files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const bgStyle = `url(${e.target.result})`;
            tuluOutput.style.backgroundImage = bgStyle;
            tuluOutput.style.backgroundSize = 'cover';
            tuluOutput.style.backgroundPosition = 'center';
            document.getElementById('removeBgBtn').style.display = 'inline-block';
        };
        reader.readAsDataURL(file);
    }
}

function removeBgImage() {
    tuluOutput.style.backgroundImage = 'none';
    document.getElementById('bgImage').value = '';
    document.getElementById('removeBgBtn').style.display = 'none';
}

function changeFont() {
    const fontSelect = document.getElementById('fontSelect');
    const selectedFont = fontSelect.value;
    const selectedOption = fontSelect.options[fontSelect.selectedIndex];
    const newFontType = selectedOption.parentElement.label;
    
    // Check if switching between baravu and tulusri
    if (typeof window.currentFontType !== 'undefined' && 
        window.currentFontType !== newFontType && 
        window.kannadaInput && kannadaInput.value.trim() !== '') {
        
        if (confirm('Switching between Baravu and Tulusri fonts will clear your text as they use different encoding systems.\n\nContinue?')) {
            kannadaInput.value = '';
            tuluOutput.value = '';
            const unicodeOutput = document.getElementById('unicodeOutput');
            if (unicodeOutput) unicodeOutput.value = '';
            applyFont(selectedFont);
            window.currentFontType = newFontType;
        } else {
            fontSelect.value = window.currentFont;
        }
    } else {
        applyFont(selectedFont);
        window.currentFontType = newFontType;
    }
    
    window.currentFont = selectedFont;
}

function applyFont(selectedFont) {
    const fontMap = {
        'baravu': 'baravu_1',
        'baravu-mandara': 'baravu_mandara',
        'baravu-pingara': 'baravu_pingara_v5',
        'baravu-allige': 'baravu_allige_1.4',
        'mallige': 'mallige_v1_4',
        'tulusri': 'tulusri'
    };
    
    const fontFamily = fontMap[selectedFont] || 'baravu_1';
    tuluOutput.style.fontFamily = `'${fontFamily}', Arial, sans-serif`;
    debugLog(`Font changed to: ${selectedFont}`);
}

// Common Utility Functions

// checks if the current selected font is tulusri
function isTulusriFont() {
    return window.currentFontType === "tulusri-font";
}

function copyText() {
    tuluOutput.select();
    document.execCommand('copy');
    showToast('Text copied to clipboard!');
    debugLog('Text copied');
}

function clearAll() {
    if (confirm('Are you sure you want to clear all text?')) {
        kannadaInput.value = '';
        tuluOutput.value = '';
        const unicodeOutput = document.getElementById('unicodeOutput');
        if (unicodeOutput) unicodeOutput.value = '';
        kannadaInput.focus();
        debugLog('Text cleared');
    }
}

function safeStorageGet(key) {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

function safeStorageSet(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch {
        /* third-party iframe or restricted storage */
    }
}

function toggleDebug() {
    const debugPanel = document.getElementById('debugPanel');
    if (!debugPanel) return;
    debugPanel.style.display = debugPanel.style.display === 'none' ? 'block' : 'none';
}

// Debug function
function debugLog(message) {
    const debugPanel = document.getElementById('debugPanel');
    if (!debugPanel) return;
    const timestamp = new Date().toLocaleTimeString();
    debugPanel.innerHTML = `[${timestamp}] ${message}<br>` + debugPanel.innerHTML;
}

function toggleTheme() {
    const body = document.body;
    const themeIcon = document.getElementById('themeIcon');
    
    body.classList.toggle('light-theme');
    
    const isLight = body.classList.contains('light-theme');
    if (isLight) {
        if (themeIcon) themeIcon.textContent = '🌙';
        safeStorageSet('theme', 'light');
    } else {
        if (themeIcon) themeIcon.textContent = '☀️';
        safeStorageSet('theme', 'dark');
    }
    window.dispatchEvent(new CustomEvent('convert2tulu:themechange', {
        detail: { theme: isLight ? 'light' : 'dark' }
    }));
}

// downloading as image
function downloadImage() {
    const node = document.getElementById('tuluOutput');
    
    // Store original styles
    const originalHeight = node.style.height;
    const originalOverflow = node.style.overflow;
    const originalResize = node.style.resize;
    
    // Expand to full content height (no scrollbar)
    node.style.height = node.scrollHeight + 'px';
    node.style.overflow = 'hidden';  // Changed from 'visible'
    node.style.resize = 'none';       // Disable resize handle
    
    const scale = 1.5;
    const style = {
        transform: 'scale(' + scale + ')',
        transformOrigin: 'top left',
        width: node.offsetWidth + 'px',
        height: node.scrollHeight + 'px'
    };

    const params = {
        height: node.scrollHeight * scale,
        width: node.offsetWidth * scale,
        quality: 1,
        style
    };
    
    function restoreDownloadStyles() {
        node.style.height = originalHeight;
        node.style.overflow = originalOverflow;
        node.style.resize = originalResize;
    }

    domtoimage.toPng(node, params).then(function(dataUrl) {
        restoreDownloadStyles();
        if (typeof window.stampConvert2TuluWatermark !== 'function') return dataUrl;
        return window.stampConvert2TuluWatermark(dataUrl, 'image/png').catch(function(error) {
            console.error('Watermark failed:', error);
            return dataUrl;
        });
    }).then(function(dataUrl) {
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = 'tulu-text.png';
        link.click();
    }).catch(function(error) {
        restoreDownloadStyles();
        console.error('Download failed:', error);
        alert('Failed to download image');
    });
}

function copyAsImage() {
    const node = document.getElementById('tuluOutput');
    
    // Store original styles
    const originalHeight = node.style.height;
    const originalOverflow = node.style.overflow;
    
    // Expand to full content
    node.style.height = node.scrollHeight + 'px';
    node.style.overflow = 'visible';
    
    const scale = 1.5;
    const style = {
        transform: 'scale(' + scale + ')',
        transformOrigin: 'top left',
        width: node.offsetWidth + 'px',
        height: node.scrollHeight + 'px'
    };

    const params = {
        height: node.scrollHeight * scale,
        width: node.offsetWidth * scale,
        quality: 1,
        style
    };
    
    domtoimage.toBlob(node, params).then(function(blob) {
        // Restore original styles
        node.style.height = originalHeight;
        node.style.overflow = originalOverflow;
        
        // Copy to clipboard
        return navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob })
        ]);
    }).then(function() {
        alert('Image copied to clipboard!');
    }).catch(function(error) {
        // Restore on error
        node.style.height = originalHeight;
        node.style.overflow = originalOverflow;
        
        console.error('Copy failed:', error);
        // Clipboard might not be supported
        alert('Failed to copy image. Try downloading instead.');
    });
}

function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 2000);
}

const PAGE_HELP = {
    converter: {
        title: 'Standard converter',
        bullets: [
            'Type Kannada in the box using <a href="https://www.google.com/intl/kn/inputtools/try/" target="_blank" rel="noopener">Google Input Tools</a> (or your usual Kannada keyboard).',
            'Tulu script in the output box updates automatically as you type.',
            'Open <strong>Original Kannada</strong> to see or edit the Kannada source, or use the section tools (anusvara, splitter, special characters).',
            'Use <strong>Copy Text</strong>, <strong>Download Image</strong>, or <strong>Copy as Image</strong> to share the Tulu text.',
            'Change font and styling from the buttons below the output.'
        ]
    },
    keyboard: {
        title: 'Tulu keyboard',
        bullets: [
            'The <strong>Tulu Text</strong> box shows Tulu script (Baravu font). Tap keys on the keyboard below — there is no separate Kannada typing box.',
            'Tap a <strong>consonant</strong> in the main grid, then tap a form in the <strong>vowel row</strong> above it (that row shows the last consonant with each vowel).',
            'With an empty line, the vowel row shows standalone vowels (ಅ, ಆ, ಇ, …).',
            '<strong>Key labels:</strong> Tulu, ಕನ್ನಡ, or IAST changes only what is printed on the keys; output stays Tulu script.',
            'Keys with an <strong>orange dot</strong> are Tulu-only sounds. Use <strong>split</strong> when two consonants should not join into one conjunct.',
            'Bottom row: <strong>ಓಂ</strong> and <strong>ಶ್ರೀ</strong> phrase keys, <strong>123</strong> for numbers and punctuation (tap again for letters), and space / full stop / new line.',
            'Choose a Baravu font from the font selector; use <strong>Copy Text</strong> or image buttons to share what is in the Tulu Text box.',
            'The <a href="/tulukeyboard-unicode">Tulu Unicode Keyboard</a> types real Tulu-Tigalari characters you can paste into other apps. This page stays on the Baravu font.'
        ]
    },
    unicode: {
        title: 'Tulu Unicode Keyboard',
        bullets: [
            'The text box is real Unicode Tulu-Tigalari (U+11380–U+113FF), shown in Mallige Unicode. <strong>Copy Text</strong> copies those characters.',
            'Tap a consonant, then tap a form in the vowel row. That row shows the last consonant with each vowel.',
            'Tulu-Tigalari has no short e or o, so those keys are not there. Use ಏ and ಓ. Number keys are ordinary 0–9. The orange-dot Baravu vowels (open e, long open e, short u) have no Unicode character, so they are not on this keyboard.',
            'A virama at the end of a word stays a virama. Tap another consonant after it and the keyboard writes the Tulu conjoiner, which the font draws as a conjunct.',
            '<strong>Key labels</strong> can be Tulu, Kannada, or IAST. That only changes the keys, not the text.',
            'Use <strong>split</strong> when two consonants should not join. ಱ and ೞ (ḻ) have their own keys.'
        ]
    },
    poster: {
        title: 'Poster maker',
        bullets: [
            'Use <strong>+ Tulu Text</strong> to add Tulu script to the poster — the on-screen <strong>Tulu keyboard</strong> slides up at the bottom so you can watch the poster update live.',
            'Double-click any Tulu text on the poster (or click <strong>Edit Tulu Text</strong> in the inspector) to reopen the Tulu keyboard for that layer.',
            'Use <strong>+ Normal Text</strong> for English, Kannada, or display fonts; double-click directly on the poster to type with your regular keyboard.',
            'Select any text layer to curve it into an arch or full circle, add outline stroke or shadow, and change font, size, color, or letter spacing.',
            'Set a solid, gradient, or photo <strong>Background</strong>, upload multiple overlay <strong>Images</strong>, add <strong>Shapes</strong>, and reorder layers in the right panel.',
            'Use <strong>Undo / Redo</strong> (Ctrl/Cmd+Z) freely, and export at full resolution via <strong>PNG</strong>, <strong>JPG</strong>, or <strong>Copy Image</strong>.'
        ]
    }
};

function helpPageKey() {
    const key = document.body.dataset.help;
    if (key && PAGE_HELP[key]) return key;
    return document.querySelector('.keyboard-page') ? 'keyboard' : 'converter';
}

function closeHelpModal() {
    const modal = document.getElementById('helpModal');
    if (!modal) return;
    modal.classList.remove('open');
    document.body.classList.remove('help-open');
}

function showHelp() {
    const help = PAGE_HELP[helpPageKey()];
    let modal = document.getElementById('helpModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'helpModal';
        modal.className = 'help-modal';
        modal.innerHTML = `
            <div class="help-modal-backdrop" data-action="close-help"></div>
            <div class="help-modal-panel" role="dialog" aria-modal="true" aria-labelledby="helpModalTitle">
                <div class="help-modal-header">
                    <h2 id="helpModalTitle"></h2>
                    <button type="button" class="help-modal-close" data-action="close-help" aria-label="Close">×</button>
                </div>
                <ul class="help-modal-list"></ul>
            </div>`;
        document.body.appendChild(modal);
        modal.addEventListener('click', event => {
            if (event.target.closest('[data-action="close-help"]')) closeHelpModal();
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') closeHelpModal();
        });
    }
    modal.querySelector('#helpModalTitle').textContent = help.title;
    modal.querySelector('.help-modal-list').innerHTML = help.bullets.map(item => `<li>${item}</li>`).join('');
    modal.classList.add('open');
    document.body.classList.add('help-open');
    modal.querySelector('.help-modal-close').focus();
}

// Load saved theme on page load
function loadTheme() {
    if (document.body.dataset.themeLocked === 'true') return;
    const savedTheme = safeStorageGet('theme');
    const themeIcon = document.getElementById('themeIcon');
    const themeText = document.getElementById('themeText');
    if (savedTheme === 'light') {
        document.body.classList.add('light-theme');
        if (themeIcon) themeIcon.textContent = '🌙';
        if (themeText) themeText.textContent = 'Dark';
    }
}

// Inialization Functions
window.addEventListener('load', () => {
    // Load theme
    loadTheme();
    
    // Initialize font
    const fontSelect = document.getElementById('fontSelect');
    if (fontSelect && fontSelect.options && fontSelect.selectedIndex >= 0) {
        const selectedOption = fontSelect.options[fontSelect.selectedIndex];
        window.currentFontType = selectedOption.parentElement.label;
        window.currentFont = fontSelect.value;
        if (typeof tuluOutput !== 'undefined' && tuluOutput) {
            applyFont(fontSelect.value);
        }
    }
    
    // Focus on Kannada input
    if (window.kannadaInput) kannadaInput.focus();
});

// Focus on load
window.addEventListener('load', () => {
    loadTheme();
    // textArea.focus();
    // toggleStyling();
    toggleDebug();
    debugLog('App loaded and ready');
});
