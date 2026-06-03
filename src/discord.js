const axios = require('axios');

const GITHUB_ICON = 'https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png';

const COLORS = {
  RELEASE: 0x2ea043,   // GitHub green
  PRERELEASE: 0xd29922, // GitHub yellow/warning
  COMMIT: 0x58a6ff,     // GitHub blue
};

function truncate(str, max = 1024) {
  if (!str) return '';
  if (str.length <= max) return str;
  return str.slice(0, max - 3) + '...';
}

function formatDate(iso) {
  return new Date(iso).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function getAvatarUrl(repo) {
  return repo.avatar_url || GITHUB_ICON;
}

// Platform detection patterns for gh download commands
const PLATFORM_PATTERNS = [
  { label: 'Linux (x86_64)', pattern: /x86_64-unknown-linux-musl\.tar\.gz$/ },
  { label: 'Linux (aarch64)', pattern: /aarch64-unknown-linux-musl\.tar\.gz$/ },
  { label: 'Windows (x86_64)', pattern: /x86_64-pc-windows-msvc\.zip$/ },
  { label: 'Windows (aarch64)', pattern: /aarch64-pc-windows-msvc\.zip$/ },
  { label: 'macOS (x86_64)', pattern: /x86_64-apple-darwin\.tar\.gz$/ },
  { label: 'macOS (aarch64)', pattern: /aarch64-apple-darwin\.tar\.gz$/ },
];

function buildGhCommands(repo, assets) {
  if (!assets || !assets.length) return null;

  const lines = [];
  for (const platform of PLATFORM_PATTERNS) {
    const match = assets.find((a) => platform.pattern.test(a.name));
    if (match) {
      lines.push(
        `# ${platform.label}\ngh release download --repo ${repo.full_name} -p '${match.name}'`
      );
    }
  }

  return lines.length ? lines.join('\n\n') : null;
}

async function sendRelease(webhookUrl, repo, release) {
  const isPrerelease = release.prerelease;
  const color = isPrerelease ? COLORS.PRERELEASE : COLORS.RELEASE;
  const emoji = isPrerelease ? '⚠️' : '🚀';
  const badge = isPrerelease ? ' `PRE-RELEASE`' : '';

  const changelog = release.body
    ? truncate(release.body.trim(), 1000)
    : '_No changelog provided._';

  const fields = [
    {
      name: '🏷️ Tag',
      value: `\`${release.tag_name}\``,
      inline: true,
    },
    {
      name: '👤 Author',
      value: release.author?.login
        ? `[${release.author.login}](${release.author.html_url})`
        : 'Unknown',
      inline: true,
    },
    {
      name: '📅 Published',
      value: formatDate(release.published_at),
      inline: true,
    },
  ];

  if (release.assets && release.assets.length > 0) {
    const assetLines = release.assets
      .slice(0, 5)
      .map(
        (a) =>
          `• [${a.name}](${a.browser_download_url}) — ${(a.size / 1024 / 1024).toFixed(1)} MB`
      )
      .join('\n');
    fields.push({
      name: `📎 Assets (${release.assets.length})`,
      value: assetLines,
      inline: false,
    });
  }

  // gh download commands
  const ghCommands = buildGhCommands(repo, release.assets);
  if (ghCommands) {
    fields.push({
      name: '💻 Quick Download (`gh`)',
      value: `\`\`\`bash\n${ghCommands}\n\`\`\``,
      inline: false,
    });
  }

  const embed = {
    title: `${emoji} ${release.name || release.tag_name}${badge}`,
    description: `**[${repo.full_name}](${repo.html_url})**\n\n${changelog}`,
    url: release.html_url,
    color,
    fields,
    timestamp: release.published_at,
    footer: {
      text: 'GitHub Monitor',
      icon_url: GITHUB_ICON,
    },
  };

  const avatar = getAvatarUrl(repo);

  await axios.post(webhookUrl, {
    username: repo.name,
    avatar_url: avatar,
    embeds: [embed],
  });

  console.log(`[RELEASE] ${repo.full_name} -> ${release.tag_name}`);
}

async function sendCommits(webhookUrl, repo, commits) {
  if (!commits.length) return;

  // Format commits - clean single-line per commit
  const commitLines = commits
    .slice(0, 10)
    .map((c) => {
      const sha = c.sha.substring(0, 7);
      const rawMsg = c.commit.message.split('\n')[0];
      const msg = truncate(rawMsg, 80);
      const author = c.commit.author?.name || 'unknown';
      return `[\`${sha}\`](${c.html_url}) ${msg} — **${author}**`;
    });

  const commitBlock = commitLines.join('\n');

  const remaining =
    commits.length > 10
      ? `\n_...and **${commits.length - 10}** more commit(s) — [view all](${repo.html_url}/commits)_`
      : '';

  // Stats summary
  const totalAdditions = commits.reduce(
    (sum, c) => sum + (c.stats?.additions || 0),
    0
  );
  const totalDeletions = commits.reduce(
    (sum, c) => sum + (c.stats?.deletions || 0),
    0
  );

  const fields = [];
  if (totalAdditions || totalDeletions) {
    fields.push({
      name: '📊 Changes',
      value: `+${totalAdditions} additions  ·  -${totalDeletions} deletions`,
      inline: false,
    });
  }

  fields.push({
    name: '📅 Checked At',
    value: formatDate(new Date().toISOString()),
    inline: true,
  });

  const description = `**[${repo.full_name}](${repo.html_url})**\n\n${commitBlock}${remaining}`;

  const embed = {
    title: `📝 ${commits.length} New Commit${commits.length > 1 ? 's' : ''} to ${repo.name}`,
    description: truncate(description, 4000),
    url: `${repo.html_url}/commits`,
    color: COLORS.COMMIT,
    fields,
    timestamp: new Date().toISOString(),
    footer: {
      text: 'GitHub Monitor',
      icon_url: GITHUB_ICON,
    },
  };

  const avatar = getAvatarUrl(repo);

  await axios.post(webhookUrl, {
    username: repo.name,
    avatar_url: avatar,
    embeds: [embed],
  });

  console.log(`[COMMITS] ${repo.full_name} -> ${commits.length} new commit(s)`);
}

module.exports = { sendRelease, sendCommits, GITHUB_ICON };
