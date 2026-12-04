// Preloaded by scripts/browser-suite.mjs when it measures a LOCAL build.
//
// Every page load waits for map tiles from other companies' servers, so a dropped connection failed a
// different suite on each run and blocked two releases of sound code. The suites test this build, not
// those servers: basemap and satellite images are answered here. A suite that routes a tile itself still
// wins, because page routes are consulted before context routes. Live verification uses the real servers.
import {chromium, webkit, firefox} from 'playwright';

export const TILE_HOSTS = /^https:\/\/(?:[a-z]+\.)?(?:tile\.openstreetmap\.org|server\.arcgisonline\.com|gibs\.earthdata\.nasa\.gov)\//;
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const answer = context => context.route(TILE_HOSTS, route => route.fulfill({status: 200, contentType: 'image/png', headers: {'access-control-allow-origin': '*'}, body: PIXEL}));

for (const engine of [chromium, webkit, firefox]) {
  const launch = engine.launch.bind(engine);
  engine.launch = async options => {
    const browser = await launch(options);
    const newContext = browser.newContext.bind(browser), newPage = browser.newPage.bind(browser);
    browser.newContext = async o => { const context = await newContext(o); await answer(context); return context; };
    browser.newPage = async o => { const page = await newPage(o); await answer(page.context()); return page; };
    return browser;
  };
}
