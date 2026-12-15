// Layer 4 check: planned surgery. The waiting list grows when emergencies take the beds.
// Engine checks first (headless), then the page in a headless browser.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine'), D = C.loadDataFromDisk();
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const clone = o => JSON.parse(JSON.stringify(o)), n = v => Math.round(v).toLocaleString('en-GB'), pct = v => (v * 100).toFixed(1) + '%', hosp = s => s.nodes.filter(x => x.type === 'hospital');
const YEARS = 3, year = (spec, days) => C.simulate(spec, D, { days: days || 365 * YEARS, keep: e => e.t === 'list' || e.t === 'ward' });
const sum = (ev, f) => ev.reduce((a, e) => a + f(e), 0);
(async () => {
  // 1. NI today: the list starts at the real one and, left alone, grows about as the real one did
  const par = year(D.par), P = par.summary.planned, lists = par.events.filter(e => e.t === 'list'), y1end = lists[364].n, real = D.n('list_start'), growth = D.n('real_list_growth');
  ok(Math.abs(P.list_start / real - 1) < 0.03, 'the waiting list starts at NI\'s real one: ' + n(P.list_start) + ' (real ' + n(real) + ', June 2026)');
  ok(y1end - P.list_start > growth * 0.5 && y1end - P.list_start < growth * 1.5, 'back-test: left alone it grows by ' + n(y1end - P.list_start) + ' in year 1 (real do-nothing trend ' + n(growth) + ' a year, 2016 to 2022, rule R30)');
  const y1 = lists.slice(0, 365), stays = sum(y1, e => e.stays_done), days = sum(y1, e => e.day_cases_done), canc = sum(y1, e => e.cancelled_for_beds), realAct = D.n('real_planned_stays') + D.n('theatre_cases_elective') * D.n('day_case_share');
  ok(Math.abs((stays + days) / realAct - 1) < 0.1, 'back-test: ' + n(stays) + ' planned stays and ' + n(days) + ' day-case operations done in year 1 (real ' + n(D.n('real_planned_stays')) + ' and ' + n(D.n('theatre_cases_elective') * D.n('day_case_share')) + ')');
  ok(canc > 0 && canc / (stays + canc) < 0.2, pct(canc / (stays + canc)) + ' of booked planned stays were cancelled for lack of a bed (' + n(canc) + '; Southern Trust cancelled 9.4% of operations for all causes in 2024)');
  // 2. emergencies take the beds: winter, and a system with fewer general beds
  const win = sum(y1.filter(e => e.d < 90), e => e.cancelled_for_beds), sumr = sum(y1.filter(e => e.d >= 152 && e.d < 242), e => e.cancelled_for_beds);
  ok(win > sumr * 1.5, 'cancellations follow the emergencies: ' + n(win) + ' in January to March, ' + n(sumr) + ' in June to August');
  const tight = clone(D.par); tight.name = 'NI today with a tenth fewer general beds'; hosp(tight).forEach(h => { h.wards.general = Math.round(h.wards.general * 0.9); });
  const t = year(tight), T = t.summary.planned;
  ok(T.cancelled_for_beds_per_year > P.cancelled_for_beds_per_year * 1.5 && T.list_end > P.list_end + 2000, 'with a tenth fewer general beds, emergencies take more of them: ' + n(T.cancelled_for_beds_per_year * 10 / YEARS) + ' planned stays cancelled a year (NI today ' + n(P.cancelled_for_beds_per_year * 10 / YEARS) + '), and after ' + YEARS + ' years the list is ' + n(T.list_end) + ' against ' + n(P.list_end));
  ok(t.summary.firsts.ops_cancelled && /emergencies/.test(C.simulate(tight, D, { days: 30, keep: e => e.t === 'postponed' }).events[0].why), 'the log says why: planned stays "' + C.simulate(tight, D, { days: 30, keep: e => e.t === 'postponed' }).events[0].why + '"');
  // 3. Ring-fencing. The surgical hub evidence is about SEPARATE planned-surgery capacity (more operations a theatre, lists not
  // cancelled when beds fill), so that is the lever: build it and staff it. Taking beds away from emergencies is shown for contrast.
  const ring = clone(D.par); ring.name = 'NI today with 8% of beds taken from emergencies'; hosp(ring).forEach(h => { if (h.wards.ed > 0) { const m = Math.round(h.wards.general * 0.08); h.wards.general -= m; h.wards.surgical += m; } });
  const r = year(ring), Rr = r.summary.planned, eds0 = hosp(D.par).filter(h => h.wards.ed > 0).map(h => h.site), cancAt = (run, ids, yes) => sum(run.events.filter(e => e.t === 'ward' && ids.includes(e.at) === yes), e => e.ops[2]) / YEARS;
  ok(cancAt(r, eds0, true) < cancAt(par, eds0, true) * 0.8 && r.summary.waits.long_wait_share > par.summary.waits.long_wait_share + 0.03, 'taking 8% of the A&E hospitals\' general beds for planned surgery cuts their cancellations from ' + n(cancAt(par, eds0, true)) + ' to ' + n(cancAt(r, eds0, true)) + ' a year, but A&E long waits rise from ' + pct(par.summary.waits.long_wait_share) + ' to ' + pct(r.summary.waits.long_wait_share) + ', and the list does not shorten (' + n(Rr.list_end) + ' against ' + n(P.list_end) + ')');
  ok(cancAt(r, eds0, false) > cancAt(par, eds0, false), 'the squeezed emergencies spill into unprotected beds elsewhere: cancellations at hospitals with no A&E rise from ' + n(cancAt(par, eds0, false)) + ' to ' + n(cancAt(r, eds0, false)) + ' a year');
  const hub = clone(D.par); hub.name = 'NI today with a new planned-surgery hub'; hub.nodes.push({ type: 'hospital', site: 'ballymena', wards: { ed: 0, general: 0, icu: 0, maternity: 0, surgical: 60, theatres: 8 } });
  hub.staff = { agency: true, funded: Object.assign({}, C.staffPlan(hub, D).need) }; const hv = C.validate(hub, D), h2 = year(hub), H2 = h2.summary.planned;
  ok(hv.length === 0 && H2.list_end < P.list_end * 0.9 && h2.summary.waits.long_wait_share <= par.summary.waits.long_wait_share + 0.01, 'a new, staffed hub (8 theatres and 60 planned-surgery beds on an empty site, posts funded): the list ends at ' + n(H2.list_end) + ' against ' + n(P.list_end) + ', and A&E is unharmed (' + pct(h2.summary.waits.long_wait_share) + ' over 12 hours, NI today ' + pct(par.summary.waits.long_wait_share) + '); it costs £' + n(C.capital(hub, D).total - C.capital(D.par, D).total) + 'm to build and £' + n(C.runningPlan(hub, D).cost - C.runningPlan(D.par, D).cost) + 'm a year more to run');
  const unst = clone(hub); delete unst.staff; const u2 = year(unst);
  ok(u2.summary.staff.nurses < 1 && u2.summary.waits.long_wait_share > h2.summary.waits.long_wait_share, 'unstaffed, the same hub takes nurses from the wards: ' + pct(u2.summary.staff.nurses) + ' of nursing posts filled, and A&E long waits ' + pct(u2.summary.waits.long_wait_share));
  // 4. theatres: more of them clears day cases; a hub does more per theatre; none at all and nothing is done
  const more = clone(D.par); hosp(more).forEach(h => { h.wards.theatres = Math.round(h.wards.theatres * 1.15); });
  ok(C.validate(more, D).length === 0, '15% more theatres fits the build budget (£' + n(C.capital(more, D).total) + 'm of £' + n(C.budget(D).build) + 'm; a theatre costs £' + D.n('cap_theatre') + 'm to build and £' + D.n('cost_theatre_year') + 'm a year to run)');
  const m = year(more), M = m.summary.planned; ok(M.day_cases_per_year > P.day_cases_per_year * 1.05 && M.list_end < P.list_end, 'and gets more done: ' + n(M.day_cases_per_year * 10 / YEARS) + ' day cases a year (NI today ' + n(P.day_cases_per_year * 10 / YEARS) + '); list ' + n(M.list_end) + ' against ' + n(P.list_end));
  const R16 = D.rules.R16, gain = 1 + D.n('hub_gain'); ok(gain >= +R16.min_effect && gain <= +R16.max_effect, 'a planned-surgery hub (theatres, no A&E) does ' + Math.round((gain - 1) * 100) + '% more per theatre (rule R16 allows ' + Math.round((R16.min_effect - 1) * 100) + '% to ' + Math.round((R16.max_effect - 1) * 100) + '%)');
  const hubs = hosp(D.par).filter(h => !h.wards.ed && h.wards.theatres > 0).map(h => h.site), perTheatre = id => { const w = par.events.filter(e => e.t === 'ward' && e.at === id), th = hosp(D.par).find(h => h.site === id).wards.theatres; return sum(w, e => e.ops[0] * D.n('planned_surgical_share') + e.ops[1]) / th / YEARS; };
  const eds = hosp(D.par).filter(h => h.wards.ed > 0 && h.wards.theatres > 0).map(h => h.site), best = arr => Math.max.apply(null, arr.map(perTheatre));
  ok(hubs.length > 0 && best(hubs) > best(eds), 'in the log: the busiest hub does ' + n(best(hubs)) + ' planned theatre cases per theatre a year, the busiest A&E hospital ' + n(best(eds)) + ' (emergency surgery comes first there)');
  const none = clone(D.par); hosp(none).forEach(h => { h.wards.theatres = 0; }); const z = year(none, 365).summary.planned;
  ok(z.stays_per_year === 0 && z.list_end > z.list_start + 80000, 'with no theatres nothing is done and everyone waits: the list goes from ' + n(z.list_start) + ' to ' + n(z.list_end) + ' in a year');
  // 5. the waits grade counts the list
  const g = C.play(tight, D, { keep: () => false }).score.grades.waits;
  ok(g.parts && g.parts.planned_list.ratio > 1 && g.parts.ae_over_12_hours.ratio > 1 && g.parts.planned_list.weight === g.parts.ae_over_12_hours.weight, 'the waiting times grade counts the list at equal weight with A&E: with fewer beds, A&E long waits are x' + g.parts.ae_over_12_hours.ratio + ' and the planned list x' + g.parts.planned_list.ratio + ' of NI today (grade ' + g.grade + ')');
  ok(['v1_waits_weight_ae', 'v1_waits_weight_list', 'v1_waits_weight_mh'].every(id => D.figures[id].grade === 'D'), 'the weights are bank rows tagged as assumptions (grade D): A&E ' + D.n('waits_weight_ae') + ', list ' + D.n('waits_weight_list') + ', psychiatric-bed waits ' + D.n('waits_weight_mh'));
  // 5b. theatre and escalation running costs come under the yearly running budget
  const RP = C.runningPlan(D.par, D); ok(RP.theatres > 0 && RP.cost <= RP.budget && RP.left_for_escalation > 0, 'the running budget covers theatres too: NI today commits £' + n(RP.cost) + 'm of £' + n(RP.budget) + 'm (staff £' + n(RP.staff) + 'm, social care £' + n(RP.care) + 'm, theatres £' + n(RP.theatres) + 'm), leaving £' + n(RP.left_for_escalation) + 'm a year for escalation beds');
  const many = clone(D.par); hosp(many).forEach(h => { h.wards.theatres *= 2; }); const em = C.validate(many, D);
  ok(em.some(e => /running budget/.test(e) && /theatres/.test(e)), 'theatres the budget cannot run are refused: "' + (em.find(e => /running budget/.test(e)) || '') + '"');
  const spent = C.simulate(D.par, D, { days: 365, keep: () => false }).summary; ok(spent.budget.escalation_per_year * 10 > 0 && spent.budget.escalation_per_year * 10 < RP.left_for_escalation, 'escalation beds are paid from what is left: NI today spends about £' + n(spent.budget.escalation_per_year * 10) + 'm on them in year 1');
  // a bad winter: NI today's headroom covers it (the 110% ceiling binds first); a design that has committed most of the headroom
  // runs out of escalation money in the winter, and patients wait in A&E instead until the new budget year on 1 April
  const winter = (spec, w) => { const keepW = D.figures.demand_winter_multiplier.value; D.figures.demand_winter_multiplier.value = String(w); const out = { money: null, esc: new Array(12).fill(0) };
    out.s = C.simulate(spec, D, { days: 365, keep: e => { if (e.t === 'first' && e.what === 'escalation_money_out') out.money = e.d; if (e.t === 'ward' && e.hot) out.esc[Math.min(11, Math.floor(e.d / 30.42))] += e.hot; return false; } }).summary; D.figures.demand_winter_multiplier.value = keepW; return out; };
  const badW = 1.25, wn = winter(D.par, badW), care3k = clone(D.par); care3k.social_care = { care_home_places: D.par.social_care.care_home_places + 3000, home_care_packages: D.par.social_care.home_care_packages };
  const wc = winter(care3k, badW), left3k = C.runningPlan(care3k, D).left_for_escalation;
  ok(wn.money === null && wn.s.budget.escalation_per_year * 10 < RP.left_for_escalation, 'a bad winter (winter demand x' + badW + ', against x' + D.n('season_winter') + ' today): NI today spends £' + n(wn.s.budget.escalation_per_year * 10) + 'm on escalation beds, inside its £' + n(RP.left_for_escalation) + 'm; the 110% bed ceiling binds first');
  ok(C.validate(care3k, D).length === 0 && wc.money !== null && wc.money < C.UNITS.financialYearStartDoy && wc.esc[2] < wn.esc[2] * 0.2 && wc.s.totals.spill_general > wn.s.totals.spill_general, 'with 3,000 more care home places only £' + n(left3k) + 'm a year is left: in the same winter the escalation money runs out on day ' + wc.money + ', escalation beds close in March (' + n(wc.esc[2]) + ' bed-days against ' + n(wn.esc[2]) + '), and ' + n(wc.s.totals.spill_general) + ' patients wait in A&E for a bed against ' + n(wn.s.totals.spill_general) + ' (budget years run from 1 April)');
  // a design that commits the whole budget has nothing left for escalation: patients wait in A&E instead
  const broke = clone(D.par), spare = RP.left_for_escalation - 1, per = C.careCost({ care_home_places: 1, home_care_packages: 0 }, D).total; broke.social_care = { care_home_places: Math.floor(D.par.social_care.care_home_places + spare / per), home_care_packages: D.par.social_care.home_care_packages };
  const bk = C.simulate(broke, D, { days: 365, keep: () => false }).summary;
  ok(C.validate(broke, D).length === 0 && bk.firsts.escalation_money_out && bk.hot.bed_days_per_year < spent.hot.bed_days_per_year * 0.2, 'with the whole budget committed elsewhere there is no money for escalation beds: ' + n(bk.hot.bed_days_per_year * 10) + ' escalation bed-days in year 1 against ' + n(spent.hot.bed_days_per_year * 10) + ', and ' + n(bk.totals.spill_general || 0) + ' patients left waiting in A&E for a bed against ' + n(spent.totals.spill_general || 0));
  // 6. the page
  let pw = null; try { pw = require('playwright'); } catch (e) { console.log('SKIP  browser checks (Playwright not installed)'); }
  if (pw) {
    const browser = await pw.chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = [];
    page.on('pageerror', e => errors.push(String(e))); page.on('console', msg => { if (msg.type() === 'error' && !/fonts|ERR_/.test(msg.text())) errors.push(msg.text()); });
    await page.goto('file://' + path.join(__dirname, '../index.html') + '#design'); await page.click('#btnToday');
    await page.locator('rect[data-site="antrim"]').dispatchEvent('pointerdown'); const inc = await page.textContent('#includes');
    ok(/operating theatres/.test(inc) && /planned-surgery beds/.test(inc), 'a hospital shows its theatres and planned-surgery beds: "' + inc.trim().slice(0, 190) + '"');
    const before = await page.textContent('#budget'); const rows = await page.$$('#panel .row'); await (await rows[4].$$('button'))[1].click(); const after = await page.textContent('#budget');
    ok(before !== after, 'adding a theatre costs build budget: "' + before + '" -> "' + after + '"');
    await page.evaluate(spec => window.CatchmentV1UI.load(spec), tight); await page.click('#btnPlay'); await page.waitForSelector('#banner:not([hidden])', { timeout: 120000 }); await page.click('#bannerOk');
    await page.waitForFunction(() => window.catchmentState.day > 20, null, { timeout: 60000 });
    const status = await page.textContent('#status'); ok(/on the planned-surgery waiting list/.test(status), 'the replay shows the list: "' + status.split(' · ').find(x => /waiting list/.test(x)) + '"');
    await page.click('#btnPause'); await page.locator('rect[data-site="antrim"]').dispatchEvent('pointerdown'); ok(/waiting here/.test(await page.textContent('#plannedLine')), 'a hospital\'s day shows its planned surgery: "' + (await page.textContent('#plannedLine')).trim() + '"');
    fs.mkdirSync(path.join(__dirname, '../out'), { recursive: true }); await page.screenshot({ path: path.join(__dirname, '../out/layer4-replay.png') });
    await page.click('#btnPause'); await page.click('#btnSkip'); await page.waitForSelector('#reportMore', { timeout: 180000 }); await page.click('#reportMore > summary'); await page.waitForSelector('#plannedReport'); /* the lines below the grades are folded away: open the fold as a player would */
    ok(/hospitals with no A&E/.test((await page.textContent('#spillReport').catch(() => '')) || ''), 'the report card shows the spill-over cancellations: "' + ((await page.textContent('#spillReport').catch(() => '')) || '').trim() + '"');
    ok(/the waiting list went from/.test(await page.textContent('#plannedReport')), 'the report: "' + (await page.textContent('#plannedReport')).trim() + '"');
    await page.screenshot({ path: path.join(__dirname, '../out/layer4-report.png') });
    ok(errors.length === 0, 'no errors in the browser console' + (errors.length ? ': ' + errors.join(' | ') : '')); await browser.close();
  }
  console.log(fails ? '\nLayer 4 check FAILED' : '\nLayer 4 check passed'); process.exit(fails ? 1 : 0);
})();
