import { readFileSync } from 'node:fs';

const art = readFileSync(new URL('./penguin.txt', import.meta.url), 'utf8').trimEnd().split(/\r?\n/);
const color = {
  base: '#1e1e2e', text: '#cdd6f4', lavender: '#b4befe', teal: '#94e2d5',
  peach: '#fab387', green: '#a6e3a1', white: '#e7eafc', blue: '#89b4fa',
  mauve: '#cba6f7', rule: '#9399b2',
};
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// Decode the original Braille cells so the penguin never depends on a fallback font.
function penguin() {
  const dots = [];
  art.forEach((line, row) => {
    [...line].forEach((cell, col) => {
      const mask = cell.charCodeAt(0) - 0x2800;
      for (const [bit, position] of [0, 2, 4, 1, 3, 5, 6, 7].entries()) {
        if (!(mask & (1 << bit))) continue;
        const x = 45 + (col * 2 + position % 2) * 6.4;
        const y = 196 + (row * 4 + Math.floor(position / 2)) * 5.8;
        dots.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.48"/>`);
      }
    });
  });
  return `<g fill="${color.white}" aria-label="Waving penguin">${dots.join('')}</g>`;
}

// All text uses the same ten-unit cells even on systems with different monospace fonts.
function text(x, y, value, ink = 'text', bold = false) {
  return `<text x="${x}" y="${y}" fill="${color[ink]}" font-weight="${bold ? 700 : 400}" textLength="${[...value].length * 10}" lengthAdjust="spacingAndGlyphs">${escape(value)}</text>`;
}

function prompt(y) {
  return text(24, y, 'kiel', 'mauve', true) + text(64, y, '@', 'white') +
    text(74, y, 'ubuntu', 'peach', true) + text(134, y, ':') +
    text(144, y, '~', 'blue', true) + text(154, y, '$');
}

function heading(y, title) {
  return `<rect x="309" y="${y - 16}" width="${title.length * 10 + 6}" height="21" fill="${color.lavender}"/>` +
    text(312, y, title, 'base', true) +
    `<path d="M312 ${y + 14}h160" stroke="${color.rule}" stroke-width="1.5" stroke-dasharray="8 2"/>`;
}

export function render(stats, { animated = true } = {}) {
  const command = text(174, 36, './fetch.sh', 'green') + text(284, 36, '-u KPCP123');
  const intro = "Hey, I'm Kiel, a student from the Philippines.";
  const bio = 'I like building new things and tinkering with Linux.';
  const last = '# Still learning, always tinkering.';
  const info = [
    ['School', 'Cavite State University - Main Campus'],
    ['Role', 'Relation and Communications Officer'],
    ['Group', 'AWS Student Builder Group - Spade'],
    ['OS', 'Ubuntu Linux'],
    ['Desktop', 'XFCE'],
    ['Tools', 'Git, GitHub, VS Code'],
    ['Learning', 'Rust, Java, C++, Bash, Linux'],
    ['Exploring', 'What I can build with LLMs'],
  ];
  const contact = [['Email', 'pakingankpc@gmail.com'], ['LinkedIn', 'Kiel Paulo Pakingan']];
  const metrics = [
    ['Public Repositories', stats.repos.toLocaleString('en-US')],
    ['Commits (past year)', stats.commits.toLocaleString('en-US')],
    ['Contributions', stats.contributions.toLocaleString('en-US')],
  ];
  function rows(start, items, x = 422) {
    return items.map(([label, value], i) => {
      const y = start + i * 23;
      return text(312, y, label, 'teal') + text(x, y, value, 'peach');
    });
  }

  const sequence = [
    penguin(), heading(82, 'kiel@GitHub'), text(312, 122, intro), text(312, 145, bio),
    ...rows(186, info), heading(391, 'Contact'), ...rows(431, contact),
    heading(498, 'GitHub Stats'), ...rows(538, metrics, 532), prompt(635)
  ];
  const lines = sequence.map((line, i) =>
    `<g class="line" style="animation-delay:${1200 + i * 100}ms">${line}</g>`);
  const description = [intro, bio, ...[...info, ...contact, ...metrics].map(row => row.join(': ')), last].join(' ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="864" height="665" viewBox="0 0 864 665" role="img" aria-labelledby="title desc">
<title id="title">Kiel's Ubuntu Linux terminal</title>
<desc id="desc">${escape(description)}</desc>
<style>
  text { font-family: "Cascadia Mono", Consolas, "DejaVu Sans Mono", monospace; font-size: 17.067px }
  .input-cursor { opacity: 0 }
  ${animated ? `@media (prefers-reduced-motion: no-preference) {
    @keyframes reveal { from { opacity: 0 } to { opacity: 1 } }
    @keyframes type { from { transform: translateX(-210px) } to { transform: translateX(0) } }
    @keyframes say { from { transform: translateX(-350px) } to { transform: translateX(0) } }
    @keyframes typing { from, to { opacity: 1 } }
    @keyframes blink { 50% { opacity: 0 } }
    .command { animation: type 945ms steps(21) 150ms backwards }
    .input-cursor { animation: type 945ms steps(21) 150ms backwards, typing 1150ms linear }
    .line { animation: reveal 140ms ease-out backwards }
    .goodbye { animation: say 1120ms steps(35) 3300ms backwards }
    .cursor { animation: reveal 1ms linear 3300ms backwards, say 1120ms steps(35) 3300ms backwards, blink 1100ms step-end 4420ms infinite }
  }` : ''}
</style>
<defs>
  <clipPath id="command"><rect class="command" x="174" y="10" width="210" height="34"/></clipPath>
  <clipPath id="last"><rect class="goodbye" x="174" y="611" width="350" height="40"/></clipPath>
</defs>
<rect width="864" height="665" fill="${color.base}"/>
${prompt(36)}
<g clip-path="url(#command)">${command}</g>
<rect class="input-cursor" x="384" y="38" width="10" height="2" fill="${color.white}"/>
${lines.join('\n')}
<g clip-path="url(#last)">${text(174, 635, last, 'green')}</g>
<rect class="cursor" x="524" y="637" width="10" height="2" fill="${color.white}"/>
</svg>
`;
}
