# GitHub Monitor

Monitor GitHub organization repositories and get real-time notifications for new releases and commits via Discord webhooks.

## Features

- **Release Notifications** - Get notified when a new release is published across any repo in your organization
- **Commit Tracking** - Monitor new commits pushed to any repository
- **Smart State Management** - Remembers last check time, survives restarts without duplicate notifications
- **Discord Embeds** - Clean, styled embed messages with GitHub branding
- **Auto Repository Discovery** - Automatically scans all repos in your organization
- **Rate Limit Aware** - Handles GitHub API rate limits gracefully
- **Configurable Schedule** - Customizable cron interval (default: every minute)

## Prerequisites

- Node.js 18+
- GitHub Personal Access Token with `repo` and `read:org` scopes
- Discord Webhook URLs (separate channels for releases and commits)

## Setup

1. Clone the repository and install dependencies:

```bash
git clone https://github.com/yourusername/github-monitor.git
cd github-monitor
npm install
```

2. Create a `.env` file based on the example:

```bash
cp .env.example .env
```

3. Configure your `.env`:

```env
GITHUB_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
ORG_NAME=my-organization
DISCORD_WEBHOOK_RELEASE=https://discord.com/api/webhooks/xxxxx/xxxxx
DISCORD_WEBHOOK_COMMIT=https://discord.com/api/webhooks/xxxxx/xxxxx
CRON_INTERVAL=* * * * *
STATE_FILE=./state.json
```

| Variable | Description |
|----------|-------------|
| `GITHUB_TOKEN` | GitHub Personal Access Token (needs `repo` + `read:org` scope) |
| `ORG_NAME` | The GitHub organization name to monitor |
| `DISCORD_WEBHOOK_RELEASE` | Discord webhook URL for release notifications |
| `DISCORD_WEBHOOK_COMMIT` | Discord webhook URL for commit notifications |
| `CRON_INTERVAL` | Cron schedule (default: `* * * * *` = every minute) |
| `STATE_FILE` | Path to state file (default: `./state.json`) |

## Usage

### Start Monitoring

```bash
npm start
```

The first run will initialize state for all repos without sending notifications. Subsequent runs will detect and notify new releases and commits.

### Dry Run (Preview Mode)

Test without sending any Discord notifications:

```bash
npm run dev
```

### Preview Discord Embeds

Send sample embeds to a Discord webhook to preview the design:

```bash
node test/preview.js <DISCORD_WEBHOOK_URL>
```

## How It Works

| Component | Description |
|-----------|-------------|
| `src/index.js` | Entry point with cron scheduler |
| `src/github.js` | GitHub API client (repos, releases, commits) |
| `src/discord.js` | Discord webhook embed builder |
| `src/state.js` | Persistent JSON state management |

1. Every cron tick, the monitor fetches all repos from the configured organization
2. For each repo, it compares new releases and commits against the stored `lastCheck` timestamp
3. New releases and commits are sent as styled embeds to their respective Discord webhooks
4. State is saved to `state.json` for persistence across restarts

## Rate Limits

GitHub REST API allows **5,000 requests/hour** for authenticated users. With under 20 repos and a 1-minute interval, usage is well within limits (~2,400 req/hour).

## License

MIT
