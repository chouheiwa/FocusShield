// Registers MAIN-world content scripts at document_start so blockers run before page scripts.

const FOCUS_SCRIPT_ID = 'focus-blocker';
const FULLSCREEN_SCRIPT_ID = 'fullscreen-blocker';
const BLOCKER_SCRIPT_IDS = [FOCUS_SCRIPT_ID, FULLSCREEN_SCRIPT_ID];

async function getConfig() {
  const result = await chrome.storage.sync.get(['focusBlockerSites', 'fullscreenBlockerSites']);
  return {
    focusBlockerSites: result.focusBlockerSites || [],
    fullscreenBlockerSites: result.fullscreenBlockerSites || []
  };
}

function toMatchPattern(raw) {
  let pattern = String(raw || '').trim();
  if (!pattern) return null;

  if (!/^(\*|https?):\/\//.test(pattern)) {
    pattern = `*://*.${pattern.replace(/^www\./, '')}/*`;
  } else if (!pattern.slice(pattern.indexOf('://') + 3).includes('/')) {
    pattern += '/*';
  }

  return pattern;
}

function toMatchPatterns(entries) {
  const patterns = entries.map(toMatchPattern).filter(Boolean);
  return [...new Set(patterns)];
}

async function syncRegisteredScripts() {
  const config = await getConfig();
  const desired = [];

  const focusMatches = toMatchPatterns(config.focusBlockerSites);
  if (focusMatches.length > 0) {
    desired.push({
      id: FOCUS_SCRIPT_ID,
      matches: focusMatches,
      js: ['common/focus-detection-blocker.js'],
      runAt: 'document_start',
      world: 'MAIN',
      allFrames: true,
      matchOriginAsFallback: true,
      persistAcrossSessions: true
    });
  }

  const fullscreenMatches = toMatchPatterns(config.fullscreenBlockerSites);
  if (fullscreenMatches.length > 0) {
    desired.push({
      id: FULLSCREEN_SCRIPT_ID,
      matches: fullscreenMatches,
      js: ['common/fullscreen-detection-blocker.js'],
      runAt: 'document_start',
      world: 'MAIN',
      allFrames: true,
      matchOriginAsFallback: true,
      persistAcrossSessions: true
    });
  }

  const existing = await chrome.scripting.getRegisteredContentScripts();
  const existingIds = new Set(existing.map(script => script.id));

  const toRemove = BLOCKER_SCRIPT_IDS.filter(
    id => existingIds.has(id) && !desired.some(script => script.id === id)
  );
  if (toRemove.length > 0) {
    await chrome.scripting.unregisterContentScripts({ ids: toRemove });
  }

  const toUpdate = desired.filter(script => existingIds.has(script.id));
  if (toUpdate.length > 0) {
    await chrome.scripting.updateContentScripts(toUpdate);
  }

  const toAdd = desired.filter(script => !existingIds.has(script.id));
  if (toAdd.length > 0) {
    await chrome.scripting.registerContentScripts(toAdd);
  }
}

function syncSafely() {
  syncRegisteredScripts().catch(error => console.error('Failed to sync blocker scripts:', error));
}

chrome.runtime.onInstalled.addListener(async () => {
  const result = await chrome.storage.sync.get(['focusBlockerSites', 'fullscreenBlockerSites']);
  const updates = {};
  if (!result.focusBlockerSites) updates.focusBlockerSites = [];
  if (!result.fullscreenBlockerSites) updates.fullscreenBlockerSites = [];
  if (Object.keys(updates).length > 0) {
    await chrome.storage.sync.set(updates);
  }
  syncSafely();
});

chrome.runtime.onStartup.addListener(syncSafely);

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'sync') return;
  if ('focusBlockerSites' in changes || 'fullscreenBlockerSites' in changes) {
    syncSafely();
  }
});

syncSafely();
