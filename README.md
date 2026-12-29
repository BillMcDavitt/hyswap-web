# HYSWAP Web | The Channel Restorationist

**[Open HYSWAP Web](https://billmcdavitt.github.io/hyswap-web/)**

Explore daily streamflow from a USGS streamgage. Find out how often a discharge was reached or exceeded, compare flows with historical conditions, examine seasonal patterns, and calculate the volume of water passing a gage. HYSWAP Web is a free, independent browser adaptation of selected methods from the USGS HYdrologic Surface Water Analysis Package (hyswap).

## How to use it

### Try the example

1. Open the tool and select **Load Potomac example**. The bundled record has 8,766 daily mean discharges at [USGS 01646500](https://waterdata.usgs.gov/monitoring-location/USGS-01646500/) from January 2000 through December 2023. Its median is 6,955 ft³/s.
2. Select **Flow duration curve**, enter a discharge in **Flow to check**, and press Enter to see how often that flow was reached or exceeded.
3. Switch to **Daily historical percentiles** and select a year. Compare that year's flows with the usual range for each calendar date.
4. Choose **Raster hydrograph** to see when relatively wet or dry conditions persisted.

### Use your own data

1. Choose a state, then filter by stream, location or gage number. Select a USGS streamgage, or enter its number directly.
2. Choose **Full period of record** or enter a start and end date.
3. Select **Analyze flows** to retrieve daily mean discharge.
4. Choose an **Analysis** from the menu. Adjust the date, year, scale or other settings shown for that analysis.
5. Explore additional statistics and events using the tabs beneath the chart.

To reuse data, select **Open file** and import a saved JSON project or a daily input CSV from this tool or [Hydrologic Alteration](https://github.com/BillMcDavitt/hydrologic-alteration-web). Imported files are analyzed locally in the browser.

## Results and downloads

### Choose an analysis

| View | What it shows |
| --- | --- |
| Flow duration curve | How often a specified discharge was reached or exceeded |
| Daily hydrograph | Daily mean discharge over time |
| Flow percentiles | Selected percentiles across the full record |
| Daily historical percentiles | How a selected year's flows compare with the usual range for each date |
| Cumulative volume · timeline | Running total of observed flow volume in acre-feet for each calendar or water year |
| Cumulative year comparison | Seasonal accumulation of volume for up to four complete years |
| Gage similarity heatmap | Correlation of daily discharge among two to eight streamgages |
| Runoff depth | Daily flow volume divided by the drainage area you supply (km²), expressed as mm/day |
| Raster hydrograph | Relative flow conditions, colored by percentile, across days and years |

For the **Gage similarity heatmap**, load the primary record, find another gage or enter its number, then select **Add gage**. Repeat for other stations.

### Explore daily flows

Five tabs below the chart provide additional analyses for the primary gage. Their date filters apply only within each tab.

| Tab | What you can do |
| --- | --- |
| Selected Date | Pick a date or click the hydrograph to compare that day's flow with previous and historical flows |
| Period Statistics | Summarize a date range: extremes, variability, seven-day extremes and observed volume |
| Threshold Events | Find consecutive days above or below a discharge threshold |
| Compare Periods | Compare flow statistics for two date ranges |
| Raw Data Download | Export the entire loaded primary record |

### Save your work

- **PNG** or **SVG:** Download the current chart with its title, station, dates and credit line (PNG is 3,120 pixels wide).
- **Results CSV:** Download the underlying table for the current view.
- **Raw Data Download:** Export the entire primary daily record as CSV or Excel (.xlsx), including available quality fields. Missing flows remain blank; the Excel workbook has a filterable header. CSV is the supported reimport format.
- **Save project:** Store daily observations, comparison records, selected years and chart settings as JSON. Use **Open file** to resume.

## Methods and limitations

Daily mean discharge is retrieved from the [USGS Water Data APIs](https://api.waterdata.usgs.gov/) (parameter 00060, statistic 00003), in ft³/s. Dates are station dates. Records can contain gaps, provisional or estimated data. Missing flows are not filled with zero, and logarithmic charts omit nonpositive values without changing the data.

### Calculation details

- **Exceedance:** Weibull plotting probability is the number of observations at or above the specified flow divided by n + 1. Tied flows share a plotting position.
- **Percentiles:** The 5th, 10th, 25th, 50th, 75th, 90th and 95th percentiles use Weibull interpolation with out-of-range masking disabled. Estimates near the ends of short records may equal observed extremes. Daily historical percentiles include the selected year; February 29 uses leap years only. The daily historical chart shows the selected year in orange, median in teal and P5–P95, P10–P90 and P25–P75 bands.
- **Yearly volume:** Calendar years begin January 1; water years begin October 1 and are labeled by their ending year. Partial records give partial totals. Year comparison uses complete years only, with the full range and middle 50% shaded, including selected years. February 29 has fewer observations.
- **Gage similarity:** Pearson correlations use only dates shared by all stations. Adding stations can change every correlation. Gray cells indicate a constant series or fewer than two shared dates. Short overlaps can mislead; summary cards describe the primary gage.
- **Selected Date:** Trailing averages require every day in the window. Same-date rank counts lower flows plus half of ties, divided by the sample size. Labels use the 10th, 25th, 75th and 90th percentile boundaries, require at least ten observations, and are not official USGS assessments.
- **Period Statistics:** Gaps break rolling windows; standard deviation uses the sample formula.
- **Threshold Events:** A flow must be strictly above or below the chosen threshold. Gaps and date limits can truncate events, marked open in the event download. Rates count observed starts in complete calendar years. A threshold alone does not establish bankfull flow.
- **Compare Periods:** Date ranges are inclusive; change is relative to Period A. Check observation counts before comparing totals for unequal periods.

### How the graphics compare with USGS hyswap

The browser includes counterparts to all six [USGS plotting methods](https://github.com/DOI-USGS/hyswap/blob/56fe1bf08609b9c16e6c1feea65453a735dd8c78/hyswap/plots.py), with its own rendering and a subset of the original options. It also includes additional daily-flow exploration tools. The [original Python package](https://doi-usgs.github.io/hyswap/) supports wider analyses, including distribution fitting, similarity metrics and spatial aggregation. Review data quality and independently verify results before professional use.

## Run locally

Download the repository and open `index.html` in a modern browser. Internet access is needed for live USGS requests; no Python installation or build step is needed for normal browser use.

For local development, run `python3 serve.py` and open [localhost:3000](http://localhost:3000). This optional server listens on all interfaces and provides a fallback USGS relay. Static hosting uses direct browser requests.

Run `node test.cjs` for small deterministic examples. With Node and the Python package installed, run `python reference.py` to compare the bundled data against [USGS hyswap revision 56fe1bf](https://github.com/DOI-USGS/hyswap/tree/56fe1bf08609b9c16e6c1feea65453a735dd8c78). Checks cover fixed and daily thresholds, exceedance, daily runoff, common-date correlations, cumulative volumes, and calendar and water year envelopes; they do not validate every gage or the entire Python package.

## Sources and attribution

The Channel Restorationist created this independent browser adaptation. Credit for the original [USGS hyswap software](https://github.com/DOI-USGS/hyswap) belongs to the USGS team; USGS does not sponsor or endorse this application. The authors request the following citation:

> Hamshaw, S.D., Hariharan, J., Hinman, E.D., Sleckman, M.J., Stanish, L.F., 2024, [hyswap: A USGS software package for hydrologic data analysis](https://doi.org/10.5066/P13SKXA2). U.S. Geological Survey.

The browser interface and gage finder adapt The Channel Restorationist's MIT-licensed Hydrologic Alteration code. The intended use is non-commercial; the [MIT License](LICENSE) permits commercial reuse subject to its terms. See [LICENSE](LICENSE) for the web application and [USGS-LICENSE.md](USGS-LICENSE.md) for the upstream public-domain and CC0 notice.

Excel workbooks are generated in the browser with [fflate 0.8.2](https://github.com/101arrowz/fflate) by Arjun Barrett ([MIT license](fflate-LICENSE.txt)).
