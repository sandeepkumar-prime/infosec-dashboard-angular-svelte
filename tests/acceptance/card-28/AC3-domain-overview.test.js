import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openDashboard, inPanel, RGB } from './panels.js';

// Scenarios B9 and B10. Each domain card holds its name, a trend arrow (Angular's ▲ Improving, ▼ Declining,
// ▬ Stable), the score out of 100, a progress bar filled to the score, "passed/total controls passing" and the
// open findings ("1 open finding" in the singular). Score and bar: green 80 and above, amber 65-79, red below 65.
const DOMAINS = [
  { name: 'Network Security', arrow: '▲', trend: 'Improving', score: 82, controls: '40/48', open: '5 open findings', colour: RGB.green },
  { name: 'Identity & Access', arrow: '▼', trend: 'Declining', score: 68, controls: '25/36', open: '5 open findings', colour: RGB.amber },
  { name: 'Application Security', arrow: '▬', trend: 'Stable', score: 61, controls: '26/42', open: '5 open findings', colour: RGB.red },
  { name: 'Data Protection', arrow: '▲', trend: 'Improving', score: 77, controls: '23/30', open: '3 open findings', colour: RGB.amber },
  { name: 'Endpoint Security', arrow: '▲', trend: 'Improving', score: 88, controls: '25/28', open: '2 open findings', colour: RGB.green },
  { name: 'Cloud Security', arrow: '▼', trend: 'Declining', score: 72, controls: '29/40', open: '1 open finding', colour: RGB.amber },
];

describe('AC3 Security Domain Overview: six cards with name, trend arrow, score, bar, controls and open findings; colours by score', () => {
  let app;
  let setupError;

  beforeAll(async () => {
    try {
      app = await openApp();
    } catch (e) {
      setupError = e;
    }
  }, 180000);

  afterAll(() => closeApp(app));

  // One entry per card: the smallest element holding both a domain's name and "controls passing".
  const readCards = () =>
    inPanel(app.page, 'Security Domain Overview', `
      const cards = [...panel.querySelectorAll('*')].filter((e) => /controls passing/.test(e.innerText)
        && ![...e.children].some((c) => /controls passing/.test(c.innerText) && /\\/100/.test(c.innerText)) && /\\/100/.test(e.innerText));
      return cards.map((c) => {
        const all = [...c.querySelectorAll('*')];
        const score = all.find((e) => /^\\d+$/.test(text(e)) && e.children.length === 0);
        const arrow = all.find((e) => ['▲', '▼', '▬'].includes(text(e)) && e.hasAttribute('title'));
        const fills = all.filter((e) => e.children.length === 0 && e.getBoundingClientRect().width > 0
          && e.parentElement.getBoundingClientRect().width > e.getBoundingClientRect().width
          && !['rgba(0, 0, 0, 0)', 'transparent'].includes(bg(e)));
        return {
          text: text(c),
          score: text(score), scoreColour: color(score),
          arrow: text(arrow), arrowTitle: arrow?.getAttribute('title') ?? null,
          bars: fills.map((f) => ({ bg: bg(f), share: f.getBoundingClientRect().width / f.parentElement.getBoundingClientRect().width })),
        };
      }); `);

  it('AC3.1 six cards, in order, with name, arrow, score/100, controls passing and open findings ("1 open finding" for Cloud Security)', async () => {
    await openDashboard(app, setupError);
    const cards = await readCards();
    expect(cards?.map((c) => c.text)).toEqual(
      DOMAINS.map((d) => `${d.name} ${d.arrow} ${d.score}/100 ${d.controls} controls passing ${d.open}`),
    );
  }, 60000);

  it('AC3.2 the arrows read Improving, Declining or Stable', async () => {
    await openDashboard(app, setupError);
    const cards = await readCards();
    expect(cards?.map((c) => [c.arrow, c.arrowTitle])).toEqual(DOMAINS.map((d) => [d.arrow, d.trend]));
  }, 60000);

  it('AC3.3 score and bar are green at 80 and above, amber at 65-79, red below 65; the bar is filled to the score', async () => {
    await openDashboard(app, setupError);
    const cards = await readCards();
    expect(cards?.length).toBe(6);
    cards.forEach((c, i) => {
      const d = DOMAINS[i];
      expect([c.score, c.scoreColour], d.name).toEqual([String(d.score), d.colour]);
      expect(
        c.bars.some((b) => b.bg === d.colour && Math.abs(b.share - d.score / 100) < 0.02),
        `${d.name}: a bar in ${d.colour} filled to ${d.score}%`,
      ).toBe(true);
    });
  }, 60000);
});
