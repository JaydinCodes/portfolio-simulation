# Portfolio risk — static web showcase

A small, dependency-free HTML/CSS/JavaScript dashboard for JaydinCodes/portfolio-simulation. The existing R engine, Shiny UI and Plumber API are untouched.

## Repository layout

The frontend lives in `web/`. The export script is `scripts/export_web_data.R`; the JavaScript tests are in `tests/web-engine.test.cjs`.

## Use the actual saved R engine results

From the repository root, with R and jsonlite installed (or after restoring renv):

```sh
Rscript scripts/export_web_data.R
```

This reads the existing `outputs/latest_run.rds` and writes `web/risk-data.json`. It does not fetch prices or rerun the simulation. If the saved artifact is outdated or missing its simulation vectors, regenerate it using the existing `main.R` pipeline and then run the export again. Only publish an export of data you are permitted to distribute.

## Preview locally

Open `web/index.html` directly to view the illustrative demo. To preview the actual export, select **Load R export** and choose `web/risk-data.json`, or serve the folder over HTTP:

```sh
python -m http.server 8080 --directory web
```

Open http://localhost:8080. When served over HTTP, the dashboard loads `risk-data.json` automatically if it is present and valid. Otherwise it shows explicitly labelled synthetic sample data. The synthetic mode does not display fabricated backtest statistics.

## Deploy as a static site

Commit the new files and (if approved for publishing) `web/risk-data.json` to your repository. In Vercel, import the repository, set the project root directory to `web`, use the Other framework preset and leave the build command unset. Serve the root directory (output directory `.` if required). No R runtime, environment variables, dependencies, API keys or database are required. The static web UI can also be served by your existing portfolio website.

For an existing site, copy the contents of `web/` into a publicly served `/demos/portfolio-risk/` folder, or link to the separately deployed app. An optional responsive embed:

```html
<iframe src="/demos/portfolio-risk/index.html"
  title="Portfolio risk simulation dashboard"
  loading="lazy" style="width:100%;height:1150px;border:0;border-radius:12px;">
</iframe>
```

## What is calculated

- Select MVN, historical bootstrap, stress bootstrap or GARCH (when exported).
- Recompute VaR and CVaR from saved outcomes at 90%, 95%, 99% or the original confidence level. Loss = negative simulated return. The quantile uses linear interpolation (R's type 7); CVaR is the mean of losses at or above that threshold.
- Histogram with tail outcomes, risk comparison, and underlying portfolio allocation.
- Rolling backtest summary and Kupiec p-value from the original run, explicitly kept at the original confidence level.

This is a portfolio showcase, not a live trading tool. It does not rerun R models, change allocations, fetch live prices or rerun backtests when settings change. A production live simulator would need the R API hosted separately with validation, rate limiting, and appropriate CORS/proxy configuration.

## Tests

```sh
node tests/web-engine.test.cjs
```
