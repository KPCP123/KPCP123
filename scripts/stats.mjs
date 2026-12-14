const login = 'KPCP123';

function count(n) {
  if (!Number.isSafeInteger(n) || n < 0) throw Error('Invalid GitHub count');
  return n;
}

async function contributions(api, request, token) {
  if (token) {
    try {
      const result = await api('/graphql', {
        method: 'POST',
        body: JSON.stringify({
          query: 'query($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar { totalContributions } } } }',
          variables: { login }
        })
      });
      if (!result.errors?.length) {
        return count(result.data.user.contributionsCollection.contributionCalendar.totalContributions);
      }
    } catch {
      // GitHub can restrict GraphQL access for an installation token.
    }
    console.warn('GraphQL calendar unavailable. Checking the public contribution graph.');
  }

  // Use the same figure GitHub shows to a signed-out visitor. Never send credentials here.
  const response = await request('https://github.com/users/' + login + '/contributions', {
    headers: { 'Accept-Language': 'en', 'User-Agent': 'KPCP123-profile' },
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw Error('GitHub calendar HTTP ' + response.status);
  const html = await response.text();
  const match = html.match(/<h2\b[^>]*\bid=["']js-contribution-activity-description["'][^>]*>\s*([\d,]+)\s+contributions?\s+in the last year/i);
  if (!match) throw Error('GitHub contribution calendar unavailable');
  return count(Number(match[1].replaceAll(',', '')));
}

export async function fetchStats(token, request = fetch) {
  async function api(path, options = {}) {
    const response = await request('https://api.github.com' + path, {
      ...options,
      signal: AbortSignal.timeout(20000),
      headers: {
        'User-Agent': 'KPCP123-profile',
        Accept: 'application/vnd.github+json',
        ...(token && { Authorization: 'Bearer ' + token }),
        ...(options.body && { 'Content-Type': 'application/json' })
      }
    });
    if (!response.ok) throw Error('GitHub HTTP ' + response.status + ' on ' + path);
    return response.json();
  }

  const repos = count((await api('/users/' + login)).public_repos);

  const start = new Date();
  start.setUTCFullYear(start.getUTCFullYear() - 1);
  start.setUTCDate(start.getUTCDate() + 1);
  const query = 'author:' + login + ' author-date:>=' + start.toISOString().slice(0, 10) + ' is:public';
  const results = await api('/search/commits?per_page=1&q=' + encodeURIComponent(query));
  if (results.incomplete_results !== false) throw Error('Incomplete GitHub commit search');
  return {
    repos,
    commits: count(results.total_count),
    contributions: await contributions(api, request, token)
  };
}
