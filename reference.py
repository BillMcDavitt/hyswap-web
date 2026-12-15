"""Optional cross-check against USGS hyswap. Run with Python and Node installed."""
import json
import subprocess
import hyswap as h
import numpy as np
import pandas as pd

js = """
const a=require('./analysis.js')
const q=JSON.parse(require('fs').readFileSync('example.js','utf8').split('=')[1].split(';')[0])
const entries=q.map((x,i)=>[new Date(Date.UTC(2000,0,i+1)).toISOString().slice(0,10),x])
console.log(JSON.stringify({q,fixed:a.thresholds(q),daily:a.seasonal(entries,'2023'),
 duration:a.duration(q),calendar:a.cumulative(entries,false),water:a.cumulative(entries,true),
 comparisons:a.similarity(new Map([["a",new Map(entries)],["b",new Map(entries.slice(1).map(([d,v])=>[d,Math.sqrt(v)]))]])),
 overlays:[false,true].map(w=>a.envelope(a.volumeYears(entries,w),[2023],w)),
 runoff:q.map(x=>a.runoff(x,1000))}))
"""
data = json.loads(subprocess.check_output(['node', '-e', js]))
q = np.array(data['q'])
df = pd.DataFrame({'flow': q}, index=pd.date_range('2000-01-01', periods=len(q)))
opts = dict(include_min_max=False, include_metadata=False, mask_out_of_range=False)
check = np.testing.assert_allclose
fixed = h.calculate_fixed_percentile_thresholds(q, **opts)
check(data['fixed'], fixed.iloc[0].values)
daily = h.calculate_variable_percentile_thresholds_by_day(df.copy(), 'flow', **opts)
for row in data['daily']:
    check(row[2:9], daily.loc[row[0]].to_numpy(dtype=float))
for pct, flow, count in data['duration']:
    check(pct, 100*h.calculate_exceedance_probability_from_values(flow, q))
for period in ['calendar', 'water']:
    ref = h.calculate_daily_cumulative_values(df.copy(), 'flow', year_type=period)
    check([r[1] for r in data[period]], ref.cumulative.values)
check(data['runoff'], h.convert_cfs_to_runoff(q, 1000, time_unit='day'))
print('Reference comparisons passed', len(q), len(data['daily']), len(data['duration']))

frames = [df.copy(), np.sqrt(df.iloc[1:].copy())]
corr, count = h.calculate_correlations(frames, 'flow')
assert count == len(data['comparisons']['dates'])
check(corr.values, [row[1:] for row in data['comparisons']['rows']])
for index, period in enumerate(['calendar', 'water']):
    vol = h.calculate_daily_cumulative_values(df.copy(), 'flow', year_type=period)
    if index:
        vol = vol.loc['2000-10-01':'2023-09-30']
    ref = h.calculate_variable_percentile_thresholds_by_day(
        vol, 'cumulative', percentiles=[25, 50, 75], include_metadata=False,
        mask_out_of_range=False)
    for row in data['overlays'][index]:
        check(row[1:6], ref.loc[row[0]].to_numpy(dtype=float))
print('Pearson and both cumulative envelopes passed')
