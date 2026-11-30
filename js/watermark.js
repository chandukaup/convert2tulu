/*
 * Text drawn in a corner of images downloaded from the converter and the poster maker.
 * Change this one string when a custom domain replaces convert2tulu.netlify.app.
 * Canonical links, sitemap.xml, and robots.txt hardcode the same host and need the same update.
 */
(function (root) {
    var WATERMARK_TEXT = 'convert2tulu.netlify.app';
    root.CONVERT2TULU_WATERMARK = WATERMARK_TEXT;

    function stampConvert2TuluWatermark(dataUrl, mimeType) {
        mimeType = mimeType || 'image/png';
        return new Promise(function (resolve, reject) {
            var img = new Image();
            img.onload = function () {
                try {
                    var canvas = document.createElement('canvas');
                    var width = img.naturalWidth || img.width;
                    var height = img.naturalHeight || img.height;
                    canvas.width = width;
                    canvas.height = height;
                    var ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);

                    var fontSize = Math.round(Math.min(width, height) * 0.028);
                    if (fontSize < 14) fontSize = 14;
                    if (fontSize > 32) fontSize = 32;
                    var pad = Math.round(fontSize * 0.8);
                    var text = root.CONVERT2TULU_WATERMARK || WATERMARK_TEXT;

                    ctx.font = '600 ' + fontSize + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
                    ctx.textAlign = 'right';
                    ctx.textBaseline = 'alphabetic';
                    ctx.lineJoin = 'round';

                    var textWidth = Math.ceil(ctx.measureText(text).width);
                    var x = width - pad;
                    var y = height - pad;
                    var sampleX = Math.max(0, x - textWidth);
                    var sampleY = Math.max(0, y - fontSize);
                    var sampleW = Math.max(1, Math.min(textWidth, width - sampleX));
                    var sampleH = Math.max(1, Math.min(fontSize, height - sampleY));
                    var pixels = ctx.getImageData(sampleX, sampleY, sampleW, sampleH).data;
                    var luminance = 0;
                    var samples = 0;
                    for (var i = 0; i < pixels.length; i += 16) {
                        luminance += 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
                        samples++;
                    }
                    luminance = samples ? luminance / samples : 32;
                    var lightBackground = luminance > 150;

                    ctx.lineWidth = Math.max(2, Math.round(fontSize / 6));
                    ctx.strokeStyle = lightBackground ? 'rgba(255, 255, 255, 0.55)' : 'rgba(0, 0, 0, 0.45)';
                    ctx.fillStyle = lightBackground ? 'rgba(15, 23, 42, 0.62)' : 'rgba(255, 255, 255, 0.72)';
                    ctx.strokeText(text, x, y);
                    ctx.fillText(text, x, y);

                    resolve(canvas.toDataURL(mimeType, mimeType === 'image/jpeg' ? 0.94 : undefined));
                } catch (err) {
                    reject(err);
                }
            };
            img.onerror = function () {
                reject(new Error('Could not read image for watermark'));
            };
            img.src = dataUrl;
        });
    }

    root.stampConvert2TuluWatermark = stampConvert2TuluWatermark;
})(typeof window !== 'undefined' ? window : globalThis);
