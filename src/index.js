require('dotenv').config();
const cron = require('node-cron');
const { createClient, fetchAllRepos, fetchReleases, fetchCommits } = require('./github');
const { sendRelease, sendCommits } = require('./discord');
const { loadState, saveState, getRepoState, updateRepoState } = require('./state');

const config = {
  token: process.env.GITHUB_TOKEN,
  org: process.env.ORG_NAME,
  webhookRelease: process.env.DISCORD_WEBHOOK_RELEASE,
  webhookCommit: process.env.DISCORD_WEBHOOK_COMMIT,
  cronInterval: process.env.CRON_INTERVAL || '* * * * *',
  stateFile: process.env.STATE_FILE || './state.json',
};

function validateConfig() {
  const required = [
    ['GITHUB_TOKEN', config.token],
    ['ORG_NAME', config.org],
    ['DISCORD_WEBHOOK_RELEASE', config.webhookRelease],
    ['DISCORD_WEBHOOK_COMMIT', config.webhookCommit],
  ];

  const missing = required.filter(([, val]) => !val);
  if (missing.length) {
    console.error(`Missing required env: ${missing.map(([k]) => k).join(', ')}`);
    console.error('Copy .env.example to .env and fill the values.');
    process.exit(1);
  }
}

async function runOnce(client, dryRun = false) {
  const state = loadState(config.stateFile);
  const initialized = state.initialized;

  console.log(`[${new Date().toISOString()}] Checking repos for org: ${config.org}`);

  let repos;
  try {
    repos = await fetchAllRepos(client, config.org);
  } catch (err) {
    console.error(`Failed to fetch repos: ${err.response?.data?.message || err.message}`);
    return;
  }

  console.log(`Found ${repos.length} repo(s)`);

  const now = new Date().toISOString();

  async function processRepo(repo) {
    const repoState = getRepoState(state, repo.full_name);
    const since = repoState.lastCheck;

    try {
      if (initialized && since) {
        // Cek releases dan commits secara parallel
        const [newReleases, newCommits] = await Promise.all([
          fetchReleases(client, repo.full_name, since),
          fetchCommits(client, repo.full_name, since),
        ]);

        // Kirim release notifications
        const sortedReleases = newReleases.sort(
          (a, b) => new Date(a.published_at) - new Date(b.published_at)
        );
        for (const release of sortedReleases) {
          if (!dryRun) {
            await sendRelease(config.webhookRelease, repo, release);
          } else {
            console.log(`  [DRY] Release: ${repo.full_name} → ${release.tag_name}`);
          }
        }

        // Kirim commit notifications
        if (newCommits.length && !dryRun) {
          await sendCommits(config.webhookCommit, repo, newCommits);
        } else if (newCommits.length) {
          console.log(`  [DRY] Commits: ${repo.full_name} → ${newCommits.length} commit(s)`);
        }
      }

      // Update timestamp
      updateRepoState(state, repo.full_name, now);
    } catch (err) {
      const rateLimitRemaining = err.response?.headers?.['x-ratelimit-remaining'];
      console.error(
        `  Error on ${repo.full_name}: ${err.response?.data?.message || err.message}` +
          (rateLimitRemaining !== undefined ? ` (rate limit remaining: ${rateLimitRemaining})` : '')
      );
    }
  }

  // Proses semua repo secara parallel (batch size 5 untuk safety)
  const BATCH_SIZE = 5;
  for (let i = 0; i < repos.length; i += BATCH_SIZE) {
    const batch = repos.slice(i, i + BATCH_SIZE);
    await Promise.all(batch.map(processRepo));
  }

  state.initialized = true;
  if (!dryRun) saveState(config.stateFile, state);
  console.log(`[${new Date().toISOString()}] Check complete.`);
}

async function main() {
  validateConfig();

  const client = createClient(config.token);
  const isDev = process.argv.includes('--dev');

  if (isDev) {
    console.log('Running in DEV mode (dry run, no notifications sent)...\n');
    await runOnce(client, true);
    return;
  }

  console.log(`GitHub Monitor started for org: ${config.org}`);
  console.log(`Cron schedule: ${config.cronInterval}`);
  console.log(`First run will initialize state (no notifications).\n`);

  // Run sekali saat startup
  await runOnce(client);

  // Schedule cron
  cron.schedule(config.cronInterval, async () => {
    await runOnce(client);
  });
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
