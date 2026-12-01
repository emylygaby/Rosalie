function externalUrl(raw) {
  try { const url = new URL(raw); return ['https:','mailto:'].includes(url.protocol) && !url.username && !url.password; } catch { return false; }
}
function localUrl(raw) { try { const url = new URL(raw); return url.protocol === 'app:' && url.hostname === 'rosalie' && !url.username && !url.password; } catch { return false; } }
module.exports = { externalUrl, localUrl };
