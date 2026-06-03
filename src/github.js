const axios = require('axios');

const GITHUB_API = 'https://api.github.com';

function createClient(token) {
  return axios.create({
    baseURL: GITHUB_API,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
}

async function fetchAllRepos(client, org) {
  const repos = [];
  let page = 1;

  while (true) {
    const { data } = await client.get(`/orgs/${org}/repos`, {
      params: { per_page: 100, page, type: 'all' },
    });

    if (!data.length) break;
    repos.push(...data);
    page++;
  }

  return repos.map((r) => ({
    name: r.name,
    full_name: r.full_name,
    html_url: r.html_url,
    private: r.private,
    avatar_url: r.owner?.avatar_url || '',
  }));
}

async function fetchReleases(client, fullName, since) {
  const { data } = await client.get(`/repos/${fullName}/releases`, {
    params: { per_page: 10 },
  });

  if (!since) return [];

  return data.filter((r) => new Date(r.published_at) > new Date(since));
}

async function fetchCommits(client, fullName, since) {
  if (!since) return [];

  const { data } = await client.get(`/repos/${fullName}/commits`, {
    params: { since, per_page: 30 },
  });

  return data;
}

module.exports = { createClient, fetchAllRepos, fetchReleases, fetchCommits };
