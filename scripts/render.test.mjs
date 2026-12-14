import test from 'node:test';
import assert from 'node:assert/strict';
import { render } from './render.mjs';

const stats = { repos: 9, commits: 1234, contributions: 2222 };

test('the reduced-motion picture source has all the same data without any animation', () => {
  const still = render(stats, { animated: false });
  assert.doesNotMatch(still, /@keyframes/);
  const content = svg => svg.slice(svg.indexOf('</style>'));
  assert.equal(content(still), content(render(stats)));
});

test('shows data at the approved column positions without shifting the penguin', () => {
  const svg = render(stats);
  for (const [x, y, value] of [
    [312, 82, 'kiel@GitHub'], [312, 186, 'School'], [422, 255, 'Ubuntu Linux'],
    [422, 278, 'XFCE'], [312, 347, 'Exploring'], [422, 431, 'pakingankpc@gmail.com'],
    [532, 538, '9'], [532, 561, '1,234'], [532, 584, '2,222']
  ]) {
    const line = svg.split('<text ').find(t => t.startsWith(`x="${x}" y="${y}"`));
    assert.ok(line?.includes('>' + value + '</text>'), 'missing or displaced ' + value);
  }
  assert.equal((svg.match(/<circle /g) ?? []).length, 567);
  assert.equal(render(stats), svg);
});

test('the statistics section ends after three counts and keeps the learning row separate', () => {
  const svg = render(stats);
  const labels = [...svg.matchAll(/<text x="312" y="5\d\d"[^>]*>([^<]+)<\/text>/g)];
  assert.deepEqual(labels.map(m => m[1]), ['Public Repositories', 'Commits (past year)', 'Contributions']);
  assert.equal((svg.match(/<text x="532"/g) ?? []).length, 3);
  assert.match(svg, />Rust, Java, C\+\+, Bash, Linux<\/text>/);
});

test('reveals the command before rows and leaves readable content without motion', () => {
  const svg = render(stats);
  assert.match(svg, /@media\s*\(prefers-reduced-motion:\s*no-preference\)/);
  assert.match(svg, /steps\(21\)/);
  assert.match(svg, /# Still learning, always tinkering\./);
  assert.doesNotMatch(svg, /<script|<foreignObject|<image|opacity="0"/);
  const times = [...svg.matchAll(/class="line" style="animation-delay:(\d+)ms/g)].map(m => Number(m[1]));
  assert.ok(times.length >= 20 && times[0] >= 1150 && times.at(-1) < 4000);
  assert.deepEqual(times, [...new Set(times)].sort((a, b) => a - b));
});
