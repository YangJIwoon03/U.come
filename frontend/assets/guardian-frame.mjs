/** A separate sandboxed document for original Guardian API HTML.
 * Do not modify Guardian content, strip embeds or store article text.
 * The bridge transfers ONLY a manually selected single word and the scroll offset.
 * The iframe must have allow-scripts, but NOT allow-same-origin.
 */
export function buildGuardianArticleDocument(bodyHtml, initialScroll=0) {
  const original = String(bodyHtml || '');
  if (!original.trim()) return '';
  const offset = Number.isFinite(Number(initialScroll))
    ? Math.max(0, Math.min(200000, Math.round(Number(initialScroll)))) : 0;
  const bridge = [
    '<script>',
    '(function(){',
    "  function announce() {",
    "    const word = String(window.getSelection()?.toString() || '').trim();",
    "    if (/^[A-Za-z]+(?:[\\u0027\\u2019-][A-Za-z]+)?$/.test(word) && word.length <= 48) {",
    "      window.parent.postMessage({type:'ucome-guardian-selected-word',word:word}, '*');",
    '    }',
    '  }',
    "  document.addEventListener('mouseup', announce);",
    "  document.addEventListener('dblclick', announce);",
    "  window.addEventListener('scroll', function(){",
    "    window.parent.postMessage({type:'ucome-guardian-scroll', y:window.scrollY}, '*');",
    "  }, {passive:true});",
    "  window.addEventListener('load', function(){window.scrollTo(0," + offset + ");});",
    '})();',
    '</script>'
  ].join('\n');
  const frameStyle = [
    'html{color-scheme:light}',
    'body{margin:0;padding:16px 20px;font-family:Georgia,serif;font-size:17px;line-height:1.8;color:#263b35;background:white;overflow-wrap:break-word}',
    'p{margin:0 0 1.15em}',
    'img,video,iframe,figure{max-width:100%}',
    'img{height:auto}',
    'figure{margin:18px 0}',
    'a{color:#16796b;text-decoration:underline}',
    'blockquote{border-left:3px solid #a7d3bc;margin:1.5em 0;padding-left:16px}',
    '@media(max-width:600px){body{padding:12px;font-size:16px}}'
  ].join('\n');
  // All Guardian article HTML (including supplied advertisements, corrections,
  // links, images, analytics and embeds) is included unaltered, in order.
  return '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<base href="https://www.theguardian.com/" target="_blank">' +
    '<style>' + frameStyle + '</style>' + bridge + '</head><body>' +
    original + '</body></html>';
}
