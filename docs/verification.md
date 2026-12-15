# v1 verification run

Run 2026-12-15 by `node scripts/verify_v1.js`. It checks every bank row the game reads (1038 rows: 509 grade A, 120 grade B, 220 grade C, 189 grade D).

## Result: 2 problem(s) to fix

- Every row has a source title, a link and a grade; grade C rows show their working; grade D rows say they are assumptions; no placeholders: yes.
- Source links: 253 distinct, 229 open, 23 refuse automated access (403, 503, 404; open in a browser to check), 1 broken (links into this project's own repository, 10, are checked against the working tree).
- Rows whose notes ask for a manual check (secondary sources or pages that refused automated access): 10. These are estimates or figures read through a secondary source; each says so in the bank and none is grade A without a primary source.

## Problems

- `v1_cost_gp_year_gbp`: source link fails (504): https://kar.kent.ac.uk/115569/1/The%20unit%20costs%20of%20health%20and%20social%20care%202025_Final%20%281st%20June%202026%29.pdf
- `v1_wage_paramedic_gbp`: source link fails (504): https://kar.kent.ac.uk/115569/1/The%20unit%20costs%20of%20health%20and%20social%20care%202025_Final%20%281st%20June%202026%29.pdf

## Rows flagged for a manual check

- `v1_cap_ambulance_gbp_m` (grade D): gov.uk, Multi-million pound investment in new ambulances for the NHS (2018)
- `v1_cap_ambulance_station_gbp_m` (grade B): Scottish Ambulance Service / NHS, small station examples (Dunfermline £1.3m; Newport, Isle of Wight £1m)
- `v1_covid_inquiry_quote` (grade A): UK COVID-19 Inquiry, Module 3 report: Chair's statement
- `v1_gp_unmet_to_ae_share` (grade B): GP Patient Survey 2021, as reported by IPPR
- `v1_icu_low_volume_or` (grade B): Kahn et al., Hospital Volume and the Outcomes of Mechanical Ventilation, NEJM 2006;355:41-50
- `v1_icu_refused_or` (grade B): Sinuff et al., Rationing critical care beds: a systematic review, Crit Care Med 2004;32(7):1588-97
- `v1_intl_max_nurses_year` (grade B): DoH NI, NHSPRB NI Evidence 2026/27
- `v1_mh_team_nurses` (grade D): Catchment v1 assumption (no published NI figure found)
- `v1_midwives_per_maternity_bed` (grade C): RCM, Working with Birthrate Plus
- `v1_stroke_mortality_30d` (grade D): Catchment v1 assumption (no published figure found)

## Links that refuse automated access

- 403 https://dx.doi.org/10.1136/emermed-2021-211572
- 403 https://doi.org/10.1136/bmj.319.7203.155
- 503 https://itv.com/news/utv/story/2017-01-09/martin-mcguinness-resigns-as-deputy-first-minister
- 503 https://itv.com/news/utv/2022-02-04/stormont-executive-folds-as-first-ministers-resignation-comes-into-effect
- 404 https://rcn.org.uk/news-and-events/news/rcn-council-approves-dates-for-industrial-action-and-strike-action-in-northern-ireland
- 403 https://www.qub.ac.uk/courses/undergraduate/medicine-mb-a100
- 403 https://www.ulster.ac.uk/courses/202526/nursing-adult-35865
- 403 https://doi.org/10.1136/emermed-2021-211572
- 403 https://doi.org/10.1001/jama.288.16.1987
- 403 https://doi.org/10.1136/bmj.m1985
- 403 https://www.covid19.public-inquiry.uk/chair-statements/module-3-report-chairs-statement/
- 403 https://www.medtechdive.com/news/baxter-ups-iv-fluid-allocations-amid-supply-shortages/729467/
- 403 https://covid19.public-inquiry.uk/wp-content/uploads/2024/11/26175504/INQ000421800.pdf
- 403 https://www.thelancet.com/journals/lanpub/article/PIIS2468-2667(20)30263-2/fulltext
- 403 https://www.bmj.com/content/369/bmj.m1985
- 503 https://itv.com/news/utv/2020-11-12/stormont-ministers-in-new-talks-to-break-deadlock-on-coronavirus-restrictions
- 503 https://itv.com/news/utv/2021-03-22/all-primary-pupils-and-years-12-14-return-to-classroom
- 503 https://rcem.ac.uk/wp-content/uploads/2026/04/RCEM_SoEM_NI_A4_0326-002-Copy-1.pdf
- 403 https://doi.org/10.1377/hlthaff.2013.1303
- 403 https://doi.org/10.1093/fampra/cmv003
- 403 https://doi.org/10.1093/geront/gnae154
- 403 https://ifs.org.uk/publications/long-term-care-spending-and-hospital-use-among-older-population-england
- 403 https://doi.org/10.1002/gps.5101
