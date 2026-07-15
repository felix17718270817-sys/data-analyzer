// ============================================================
// English dictionary — must match every key from zh.ts
// TypeScript enforces structural parity at compile time
// ============================================================
import type { zh } from "./zh";

type ZhKeys = keyof typeof zh;

export const en: Record<ZhKeys, string> = {
  // ── Common / Shared ──────────────────────────────────────
  "common.computing": "Computing...",
  "common.noData": "Please upload a CSV file first.",
  "common.selectColumn": "Select column...",
  "common.selectDateColumn": "Select date column...",
  "common.selectNumericColumn": "Select numeric column...",
  "common.selectCategory": "Select category...",
  "common.autoSelectNumeric": "Auto-select numeric...",
  "common.selectPlaceholder": "Select a column...",
  "common.countOnly": "Count only",
  "common.close": "Close",
  "common.cancel": "Cancel",
  "common.confirm": "Confirm",
  "common.retry": "Retry",
  "common.send": "Send",
  "common.discard": "Discard",
  "common.run": "Run",
  "common.removeCard": "Remove card",

  // ── Layout: LeftPanel ────────────────────────────────────
  "layout.leftPanel.title": "Data Source",
  "layout.leftPanel.tableCount": "{{n}} Tables",

  // ── Layout: MainCanvas ───────────────────────────────────
  "layout.mainCanvas.welcomeTitle": "Welcome to Data Analyzer",
  "layout.mainCanvas.welcomeDesc":
    "Upload a CSV file to get started. Use the tool panel on the right for quick calculations, or chat with the AI assistant below for deeper analysis.",
  "layout.mainCanvas.readyTitle": "Data Loaded — Ready to Analyze",
  "layout.mainCanvas.readyDesc":
    "Use the tools on the right or ask a question in the chat below to start exploring your data.",
  "layout.mainCanvas.results": "{{count}} Results",
  "layout.mainCanvas.clearAll": "Clear All",

  // ── Layout: RightPanel ───────────────────────────────────
  "layout.rightPanel.title": "Tools",
  "layout.rightPanel.close": "Close",

  // ── Tool Categories ──────────────────────────────────────
  "tools.categories.basic": "Basic Calculations",
  "tools.categories.advanced": "Advanced Analysis",
  "tools.categories.business": "Business Templates",

  // ── Tool: StatSummary ────────────────────────────────────
  "tools.statSummary.label": "Statistical Summary",
  "tools.statSummary.desc":
    "Mean, median, std, skewness, kurtosis, null rate...",
  "tools.statSummary.selectHint":
    "Select numeric columns (or leave blank for all):",
  "tools.statSummary.runBtn": "Run Summary",
  "tools.statSummary.cardTitle": "Statistical Summary",
  "tools.statSummary.chartTitle": "Mean Values by Column",
  "tools.statSummary.noNumeric":
    "No numeric columns found in this dataset.",
  "tools.statSummary.insight":
    "Summary of {{n}} numeric column(s) across {{count}} rows.",

  // ── Tool: GroupAggregate ─────────────────────────────────
  "tools.groupAggregate.label": "Group Aggregate",
  "tools.groupAggregate.desc":
    "GROUP BY with sum/avg/count and more...",
  "tools.groupAggregate.groupBy": "Group by",
  "tools.groupAggregate.aggFunc": "Aggregate function",
  "tools.groupAggregate.valueCol": "Value column (optional)",
  "tools.groupAggregate.runBtn": "Run",
  "tools.groupAggregate.cardTitle": "Group by {{col}} ({{aggFunc}})",
  "tools.groupAggregate.chartTitle": "{{aggFunc}} by {{col}}",
  "tools.groupAggregate.aggFuncs.count": "Count",
  "tools.groupAggregate.aggFuncs.sum": "Sum",
  "tools.groupAggregate.aggFuncs.avg": "Average",
  "tools.groupAggregate.aggFuncs.min": "Min",
  "tools.groupAggregate.aggFuncs.max": "Max",
  "tools.groupAggregate.aggFuncs.count_distinct": "Count Distinct",

  // ── Tool: TopBottom ──────────────────────────────────────
  "tools.topBottom.label": "Top / Bottom N",
  "tools.topBottom.desc": "Rank rows by any column",
  "tools.topBottom.sortByCol": "Sort by column",
  "tools.topBottom.countN": "Count (N)",
  "tools.topBottom.direction": "Direction",
  "tools.topBottom.top": "Top (highest)",
  "tools.topBottom.bottom": "Bottom (lowest)",
  "tools.topBottom.runBtn": "Run",
  "tools.topBottom.cardTitleTop": "Top {{n}} by {{col}}",
  "tools.topBottom.cardTitleBottom": "Bottom {{n}} by {{col}}",

  // ── Tool: PeriodCompare ──────────────────────────────────
  "tools.periodCompare.label": "Period Comparison",
  "tools.periodCompare.desc":
    "YoY, MoM, fixed-base comparison",
  "tools.periodCompare.dateCol": "Date column",
  "tools.periodCompare.valueCol": "Value column",
  "tools.periodCompare.compareMode": "Comparison mode",
  "tools.periodCompare.yoyLabel": "Year-over-Year (YoY)",
  "tools.periodCompare.momLabel": "Month-over-Month (MoM)",
  "tools.periodCompare.fixedLabel": "Fixed Base (all vs 1st)",
  "tools.periodCompare.runBtn": "Run Comparison",
  "tools.periodCompare.cardTitle": "{{mode}} Comparison",
  "tools.periodCompare.chartTitle":
    "{{mode}} Comparison: {{valueCol}} by {{dateCol}}",
  "tools.periodCompare.xAxisMonth": "Month",
  "tools.periodCompare.xAxisYear": "Year",
  "tools.periodCompare.seriesValue": "{{col}}",
  "tools.periodCompare.seriesChange": "Change %",
  "tools.periodCompare.insightFixed":
    "Each period compared against the first period.",
  "tools.periodCompare.insightYoYMoM":
    "Each period compared against the previous {{period}}. First period has no baseline.",

  // ── Tool: Proportion ─────────────────────────────────────
  "tools.proportion.label": "Proportion & Pareto",
  "tools.proportion.desc":
    "Percentage, cumulative %, 80/20 rule",
  "tools.proportion.categoryCol": "Category column",
  "tools.proportion.aggregate": "Aggregate",
  "tools.proportion.valueCol": "Value column (optional)",
  "tools.proportion.aggFuncs.sum": "Sum",
  "tools.proportion.aggFuncs.count": "Count",
  "tools.proportion.aggFuncs.avg": "Average",
  "tools.proportion.runBtn": "Run Proportion",
  "tools.proportion.cardTitle": "Proportion by {{col}}",
  "tools.proportion.chartTitle": "Pareto: {{col}} Contribution",
  "tools.proportion.insightPareto":
    "Classic Pareto principle: a small number of categories account for most of the total.",
  "tools.proportion.insightDistribution":
    "Distribution of {{aggFunc}} by {{col}}.",

  // ── Tool: Correlation ────────────────────────────────────
  "tools.correlation.label": "Correlation Matrix",
  "tools.correlation.desc":
    "Pearson r between all numeric column pairs",
  "tools.correlation.needTwoNumeric":
    "Need at least 2 numeric columns. Found {{n}}.",
  "tools.correlation.computeHint":
    "Compute Pearson correlation between all pairs of {{n}} numeric columns.",
  "tools.correlation.runBtn": "Run Correlation",
  "tools.correlation.cardTitle": "Correlation Matrix",
  "tools.correlation.chartTitle": "Correlation Heatmap",
  "tools.correlation.insight":
    "Values close to 1 = strong positive correlation. Close to −1 = strong negative. Close to 0 = no linear relationship.",

  // ── Tool: Histogram ──────────────────────────────────────
  "tools.histogram.label": "Histogram",
  "tools.histogram.desc": "Frequency distribution with bins",
  "tools.histogram.numericCol": "Numeric column",
  "tools.histogram.numBins": "Number of bins: {{bins}}",
  "tools.histogram.runBtn": "Run Histogram",
  "tools.histogram.cardTitle": "Histogram: {{col}}",
  "tools.histogram.chartTitle":
    "Histogram of {{col}} ({{bins}} bins)",
  "tools.histogram.xAxis": "{{col}}",
  "tools.histogram.yAxis": "Frequency",
  "tools.histogram.insight":
    "Frequency distribution of {{col}} across {{n}} bins. Look for skewness, modality, and gaps.",

  // ── Tool: BoxPlot ────────────────────────────────────────
  "tools.boxplot.label": "Box Plot",
  "tools.boxplot.desc":
    "5-number summary + IQR fences",
  "tools.boxplot.selectCols":
    "Select columns (or leave blank for all {{n}} numeric):",
  "tools.boxplot.runBtn": "Run Box Plot",
  "tools.boxplot.cardTitle": "Box Plot Summary",
  "tools.boxplot.chartTitle": "Distribution Summary (Box Plot)",
  "tools.boxplot.xAxis": "Column",
  "tools.boxplot.yAxis": "Value",
  "tools.boxplot.seriesMin": "Min",
  "tools.boxplot.seriesQ1": "Q1",
  "tools.boxplot.seriesMedian": "Median",
  "tools.boxplot.seriesQ3": "Q3",
  "tools.boxplot.seriesMax": "Max",
  "tools.boxplot.insight":
    "IQR = Q3 − Q1. Outliers are values below Q1−1.5×IQR or above Q3+1.5×IQR. Use Anomaly Detection to find them.",

  // ── Tool: ScatterFit ─────────────────────────────────────
  "tools.scatterFit.label": "Scatter + Fit",
  "tools.scatterFit.desc":
    "Scatter plot + linear regression + R-squared",
  "tools.scatterFit.xAxis": "X axis (independent)",
  "tools.scatterFit.yAxis": "Y axis (dependent)",
  "tools.scatterFit.runBtn": "Run Regression",
  "tools.scatterFit.cardTitle": "Regression: {{yCol}} ~ {{xCol}}",
  "tools.scatterFit.chartTitle":
    "{{yCol}} vs {{xCol}} (R² = {{r2}})",
  "tools.scatterFit.colMetric": "Metric",
  "tools.scatterFit.colValue": "Value",
  "tools.scatterFit.metricSlope": "Slope",
  "tools.scatterFit.metricIntercept": "Intercept",
  "tools.scatterFit.metricR": "R (correlation)",
  "tools.scatterFit.metricRSquared": "R-squared",
  "tools.scatterFit.metricSampleSize": "Sample size (n)",
  "tools.scatterFit.metricEquation": "Equation",
  "tools.scatterFit.insightStrong":
    "Very strong linear relationship (R² ≥ 0.8). Check for confounding variables — correlation does not imply causation.",
  "tools.scatterFit.insightModerate":
    "Moderate to strong relationship. The model explains about {{pct}}% of the variance in Y.",
  "tools.scatterFit.insightWeak":
    "Weak relationship. Only {{pct}}% of variance explained. Other factors likely dominate.",
  "tools.scatterFit.insightVeryWeak":
    "Very weak or no linear relationship. Consider non-linear models or other predictors.",

  // ── Tool: TimeSeries ─────────────────────────────────────
  "tools.timeSeries.label": "Time Series",
  "tools.timeSeries.desc":
    "Trend line + moving average",
  "tools.timeSeries.dateCol": "Date column",
  "tools.timeSeries.valueCol": "Value column",
  "tools.timeSeries.aggregate": "Aggregate",
  "tools.timeSeries.maWindow": "Moving average window",
  "tools.timeSeries.ma2": "2-period MA",
  "tools.timeSeries.ma3": "3-period MA",
  "tools.timeSeries.ma5": "5-period MA",
  "tools.timeSeries.ma7": "7-period MA",
  "tools.timeSeries.runBtn": "Run Time Series",
  "tools.timeSeries.cardTitle":
    "Time Series: {{valueCol}} over {{dateCol}}",
  "tools.timeSeries.chartTitle":
    "{{valueCol}} over time ({{maWindow}}-period MA)",
  "tools.timeSeries.aggFuncs.sum": "Sum",
  "tools.timeSeries.aggFuncs.avg": "Average",
  "tools.timeSeries.aggFuncs.count": "Count",
  "tools.timeSeries.insight":
    "Time series of {{aggFunc}}({{valueCol}}) grouped by {{dateCol}}. The moving average smooths out short-term fluctuations to reveal the underlying trend.",

  // ── Tool: AnomalyDetection ───────────────────────────────
  "tools.anomaly.label": "Anomaly Detection",
  "tools.anomaly.desc":
    "IQR & Z-Score outlier detection",
  "tools.anomaly.numericCol": "Numeric column",
  "tools.anomaly.method": "Method",
  "tools.anomaly.iqrLabel": "IQR (1.5×)",
  "tools.anomaly.zscoreLabel": "Z-Score",
  "tools.anomaly.iqrHint":
    "Flags values outside Q1−1.5×IQR to Q3+1.5×IQR. Robust to skewed data.",
  "tools.anomaly.zscoreHint":
    "Flags values with |z-score| > threshold. Assumes normal distribution.",
  "tools.anomaly.threshold": "Z-Score threshold: {{threshold}}",
  "tools.anomaly.loose": "1 (loose)",
  "tools.anomaly.strict": "5 (strict)",
  "tools.anomaly.runBtn": "Detect Anomalies",
  "tools.anomaly.detecting": "Detecting...",
  "tools.anomaly.noAnomalies":
    "No anomalies found in {{col}}",
  "tools.anomaly.anomaliesFound":
    "Anomalies in {{col}} ({{label}})",
  "tools.anomaly.xAxis": "Index",
  "tools.anomaly.seriesName": "{{col}}",
  "tools.anomaly.insightFound":
    'Found {{n}} anomalies in "{{col}}" using {{label}}.',
  "tools.anomaly.insightIqrTail":
    "IQR method is robust to non-normal distributions.",
  "tools.anomaly.insightZscoreTail":
    "Z-Score method assumes approximately normal distribution. Threshold: |z| > {{threshold}}.",

  // ── Tool: RFM ────────────────────────────────────────────
  "tools.rfm.label": "RFM Analysis",
  "tools.rfm.desc":
    "Recency / Frequency / Monetary segmentation",
  "tools.rfm.customerId": "Customer ID",
  "tools.rfm.dateCol": "Date column",
  "tools.rfm.monetaryValue": "Monetary value",
  "tools.rfm.scoringMethod": "Scoring method",
  "tools.rfm.quintile": "Quintile (1–5)",
  "tools.rfm.fixed": "Fixed Thresholds",
  "tools.rfm.quintileHint":
    "Scores based on 5 equal groups (20th percentiles). Data-driven.",
  "tools.rfm.fixedHint":
    "R: ≤7d(5), ≤30d(4), ≤90d(3), ≤180d(2), >180d(1). Adapt thresholds in code.",
  "tools.rfm.runBtn": "Run RFM Analysis",
  "tools.rfm.noValidData": "No valid customer data found.",
  "tools.rfm.textCardTitle": "RFM Analysis",
  "tools.rfm.cardTitle": "RFM Analysis ({{method}})",
  "tools.rfm.segments.champions": "Champions",
  "tools.rfm.segments.loyalCustomers": "Loyal Customers",
  "tools.rfm.segments.potentialLoyalists": "Potential Loyalists",
  "tools.rfm.segments.atRisk": "At Risk",
  "tools.rfm.segments.lost": "Lost",
  "tools.rfm.chartTitle": "Customer Segments (RFM)",
  "tools.rfm.xAxis": "Segment",
  "tools.rfm.yAxis": "Customer Count",
  "tools.rfm.seriesCustomers": "Customers",
  "tools.rfm.insight":
    "RFM scoring with {{method}} method. {{n}} segments identified across {{count}} customers.",
  "tools.rfm.segmentChampions": "Champions",
  "tools.rfm.segmentLoyal": "Loyal Customers",
  "tools.rfm.segmentPotential": "Potential Loyalists",
  "tools.rfm.segmentAtRisk": "At Risk",
  "tools.rfm.segmentLost": "Lost",

  // ── Tool: CohortRetention ────────────────────────────────
  "tools.cohortRetention.label": "Cohort Retention",
  "tools.cohortRetention.desc":
    "User retention across time periods",
  "tools.cohortRetention.userIdCol": "User ID column",
  "tools.cohortRetention.dateCol": "Date column",
  "tools.cohortRetention.granularity": "Granularity",
  "tools.cohortRetention.maxPeriods": "Max periods: {{n}}",
  "tools.cohortRetention.monthly": "Monthly",
  "tools.cohortRetention.weekly": "Weekly",
  "tools.cohortRetention.runBtn": "Run Cohort Analysis",
  "tools.cohortRetention.notEnough":
    "Not enough data for cohort analysis.",
  "tools.cohortRetention.textCardTitle": "Cohort Retention",
  "tools.cohortRetention.cardTitle":
    "Cohort Retention ({{granularity}})",
  "tools.cohortRetention.chartTitle":
    "Retention Heatmap ({{granularity}})",
  "tools.cohortRetention.tableCohort": "Cohort",
  "tools.cohortRetention.tableSize": "Size",
  "tools.cohortRetention.tablePeriod": "{{label}} {{n}}",
  "tools.cohortRetention.periodMonth": "month",
  "tools.cohortRetention.periodWeek": "week",
  "tools.cohortRetention.xAxis": "{{label}} offset",
  "tools.cohortRetention.insight":
    "Cohort retention over {{n}} {{label}}s. Each row is a cohort (grouped by first {{label}}). Values show % of users still active in subsequent {{label}}s.",

  // ── Tool: Funnel ─────────────────────────────────────────
  "tools.funnel.label": "Funnel Analysis",
  "tools.funnel.desc":
    "Conversion rates & drop-off between stages",
  "tools.funnel.stageCol": "Stage column",
  "tools.funnel.valueCol": "Value column (optional)",
  "tools.funnel.sortStages": "Sort stages",
  "tools.funnel.sortMost": "Most → Least",
  "tools.funnel.sortLeast": "Least → Most",
  "tools.funnel.sortAZ": "A → Z",
  "tools.funnel.stageHint":
    "Each distinct value becomes a funnel stage.",
  "tools.funnel.runBtn": "Run Funnel Analysis",
  "tools.funnel.onlyNStages":
    "Only {{n}} stage(s) found. A funnel needs at least 2 stages.",
  "tools.funnel.textCardTitle": "Funnel Analysis",
  "tools.funnel.cardTitle": "Funnel: {{col}}",
  "tools.funnel.chartTitle": "Conversion Funnel ({{col}})",
  "tools.funnel.xAxis": "Stage",
  "tools.funnel.yAxis": "Count",
  "tools.funnel.seriesCount": "Count",
  "tools.funnel.seriesOverallPct": "Overall %",
  "tools.funnel.insight":
    'Funnel from "{{firstStage}}" ({{firstCount}} entries) to "{{lastStage}}" ({{lastCount}} entries). Overall conversion: {{overallRate}}%. Biggest drop: check step_rate column.',

  // ── Tool: TimeDecomposition ──────────────────────────────
  "tools.timeDecomposition.label": "Time Decomposition",
  "tools.timeDecomposition.desc":
    "Trend + Seasonal + Residual decomposition",
  "tools.timeDecomposition.dateCol": "Date column",
  "tools.timeDecomposition.valueCol": "Value column",
  "tools.timeDecomposition.seasonalPeriod":
    "Seasonal period: {{n}}",
  "tools.timeDecomposition.maWindow": "MA window: {{n}}",
  "tools.timeDecomposition.season7": "7 (Daily → Weekly)",
  "tools.timeDecomposition.season12":
    "12 (Monthly → Yearly)",
  "tools.timeDecomposition.season4":
    "4 (Quarterly → Yearly)",
  "tools.timeDecomposition.season52":
    "52 (Weekly → Yearly)",
  "tools.timeDecomposition.noisy": "2 (noisy)",
  "tools.timeDecomposition.smooth": "12 (smooth)",
  "tools.timeDecomposition.runBtn": "Run Decomposition",
  "tools.timeDecomposition.decomposing": "Decomposing...",
  "tools.timeDecomposition.needMore":
    "Need at least {{n}} data points for decomposition. Have {{actual}}.",
  "tools.timeDecomposition.textCardTitle": "Time Decomposition",
  "tools.timeDecomposition.cardTitle":
    "Decomposition: {{valueCol}} (season={{seasonPeriod}})",
  "tools.timeDecomposition.chartTitle":
    "Time Decomposition (season={{seasonPeriod}})",
  "tools.timeDecomposition.seasonalTitle":
    "Seasonal Factors (period={{seasonPeriod}})",
  "tools.timeDecomposition.tableDate": "Date",
  "tools.timeDecomposition.tableOriginal": "Original",
  "tools.timeDecomposition.tableTrend": "Trend",
  "tools.timeDecomposition.tableSeasonal": "Seasonal",
  "tools.timeDecomposition.tableResidual": "Residual",
  "tools.timeDecomposition.tablePosition": "Position",
  "tools.timeDecomposition.tableFactor": "Factor",
  "tools.timeDecomposition.chartOriginal": "Original",
  "tools.timeDecomposition.chartTrend": "Trend",
  "tools.timeDecomposition.chartSeasonal": "Seasonal",
  "tools.timeDecomposition.chartResidual": "Residual",
  "tools.timeDecomposition.insight":
    "Decomposition: Original = Trend + Seasonal + Residual. Seasonal period: {{n}}. Trend uses {{n}}-period moving average. Check the residual for anomalies — large residuals suggest outliers or structural breaks.",

  // ── Data: TableList ───────────────────────────────────────
  "data.tableList.title": "Tables",
  "data.tableList.rows": "rows",
  "data.tableList.remove": "Remove Table",
  "data.tableList.rename": "Rename",
  "data.tableList.confirmRemove": "Remove table {name}? This cannot be undone.",
  "data.tableList.addFile": "Add File",
  "data.tableList.downloadCSV": "Download CSV",

  // ── Data: FileUploader ───────────────────────────────────
  "data.fileUploader.dropHere": "Drop CSV Files Here (add multiple)",
  "data.fileUploader.orClick": "Or Click to Browse",
  "data.fileUploader.processing": "Processing...",

  // ── Data: ColumnList ─────────────────────────────────────
  "data.columnList.title": "Columns",
  "data.columnList.dimension": "{{rows}} × {{cols}}",
  "data.columnList.nullTooltip": "{{pct}}% missing",
  "data.columnList.typeNumeric": "numeric",
  "data.columnList.typeText": "text",
  "data.columnList.typeDate": "date",
  "data.columnList.typeBoolean": "boolean",
  "data.columnList.typeUnknown": "unknown",

  // ── Canvas: ChartCard ────────────────────────────────────
  "chart.copyImage": "Copy Chart",
  "chart.copied": "Copied!",
  "chart.modifyData": "Modify Data",
  "chart.modifyDataTitle": "Title",
  "chart.modifyDataXAxis": "X Axis",
  "chart.modifyDataYAxis": "Y Axis",
  "chart.downloadTable": "Download Table",
  "chart.editChart": "Edit Chart",
  "chart.save": "Save",
  "chart.cancel": "Cancel",

  // ── Canvas: ChartEditor ──────────────────────────────────
  "chart.editor.title": "Chart Editor",
  "chart.editor.chartType": "Chart Type",
  "chart.editor.chartSize": "Chart Size",
  "chart.editor.sizeSmall": "Small",
  "chart.editor.sizeMedium": "Medium",
  "chart.editor.sizeLarge": "Large",
  "chart.editor.width": "Width",
  "chart.editor.height": "Height",
  "chart.editor.template": "Template",
  "chart.editor.templateBrutalist": "Brutalist",
  "chart.editor.templateDark": "Dark",
  "chart.editor.templateLight": "Light",
  "chart.editor.templateVintage": "Vintage Macaron",
  "chart.editor.preview": "Live Preview",
  "chart.editor.apply": "Save Changes",

  // ── Canvas: TableCard ────────────────────────────────────
  "canvas.tableCard.noData": "No Data to Display.",
  "canvas.tableCard.showingRows":
    "Showing 100 of {{count}} Rows",

  // ── Chat Panel ───────────────────────────────────────────
  "chat.panel.title": "AI Assistant",
  "chat.panel.collapsedHint": "Click to Chat With Your Data",
  "chat.input.placeholder": "Ask about your data...",
  "chat.input.send": "Send",
  "chat.messages.empty":
    "Ask questions about your data — AI can generate SQL, create charts, and explain insights.",
  "chat.messages.thinking": "Thinking...",
  "chat.messages.showSql": "Show SQL Query",
  "chat.messages.streaming": "[...]",
  "chat.messages.cancelled": "_(cancelled)_",
  "chat.messages.error": "**Error:** {{message}}",
  "chat.messages.tableCreated": "✅ Created new table(s): {{aliases}}",
  "chat.messages.tableCreateFailed": "❌ Failed to create table(s): {{details}}",
  "chat.suggested.label": "Suggested:",
  "chat.suggested.overview": "Give me an overview of this dataset",
  "chat.suggested.distribution":
    "What's the distribution of {{col}}?",
  "chat.suggested.correlation":
    "Is there a correlation between {{col1}} and {{col2}}?",
  "chat.suggested.compare":
    "Compare {{numCol}} by {{catCol}}",
  "chat.suggested.trend":
    "Show the trend of {{col}} over {{dateCol}}",
  "chat.suggested.missingValues":
    "How should I handle missing values in {{col}} ({{pct}}% missing)?",

  // ── Auto Report ──────────────────────────────────────────
  "autoReport.title": "Auto Data Report",
  "autoReport.promptTitle": "Generate Data Quality Report?",
  "autoReport.promptDesc":
    "AI will analyze your {{rowCount}}-row dataset and generate a report including: column analysis, data quality issues, and recommended next steps.",
  "autoReport.generateBtn": "Generate Report",
  "autoReport.skipBtn": "Skip",
  "autoReport.analyzing": "Analyzing Data...",
  "autoReport.waiting": "Waiting for AI Response...",
  "autoReport.errorTitle": "Report Generation Failed",
  "autoReport.discard": "Discard",
  "autoReport.keepReport": "Keep Report",
  "autoReport.reportTitle": "Data Quality Report",
  "autoReport.close": "Close",
  "autoReport.retry": "Retry",
  "autoReport.errorFallback": "Report generation failed",

  // ── Test Page ────────────────────────────────────────────
  "test.pageTitle": "Tool Test Suite",
  "test.pageDesc":
    "Running all 16 analysis tools against sales.csv (15 rows × 7 cols)",
  "test.running": "Running tests...",
  "test.progress.initDb": "Initializing DuckDB...",
  "test.progress.loadCsv": "Loading sales.csv...",
  "test.progress.allComplete": "All tests complete!",
  "test.summary.total": "Total Tests",
  "test.summary.passed": "Passed",
  "test.summary.failed": "Failed",
  "test.tiers.basic": "Tier 1 — Basic",
  "test.tiers.advanced": "Tier 2 — Advanced",
  "test.tiers.business": "Tier 3 — Business",
  "test.msg.passed": "SQL executed successfully",
  "test.msg.unexpected": "Unexpected result",
  "test.msg.queryFailed": "Query failed",
  "test.msg.fatalError": "Failed to run any tests: {{error}}",
  "test.rerunBtn": "Re-Run All Tests",
  "test.runningBtn": "Running...",
};
