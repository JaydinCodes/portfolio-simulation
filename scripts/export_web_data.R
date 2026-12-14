# Run from the repository root: Rscript scripts/export_web_data.R
# Export the saved simulation vectors without rerunning the risk engine.
if (!requireNamespace("jsonlite", quietly = TRUE)) {
  stop("Install jsonlite or restore the repository's renv packages first.")
}
args <- commandArgs(trailingOnly = TRUE)
input <- if (length(args) >= 1L) args[[1L]] else "outputs/latest_run.rds"
output <- if (length(args) >= 2L) args[[2L]] else "web/risk-data.json"
if (!file.exists(input)) stop("Run main.R first: artifact not found: ", input)
a <- readRDS(input)
if (!is.list(a) || is.null(a$simulations) || is.null(a$cfg)) {
  stop("Artifact lacks saved simulation vectors or configuration. Regenerate using main.R.")
}
`%or%` <- function(x, y) if (is.null(x) || length(x) == 0L) y else x
cfg <- a$cfg
m <- a$sample_metadata %or% list()
tickers <- as.character(m$tickers %or% cfg$tickers)
weights <- m$weights %or% cfg$weights
if (!is.null(names(weights))) weights <- weights[tickers]
weights <- as.numeric(weights)
alpha <- as.numeric(m$alpha %or% cfg$alpha)
if (!length(tickers) || length(weights) != length(tickers) ||
    any(!is.finite(weights)) || abs(sum(weights) - 1) > 1e-6 ||
    length(alpha) != 1L || !is.finite(alpha) || alpha <= 0 || alpha >= 1) {
  stop("Invalid saved portfolio metadata.")
}
models <- c("mvn", "bootstrap", "stress_bootstrap", "garch")
sims <- a$simulations[intersect(models, names(a$simulations))]
sims <- Filter(Negate(is.null), sims)
if (!length(sims) || !all(vapply(sims, function(x) is.numeric(x) && length(x) > 10L && length(x) <= 250000L && all(is.finite(x)), logical(1)))) {
  stop("Saved simulations are missing, invalid, or exceed 250,000 outcomes per model.")
}
# I() preserves arrays, including a portfolio containing a single asset.
sims <- lapply(sims, function(x) I(as.numeric(x)))
b <- a$backtest
bt <- if (is.null(b)) NULL else list(
  model = b$model %or% m$backtest_model %or% cfg$model,
  breach_rate = as.numeric(b$breach_rate %or% NA_real_),
  expected_rate = as.numeric(b$expected_breach_rate %or% (1 - alpha)),
  total_tested = as.integer(b$total_tested %or% NA_integer_),
  breach_count = as.integer(b$breach_count %or% NA_integer_),
  kupiec_p_value = as.numeric(a$kupiec$p_value %or% NA_real_)
)
range <- a$date_range %or% c(NA_character_, NA_character_)
payload <- list(
  schema_version = 1L,
  source = "r-artifact",
  metadata = list(
    tickers = I(tickers), weights = I(weights), alpha = alpha,
    n_obs = as.integer(m$n_obs %or% a$n_obs %or% NA_integer_),
    start_date = as.character(m$start_date %or% range[[1L]]),
    end_date = as.character(m$end_date %or% range[[2L]]),
    run_timestamp = as.character(m$run_timestamp %or% a$run_timestamp %or% NA_character_),
    seed = as.integer(m$seed %or% a$seed %or% NA_integer_),
    stress_scale = as.numeric(cfg$vol_scale_stress %or% NA_real_)
  ),
  simulations = sims,
  backtest = bt
)
dir.create(dirname(output), recursive = TRUE, showWarnings = FALSE)
jsonlite::write_json(payload, output, auto_unbox = TRUE, digits = NA, na = "null", null = "null")
message("Exported saved R outcomes to ", output)
