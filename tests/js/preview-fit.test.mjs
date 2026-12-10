import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const source = readFileSync(new URL('../../public/studio.js', import.meta.url), 'utf8');
const fit = source.slice(source.indexOf('function studioFitPreview()'), source.indexOf('\nconst originalScreen'));
function render(device, width) {
    const style = {};
    runInNewContext(fit + '\nstudioFitPreview();', {
        studioFrame: { style }, studioDevice: device,
        studioCanvas: { isConnected: true, clientWidth: width, clientHeight: 600 },
    });
    return style;
}
test('phone preview uses its actual content width without fractional raster scaling', () => {
    for (const width of [320, 350, 388, 390]) {
        const style = render('mobile', width);
        assert.equal(style.width, width + 'px');
        assert.equal(style.transform, 'none');
        assert.equal(style.zoom, '1');
        assert.equal(style.height, '600px');
    }
});
test('desktop keeps its responsive viewport and fits without a transform', () => {
    const style = render('desktop', 720);
    assert.equal(style.width, '1440px');
    assert.equal(style.zoom, '0.5');
    assert.equal(style.transform, 'none');
    assert.equal(style.height, '1200px');
});
