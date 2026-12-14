import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchStats } from './stats.mjs';

const profile = '<h2 id="js-contribution-activity-description">\n 1,024 contributions in the last year </h2>';
const search = { total_count: 17, incomplete_results: false };
function github({ repos = 3, commits = search, calendar = profile, graph } = {}) {
  return async (input, init) => {
    const url = new URL(input);
    if (url.host === 'github.com' && url.pathname === '/users/KPCP123/contributions') {
      assert.equal(init.headers.Authorization, undefined);
      return new Response(calendar);
    }
    assert.equal(url.host, 'api.github.com');
    if (url.pathname === '/graphql') return Response.json(graph);
    if (url.pathname === '/users/KPCP123') return Response.json({ public_repos: repos });
    if (url.pathname === '/search/commits') {
      assert.match(url.searchParams.get('q'), /author:KPCP123 author-date:>=\d{4}-\d{2}-\d{2}/);
      return Response.json(commits);
    }
    throw Error('Unexpected GitHub route ' + url.pathname);
  };
}

test('returns only the three profile counts without fetching individual repositories', async () => {
  assert.deepEqual(await fetchStats('', github({ repos: 101 })), {
    repos: 101, commits: 17, contributions: 1024
  });
});

test('handles empty accounts and genuine zero counts', async () => {
  assert.deepEqual(await fetchStats('', github({
    repos: 0, commits: { ...search, total_count: 0 }, calendar: profile.replace('1,024 contributions', '0 contributions')
  })), { repos: 0, commits: 0, contributions: 0 });
});

test('uses authenticated calendar and falls back to public data on GraphQL errors', async () => {
  const graph = { data: { user: { contributionsCollection: { contributionCalendar: { totalContributions: 29 } } } } };
  assert.equal((await fetchStats('workflow', github({ graph }))).contributions, 29);
  const denied = { ...graph, errors: [{ message: 'not accessible' }] };
  assert.equal((await fetchStats('workflow', github({ graph: denied }))).contributions, 1024);
});

test('rejects an unavailable calendar, incomplete search, invalid counts and HTTP errors', async () => {
  for (const bad of [
    { calendar: 'No calendar' }, { commits: { ...search, incomplete_results: true } },
    { commits: { ...search, total_count: null } }, { repos: -1 }
  ]) await assert.rejects(fetchStats('', github(bad)));
  await assert.rejects(fetchStats('', async () => new Response('', { status: 403 })), /403/);
});
