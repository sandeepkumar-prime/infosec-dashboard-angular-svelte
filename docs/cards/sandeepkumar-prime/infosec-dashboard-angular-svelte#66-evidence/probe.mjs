const { launch, serve } = await import(process.argv[2] + '/side-by-side/browser.mjs');
const dirs = { angular: process.argv[3], svelte: process.argv[4] };
const cdp = await launch();
for (const [name, dir] of Object.entries(dirs)) {
  const srv = await serve(dir);
  const t = await cdp.open(srv.url + '/reports/F-1001?severity=Critical');
  await new Promise(r => setTimeout(r, 1500));
  console.log(name, JSON.stringify(await t.eval(`(() => { const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [b.top, b.height]; };
    const kids = [...document.querySelector('.drawer-badges').children].map(e => [e.tagName, e.getBoundingClientRect().top, e.getBoundingClientRect().height, getComputedStyle(e).display]);
    return { header: r('.drawer-header'), id: r('.drawer-id'), title: r('.drawer-title'), badges: r('.drawer-badges'), kids, badge: r('.drawer-badges .badge'), status: r('.drawer-badges .status'), due: r('.drawer-badges .due') }; })()`)));
  await srv.close();
}
await cdp.close();
