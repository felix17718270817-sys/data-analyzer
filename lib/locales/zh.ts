// ============================================================
// Chinese (Simplified) — default locale, key source of truth
// Natural, idiomatic Chinese for data analysis domain
// ============================================================

export const zh = {
  // ── Common / Shared ──────────────────────────────────────
  "common.computing": "计算中...",
  "common.noData": "请先上传CSV文件",
  "common.selectColumn": "选择列...",
  "common.selectDateColumn": "选择日期列...",
  "common.selectNumericColumn": "选择数值列...",
  "common.selectCategory": "选择分类列...",
  "common.autoSelectNumeric": "自动选择数值列...",
  "common.selectPlaceholder": "请选择列...",
  "common.countOnly": "仅计数",
  "common.close": "关闭",
  "common.cancel": "取消",
  "common.confirm": "确认",
  "common.retry": "重试",
  "common.send": "发送",
  "common.discard": "丢弃",
  "common.run": "运行",
  "common.removeCard": "移除卡片",

  // ── Layout: LeftPanel ────────────────────────────────────
  "layout.leftPanel.title": "数据源",
  "layout.leftPanel.tableCount": "{{n}} 张表",

  // ── Layout: MainCanvas ───────────────────────────────────
  "layout.mainCanvas.welcomeTitle": "欢迎使用数据分析器",
  "layout.mainCanvas.welcomeDesc":
    "上传CSV文件即可开始分析。使用右侧工具面板快速计算，或在下方与AI对话深入探索数据。",
  "layout.mainCanvas.readyTitle": "数据已加载，准备分析",
  "layout.mainCanvas.readyDesc":
    "使用右侧工具或与下方AI对话，开始探索你的数据。",
  "layout.mainCanvas.results": "{{count}} 个结果",
  "layout.mainCanvas.clearAll": "清除全部",

  // ── Layout: RightPanel ───────────────────────────────────
  "layout.rightPanel.title": "分析工具",
  "layout.rightPanel.close": "关闭",

  // ── Tool Categories ──────────────────────────────────────
  "tools.categories.basic": "基础计算",
  "tools.categories.advanced": "高级分析",
  "tools.categories.business": "业务模板",

  // ── Tool: StatSummary ────────────────────────────────────
  "tools.statSummary.label": "统计摘要",
  "tools.statSummary.desc":
    "均值、中位数、标准差、偏度、峰度、缺失率...",
  "tools.statSummary.selectHint": "选择数值列（留空则计算全部）：",
  "tools.statSummary.runBtn": "运行统计",
  "tools.statSummary.cardTitle": "统计摘要",
  "tools.statSummary.chartTitle": "各列均值对比",
  "tools.statSummary.noNumeric": "数据集中未找到数值列。",
  "tools.statSummary.insight":
    "共 {{count}} 行数据，{{n}} 个数值列的统计汇总。",

  // ── Tool: GroupAggregate ─────────────────────────────────
  "tools.groupAggregate.label": "分组聚合",
  "tools.groupAggregate.desc":
    "按分类列进行分组，支持求和/平均/计数等操作...",
  "tools.groupAggregate.groupBy": "分组依据",
  "tools.groupAggregate.aggFunc": "聚合函数",
  "tools.groupAggregate.valueCol": "数值列（可选）",
  "tools.groupAggregate.runBtn": "运行",
  "tools.groupAggregate.cardTitle": "按 {{col}} 分组 ({{aggFunc}})",
  "tools.groupAggregate.chartTitle": "{{aggFunc}} — 按 {{col}} 分组",
  "tools.groupAggregate.aggFuncs.count": "计数",
  "tools.groupAggregate.aggFuncs.sum": "求和",
  "tools.groupAggregate.aggFuncs.avg": "平均值",
  "tools.groupAggregate.aggFuncs.min": "最小值",
  "tools.groupAggregate.aggFuncs.max": "最大值",
  "tools.groupAggregate.aggFuncs.count_distinct": "去重计数",

  // ── Tool: TopBottom ──────────────────────────────────────
  "tools.topBottom.label": "排名（前N / 后N）",
  "tools.topBottom.desc": "按任意列排序，取前N或后N行",
  "tools.topBottom.sortByCol": "排序列",
  "tools.topBottom.countN": "数量 (N)",
  "tools.topBottom.direction": "方向",
  "tools.topBottom.top": "最高 (Top)",
  "tools.topBottom.bottom": "最低 (Bottom)",
  "tools.topBottom.runBtn": "运行",
  "tools.topBottom.cardTitleTop": "按 {{col}} 排序前 {{n}} 名",
  "tools.topBottom.cardTitleBottom": "按 {{col}} 排序后 {{n}} 名",

  // ── Tool: PeriodCompare ──────────────────────────────────
  "tools.periodCompare.label": "周期对比",
  "tools.periodCompare.desc": "同比、环比、定基比分析",
  "tools.periodCompare.dateCol": "日期列",
  "tools.periodCompare.valueCol": "数值列",
  "tools.periodCompare.compareMode": "对比模式",
  "tools.periodCompare.yoyLabel": "同比 (YoY)",
  "tools.periodCompare.momLabel": "环比 (MoM)",
  "tools.periodCompare.fixedLabel": "定基比 (以首期为基准)",
  "tools.periodCompare.runBtn": "运行对比",
  "tools.periodCompare.cardTitle": "{{mode}} 对比",
  "tools.periodCompare.chartTitle": "{{mode}} 对比: {{valueCol}} ({{dateCol}})",
  "tools.periodCompare.xAxisMonth": "月份",
  "tools.periodCompare.xAxisYear": "年份",
  "tools.periodCompare.seriesValue": "{{col}}",
  "tools.periodCompare.seriesChange": "变化率 %",
  "tools.periodCompare.insightFixed": "各期均与首期进行对比。",
  "tools.periodCompare.insightYoYMoM":
    "各期与上一个{{period}}对比。首期无基线数据。",

  // ── Tool: Proportion ─────────────────────────────────────
  "tools.proportion.label": "占比与帕累托分析",
  "tools.proportion.desc": "百分比、累计占比、二八法则",
  "tools.proportion.categoryCol": "分类列",
  "tools.proportion.aggregate": "聚合方式",
  "tools.proportion.valueCol": "数值列（可选）",
  "tools.proportion.aggFuncs.sum": "求和",
  "tools.proportion.aggFuncs.count": "计数",
  "tools.proportion.aggFuncs.avg": "平均值",
  "tools.proportion.runBtn": "运行占比分析",
  "tools.proportion.cardTitle": "按 {{col}} 的占比分布",
  "tools.proportion.chartTitle": "帕累托图: {{col}} 贡献度",
  "tools.proportion.insightPareto":
    "经典帕累托法则：少数分类贡献了大部分总量。",
  "tools.proportion.insightDistribution":
    "{{aggFunc}} 在 {{col}} 各分类中的分布情况。",

  // ── Tool: Correlation ────────────────────────────────────
  "tools.correlation.label": "相关性矩阵",
  "tools.correlation.desc": "所有数值列两两之间的Pearson相关系数",
  "tools.correlation.needTwoNumeric":
    "需要至少2个数值列，当前仅 {{n}} 个。",
  "tools.correlation.computeHint":
    "计算 {{n}} 个数值列两两之间的Pearson相关系数。",
  "tools.correlation.runBtn": "计算相关性",
  "tools.correlation.cardTitle": "相关性矩阵",
  "tools.correlation.chartTitle": "相关性热力图",
  "tools.correlation.insight":
    "值接近 1 = 强正相关。接近 -1 = 强负相关。接近 0 = 无线性关系。",

  // ── Tool: Histogram ──────────────────────────────────────
  "tools.histogram.label": "直方图",
  "tools.histogram.desc": "频数分布与分箱展示",
  "tools.histogram.numericCol": "数值列",
  "tools.histogram.numBins": "分箱数: {{bins}}",
  "tools.histogram.runBtn": "生成直方图",
  "tools.histogram.cardTitle": "直方图: {{col}}",
  "tools.histogram.chartTitle": "{{col}} 分布直方图 ({{bins}} 箱)",
  "tools.histogram.xAxis": "{{col}}",
  "tools.histogram.yAxis": "频数",
  "tools.histogram.insight":
    "{{col}} 的频数分布（{{n}} 个分箱）。关注偏度、峰度和异常区间。",

  // ── Tool: BoxPlot ────────────────────────────────────────
  "tools.boxplot.label": "箱线图",
  "tools.boxplot.desc": "五数概括 + IQR 异常值边界",
  "tools.boxplot.selectCols":
    "选择列（留空则计算全部 {{n}} 个数值列）：",
  "tools.boxplot.runBtn": "生成箱线图",
  "tools.boxplot.cardTitle": "箱线图汇总",
  "tools.boxplot.chartTitle": "分布概览（箱线图）",
  "tools.boxplot.xAxis": "列",
  "tools.boxplot.yAxis": "值",
  "tools.boxplot.seriesMin": "最小值",
  "tools.boxplot.seriesQ1": "Q1",
  "tools.boxplot.seriesMedian": "中位数",
  "tools.boxplot.seriesQ3": "Q3",
  "tools.boxplot.seriesMax": "最大值",
  "tools.boxplot.insight":
    "IQR = Q3 − Q1。异常值为低于 Q1−1.5×IQR 或高于 Q3+1.5×IQR 的数据点。可使用「异常检测」工具进一步排查。",

  // ── Tool: ScatterFit ─────────────────────────────────────
  "tools.scatterFit.label": "散点图 + 拟合",
  "tools.scatterFit.desc": "散点图 + 线性回归 + R² 判定系数",
  "tools.scatterFit.xAxis": "X 轴（自变量）",
  "tools.scatterFit.yAxis": "Y 轴（因变量）",
  "tools.scatterFit.runBtn": "运行回归",
  "tools.scatterFit.cardTitle": "回归分析: {{yCol}} ~ {{xCol}}",
  "tools.scatterFit.chartTitle": "{{yCol}} vs {{xCol}} (R² = {{r2}})",
  "tools.scatterFit.colMetric": "指标",
  "tools.scatterFit.colValue": "数值",
  "tools.scatterFit.metricSlope": "斜率",
  "tools.scatterFit.metricIntercept": "截距",
  "tools.scatterFit.metricR": "R（相关系数）",
  "tools.scatterFit.metricRSquared": "R²（判定系数）",
  "tools.scatterFit.metricSampleSize": "样本量 (n)",
  "tools.scatterFit.metricEquation": "回归方程",
  "tools.scatterFit.insightStrong":
    "非常强的线性关系（R² ≥ 0.8）。注意：相关性不等于因果性，请检查是否存在混杂变量。",
  "tools.scatterFit.insightModerate":
    "中等偏强的关系。模型解释了 Y 约 {{pct}}% 的方差。",
  "tools.scatterFit.insightWeak":
    "关系较弱。仅 {{pct}}% 的方差可由模型解释，其他因素可能占主导。",
  "tools.scatterFit.insightVeryWeak":
    "线性关系极弱或不存在。建议尝试非线性模型或引入其他预测变量。",

  // ── Tool: TimeSeries ─────────────────────────────────────
  "tools.timeSeries.label": "时间序列",
  "tools.timeSeries.desc": "趋势线 + 移动平均平滑",
  "tools.timeSeries.dateCol": "日期列",
  "tools.timeSeries.valueCol": "数值列",
  "tools.timeSeries.aggregate": "聚合方式",
  "tools.timeSeries.maWindow": "移动平均窗口",
  "tools.timeSeries.ma2": "2期移动平均",
  "tools.timeSeries.ma3": "3期移动平均",
  "tools.timeSeries.ma5": "5期移动平均",
  "tools.timeSeries.ma7": "7期移动平均",
  "tools.timeSeries.runBtn": "生成时间序列",
  "tools.timeSeries.cardTitle": "时间序列: {{valueCol}} — {{dateCol}}",
  "tools.timeSeries.chartTitle":
    "{{valueCol}} 随时间变化 ({{maWindow}}期移动平均)",
  "tools.timeSeries.aggFuncs.sum": "求和",
  "tools.timeSeries.aggFuncs.avg": "平均值",
  "tools.timeSeries.aggFuncs.count": "计数",
  "tools.timeSeries.insight":
    "{{aggFunc}}({{valueCol}}) 按 {{dateCol}} 聚合的时间序列。移动平均可平滑短期波动，揭示底层趋势。",

  // ── Tool: AnomalyDetection ───────────────────────────────
  "tools.anomaly.label": "异常检测",
  "tools.anomaly.desc": "IQR 四分位距 & Z-Score 异常值检测",
  "tools.anomaly.numericCol": "数值列",
  "tools.anomaly.method": "检测方法",
  "tools.anomaly.iqrLabel": "IQR (1.5×)",
  "tools.anomaly.zscoreLabel": "Z-Score",
  "tools.anomaly.iqrHint":
    "检测落在 Q1−1.5×IQR 到 Q3+1.5×IQR 范围之外的值。对偏态数据具有鲁棒性。",
  "tools.anomaly.zscoreHint":
    "检测 |Z-score| > 阈值的值。假设数据近似正态分布。",
  "tools.anomaly.threshold": "Z-Score 阈值: {{threshold}}",
  "tools.anomaly.loose": "1（宽松）",
  "tools.anomaly.strict": "5（严格）",
  "tools.anomaly.runBtn": "检测异常值",
  "tools.anomaly.detecting": "检测中...",
  "tools.anomaly.noAnomalies": "在 {{col}} 中未发现异常值",
  "tools.anomaly.anomaliesFound": "{{col}} 中的异常值 ({{label}})",
  "tools.anomaly.xAxis": "索引",
  "tools.anomaly.seriesName": "{{col}}",
  "tools.anomaly.insightFound":
    "在「{{col}}」中发现 {{n}} 个异常值（方法：{{label}}）。",
  "tools.anomaly.insightIqrTail":
    "IQR 方法对非正态分布数据具有较好的鲁棒性。",
  "tools.anomaly.insightZscoreTail":
    "Z-Score 方法假设数据近似正态分布。阈值：|z| > {{threshold}}。",

  // ── Tool: RFM ────────────────────────────────────────────
  "tools.rfm.label": "RFM 分析",
  "tools.rfm.desc": "最近一次消费/消费频率/消费金额 客户分层",
  "tools.rfm.customerId": "客户ID列",
  "tools.rfm.dateCol": "日期列",
  "tools.rfm.monetaryValue": "消费金额列",
  "tools.rfm.scoringMethod": "评分方法",
  "tools.rfm.quintile": "五分位 (1-5)",
  "tools.rfm.fixed": "固定阈值",
  "tools.rfm.quintileHint":
    "按20%分位点将客户均分为5组。数据驱动，自适应分布。",
  "tools.rfm.fixedHint":
    "R: ≤7天(5), ≤30天(4), ≤90天(3), ≤180天(2), >180天(1)。阈值可在代码中调整。",
  "tools.rfm.runBtn": "运行RFM分析",
  "tools.rfm.noValidData": "未找到有效的客户数据。",
  "tools.rfm.textCardTitle": "RFM 分析",
  "tools.rfm.cardTitle": "RFM 分析 ({{method}})",
  "tools.rfm.segments.champions": "明星客户",
  "tools.rfm.segments.loyalCustomers": "忠诚客户",
  "tools.rfm.segments.potentialLoyalists": "潜力客户",
  "tools.rfm.segments.atRisk": "流失风险",
  "tools.rfm.segments.lost": "已流失",
  "tools.rfm.chartTitle": "客户分层 (RFM)",
  "tools.rfm.xAxis": "客群",
  "tools.rfm.yAxis": "客户数量",
  "tools.rfm.seriesCustomers": "客户数",
  "tools.rfm.insight":
    "采用 {{method}} 评分方法完成RFM分析。共 {{n}} 个客群，覆盖 {{count}} 位客户。",
  "tools.rfm.segmentChampions": "高价值客户",
  "tools.rfm.segmentLoyal": "忠诚客户",
  "tools.rfm.segmentPotential": "潜力客户",
  "tools.rfm.segmentAtRisk": "流失风险",
  "tools.rfm.segmentLost": "已流失客户",

  // ── Tool: CohortRetention ────────────────────────────────
  "tools.cohortRetention.label": "同期群留存",
  "tools.cohortRetention.desc": "按时间分组的用户留存分析",
  "tools.cohortRetention.userIdCol": "用户ID列",
  "tools.cohortRetention.dateCol": "日期列",
  "tools.cohortRetention.granularity": "时间粒度",
  "tools.cohortRetention.maxPeriods": "最大周期数: {{n}}",
  "tools.cohortRetention.monthly": "按月",
  "tools.cohortRetention.weekly": "按周",
  "tools.cohortRetention.runBtn": "运行同期群分析",
  "tools.cohortRetention.notEnough": "数据不足以进行同期群分析。",
  "tools.cohortRetention.textCardTitle": "同期群留存",
  "tools.cohortRetention.cardTitle": "同期群留存 ({{granularity}})",
  "tools.cohortRetention.chartTitle": "留存热力图 ({{granularity}})",
  "tools.cohortRetention.tableCohort": "同期群",
  "tools.cohortRetention.tableSize": "规模",
  "tools.cohortRetention.tablePeriod": "{{label}}{{n}}",
  "tools.cohortRetention.periodMonth": "月",
  "tools.cohortRetention.periodWeek": "周",
  "tools.cohortRetention.xAxis": "{{label}}偏移",
  "tools.cohortRetention.insight":
    "共 {{n}} 个{{label}}的同期群留存数据。每行为一个同期群（按首个{{label}}分组），数值表示后续各{{label}}仍活跃的用户占比。",

  // ── Tool: Funnel ─────────────────────────────────────────
  "tools.funnel.label": "漏斗分析",
  "tools.funnel.desc": "各阶段转化率与流失分析",
  "tools.funnel.stageCol": "阶段列",
  "tools.funnel.valueCol": "数值列（可选）",
  "tools.funnel.sortStages": "阶段排序",
  "tools.funnel.sortMost": "从多到少",
  "tools.funnel.sortLeast": "从少到多",
  "tools.funnel.sortAZ": "按字母 A→Z",
  "tools.funnel.stageHint": "每个不重复的值将作为漏斗的一个阶段。",
  "tools.funnel.runBtn": "运行漏斗分析",
  "tools.funnel.onlyNStages":
    "仅检测到 {{n}} 个阶段，漏斗分析至少需要2个阶段。",
  "tools.funnel.textCardTitle": "漏斗分析",
  "tools.funnel.cardTitle": "漏斗: {{col}}",
  "tools.funnel.chartTitle": "转化漏斗 ({{col}})",
  "tools.funnel.xAxis": "阶段",
  "tools.funnel.yAxis": "计数",
  "tools.funnel.seriesCount": "计数",
  "tools.funnel.seriesOverallPct": "总体占比 %",
  "tools.funnel.insight":
    "从「{{firstStage}}」({{firstCount}}条) 到「{{lastStage}}」({{lastCount}}条)。整体转化率: {{overallRate}}%。最大流失点请查看 step_rate 列。",

  // ── Tool: TimeDecomposition ──────────────────────────────
  "tools.timeDecomposition.label": "时间序列分解",
  "tools.timeDecomposition.desc": "趋势 + 季节 + 残差 经典分解",
  "tools.timeDecomposition.dateCol": "日期列",
  "tools.timeDecomposition.valueCol": "数值列",
  "tools.timeDecomposition.seasonalPeriod": "季节周期: {{n}}",
  "tools.timeDecomposition.maWindow": "移动平均窗口: {{n}}",
  "tools.timeDecomposition.season7": "7（天→周）",
  "tools.timeDecomposition.season12": "12（月→年）",
  "tools.timeDecomposition.season4": "4（季→年）",
  "tools.timeDecomposition.season52": "52（周→年）",
  "tools.timeDecomposition.noisy": "2（敏感）",
  "tools.timeDecomposition.smooth": "12（平滑）",
  "tools.timeDecomposition.runBtn": "运行分解",
  "tools.timeDecomposition.decomposing": "分解中...",
  "tools.timeDecomposition.needMore":
    "分解至少需要 {{n}} 个数据点，当前仅有 {{actual}} 个。",
  "tools.timeDecomposition.textCardTitle": "时间序列分解",
  "tools.timeDecomposition.cardTitle":
    "分解结果: {{valueCol}}（周期={{seasonPeriod}}）",
  "tools.timeDecomposition.chartTitle":
    "时间序列分解（周期={{seasonPeriod}}）",
  "tools.timeDecomposition.seasonalTitle":
    "季节因子（周期={{seasonPeriod}}）",
  "tools.timeDecomposition.tableDate": "日期",
  "tools.timeDecomposition.tableOriginal": "原始值",
  "tools.timeDecomposition.tableTrend": "趋势",
  "tools.timeDecomposition.tableSeasonal": "季节",
  "tools.timeDecomposition.tableResidual": "残差",
  "tools.timeDecomposition.tablePosition": "位置",
  "tools.timeDecomposition.tableFactor": "季节因子",
  "tools.timeDecomposition.chartOriginal": "原始值",
  "tools.timeDecomposition.chartTrend": "趋势",
  "tools.timeDecomposition.chartSeasonal": "季节",
  "tools.timeDecomposition.chartResidual": "残差",
  "tools.timeDecomposition.insight":
    "分解公式：原始值 = 趋势 + 季节 + 残差。季节周期: {{n}}。趋势线采用 {{n}} 期移动平均。关注残差异常——较大的残差可能意味着离群值或结构性断裂。",

  // ── Data: TableList ───────────────────────────────────────
  "data.tableList.title": "数据表",
  "data.tableList.rows": "行",
  "data.tableList.remove": "删除表",
  "data.tableList.rename": "重命名",
  "data.tableList.confirmRemove": "确定删除表 {name}？此操作不可撤销。",
  "data.tableList.addFile": "添加文件",
  "data.tableList.downloadCSV": "下载CSV",

  // ── Data: FileUploader ───────────────────────────────────
  "data.fileUploader.dropHere": "拖放CSV文件到此处（可添加多个）",
  "data.fileUploader.orClick": "或点击选择文件",
  "data.fileUploader.processing": "处理中...",

  // ── Data: ColumnList ─────────────────────────────────────
  "data.columnList.title": "列信息",
  "data.columnList.dimension": "{{rows}} × {{cols}}",
  "data.columnList.nullTooltip": "{{pct}} 缺失",
  "data.columnList.typeNumeric": "数值",
  "data.columnList.typeText": "文本",
  "data.columnList.typeDate": "日期",
  "data.columnList.typeBoolean": "布尔",
  "data.columnList.typeUnknown": "未知",

  // ── Canvas: ChartCard ────────────────────────────────────
  "chart.copyImage": "复制图表",
  "chart.copied": "已复制",
  "chart.modifyData": "修改数据",
  "chart.modifyDataTitle": "标题",
  "chart.modifyDataXAxis": "X轴名称",
  "chart.modifyDataYAxis": "Y轴名称",
  "chart.downloadTable": "下载表格",
  "chart.editChart": "编辑图表",
  "chart.save": "保存",
  "chart.cancel": "取消",

  // ── Canvas: ChartEditor ──────────────────────────────────
  "chart.editor.title": "图表编辑器",
  "chart.editor.chartType": "图表类型",
  "chart.editor.chartSize": "图表尺寸",
  "chart.editor.sizeSmall": "小",
  "chart.editor.sizeMedium": "中",
  "chart.editor.sizeLarge": "大",
  "chart.editor.width": "宽度",
  "chart.editor.height": "高度",
  "chart.editor.template": "风格模板",
  "chart.editor.templateBrutalist": "粗野主义",
  "chart.editor.templateDark": "暗黑",
  "chart.editor.templateLight": "明亮",
  "chart.editor.templateVintage": "复古马卡龙",
  "chart.editor.preview": "实时预览",
  "chart.editor.apply": "保存修改",

  // ── Canvas: TableCard ────────────────────────────────────
  "canvas.tableCard.noData": "暂无数据",
  "canvas.tableCard.showingRows":
    "当前展示前 100 行，共 {{count}} 行",

  // ── Chat Panel ───────────────────────────────────────────
  "chat.panel.title": "AI 助手",
  "chat.panel.collapsedHint": "点击与你的数据对话",
  "chat.input.placeholder": "输入你的数据问题...",
  "chat.input.send": "发送",
  "chat.messages.empty":
    "提出你的数据问题 —— AI 可以生成SQL、创建图表并解读分析结果。",
  "chat.messages.thinking": "思考中...",
  "chat.messages.showSql": "查看SQL查询",
  "chat.messages.streaming": "[...]",
  "chat.messages.cancelled": "（已取消）",
  "chat.messages.error": "**错误：** {{message}}",
  "chat.messages.tableCreated": "✅ 已创建新表：{{aliases}}",
  "chat.messages.tableCreateFailed": "❌ 创建表失败：{{details}}",
  "chat.suggested.label": "推荐问题：",
  "chat.suggested.overview": "对这个数据集做一个整体概览",
  "chat.suggested.distribution": "{{col}} 的分布是怎样的？",
  "chat.suggested.correlation":
    "{{col1}} 和 {{col2}} 之间有相关性吗？",
  "chat.suggested.compare": "按 {{catCol}} 对比 {{numCol}}",
  "chat.suggested.trend": "展示 {{col}} 按 {{dateCol}} 的变化趋势",
  "chat.suggested.missingValues":
    "{{col}} 有 {{pct}}% 的缺失值，应该怎么处理？",

  // ── Auto Report ──────────────────────────────────────────
  "autoReport.title": "自动数据报告",
  "autoReport.promptTitle": "生成数据质量报告？",
  "autoReport.promptDesc":
    "AI 将分析你的 {{rowCount}} 行数据集，生成包含列分析、数据质量问题和后续建议的报告。",
  "autoReport.generateBtn": "生成报告",
  "autoReport.skipBtn": "跳过",
  "autoReport.analyzing": "正在分析数据...",
  "autoReport.waiting": "等待AI响应...",
  "autoReport.errorTitle": "报告生成失败",
  "autoReport.discard": "丢弃",
  "autoReport.keepReport": "保留报告",
  "autoReport.reportTitle": "数据质量报告",
  "autoReport.close": "关闭",
  "autoReport.retry": "重试",
  "autoReport.errorFallback": "报告生成失败",

  // ── Test Page ────────────────────────────────────────────
  "test.pageTitle": "工具测试套件",
  "test.pageDesc":
    "对 sales.csv（15行 × 7列）运行全部 16 个分析工具",
  "test.running": "测试运行中...",
  "test.progress.initDb": "初始化 DuckDB...",
  "test.progress.loadCsv": "加载 sales.csv...",
  "test.progress.allComplete": "全部测试完成！",
  "test.summary.total": "总计",
  "test.summary.passed": "通过",
  "test.summary.failed": "失败",
  "test.tiers.basic": "第一层 — 基础计算",
  "test.tiers.advanced": "第二层 — 高级分析",
  "test.tiers.business": "第三层 — 业务模板",
  "test.msg.passed": "SQL 执行成功",
  "test.msg.unexpected": "结果不符合预期",
  "test.msg.queryFailed": "查询失败",
  "test.msg.fatalError": "测试运行失败: {{error}}",
  "test.rerunBtn": "重新运行全部测试",
  "test.runningBtn": "运行中...",
} as const;
