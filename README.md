# HYSWAP Web | The Channel Restorationist

[Launch HYSWAP Web](https://billmcdavitt.github.io/hyswap-web/) · [Original USGS software](https://github.com/DOI-USGS/hyswap)

How often does a river reach a given flow? Was a low reading unusual for that particular day of the year? How much water passed a gage during the water year?

The U.S. Geological Survey developed [hyswap, the HYdrologic Surface Water Analysis Package](https://github.com/DOI-USGS/hyswap), to help Python users analyze and visualize surface water records. **HYSWAP Web** brings selected methods to a browser. Find a USGS streamgage, retrieve daily discharge and explore the record without installing Python or preparing a spreadsheet.

This is an independent adaptation by The Channel Restorationist. USGS does not sponsor or endorse the application. The [original Python library](https://doi-usgs.github.io/hyswap/) supports a wider range of analyses, including distribution fitting, similarity metrics and spatial aggregation.

## Try the Potomac River

Open `index.html` in a modern browser and select **Load Potomac example**. The bundled record contains 8,766 daily mean discharges at [USGS 01646500](https://waterdata.usgs.gov/monitoring-location/USGS-01646500/) from January 2000 through December 2023. Its median is 6,955 ft³/s.

1. In **Flow duration curve**, enter a discharge and press Enter to see how often the river reached or exceeded it.
2. Switch to **Daily historical percentiles** and choose a year. Compare that year’s flow with the typical range for each calendar date.
3. Choose **Raster hydrograph** to see whether wet or dry conditions persisted across seasons and years.

## Find a USGS streamgage

Select a state and filter by stream, location or gage number. Select a row to use the full period of record or clear that option to specify dates. You can also enter a gage number and dates directly. Select **Analyze flows**.

The finder joins stream sites with daily mean discharge metadata from [USGS Water Data APIs](https://api.waterdata.usgs.gov/). Parameter 00060 and statistic 00003 identify daily mean discharge in cubic feet per second. Dates are station dates. An available date range can include gaps, provisional data and estimated values.

## Analyses

| View | Interpretation |
| --- | --- |
| Flow duration curve | Weibull exceedance probability is the number of observations at or above the specified flow divided by n + 1. Ties share a plotting position. |
| Daily hydrograph | Daily means in chronological order, with breaks for missing days. |
| Flow percentiles | The 5th, 10th, 25th, 50th, 75th, 90th and 95th percentiles of all observations. |
| Daily historical percentiles | The same thresholds by month and day. The reference period includes the selected year. February 29 uses leap years only. |
| Cumulative volume | Observed acre-feet since January 1 or October 1. Water years are labeled by their ending year. Partial records produce partial totals. |
| Runoff depth | Daily volume spread over the upstream drainage area you supply in km², expressed as mm/day. |
| Raster hydrograph | One row per calendar year. Colors classify observed flow against the selected record’s overall percentile thresholds. |

Missing days are never filled with zero. Percentiles use Weibull interpolation with out-of-range masking disabled. Estimates at the tails of short records may equal the observed extremes. Review data quality and verify results before professional use.

## How the graphics compare with USGS hyswap

All six [USGS plot types](https://github.com/DOI-USGS/hyswap/blob/56fe1bf08609b9c16e6c1feea65453a735dd8c78/hyswap/plots.py) have browser counterparts. The browser uses its own rendering and offers a subset of the Python plotting options.

- **Vertical scale** switches between linear and logarithmic axes on line charts. Logarithmic charts omit nonpositive values and leave the data table unchanged.
- **Daily historical percentiles** shows the selected year in orange and the historical median in teal. The shaded regions span P5–P95, P10–P90 and P25–P75. The historical sample includes the selected year.
- **Cumulative year comparison** overlays up to four complete calendar years or water years on the same seasonal axis. A water year is labeled by the September in which it ends. Shading shows the full range and middle 50% of cumulative volume for each date. The median and ranges use all complete years, including selected years. February 29 has fewer observations. Use **Cumulative volume · timeline** to see partial years.
- **Gage similarity heatmap** compares two to eight gages. Load the primary record, select a state and search for a comparison gage or type its number. Choose **Add gage** for each station. Adding a gage can change every cell because Pearson correlations use only dates available at every station. Gray cells indicate a constant series or fewer than two shared dates. Short overlaps can be misleading. The summary cards describe the primary gage.
- **PNG** saves a 3,120-pixel-wide image and **SVG** saves a scalable vector graphic. Both include the chart title, station, record dates and credit line. **Results CSV** exports the underlying table for the current view.

## Explore daily flows

The Channel Restorationist added five tabs below the chart for the primary streamgage. These browser tools complement the USGS plots. Their date filters apply only to their own tab.

- **Selected Date** opens on the latest observation. Pick a date or click the daily hydrograph to see the previous flow, percent change, trailing averages, historical median, percentile rank and record-wide Weibull exceedance probability. A trailing average requires every day in the window. The same-date rank counts lower flows plus half of ties, divided by the sample size. Labels use the 10th, 25th, 75th and 90th percentile boundaries and require at least ten observations. They describe the loaded record and are not official USGS condition assessments.
- **Period Statistics** summarizes the selected dates, including extremes and their first occurrence, variability, rolling seven-day extremes and observed volume. Gaps break rolling windows. Standard deviation uses the sample formula.
- **Threshold Events** finds consecutive days strictly above or below your threshold. Gaps and period limits can truncate events, which are marked open in the downloadable event list. Event rates count observed starts within complete calendar years. A threshold alone does not establish bankfull flow.
- **Compare Periods** displays two inclusive ranges side by side. Change is relative to Period A. Check observation counts before comparing volume or other totals over unequal intervals.
- **Raw Data Download** exports the entire loaded primary record as CSV or Excel (.xlsx), independent of chart and tab settings. The workbook has a filterable header, date and discharge columns, and blank cells for missing flows. CSV is the supported format for reimport.

## Files and hosting

**Raw Data Download** preserves dates, discharge and available quality fields. **Results CSV** exports the selected table. **Save project** stores daily observations, comparison records, selected years and chart settings in JSON. **Open file** accepts that JSON or daily input CSV files from this app and [Hydrologic Alteration](https://github.com/BillMcDavitt/hydrologic-alteration-web). Files are analyzed locally in the browser.

Serve the repository root with GitHub Pages or open the HTML directly. No build step is required. Live requests need internet access. For local development, run `python3 serve.py` and open http://localhost:3000. This optional development server listens on all interfaces and provides a fallback relay to USGS. Static hosting uses direct browser requests.

## Original software and attribution

The Channel Restorationist created the independent browser adaptation. Credit for the original Python software belongs to the USGS team. The authors request the following citation.

> Hamshaw, S.D., Hariharan, J., Hinman, E.D., Sleckman, M.J., Stanish, L.F., 2024, [hyswap: A USGS software package for hydrologic data analysis](https://doi.org/10.5066/P13SKXA2). U.S. Geological Survey.

## Verification and credits

Run `node test.cjs` for small deterministic examples. With Node and the Python package installed, run `python reference.py` to compare the bundled data with [USGS hyswap revision 56fe1bf](https://github.com/DOI-USGS/hyswap/tree/56fe1bf08609b9c16e6c1feea65453a735dd8c78). The checks cover fixed and daily thresholds, observed exceedance probabilities, daily runoff, common-date correlations, cumulative volumes and both calendar and water year envelopes. They do not validate every gage or the entire Python package.

The browser interface and gage finder adapt The Channel Restorationist’s MIT-licensed Hydrologic Alteration code. See [LICENSE](LICENSE) for the web application and [USGS-LICENSE.md](USGS-LICENSE.md) for the upstream package’s public-domain and CC0 notice.

Excel workbooks are generated in the browser with [fflate 0.8.2](https://github.com/101arrowz/fflate) by Arjun Barrett ([MIT license](fflate-LICENSE.txt)).
