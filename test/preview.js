/**
 * Preview script - kirim dummy data ke Discord webhook untuk testing.
 *
 * Cara pakai:
 *   node test/preview.js <DISCORD_WEBHOOK_URL>
 *
 * Atau via .env:
 *   DISCORD_WEBHOOK_PREVIEW=https://discord.com/api/webhooks/...
 *   node test/preview.js
 */

require('dotenv').config();
const { sendRelease, sendCommits } = require('../src/discord');

const webhookUrl = process.argv[2] || process.env.DISCORD_WEBHOOK_PREVIEW;

if (!webhookUrl) {
  console.error('Usage: node test/preview.js <DISCORD_WEBHOOK_URL>');
  console.error('Or set DISCORD_WEBHOOK_PREVIEW in .env');
  process.exit(1);
}

// ─── Dummy Data ───────────────────────────────────────────────

const dummyRepo = {
  name: 'awesome-project',
  full_name: 'my-org/awesome-project',
  html_url: 'https://github.com/my-org/awesome-project',
  private: false,
  avatar_url: 'https://avatars.githubusercontent.com/u/9919?v=4', // GitHub org avatar
};

const dummyRelease = {
  name: 'v3.2.0 — Neon Horizon',
  tag_name: 'v3.2.0',
  html_url: 'https://github.com/my-org/awesome-project/releases/tag/v3.2.0',
  published_at: new Date().toISOString(),
  prerelease: false,
  body: `### ✨ New Features
- Added real-time collaboration mode
- New dashboard analytics with chart exports
- Dark mode support across all pages

### 🐛 Bug Fixes
- Fixed memory leak in WebSocket handler
- Resolved timezone offset issue in scheduler
- Fixed broken pagination on mobile view

### ⚡ Performance
- Reduced API response time by 40%
- Optimized database queries for large datasets`,
  author: {
    login: 'farismhmd',
    html_url: 'https://github.com/farismhmd',
  },
  assets: [
    {
      name: 'awesome-project-v3.2.0-x86_64-unknown-linux-musl.tar.gz',
      browser_download_url: 'https://github.com/my-org/awesome-project/releases/download/v3.2.0/awesome-project-v3.2.0-x86_64-unknown-linux-musl.tar.gz',
      size: 4_500_000,
    },
    {
      name: 'awesome-project-v3.2.0-x86_64-pc-windows-msvc.zip',
      browser_download_url: 'https://github.com/my-org/awesome-project/releases/download/v3.2.0/awesome-project-v3.2.0-x86_64-pc-windows-msvc.zip',
      size: 6_200_000,
    },
    {
      name: 'awesome-project-v3.2.0-aarch64-apple-darwin.tar.gz',
      browser_download_url: 'https://github.com/my-org/awesome-project/releases/download/v3.2.0/awesome-project-v3.2.0-aarch64-apple-darwin.tar.gz',
      size: 5_100_000,
    },
  ],
};

const dummyCommits = [
  {
    sha: 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0',
    html_url: 'https://github.com/my-org/awesome-project/commit/a1b2c3d',
    commit: {
      message: 'feat: implement real-time collaboration with CRDT',
      author: { name: 'farismhmd' },
    },
    stats: { additions: 342, deletions: 28 },
  },
  {
    sha: 'b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1',
    html_url: 'https://github.com/my-org/awesome-project/commit/b2c3d4e',
    commit: {
      message: 'fix: resolve WebSocket memory leak on disconnect',
      author: { name: 'anisakrn' },
    },
    stats: { additions: 15, deletions: 42 },
  },
  {
    sha: 'c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2',
    html_url: 'https://github.com/my-org/awesome-project/commit/c3d4e5f',
    commit: {
      message: 'refactor: migrate dashboard to new component architecture',
      author: { name: 'budisetiawan' },
    },
    stats: { additions: 567, deletions: 234 },
  },
  {
    sha: 'd4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3',
    html_url: 'https://github.com/my-org/awesome-project/commit/d4e5f6a',
    commit: {
      message: 'chore: update dependencies and fix security audit warnings',
      author: { name: 'farismhmd' },
    },
    stats: { additions: 89, deletions: 102 },
  },
  {
    sha: 'e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4',
    html_url: 'https://github.com/my-org/awesome-project/commit/e5f6a7b',
    commit: {
      message: 'feat: add export functionality for analytics charts',
      author: { name: 'riniputri' },
    },
    stats: { additions: 203, deletions: 11 },
  },
];

// ─── Send Preview ─────────────────────────────────────────────

async function sendPreview() {
  console.log('📤 Sending RELEASE embed preview...\n');
  await sendRelease(webhookUrl, dummyRepo, dummyRelease);

  // Delay biar ga kena Discord rate limit
  await new Promise((r) => setTimeout(r, 2000));

  console.log('\n📤 Sending COMMITS embed preview...\n');
  await sendCommits(webhookUrl, dummyRepo, dummyCommits);

  console.log('\n✅ Done! Check your Discord channel.');
}

sendPreview().catch((err) => {
  console.error('Failed to send preview:', err.response?.data || err.message);
  process.exit(1);
});
