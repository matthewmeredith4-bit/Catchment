// Layer 2 check: building zero GPs visibly swamps A&E, and spamming GPs hits the staff limit.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine'), D = C.loadDataFromDisk();
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const clone = o => JSON.parse(JSON.stringify(o)), n = v => Math.round(v).toLocaleString('en-GB');
(async () => {
  const ex = C.staffExisting(D), budget = C.runningBudget(D);
  ok(C.GROUPS.every(g => ex[g] > 0), 'the staff pool holds NI\'s existing staff: ' + C.GROUPS.map(g => n(ex[g]) + ' ' + g).join(', ') + '; running budget £' + budget + 'm a year');
  const par = C.play(D.par, D, { keep: e => e.t === 'staff' });
  ok(par.events.every(e => e.fill === 1), 'NI today is fully staffed by the people it already has (every group 100% filled)');
  // 1. zero GPs
  const none = clone(D.par); none.name = 'NI today with no GPs'; none.nodes = none.nodes.filter(x => x.type !== 'gp_practice');
  const r0 = C.play(none, D, { keep: e => e.t === 'first' || e.t === 'overflow' && e.d < 30 }), f = r0.summary.firsts.ae_overflow, g0 = r0.summary.firsts.gp_swamped;
  const came = r => r.summary.totals.arrivals_minor + r.summary.totals.arrivals_admit + r.summary.totals.arrivals_icu;
  ok(came(r0) > came(par) * 1.5, 'zero GPs: people arriving at A&E rise from ' + n(came(par) / 10) + ' to ' + n(came(r0) / 10) + ' a year (' + n(r0.summary.gps.went_to_ae_instead_per_year) + ' a year came because they could not see a GP); ' + n(r0.summary.waits.left_unseen / 10) + ' a year gave up and left unseen');
  ok(r0.summary.waits.long_wait_share > par.summary.waits.long_wait_share * 2 && r0.score.grades.waits.grade === 'E', 'zero GPs: A&E is swamped, ' + Math.round(r0.summary.waits.long_wait_share * 100) + '% wait over 12 hours (NI today ' + Math.round(par.summary.waits.long_wait_share * 100) + '%); waits grade ' + r0.score.grades.waits.grade + ', rank "' + r0.score.rank + '"');
  ok(!!f && f.why === 'gp' && /could not see a GP/.test(C.whyText(f)), 'zero GPs: the log blames the missing GPs: "' + (f ? C.whyText(f) : '') + '"');
  ok(!!g0 && g0.d === 0 && g0.gps_working === 0, 'zero GPs: the log marks the moment (day ' + (g0 || {}).d + ', ' + n((g0 || {}).unmet_today) + ' people without an appointment, ' + n((g0 || {}).sent_to_ae_today) + ' of them at A&E that day)');
  ok(r0.events.filter(e => e.t === 'overflow' && e.why === 'gp').length >= 20, 'zero GPs: in the first 30 days A&Es overflow for want of GPs ' + r0.events.filter(e => e.t === 'overflow' && e.why === 'gp').length + ' times');
  // 2. GP spam: three times the GP posts
  const spam = clone(D.par); spam.name = 'NI today with three times the GP posts'; spam.nodes.forEach(x => { if (x.type === 'gp_practice') x.gps = +(x.gps * 3).toFixed(3); });
  const P1 = C.staffPlan(spam, D), r1 = C.play(spam, D, { keep: e => e.t === 'staff' && e.group === 'gps' || e.t === 'first' }), s1 = r1.summary.firsts.staff_short;
  ok(P1.funded.gps <= ex.gps + 1 && !!s1 && s1.group === 'gps', 'GP spam: ' + n(P1.need.gps) + ' GP posts built but only ' + n(ex.gps) + ' GPs exist; the log says so on day ' + (s1 || {}).d + ' (need ' + (s1 || {}).need + ', have ' + (s1 || {}).have + ')');
  ok(Math.abs(r1.events.filter(e => e.t === 'staff')[0].fill - 1 / 3) < 0.01 && r1.summary.waits.long_wait_share >= par.summary.waits.long_wait_share * 0.97, 'GP spam: posts are a third filled, so A&E gains nothing (' + (r1.summary.waits.long_wait_share * 100).toFixed(1) + '% long waits against ' + (par.summary.waits.long_wait_share * 100).toFixed(1) + '%)');
  const all = clone(spam); all.staff = { funded: Object.assign({}, P1.need) };
  ok(C.validate(all, D).some(e => /running budget/.test(e)), 'GP spam: funding every post is refused: ' + C.validate(all, D).find(e => /running budget/.test(e)));
  // 3. the ways round the limit: agency, abroad, training - each with its real constraint
  const push = clone(D.par); push.name = 'NI today pushing for more GPs'; push.nodes.forEach(x => { if (x.type === 'gp_practice') x.gps = +(x.gps * 1.15).toFixed(3); });
  push.staff = { funded: Object.assign({}, C.staffNeed(D.par, D), { gps: C.staffNeed(push, D).gps }), agency: true, international: { gps: D.n('intl_max_gps') }, training: { gps: D.n('train_max_gps') } };
  const errs = C.validate(push, D), r2 = C.play(push, D, { keep: e => e.t === 'staff' && e.group === 'gps', force: true }), st = r2.events.filter(e => e.t === 'staff');
  ok(errs.length === 0, '15% more GP posts with agency, recruitment abroad and training fits the running budget (£' + Math.round(C.staffPlan(push, D).cost) + 'm of £' + budget + 'm)');
  ok(st[0].agency > 0 && st[0].trained === 0 && st[st.length - 1].trained > 0 && st[1].international > 0, 'recruitment premiums and the training pipeline: year 1 has ' + st[0].agency + ' agency GPs and no trainees; trainees first arrive in year ' + (st.findIndex(e => e.trained > 0) + 1) + '; by year 10 there are ' + st[st.length - 1].trained + ' trained and ' + st[st.length - 1].international + ' from abroad');
  ok(st[0].fill < 1 && st[st.length - 1].fill > st[0].fill, 'posts filled rise from ' + Math.round(st[0].fill * 100) + '% in year 1 to ' + Math.round(st[st.length - 1].fill * 100) + '% in year 10');
  ok(r2.summary.waits.visits < par.summary.waits.visits && r2.summary.waits.visits > par.summary.waits.visits * 0.95, 'extra GPs absorb only part of A&E demand: visits fall ' + ((1 - r2.summary.waits.visits / par.summary.waits.visits) * 100).toFixed(1) + '% (rule R17 caps the effect at 5%)');
  // 4. short of nurses: rural sites take more of the gaps
  const thin = clone(D.par); thin.staff = { funded: Object.assign({}, C.staffNeed(D.par, D), { nurses: ex.nurses * 0.9 }) };
  const r3 = C.simulate(thin, D, { days: 30, keep: () => false }).sim, hf = id => r3.byId[id].staffFill;
  ok(hf('enniskillen') < hf('belfast_west') && hf('belfast_west') < 1, 'with 10% too few nurses, Enniskillen staffs ' + Math.round(hf('enniskillen') * 100) + '% of its beds and Belfast West ' + Math.round(hf('belfast_west') * 100) + '% (smaller staff pool in reach)');
  // 5. the page
  let pw = null; try { pw = require('playwright'); } catch (e) { console.log('SKIP  browser checks (Playwright not installed)'); }
  if (pw) {
    const browser = await pw.chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = [];
    page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_/.test(m.text())) errors.push(m.text()); });
    await page.goto('file://' + path.join(__dirname, '../index.html') + '#design'); await page.click('#btnToday');
    ok(/Running budget: £[\d,]+m of £[\d,]+m a year/.test(await page.textContent('#wages')), 'page shows the running budget: ' + await page.textContent('#wages'));
    await page.click('#trayTools [data-tab=gps]'); await page.fill('#panel .row input', '4500'); await page.keyboard.press('Tab');
    const lim = await page.textContent('#gpLimit'); ok(/Only 33% of posts filled/.test(lim), 'GP spam on the page hits the staff limit: "' + lim + '"');
    await page.click('.tabs >> text=Staff'); await page.click('text=Pay for every post the design needs'); ok(/over the running budget/.test(await page.textContent('#msg')), 'and funding them all is refused: "' + await page.textContent('#msg') + '"');
    fs.mkdirSync(path.join(__dirname, '../out'), { recursive: true }); await page.screenshot({ path: path.join(__dirname, '../out/layer2-staff.png') });
    await page.click('#trayTools [data-tab=gps]'); await page.fill('#panel .row input', '0'); await page.keyboard.press('Tab');
    await page.click('#btnPlay'); await page.waitForSelector('#banner:not([hidden])', { timeout: 60000 });
    const banner = (await page.textContent('#banner')).replace('Carry on', '').trim(); ok(/Too few GPs/.test(banner), 'zero GPs on the page: the replay stops and says "' + banner + '"');
    await page.screenshot({ path: path.join(__dirname, '../out/layer2-no-gps.png') });
    await page.click('#bannerOk'); await page.click('#btnSkip'); await page.waitForSelector('#reportMore', { timeout: 120000 }); await page.click('#reportMore > summary'); await page.waitForSelector('#gpReport'); /* the lines below the grades are folded away: open the fold as a player would */
    ok(/went to A&E instead/.test(await page.textContent('#gpReport')), 'and the report shows it: "' + await page.textContent('#gpReport') + '" Waits grade ' + await page.textContent('#grade_waits'));
    ok(errors.length === 0, 'no errors in the browser console' + (errors.length ? ': ' + errors.join(' | ') : '')); await browser.close();
  }
  console.log(fails ? '\nLayer 2 check FAILED' : '\nLayer 2 check passed'); process.exit(fails ? 1 : 0);
})();
