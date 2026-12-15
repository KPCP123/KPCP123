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
    [74, 36, 'github'], [74, 612, 'github'],
    [312, 82, 'kiel@GitHub'], [312, 186, 'School'],
    [422, 255, 'Windows 11, Linux Lite, Xubuntu'],
    [422, 278, 'Git, GitHub, Zed, VS Code'], [312, 324, 'Exploring'],
    [422, 408, 'pakingankpc@gmail.com'],
    [532, 515, '9'], [532, 538, '1,234'], [532, 561, '2,222']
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

test('types the closing line one character at a time and stops the cursor at its end', () => {
  const svg = render(stats);
  const last = svg.match(/<text x="174" y="612"[^>]*>([^<]+)<\/text>/)?.[1];
  assert.equal(last, '# Still learning...');
  assert.equal(Number(svg.match(/\.goodbye \{ animation: say \d+ms steps\((\d+)\)/)?.[1]), last.length);
  assert.ok(svg.includes(`<rect class="cursor" x="${174 + last.length * 10}"`));
});

test('reveals the command before rows and leaves readable content without motion', () => {
  const svg = render(stats);
  assert.match(svg, /@media\s*\(prefers-reduced-motion:\s*no-preference\)/);
  assert.match(svg, /steps\(21\)/);
  assert.doesNotMatch(svg, /<script|<foreignObject|<image|opacity="0"/);
  const times = [...svg.matchAll(/class="line" style="animation-delay:(\d+)ms/g)].map(m => Number(m[1]));
  assert.equal(times.length, 19);
  assert.ok(times[0] >= 1150 && times.at(-1) < 4000);
  assert.deepEqual(times, [...new Set(times)].sort((a, b) => a - b));
});
