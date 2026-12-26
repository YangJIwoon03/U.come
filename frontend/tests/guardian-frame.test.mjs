import test from 'node:test';
import assert from 'node:assert/strict';
import {buildGuardianArticleDocument} from '../assets/guardian-frame.mjs';

test('the iframe preserves original Guardian markup without modifications',()=>{
  const body='<p id="lead">Original &amp; unchanged</p><div class="ad"><script src="https://example.org/ad.js"></script></div><a href="/example">Source</a>';
  const doc=buildGuardianArticleDocument(body,220);
  assert.ok(doc.includes(body));
  assert.ok(doc.includes('https://www.theguardian.com/'));
  assert.match(doc, /ucome-guardian-selected-word/);
  assert.match(doc, /window.scrollTo\(0,220\)/);
  assert.ok(!doc.includes('allow-same-origin'));
});
test('empty content is never represented as full article',()=>assert.equal(buildGuardianArticleDocument(''), ''));
test('initial scroll coordinates are clamped',()=>{
  assert.match(buildGuardianArticleDocument('<p>One</p>',-500),/window.scrollTo\(0,0\)/);
  assert.match(buildGuardianArticleDocument('<p>One</p>',Infinity),/window.scrollTo\(0,0\)/);
});
