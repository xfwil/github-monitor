const fs = require('fs');
const path = require('path');

function loadState(filePath) {
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return { repos: {}, initialized: false };
  }
}

function saveState(filePath, state) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(state, null, 2));
}

function getRepoState(state, repoName) {
  return state.repos[repoName] || { lastCheck: null };
}

function updateRepoState(state, repoName, timestamp) {
  state.repos[repoName] = { lastCheck: timestamp };
}

module.exports = { loadState, saveState, getRepoState, updateRepoState };
