window.__ModuleLoader__.load({
  id: 'dsh-plugin-balance-usage',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } = React

    const PACKAGE = 'dsh-plugin-balance-usage'
    const PANEL_ID = PACKAGE
    const NS = 'balance.usage'
    const CHANNEL = '/dsh-plugin-balance-usage'

    const DICTIONARIES = {
      zh: {
        'entry.label': '额度与消耗',
        'card.title': '今日用量',
        'card.total': '今日合计',
        'card.cost': '估算花费',
        'card.open': '查看完整页面',
        'card.loading': '正在统计今日用量…',
        'card.empty': '今日暂无消耗',
        'page.title': '额度与消耗',
        'page.subtitle': '本机会话 token 用量与 DeepSeek 平台余额',
        'page.back': '返回对话',
        'page.refresh': '刷新',
        'balance.title': '平台余额',
        'balance.tag': '已保存的 API key',
        'balance.total': '总余额',
        'balance.granted': '赠送余额',
        'balance.toppedUp': '充值余额',
        'balance.loading': '正在读取平台余额…',
        'balance.noKey': '未找到已保存的 DeepSeek API key，请先在设置 → 模型中配置。',
        'balance.invalidKey': '已保存的 API key 无效或已被撤销。',
        'balance.rejected': '平台拒绝了已保存的 API key。',
        'balance.unavailable': '当前无法读取平台余额。',
        'balance.network': '无法连接 DeepSeek 平台。',
        'balance.http': '平台返回了错误状态。',
        'balance.invalidResponse': '平台返回了无法识别的余额数据。',
        'balance.failed': '读取平台余额失败。',
        'balance.updated': '更新于 {time}',
        'balance.unavailableFlag': '该账户当前不可用',
        'balance.empty': '平台未返回钱包余额。',
        'balance.trendTitle': '近 7 天消耗与余额',
        'balance.trendSpend': '每日花费',
        'balance.trendBalance': '余额',
        'balance.trendEmpty': '暂无余额历史',
        'balance.trendSpendEmpty': '近 7 天暂无消耗',
        'balance.daysTitle': '余额还能用几天',
        'balance.daysValue': '约 {days} 天',
        'balance.daysLessThanOne': '<1 天',
        'balance.daysAverage': '近 7 天日均 {cost}',
        'balance.shareTitle': '今日消耗占余额',
        'balance.modelsTitle': '今日按模型',
        'balance.modelsOther': '其他',
        'balance.modelsEmpty': '今日暂无模型消耗',
        'balance.thresholdTitle': '余额告警阈值',
        'balance.thresholdSave': '保存',
        'balance.thresholdSaved': '阈值已保存',
        'balance.thresholdFailed': '保存阈值失败',
        'balance.thresholdLow': '余额低于告警阈值',
        'balance.lowTitle': '余额低于告警阈值',
        'balance.noCny': '没有人民币余额，无法计算',
        'balance.chartAria': '近 7 天每日花费与余额',
        'usage.title': '本机消耗',
        'usage.today': '今日',
        'usage.week': '本周',
        'usage.month': '本月',
        'usage.metric': '指标',
        'usage.tokens': '总 Token',
        'usage.input': '输入',
        'usage.output': '输出',
        'usage.cacheRead': '缓存命中',
        'usage.cacheWrite': '缓存写入',
        'usage.hitRate': '缓存命中',
        'usage.cost': '估算花费',
        'usage.numberStyle': 'wan',
        'usage.share': '占比',
        'usage.shareTitle': '该指标 ÷ 今日总 Token',
        'usage.shareToday': '今日占比',
        'usage.shareWeek': '本周占比',
        'usage.shareMonth': '本月占比',
        'usage.sameTimeYesterday': '昨日同期 {value}',
        'usage.numberTitle': '{exact}（{scientific}）',
        'usage.export': '导出 CSV',
        'usage.copied': '已复制',
        'usage.copyFailed': '复制失败',
        'usage.copyNumber': '复制精确值',
        'usage.detailTitle': '明细',
        'usage.unpricedAny': '部分 tokens 未收录单价，相关估算未计入。',
        'usage.empty': '该时间范围内没有消耗记录。',
        'usage.unpriced': '{tokens} tokens 未收录单价，未计入估算花费。',
        'hourly.title': '今日按小时 token 消耗',
        'hourly.unit': 'tokens',
        'hourly.total': '今日合计 {value}',
        'hourly.peak': '峰值 {value}',
        'daily.title': '最近 14 天 token 消耗',
        'daily.total': '14 天合计 {value}',
        'daily.peak': '峰值',
        'daily.empty': '最近 14 天暂无消耗。',
        'daily.aria': '最近 14 天每日 token 消耗，合计 {value}',
        'models.title': '按模型',
        'models.model': '模型',
        'models.tokens': 'tokens',
        'models.cost': '估算花费',
        'models.empty': '暂无模型记录',
        'sessions.title': '按会话',
        'sessions.session': '会话',
        'sessions.tokens': 'tokens',
        'sessions.cost': '估算花费',
        'sessions.last': '最近活跃',
        'sessions.empty': '暂无会话记录',
        'sessions.subagent': '子代理',
        'turn.title': '本轮消耗',
        'turn.usage': '本轮 {tokens} tok',
        'turn.input': '输入',
        'turn.output': '输出',
        'turn.cacheRead': '缓存命中',
        'turn.cacheWrite': '缓存写入',
        'turn.cost': '费用',
        'turn.aria': '本轮消耗 {tokens} tok，估算 {cost}',
        'turn.self': '本会话',
        'turn.delegatedTitle': '子代理',
        'turn.delegatedSuffix': '（含子代理 {tokens}）',
        'turn.overflow': '部分子代理消耗发生在该轮结束之后',
        'turn.delegatedUnavailable': '子代理数据暂不可用，当前仅显示本会话',
        'turn.spawned': '已委派子代理',
        'turn.delegatedFrom': '其中 {cost} 来自第 {turn} 轮启动的后台子代理',
        'turn.delegatedFromUnpriced': '其中 {tokens} tok（未计价）来自第 {turn} 轮启动的后台子代理',
        'cache.title': '缓存命中（今日）',
        'cache.modeHit': '命中 / 未命中',
        'cache.modeSplit': '输入 / 输出 / 缓存',
        'cache.hit': '缓存命中',
        'cache.miss': '未命中（输入 + 缓存写入）',
        'cache.input': '输入',
        'cache.output': '输出',
        'cache.cache': '缓存（命中 + 写入）',
        'cache.rate': '命中率',
        'cache.saved': '缓存省了',
        'cache.empty': '暂无缓存数据',
        'cache.aria': '缓存命中 {rate}，命中 {hit}，未命中 {miss}',
        'calibration.action': '校对',
        'calibration.actionAgain': '再次校对',
        'calibration.busy': '校对中…',
        'calibration.reset': '重设基准',
        'calibration.badge': '已校准 ×{coefficient}',
        'calibration.note': '按平台扣费校准后的估算',
        'calibration.baselineAt': '基准建立于 {time}',
        'calibration.baselineCreated': '已建立基准，过一段时间再点一次即可校准。',
        'calibration.ok': '已按平台扣费校准，所有估算金额已更新（系数 ×{coefficient}）。',
        'calibration.toppedUp': '检测到余额没有减少（可能充值或赠送），本次不校准；请重设基准后重新开始。',
        'calibration.insufficient': '数据不足，再跑几轮对话后重试。',
        'calibration.noBalance': '无法读取平台余额（{reason}），未校准。',
        'calibration.noKey': '未保存 API key，无法校对。',
        'calibration.storageError': '校准结果无法保存，请稍后重试。',
        'calibration.failed': '校对失败，请稍后重试。',
        'calibration.resetDone': '已重设基准和校准系数。',
        'calibration.resetFailed': '重设失败，请稍后重试。',
        'calibration.detailTitle': '校准明细',
        'calibration.detail.time': '校准时间',
        'calibration.detail.since': '基准时间',
        'calibration.detail.deltaBalance': '区间 Δ余额',
        'calibration.detail.deltaSpend': '区间 Δ估算',
        'calibration.detail.coefficient': '系数',
        'calibration.detail.currency': '币种',
        'calibration.detail.estimate': '校准后的数字仍是估算，不是官方账单。',
        'calibration.reasonNoWallet': '平台未返回钱包',
        'calibration.reasonCurrency': '基准币种当前不可用',
        'calibration.reasonBalance': '余额数据无效',
        'note.scope': '消耗来自本机已保存的全部会话日志；token 为模型报告的输入、输出与缓存用量之和。',
        'note.price': '花费按 DeepSeek 官方公开单价估算（北京时间工作日 09:00–12:00、14:00–18:00 为高峰时段，其余时段半价，人民币）；未收录单价的模型只统计 token。',
        'note.calibration': '校准后的金额是依据平台余额变化差校准的估算，不是官方账单。',
        'note.unreadable': '有 {count} 个会话无法读取，未计入统计。',
        'note.updated': '统计于 {time}',
        'loading': '加载中…',
        'error.connection': '无法连接本机 Host，请刷新页面后重试。',
        'error.failed': '统计失败。',
        'error.unknown': '未知错误',
        'retry': '重试',
      },
      en: {
        'entry.label': 'Balance and usage',
        'card.title': 'Today\'s usage',
        'card.total': 'Today total',
        'card.cost': 'Estimated cost',
        'card.open': 'Open full page',
        'card.loading': 'Counting today\'s usage…',
        'card.empty': 'No usage today',
        'page.title': 'Balance and usage',
        'page.subtitle': 'Local session token spend and DeepSeek Platform balances',
        'page.back': 'Back to chat',
        'page.refresh': 'Refresh',
        'balance.title': 'Platform balance',
        'balance.tag': 'Saved API key',
        'balance.total': 'Total balance',
        'balance.granted': 'Granted balance',
        'balance.toppedUp': 'Topped-up balance',
        'balance.loading': 'Reading Platform balances…',
        'balance.noKey': 'No saved DeepSeek API key. Configure one in Settings → Models.',
        'balance.invalidKey': 'The saved API key is invalid or was revoked.',
        'balance.rejected': 'The Platform rejected the saved API key.',
        'balance.unavailable': 'Platform balances are unavailable in this composition.',
        'balance.network': 'Could not reach the DeepSeek Platform.',
        'balance.http': 'The Platform returned an error status.',
        'balance.invalidResponse': 'The Platform returned unrecognized balance data.',
        'balance.failed': 'Could not read Platform balances.',
        'balance.updated': 'Updated {time}',
        'balance.unavailableFlag': 'This account is currently unavailable',
        'balance.empty': 'The Platform returned no wallets.',
        'balance.trendTitle': 'Spend and balance, last 7 days',
        'balance.trendSpend': 'Daily spend',
        'balance.trendBalance': 'Balance',
        'balance.trendEmpty': 'No balance history yet',
        'balance.trendSpendEmpty': 'No spend in the last 7 days',
        'balance.daysTitle': 'Days left at this pace',
        'balance.daysValue': 'About {days} days',
        'balance.daysLessThanOne': '<1 day',
        'balance.daysAverage': '7-day average {cost}',
        'balance.shareTitle': 'Today\'s spend vs balance',
        'balance.modelsTitle': 'By model today',
        'balance.modelsOther': 'Other',
        'balance.modelsEmpty': 'No model usage today',
        'balance.thresholdTitle': 'Balance alert threshold',
        'balance.thresholdSave': 'Save',
        'balance.thresholdSaved': 'Threshold saved',
        'balance.thresholdFailed': 'Could not save the threshold',
        'balance.thresholdLow': 'Balance is below the alert threshold',
        'balance.lowTitle': 'Balance is below the alert threshold',
        'balance.noCny': 'No CNY wallet, so this cannot be computed',
        'balance.chartAria': 'Daily spend and balance over the last 7 days',
        'usage.title': 'Local spend',
        'usage.today': 'Today',
        'usage.week': 'This week',
        'usage.month': 'This month',
        'usage.metric': 'Metric',
        'usage.tokens': 'Total tokens',
        'usage.input': 'Input',
        'usage.output': 'Output',
        'usage.cacheRead': 'Cache hit',
        'usage.cacheWrite': 'Cache write',
        'usage.hitRate': 'Cache hit',
        'usage.cost': 'Estimated cost',
        'usage.numberStyle': 'short',
        'usage.share': 'Share',
        'usage.shareTitle': 'This metric ÷ today\'s total tokens',
        'usage.shareToday': 'Today share',
        'usage.shareWeek': 'Week share',
        'usage.shareMonth': 'Month share',
        'usage.sameTimeYesterday': 'Yesterday same time {value}',
        'usage.numberTitle': '{exact} ({scientific})',
        'usage.export': 'Export CSV',
        'usage.copied': 'Copied',
        'usage.copyFailed': 'Copy failed',
        'usage.copyNumber': 'Copy exact value',
        'usage.detailTitle': 'Breakdown',
        'usage.unpricedAny': 'Some tokens have no listed price and are excluded from estimates.',
        'usage.empty': 'No usage in this period.',
        'usage.unpriced': '{tokens} tokens have no listed price and are not in the estimate.',
        'hourly.title': 'Today\'s tokens by hour',
        'hourly.unit': 'tokens',
        'hourly.total': 'Today total {value}',
        'hourly.peak': 'Peak {value}',
        'daily.title': 'Tokens over the last 14 days',
        'daily.total': '14-day total {value}',
        'daily.peak': 'Peak',
        'daily.empty': 'No usage in the last 14 days.',
        'daily.aria': 'Daily token usage over the last 14 days, {value} total',
        'models.title': 'By model',
        'models.model': 'Model',
        'models.tokens': 'Tokens',
        'models.cost': 'Estimated cost',
        'models.empty': 'No model usage',
        'sessions.title': 'By session',
        'sessions.session': 'Session',
        'sessions.tokens': 'Tokens',
        'sessions.cost': 'Estimated cost',
        'sessions.last': 'Last active',
        'sessions.empty': 'No session usage',
        'sessions.subagent': 'Subagent',
        'turn.title': 'Turn cost',
        'turn.usage': 'Turn {tokens} tok',
        'turn.input': 'Input',
        'turn.output': 'Output',
        'turn.cacheRead': 'Cache hit',
        'turn.cacheWrite': 'Cache write',
        'turn.cost': 'Cost',
        'turn.aria': 'Turn usage {tokens} tok, estimated {cost}',
        'turn.self': 'This session',
        'turn.delegatedTitle': 'Subagents',
        'turn.delegatedSuffix': ' (incl. subagents {tokens})',
        'turn.overflow': 'Some subagent usage occurred after this turn ended',
        'turn.delegatedUnavailable': 'Subagent data is unavailable; showing this session only',
        'turn.spawned': 'Subagent delegated',
        'turn.delegatedFrom': '{cost} came from a background subagent started in turn {turn}',
        'turn.delegatedFromUnpriced': '{tokens} tok (unpriced) came from a background subagent started in turn {turn}',
        'cache.title': 'Cache hit (today)',
        'cache.modeHit': 'Hit / miss',
        'cache.modeSplit': 'Input / output / cache',
        'cache.hit': 'Cache hit',
        'cache.miss': 'Miss (input + cache write)',
        'cache.input': 'Input',
        'cache.output': 'Output',
        'cache.cache': 'Cache (hit + write)',
        'cache.rate': 'Hit rate',
        'cache.saved': 'Saved by cache',
        'cache.empty': 'No cache data',
        'cache.aria': 'Cache hit rate {rate}, hit {hit}, miss {miss}',
        'calibration.action': 'Calibrate',
        'calibration.actionAgain': 'Calibrate again',
        'calibration.busy': 'Calibrating…',
        'calibration.reset': 'Reset baseline',
        'calibration.badge': 'Calibrated ×{coefficient}',
        'calibration.note': 'Estimate calibrated against Platform charges',
        'calibration.baselineAt': 'Baseline created {time}',
        'calibration.baselineCreated': 'Baseline created. Run more turns, then calibrate again.',
        'calibration.ok': 'Calibrated against Platform charges; all estimates updated (×{coefficient}).',
        'calibration.toppedUp': 'The balance did not decrease (a top-up or grant may have occurred), so this run did not calibrate. Reset the baseline to start again.',
        'calibration.insufficient': 'Not enough data yet. Run a few more turns and try again.',
        'calibration.noBalance': 'Could not read the Platform balance ({reason}); nothing was calibrated.',
        'calibration.noKey': 'No saved API key, so calibration is unavailable.',
        'calibration.storageError': 'The calibration could not be saved. Try again later.',
        'calibration.failed': 'Calibration failed. Try again later.',
        'calibration.resetDone': 'Baseline and calibration reset.',
        'calibration.resetFailed': 'Reset failed. Try again later.',
        'calibration.detailTitle': 'Calibration details',
        'calibration.detail.time': 'Calibrated at',
        'calibration.detail.since': 'Baseline at',
        'calibration.detail.deltaBalance': 'Balance change',
        'calibration.detail.deltaSpend': 'Estimated spend change',
        'calibration.detail.coefficient': 'Coefficient',
        'calibration.detail.currency': 'Currency',
        'calibration.detail.estimate': 'Calibrated values are still estimates, not an official bill.',
        'calibration.reasonNoWallet': 'the Platform returned no wallet',
        'calibration.reasonCurrency': 'the baseline currency is no longer available',
        'calibration.reasonBalance': 'the balance data is invalid',
        'note.scope': 'Spend comes from every saved session log on this computer; tokens sum the input, output, and cache usage reported by the model.',
        'note.price': 'Costs are estimated from DeepSeek\'s published API prices (09:00–12:00 and 14:00–18:00 Beijing time on weekdays are high hours; every other hour is half price, in CNY); models without a listed price contribute tokens only.',
        'note.calibration': 'Calibrated amounts are estimates reconciled from Platform balance changes, not an official bill.',
        'note.unreadable': '{count} sessions could not be read and are not counted.',
        'note.updated': 'Counted at {time}',
        'loading': 'Loading…',
        'error.connection': 'Could not reach the local Host. Refresh the page and try again.',
        'error.failed': 'Could not count usage.',
        'error.unknown': 'Unknown error',
        'retry': 'Retry',
      },
    }

    const CSS = `
.du-page { height: 100%; overflow: auto; padding: 24px 28px 40px; box-sizing: border-box; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); }
.du-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 20px; }
.du-title { margin: 0; font-size: 22px; font-weight: 600; line-height: 1.3; }
.du-subtitle { margin: 6px 0 0; font-size: 13px; color: var(--dsw-alias-label-secondary); }
.du-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.du-btn { font: inherit; font-size: 13px; line-height: 1.4; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); cursor: pointer; }
.du-btn:hover { border-color: var(--dsw-alias-border-l2); }
.du-btn:disabled { opacity: .55; cursor: default; }
.du-btn-primary { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
.du-grid { display: grid; align-items: start; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; margin-bottom: 16px; }
.du-card { min-width: 0; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; padding: 16px 18px; box-sizing: border-box; }
.du-card-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 10px; }
.du-section-title { margin: 0; font-size: 14px; font-weight: 600; display: flex; align-items: center; gap: 8px; }
.du-tag { font-size: 11px; font-weight: 400; color: var(--dsw-alias-label-secondary); border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; padding: 1px 7px; }
.du-wallet { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 10px; padding: 10px 0; border-top: 1px solid var(--dsw-alias-border-l1); }
.du-wallet:first-of-type { border-top: 0; padding-top: 2px; }
.du-wallet-total { font-size: 26px; font-weight: 600; font-variant-numeric: tabular-nums; letter-spacing: -.01em; }
.du-wallet-sub { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.du-wallet-sub b { font-weight: 500; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; }
.du-wallet-low { color: var(--dsw-alias-state-error-primary); }
.du-balance-insights { display: flex; flex-direction: column; gap: 0; }
.du-balance-block { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--dsw-alias-border-l1); }
.du-balance-block-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.du-balance-title { font-size: 12px; font-weight: 600; line-height: 1.4; color: var(--dsw-alias-label-primary); }
.du-balance-value { font-size: 16px; font-weight: 600; line-height: 1.2; font-variant-numeric: tabular-nums; white-space: nowrap; }
.du-balance-warning { color: var(--dsw-alias-state-warn-primary); }
.du-inline-stat { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.du-trend-legend { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 10px; color: var(--dsw-alias-label-secondary); }
.du-legend-item { display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; }
.du-legend-swatch { width: 8px; height: 8px; border-radius: 2px; display: inline-block; }
.du-swatch-spend { background: var(--dsw-alias-brand-primary); }
.du-swatch-balance { background: var(--dsw-alias-state-success-primary); }
.du-balance-trend { display: block; width: 100%; height: auto; margin-top: 4px; overflow: visible; }
.du-trend-grid { stroke: var(--dsw-alias-border-l1); stroke-width: 1; }
.du-trend-axis-line { stroke: var(--dsw-alias-border-l1); stroke-width: 1; }
.du-trend-axis { font-size: 8px; fill: var(--dsw-alias-label-secondary); }
.du-trend-bar { fill: var(--dsw-alias-brand-primary); opacity: .55; }
.du-trend-line { fill: none; stroke: var(--dsw-alias-state-success-primary); stroke-width: 1.8; stroke-linejoin: round; stroke-linecap: round; }
.du-trend-dot { fill: var(--dsw-alias-bg-layer-1); stroke: var(--dsw-alias-state-success-primary); stroke-width: 1.4; }
.du-share-track { height: 7px; margin-top: 8px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; }
.du-share-fill { height: 100%; border-radius: 999px; background: var(--dsw-alias-brand-primary); }
.du-model-share { margin-top: 8px; }
.du-model-share-head { display: flex; align-items: baseline; gap: 8px; font-size: 11px; line-height: 1.4; }
.du-model-share-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.du-model-share-token { flex: none; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; white-space: nowrap; }
.du-model-share-cost { flex: none; min-width: 42px; text-align: right; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; white-space: nowrap; }
.du-model-share-track { height: 4px; margin-top: 4px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; }
.du-model-share-fill { height: 100%; border-radius: 999px; background: var(--dsw-alias-brand-primary); opacity: .75; }
.du-threshold-row { display: flex; align-items: center; gap: 6px; margin-top: 8px; }
.du-threshold-currency { font-size: 13px; color: var(--dsw-alias-label-secondary); }
.du-threshold-row input { width: 74px; box-sizing: border-box; font: inherit; font-size: 13px; padding: 5px 7px; border-radius: 7px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.du-threshold-row .du-btn { padding: 5px 10px; font-size: 12px; }
.du-success { color: var(--dsw-alias-state-success-primary); }
.du-muted { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.du-error { font-size: 13px; color: var(--dsw-alias-state-error-primary); }
.du-warn { font-size: 12px; color: var(--dsw-alias-state-warn-primary); }
.du-tabs { display: inline-flex; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; overflow: hidden; }
.du-tab { font: inherit; font-size: 12px; padding: 4px 12px; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; }
.du-tab + .du-tab { border-left: 1px solid var(--dsw-alias-border-l1); }
.du-tab-active { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.du-usage-table-wrap { overflow-x: auto; margin-top: 4px; }
.du-usage-table { width: 100%; min-width: 294px; table-layout: fixed; border-collapse: collapse; font-size: 12px; font-variant-numeric: tabular-nums; }
.du-usage-table th { padding: 6px 4px; text-align: left; font-size: 12px; font-weight: 500; line-height: 1.35; color: var(--dsw-alias-label-secondary); border-bottom: 1px solid var(--dsw-alias-border-l1); white-space: nowrap; }
.du-usage-table td { padding: 7px 4px; border-bottom: 1px solid var(--dsw-alias-border-l1); vertical-align: middle; line-height: 1.3; white-space: nowrap; }
.du-usage-table tr:last-child td { border-bottom: 0; }
.du-usage-table .num { text-align: right; }
.du-usage-table .du-usage-total td { font-weight: 600; }
.du-usage-label { overflow: hidden; text-overflow: ellipsis; }
.du-usage-num { display: block; width: 100%; padding: 0; border: 0; background: none; color: inherit; font: inherit; font-variant-numeric: tabular-nums; text-align: right; white-space: nowrap; cursor: copy; }
.du-usage-num:hover, .du-usage-num:focus-visible { color: var(--dsw-alias-brand-primary); text-decoration: underline; outline: none; }
.du-delta { display: block; margin-top: 1px; font-size: 12px; line-height: 1.2; text-align: right; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.du-delta-up { color: var(--dsw-alias-state-success-primary); }
.du-delta-down { color: var(--dsw-alias-state-error-primary); }
.du-usage-costs { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 10px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.du-usage-costs b { color: var(--dsw-alias-label-primary); font-weight: 500; font-variant-numeric: tabular-nums; }
.du-copied { font-size: 11px; color: var(--dsw-alias-state-success-primary); white-space: nowrap; }
.du-cache { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--dsw-alias-border-l1); }
.du-cache-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.du-cache-modes .du-tab { font-size: 11px; padding: 3px 8px; }
.du-cache-body { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 10px; }
.du-donut { flex: 0 0 128px; width: 128px; height: 128px; }
.du-donut text { font-variant-numeric: tabular-nums; }
.du-donut-rate { font-size: 17px; font-weight: 600; fill: var(--dsw-alias-label-primary); }
.du-donut-caption { font-size: 9px; fill: var(--dsw-alias-label-secondary); }
.du-donut-empty { width: 128px; height: 128px; box-sizing: border-box; display: flex; align-items: center; justify-content: center; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 50%; color: var(--dsw-alias-label-secondary); font-size: 22px; }
.du-cache-legend { flex: 1 1 140px; min-width: 0; display: flex; flex-direction: column; gap: 5px; }
.du-cache-legend-row { display: flex; align-items: baseline; gap: 6px; font-size: 11px; line-height: 1.4; min-width: 0; }
.du-cache-swatch { flex: none; width: 8px; height: 8px; border-radius: 2px; align-self: center; }
.du-cache-legend-label { flex: 1 1 auto; min-width: 0; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.du-cache-legend-value { flex: none; border: 0; padding: 0; background: none; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; font-variant-numeric: tabular-nums; white-space: nowrap; cursor: copy; }
.du-cache-legend-value:hover { color: var(--dsw-alias-brand-primary); text-decoration: underline; }
.du-cache-share { flex: none; min-width: 34px; text-align: right; color: var(--dsw-alias-label-secondary); font-size: 10px; white-space: nowrap; }
.du-cache-saved { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-top: 9px; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.du-cache-saved b { color: var(--dsw-alias-label-primary); font-weight: 600; font-variant-numeric: tabular-nums; }
.du-cache-empty { margin-top: 8px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.du-detail-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin: 4px 0 8px; }
.du-detail-title { margin: 0; font-size: 14px; font-weight: 600; }
.du-bars { display: grid; grid-template-columns: repeat(24, 1fr); gap: 3px; align-items: stretch; height: 112px; margin-top: 10px; }
.du-bar-col { display: flex; align-items: flex-end; min-width: 0; }
.du-bar-fill { width: 100%; min-height: 2px; border-radius: 2px 2px 0 0; background: var(--dsw-alias-brand-primary); opacity: .55; }
.du-bar-col:hover .du-bar-fill { opacity: .95; }
.du-bar-labels { display: grid; grid-template-columns: repeat(24, 1fr); gap: 3px; margin-top: 4px; font-size: 9px; color: var(--dsw-alias-label-secondary); text-align: center; }
.du-bar-empty { background: var(--dsw-alias-border-l1); opacity: .55; }
.du-chart-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.du-table-wrap { overflow: auto; max-height: 320px; border-radius: 8px; }
.du-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.du-table th { position: sticky; top: 0; z-index: 1; text-align: left; font-weight: 500; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-1); padding: 6px 8px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.du-table td { padding: 6px 8px; border-bottom: 1px solid var(--dsw-alias-border-l1); vertical-align: top; }
.du-table tr:last-child td { border-bottom: 0; }
.du-table .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.du-table .truncate { max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.du-note { margin: 14px 0 0; font-size: 11px; line-height: 1.7; color: var(--dsw-alias-label-secondary); }
.du-note p { margin: 2px 0; }
.du-skeleton { padding: 14px 0; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.du-entry { position: relative; display: flex; align-items: center; justify-content: center; padding: 6px; margin: -6px; border-radius: 8px; color: var(--dsw-alias-label-secondary); }
.du-entry-dot { position: absolute; top: 1px; right: 1px; width: 7px; height: 7px; border-radius: 50%; background: var(--dsw-alias-state-error-primary); box-shadow: 0 0 0 2px var(--dsw-alias-bg-base); }
.du-entry-active { color: var(--dsw-alias-brand-primary); }
.du-popover { position: fixed; z-index: 70; width: 296px; max-width: calc(100vw - 24px); box-sizing: border-box; padding: 14px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); box-shadow: 0 10px 30px rgba(0, 0, 0, .2); }
.du-popover-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.du-popover-title { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.du-popover-total { font-size: 20px; font-weight: 600; font-variant-numeric: tabular-nums; }
.du-popover-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 10px; }
.du-link { font: inherit; font-size: 12px; padding: 0; border: 0; background: none; color: var(--dsw-alias-brand-primary); cursor: pointer; }
.du-link:hover { text-decoration: underline; }
.du-link:disabled { opacity: .5; cursor: default; text-decoration: none; }
.du-chip { display: inline-block; font-size: 10px; line-height: 1.5; padding: 0 5px; border-radius: 4px; border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); margin-left: 6px; }
.du-line-wrap { margin-top: 4px; }
.du-line { display: block; width: 100%; height: auto; overflow: visible; }
.du-line text { font-size: 10px; fill: var(--dsw-alias-label-secondary); }
.du-line .du-line-value { fill: var(--dsw-alias-label-primary); font-weight: 600; }
.du-line .du-line-grid { stroke: var(--dsw-alias-border-l1); stroke-width: 1; }
.du-line .du-line-area { fill: var(--dsw-alias-brand-primary); opacity: .08; }
.du-line .du-line-path { fill: none; stroke: var(--dsw-alias-brand-primary); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
.du-line .du-line-dot { fill: var(--dsw-alias-bg-layer-1); stroke: var(--dsw-alias-brand-primary); stroke-width: 1.5; }
.du-line .du-line-peak { fill: var(--dsw-alias-brand-primary); stroke: var(--dsw-alias-bg-layer-1); stroke-width: 1.5; }
.du-line .du-line-peak-text { fill: var(--dsw-alias-label-primary); font-weight: 600; }
.du-line-empty { margin-top: 6px; }
.du-turn { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; line-height: 1.5; color: var(--dsw-alias-label-secondary); cursor: default; border-radius: 4px; outline: none; }
.du-turn:hover, .du-turn:focus-visible { color: var(--dsw-alias-label-primary); }
.du-turn-spawn { color: var(--dsw-alias-brand-primary); font-size: 12px; cursor: help; }
.du-turn-warn { color: var(--dsw-alias-state-warn-primary); font-size: 11px; cursor: help; }
.du-turn-pop { position: fixed; z-index: 70; width: 248px; max-width: calc(100vw - 24px); box-sizing: border-box; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); box-shadow: 0 10px 30px rgba(0, 0, 0, .2); }
.du-turn-pop-title { margin: 0 0 6px; font-size: 11px; font-weight: 600; }
.du-turn-pop-row { display: flex; justify-content: space-between; gap: 12px; font-size: 11px; line-height: 1.6; }
.du-turn-pop-row span:first-child { color: var(--dsw-alias-label-secondary); }
.du-turn-pop-row b { font-weight: 500; font-variant-numeric: tabular-nums; }
.du-turn-pop-total { margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--dsw-alias-border-l1); }
.du-turn-pop-wide { width: 440px; }
.du-turn-cols { display: flex; gap: 12px; }
.du-turn-col { flex: 1; min-width: 0; }
.du-turn-col-title { margin-bottom: 4px; font-size: 10px; font-weight: 600; color: var(--dsw-alias-label-secondary); }
.du-turn-pop-note { margin-top: 6px; font-size: 10px; color: var(--dsw-alias-state-warn-primary); }
.du-turn-pop-source { margin-top: 5px; font-size: 10px; line-height: 1.45; color: var(--dsw-alias-label-secondary); }
.du-cal { display: flex; flex-direction: column; gap: 7px; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--dsw-alias-border-l1); }
.du-cal-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.du-cal-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.du-cal-badge { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 6px; cursor: default; }
.du-cal-badge-label { font-size: 11px; font-weight: 600; color: var(--dsw-alias-state-success-primary); border: 1px solid var(--dsw-alias-state-success-primary); border-radius: 999px; padding: 1px 8px; white-space: nowrap; }
.du-cal-badge-note { font-size: 10px; color: var(--dsw-alias-label-secondary); }
.du-cal-message { margin: 0; font-size: 12px; line-height: 1.5; }
.du-cal-message.du-success { color: var(--dsw-alias-state-success-primary); }
.du-cal-message.du-warn { color: var(--dsw-alias-state-warn-primary); }
.du-cal-message.du-error { color: var(--dsw-alias-state-error-primary); }
.du-cal-message.du-info { color: var(--dsw-alias-label-secondary); }
.du-card-tools { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
@media (max-width: 640px) {
  .du-page { padding: 16px 14px 32px; }
  .du-wallet-total { font-size: 22px; }
  .du-table .truncate { max-width: 120px; }
}
`

    function numberLocale() {
      try {
        return (typeof navigator !== 'undefined' && navigator.language) || 'en'
      } catch {
        return 'en'
      }
    }

    function group(value) {
      if (!Number.isFinite(value) || value <= 0) return '0'
      try {
        return new Intl.NumberFormat(numberLocale()).format(Math.round(value))
      } catch {
        return String(Math.round(value))
      }
    }

    function compact(value) {
      if (!Number.isFinite(value) || value <= 0) return '0'
      if (value >= 1e9) return `${round(value / 1e9)}B`
      if (value >= 1e6) return `${round(value / 1e6)}M`
      if (value >= 1e4) return `${round(value / 1e3)}K`
      return group(value)
    }

    function round(value) {
      const fixed = value >= 100 ? value.toFixed(0) : value >= 10 ? value.toFixed(1) : value.toFixed(2)
      return fixed.replace(/\.0+$/, '').replace(/(\.\d)0$/, '$1')
    }

    function trimDecimal(text) {
      return text.replace(/\.0+$/, '').replace(/(\.\d)0$/, '$1')
    }

    function compactDecimal(value, unit) {
      const amount = value / unit
      // Compact 万/亿 values intentionally omit thousands separators: the
      // example is `1.25 万`, and `4500 万` is narrower than `4,500 万`.
      if (amount >= 100) return String(Math.round(amount))
      const digits = amount >= 10 ? 1 : 2
      return trimDecimal(amount.toFixed(digits))
    }

    // The user-facing compact amount. `wan` keeps the Chinese 万/亿 ladder;
    // `short` uses K/M/B so the English UI does not mix Chinese units.
    function formatAmount(value, t) {
      if (!Number.isFinite(value)) return '—'
      if (value <= 0) return '0'
      if (t('usage.numberStyle') === 'wan') {
        if (value < 1e4) return group(value)
        if (value < 1e8) return `${compactDecimal(value, 1e4)} 万`
        return `${compactDecimal(value, 1e8)} 亿`
      }
      if (value < 1e4) return group(value)
      if (value < 1e6) return `${compactDecimal(value, 1e3)}K`
      if (value < 1e9) return `${compactDecimal(value, 1e6)}M`
      return `${compactDecimal(value, 1e9)}B`
    }

    function superscript(value) {
      const digits = '⁰¹²³⁴⁵⁶⁷⁸⁹'
      const text = String(value)
      return [...text].map(char => (char === '-' ? '⁻' : digits[Number(char)] ?? char)).join('')
    }

    function scientificText(value) {
      if (!Number.isFinite(value) || value <= 0) return '0'
      const exponent = Math.floor(Math.log10(value))
      const mantissa = value / 10 ** exponent
      return `${trimDecimal(mantissa.toFixed(2))}×10${superscript(exponent)}`
    }

    function numberTitle(value, t) {
      if (!Number.isFinite(value) || value <= 0) return '0'
      return t('usage.numberTitle', { exact: group(value), scientific: scientificText(value) })
    }

    function shareText(part, total) {
      if (!Number.isFinite(part) || !Number.isFinite(total) || !(total > 0)) return '—'
      const percent = (part / total) * 100
      return `${trimDecimal(percent.toFixed(1))}%`
    }

    function deltaInfo(today, yesterday) {
      if (!Number.isFinite(today) || !Number.isFinite(yesterday) || yesterday <= 0) {
        return { text: '—', tone: '' }
      }
      const change = ((today - yesterday) / yesterday) * 100
      const rounded = Math.round(change)
      if (rounded === 0) return { text: '0%', tone: '' }
      return {
        text: `${rounded > 0 ? '↑' : '↓'}${Math.abs(rounded)}%`,
        tone: rounded > 0 ? 'du-delta-up' : 'du-delta-down',
      }
    }

    function cacheHitRate(period) {
      if (period === undefined || period === null) return null
      const hit = typeof period.cacheRead === 'number' ? period.cacheRead : 0
      const miss = (typeof period.input === 'number' ? period.input : 0)
        + (typeof period.cacheWrite === 'number' ? period.cacheWrite : 0)
      if (!(hit + miss > 0)) return null
      return (hit / (hit + miss)) * 100
    }

    function cny(value) {
      if (!Number.isFinite(value)) return '—'
      if (value <= 0) return '¥0.00'
      if (value < 0.01) return `¥${value.toFixed(4)}`
      if (value < 1) return `¥${value.toFixed(3)}`
      return `¥${value.toFixed(2)}`
    }

    // `input` is the uncached prompt bucket (tokenUsage.uncachedInputTokens),
    // so the cache-hit share of prompt-side input is cacheRead / (input + cacheRead).
    function hitRateText(period) {
      if (period === undefined || period === null) return null
      const cacheRead = typeof period.cacheRead === 'number' ? period.cacheRead : 0
      const input = typeof period.input === 'number' ? period.input : 0
      const denominator = input + cacheRead
      if (!(denominator > 0)) return null
      return `${Math.round((cacheRead / denominator) * 100)}%`
    }

    function turnTokens(value) {
      if (!Number.isFinite(value) || value <= 0) return '0'
      if (value >= 1e6) return `${round(value / 1e6)}M`
      if (value >= 1_000) {
        const thousands = value / 1_000
        return `${thousands >= 100 ? Math.round(thousands) : thousands.toFixed(1).replace(/\.0$/, '')}k`
      }
      return group(value)
    }

    function shortDate(date) {
      return typeof date === 'string' && date.length >= 10 ? date.slice(5) : String(date ?? '')
    }

    function coefficientText(value) {
      const parsed = Number(value)
      return Number.isFinite(parsed) ? parsed.toFixed(2) : '—'
    }

    function calibrationDetails(calibration, t) {
      const symbol = calibration?.currency === 'USD' ? '$' : '¥'
      return [
        t('calibration.detailTitle'),
        `${t('calibration.detail.time')}: ${timeText(calibration?.calibratedAt)}`,
        `${t('calibration.detail.since')}: ${timeText(calibration?.since)}`,
        `${t('calibration.detail.deltaBalance')}: ${symbol}${walletText(calibration?.deltaBalance)}`,
        `${t('calibration.detail.deltaSpend')}: ${cny(calibration?.deltaSpend)}`,
        `${t('calibration.detail.coefficient')}: ×${coefficientText(calibration?.coefficient)}`,
        `${t('calibration.detail.currency')}: ${calibration?.currency ?? '—'}`,
        t('calibration.detail.estimate'),
      ].join('\n')
    }

    function CalibrationBadge({ calibration, t, withNote }) {
      if (calibration === null || calibration === undefined) return null
      return h('span', {
        className: 'du-cal-badge',
        role: 'note',
        title: calibrationDetails(calibration, t),
      },
      h('span', { className: 'du-cal-badge-label' }, t('calibration.badge', {
        coefficient: coefficientText(calibration.coefficient),
      })),
      withNote ? h('span', { className: 'du-cal-badge-note' }, t('calibration.note')) : null,
      )
    }

    function timeText(epoch) {
      if (typeof epoch !== 'number' || !Number.isFinite(epoch)) return '—'
      try {
        return new Intl.DateTimeFormat(numberLocale(), {
          month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
        }).format(new Date(epoch))
      } catch {
        return new Date(epoch).toLocaleString()
      }
    }

    function walletText(value) {
      const parsed = Number(value)
      if (!Number.isFinite(parsed)) return String(value)
      try {
        return new Intl.NumberFormat(numberLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(parsed)
      } catch {
        return parsed.toFixed(2)
      }
    }

    function cnyWalletOf(balance) {
      const wallets = Array.isArray(balance?.wallets) ? balance.wallets : []
      return wallets.find(wallet => wallet?.currency === 'CNY')
    }

    function cnyBalanceOf(balance) {
      const wallet = cnyWalletOf(balance)
      const value = Number(wallet?.total)
      return wallet !== undefined && Number.isFinite(value) ? value : undefined
    }

    function balanceErrorKey(code) {
      switch (code) {
        case 'no-key': return 'balance.noKey'
        case 'invalid-key': return 'balance.invalidKey'
        case 'rejected': return 'balance.rejected'
        case 'network': return 'balance.network'
        case 'http': return 'balance.http'
        case 'invalid-response': return 'balance.invalidResponse'
        case 'unavailable': return 'balance.unavailable'
        case 'connection': return 'error.connection'
        default: return 'balance.failed'
      }
    }

    function calibrationReasonKey(code) {
      switch (code) {
        case 'no-wallet': return 'calibration.reasonNoWallet'
        case 'currency-unavailable': return 'calibration.reasonCurrency'
        case 'invalid-balance': return 'calibration.reasonBalance'
        default: return balanceErrorKey(code)
      }
    }

    function HourlyBars({ hourly, t }) {
      const buckets = Array.isArray(hourly) ? hourly : []
      const values = buckets.map((bucket) => (typeof bucket.tokens === 'number' ? bucket.tokens : 0))
      const max = Math.max(1, ...values)
      const total = values.reduce((sum, value) => sum + value, 0)
      return h('div', null,
        h('div', { className: 'du-chart-head' },
          h('span', { className: 'du-muted' }, t('hourly.total', { value: group(total) })),
          h('span', { className: 'du-muted' }, t('hourly.peak', { value: group(max) })),
        ),
        h('div', {
          className: 'du-bars',
          role: 'img',
          'aria-label': `${t('hourly.title')}: ${t('hourly.total', { value: group(total) })}`,
        }, buckets.map((bucket) => {
          const value = typeof bucket.tokens === 'number' ? bucket.tokens : 0
          const percent = value <= 0 ? 4 : Math.max(4, (value / max) * 100)
          return h('div', {
            key: bucket.hour,
            className: 'du-bar-col',
            title: `${String(bucket.hour).padStart(2, '0')}:00 · ${group(value)} ${t('hourly.unit')}`,
          }, h('div', {
            className: 'du-bar-fill' + (value <= 0 ? ' du-bar-empty' : ''),
            style: { height: `${percent}%` },
          }))
        })),
        h('div', { className: 'du-bar-labels', 'aria-hidden': 'true' }, buckets.map((bucket) => h('span', { key: bucket.hour }, bucket.hour % 6 === 0 ? String(bucket.hour).padStart(2, '0') : ''))),
      )
    }

    function DailyLineChart({ daily, t }) {
      const points = Array.isArray(daily) ? daily : []
      const width = 760
      const height = 220
      const padding = { top: 26, right: 18, bottom: 30, left: 52 }
      const plotWidth = width - padding.left - padding.right
      const plotHeight = height - padding.top - padding.bottom
      const values = points.map(point => (typeof point.tokens === 'number' ? point.tokens : 0))
      const max = Math.max(1, ...values)
      const total = values.reduce((sum, value) => sum + value, 0)
      const xAt = (index) => points.length <= 1
        ? padding.left
        : padding.left + (index / (points.length - 1)) * plotWidth
      const yAt = (value) => padding.top + (1 - value / max) * plotHeight
      let peakIndex = 0
      for (let index = 1; index < values.length; index += 1) {
        if (values[index] > values[peakIndex]) peakIndex = index
      }
      const peakValue = values[peakIndex] ?? 0
      const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${xAt(index).toFixed(1)} ${yAt(values[index]).toFixed(1)}`).join(' ')
      const area = points.length > 1
        ? `${line} L${xAt(points.length - 1).toFixed(1)} ${(height - padding.bottom).toFixed(1)} L${xAt(0).toFixed(1)} ${(height - padding.bottom).toFixed(1)} Z`
        : ''
      const labelIndices = [...new Set([0, 3, 6, 9, points.length - 1])].filter(index => index >= 0 && index < points.length)
      return h('div', { className: 'du-line-wrap' },
        h('svg', {
          className: 'du-line',
          viewBox: `0 0 ${width} ${height}`,
          role: 'img',
          'aria-label': t('daily.aria', { value: group(total) }),
          preserveAspectRatio: 'xMidYMid meet',
        },
        [0, 0.5, 1].map((fraction) => {
          const value = max * fraction
          const y = yAt(value)
          return h('g', { key: `grid-${fraction}` },
            h('line', { className: 'du-line-grid', x1: padding.left, y1: y, x2: width - padding.right, y2: y }),
            h('text', { x: padding.left - 8, y: y + 3, textAnchor: 'end' }, compact(value)),
          )
        }),
        points.length > 1 ? h('path', { className: 'du-line-area', d: area }) : null,
        points.length > 1 ? h('path', { className: 'du-line-path', d: line }) : null,
        points.map((point, index) => h('circle', {
          key: `dot-${point.date}`,
          className: 'du-line-dot',
          cx: xAt(index),
          cy: yAt(values[index]),
          r: 2.6,
        }, h('title', null, `${point.date} · ${group(values[index])} tok · ${cny(point.costCny)}`))),
        peakValue > 0
          ? h('g', { key: 'peak' },
              h('circle', { className: 'du-line-peak', cx: xAt(peakIndex), cy: yAt(peakValue), r: 4 }),
              h('text', {
                className: 'du-line-peak-text',
                x: Math.min(width - padding.right - 24, Math.max(padding.left + 24, xAt(peakIndex))),
                y: Math.max(12, yAt(peakValue) - 12),
                textAnchor: 'middle',
              }, `${t('daily.peak')} ${compact(peakValue)}`),
            )
          : null,
        labelIndices.map((index) => h('text', {
          key: `label-${index}`,
          x: xAt(index),
          y: height - 8,
          textAnchor: index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle',
        }, shortDate(points[index]?.date))),
        ),
        total === 0 ? h('div', { className: 'du-muted du-line-empty' }, t('daily.empty')) : null,
      )
    }

    function HoverCard({ position, store, t, onEnter, onLeave, onOpen, onRetry, loadSummary }) {
      const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot)
      const summary = snapshot.summary
      const error = snapshot.summaryError
      const period = summary?.periods?.today
      useEffect(() => {
        loadSummary(false)
      }, [loadSummary])
      return h('div', {
        className: 'du-popover',
        style: { top: `${position.top}px`, left: `${position.left}px` },
        role: 'group',
        'aria-label': t('card.title'),
        onMouseEnter: onEnter,
        onMouseLeave: onLeave,
        onFocus: onEnter,
        onBlur: onLeave,
      },
      h('div', { className: 'du-popover-head' },
        h('span', { className: 'du-popover-title' }, t('card.title')),
        h('span', { className: 'du-muted' }, period ? `${t('card.cost')} ${cny(period.costCny)}` : ''),
      ),
      period
        ? h('div', null,
            h('div', { className: 'du-popover-total' }, group(period.tokens)),
            h('div', { className: 'du-muted' }, t('card.total')),
            h('div', { className: 'du-muted' }, `${t('usage.hitRate')} ${hitRateText(period) ?? '—'}`),
            summary.calibration ? h(CalibrationBadge, { calibration: summary.calibration, t, withNote: true }) : null,
            h(HourlyBars, { hourly: period.hourly, t }),
          )
        : h('div', { className: 'du-skeleton' },
            error ? h('span', { className: 'du-error' }, error.code === 'connection' ? t('error.connection') : t('error.failed')) : t('card.loading'),
          ),
      h('div', { className: 'du-popover-foot' },
        h('button', { type: 'button', className: 'du-link', onClick: onOpen }, t('card.open')),
        error
          ? h('button', { type: 'button', className: 'du-link', onClick: () => onRetry() }, t('retry'))
          : null,
      ))
    }

    function SidebarEntry({ size, active, store, loadSummary, loadBalance, openPage, t, useDocumentPortal }) {
      const Portal = useDocumentPortal()
      const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot)
      const [open, setOpen] = useState(false)
      const [position, setPosition] = useState(null)
      const triggerRef = useRef(null)
      const openTimer = useRef(0)
      const closeTimer = useRef(0)
      const summary = snapshot.summary
      const balance = snapshot.balance
      const cnyWallet = Array.isArray(balance?.wallets)
        ? balance.wallets.find(wallet => wallet?.currency === 'CNY')
        : undefined
      const threshold = summary?.settings?.thresholdCny ?? 50
      const balanceLow = cnyWallet !== undefined && Number(cnyWallet.total) < threshold
      useEffect(() => {
        loadSummary(false)
        loadBalance(false)
      }, [loadSummary, loadBalance])
      const clearTimers = useCallback(() => {
        if (openTimer.current !== 0) window.clearTimeout(openTimer.current)
        if (closeTimer.current !== 0) window.clearTimeout(closeTimer.current)
        openTimer.current = 0
        closeTimer.current = 0
      }, [])
      const show = useCallback(() => {
        clearTimers()
        openTimer.current = window.setTimeout(() => {
          const node = triggerRef.current
          if (node === null) return
          const rect = node.getBoundingClientRect()
          setPosition({
            left: Math.max(12, Math.min(rect.right + 12, window.innerWidth - 308)),
            top: Math.max(12, Math.min(rect.top - 48, window.innerHeight - 268)),
          })
          setOpen(true)
          loadSummary(false)
          loadBalance(false)
        }, 180)
      }, [clearTimers, loadSummary, loadBalance])
      const hide = useCallback(() => {
        clearTimers()
        closeTimer.current = window.setTimeout(() => setOpen(false), 240)
      }, [clearTimers])
      const keepOpen = useCallback(() => {
        if (closeTimer.current !== 0) window.clearTimeout(closeTimer.current)
        closeTimer.current = 0
      }, [])
      useEffect(() => () => clearTimers(), [clearTimers])
      useEffect(() => {
        if (!open) return undefined
        const close = () => setOpen(false)
        window.addEventListener('scroll', close, true)
        window.addEventListener('resize', close)
        return () => {
          window.removeEventListener('scroll', close, true)
          window.removeEventListener('resize', close)
        }
      }, [open])
      const icon = h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        'aria-hidden': 'true', focusable: 'false',
      },
      h('rect', { x: 3.5, y: 12.5, width: 3.4, height: 8, rx: 1.2, fill: 'currentColor', opacity: 0.5 }),
      h('rect', { x: 10.3, y: 9, width: 3.4, height: 11.5, rx: 1.2, fill: 'currentColor', opacity: 0.75 }),
      h('rect', { x: 17.1, y: 5, width: 3.4, height: 15.5, rx: 1.2, fill: 'currentColor' }),
      )
      return h('span', {
        ref: triggerRef,
        className: 'du-entry' + (active ? ' du-entry-active' : ''),
        onMouseEnter: show,
        onMouseLeave: hide,
        onFocus: show,
        onBlur: hide,
        onClick: () => setOpen(false),
      }, icon,
      balanceLow ? h('span', { className: 'du-entry-dot', title: t('balance.lowTitle') }) : null,
      open && position !== null
        ? h(Portal, {
            onKeyDown: (event) => {
              if (event.key === 'Escape') setOpen(false)
            },
          }, h(HoverCard, {
            position,
            store,
            t,
            loadSummary,
            onEnter: keepOpen,
            onLeave: hide,
            onOpen: () => {
              setOpen(false)
              openPage()
            },
            onRetry: () => loadSummary(true),
          }))
        : null)
    }

    function SegmentTabs({ value, onChange, t }) {
      const options = [['today', 'usage.today'], ['week', 'usage.week'], ['month', 'usage.month']]
      return h('div', { className: 'du-tabs', role: 'tablist' },
        options.map(([id, key]) => h('button', {
          key: id,
          type: 'button',
          role: 'tab',
          'aria-selected': value === id,
          className: 'du-tab' + (value === id ? ' du-tab-active' : ''),
          onClick: () => onChange(id),
        }, t(key))))
    }

    const USAGE_METRICS = [
      { key: 'tokens', label: 'usage.tokens' },
      { key: 'input', label: 'usage.input' },
      { key: 'output', label: 'usage.output' },
      { key: 'cacheRead', label: 'usage.cacheRead' },
      { key: 'cacheWrite', label: 'usage.cacheWrite' },
    ]

    function UsageTable({ summary, t, onCopy }) {
      const today = summary?.periods?.today
      const week = summary?.periods?.week
      const month = summary?.periods?.month
      const yesterday = summary?.periods?.yesterday
      const periods = [today, week, month]
      const hasData = period => period !== undefined && period !== null && period.tokens > 0
      const numberButton = (period, metric, key) => {
        if (!hasData(period)) return '—'
        const value = typeof period[metric.key] === 'number' ? period[metric.key] : 0
        return h('button', {
          type: 'button',
          className: 'du-usage-num',
          title: numberTitle(value, t),
          'aria-label': `${t('usage.copyNumber')}: ${formatAmount(value, t)}`,
          onClick: () => onCopy(key, value),
        }, formatAmount(value, t))
      }
      const numberCell = (period, metric, key) => h('td', { className: 'num' }, numberButton(period, metric, key))
      return h('div', { className: 'du-usage-table-wrap' },
        h('table', { className: 'du-usage-table', 'aria-label': t('usage.title') },
          h('colgroup', null, [20, 21, 21, 21, 17].map((width, index) => h('col', {
            key: index,
            style: { width: `${width}%` },
          }))),
          h('thead', null, h('tr', null,
            h('th', null, t('usage.metric')),
            h('th', { className: 'num' }, t('usage.today')),
            h('th', { className: 'num' }, t('usage.week')),
            h('th', { className: 'num' }, t('usage.month')),
            h('th', { className: 'num', title: t('usage.shareTitle') }, t('usage.share')),
          )),
          h('tbody', null, USAGE_METRICS.map(metric => {
            const todayValue = hasData(today) && typeof today[metric.key] === 'number' ? today[metric.key] : undefined
            const yesterdayValue = yesterday && typeof yesterday[metric.key] === 'number' ? yesterday[metric.key] : undefined
            const delta = todayValue === undefined ? { text: '—', tone: '' } : deltaInfo(todayValue, yesterdayValue)
            const yesterdayTitle = yesterdayValue === undefined
              ? '—'
              : t('usage.sameTimeYesterday', { value: formatAmount(yesterdayValue, t) })
            const showDelta = delta.text !== '—'
            const share = todayValue === undefined
              ? '—'
              : metric.key === 'tokens'
                ? '100%'
                : shareText(todayValue, today.tokens)
            return h('tr', {
              key: metric.key,
              className: metric.key === 'tokens' ? 'du-usage-total' : undefined,
            },
            h('td', { className: 'du-usage-label', title: t(metric.label) }, t(metric.label)),
            h('td', { className: 'num' },
              numberButton(today, metric, `today-${metric.key}`),
              showDelta
                ? h('span', { className: `du-delta ${delta.tone}`, title: yesterdayTitle }, delta.text)
                : null,
            ),
            numberCell(week, metric, `week-${metric.key}`),
            numberCell(month, metric, `month-${metric.key}`),
            h('td', { className: 'num' }, share),
            )
          })),
        ),
      )
    }

    const CACHE_COLORS = {
      hit: 'var(--dsw-alias-brand-primary)',
      miss: 'var(--dsw-alias-state-warn-primary)',
      input: 'var(--dsw-alias-label-secondary)',
      output: 'var(--dsw-alias-state-success-primary)',
      cache: 'var(--dsw-alias-brand-primary)',
    }

    function CacheDonut({ period, t, onCopy }) {
      const [mode, setMode] = useState('hit')
      const hit = typeof period?.cacheRead === 'number' ? period.cacheRead : 0
      const input = typeof period?.input === 'number' ? period.input : 0
      const output = typeof period?.output === 'number' ? period.output : 0
      const cacheWrite = typeof period?.cacheWrite === 'number' ? period.cacheWrite : 0
      const miss = input + cacheWrite
      const cache = hit + cacheWrite
      const sectors = mode === 'hit'
        ? [
            { key: 'hit', label: 'cache.hit', value: hit, color: CACHE_COLORS.hit },
            { key: 'miss', label: 'cache.miss', value: miss, color: CACHE_COLORS.miss },
          ]
        : [
            { key: 'input', label: 'cache.input', value: input, color: CACHE_COLORS.input },
            { key: 'output', label: 'cache.output', value: output, color: CACHE_COLORS.output },
            { key: 'cache', label: 'cache.cache', value: cache, color: CACHE_COLORS.cache },
          ]
      const total = sectors.reduce((sum, sector) => sum + sector.value, 0)
      const rate = cacheHitRate(period)
      const radius = 48
      const stroke = 16
      const circumference = 2 * Math.PI * radius
      let offset = 0
      const arcNodes = sectors.map(sector => {
        const length = total > 0 ? (sector.value / total) * circumference : 0
        const node = h('circle', {
          key: sector.key,
          cx: 64,
          cy: 64,
          r: radius,
          fill: 'none',
          strokeWidth: stroke,
          strokeDasharray: `${length} ${circumference - length}`,
          strokeDashoffset: -offset,
          transform: 'rotate(-90 64 64)',
          style: { stroke: sector.color },
        })
        offset += length
        return node
      })
      const centerLabel = mode === 'hit' ? t('cache.rate') : t('usage.tokens')
      const centerValue = mode === 'hit'
        ? rate === null ? '—' : `${Math.round(rate)}%`
        : formatAmount(period?.tokens ?? total, t)
      const saved = typeof period?.cacheSavedCny === 'number' ? period.cacheSavedCny : undefined
      return h('section', { className: 'du-cache' },
        h('div', { className: 'du-cache-head' },
          h('h3', { className: 'du-detail-title' }, t('cache.title')),
          h('div', { className: 'du-tabs du-cache-modes', role: 'tablist' },
            h('button', {
              type: 'button',
              role: 'tab',
              'aria-selected': mode === 'hit',
              className: 'du-tab' + (mode === 'hit' ? ' du-tab-active' : ''),
              onClick: () => setMode('hit'),
            }, t('cache.modeHit')),
            h('button', {
              type: 'button',
              role: 'tab',
              'aria-selected': mode === 'split',
              className: 'du-tab' + (mode === 'split' ? ' du-tab-active' : ''),
              onClick: () => setMode('split'),
            }, t('cache.modeSplit')),
          ),
        ),
        total > 0
          ? h('div', { className: 'du-cache-body' },
              h('svg', {
                className: 'du-donut',
                viewBox: '0 0 128 128',
                role: 'img',
                'aria-label': mode === 'hit'
                  ? t('cache.aria', {
                      rate: rate === null ? '—' : `${Math.round(rate)}%`,
                      hit: formatAmount(hit, t),
                      miss: formatAmount(miss, t),
                    })
                  : `${t('cache.title')} ${sectors.map(sector => `${t(sector.label)} ${formatAmount(sector.value, t)}`).join(', ')}`,
              },
              h('circle', {
                cx: 64,
                cy: 64,
                r: radius,
                fill: 'none',
                strokeWidth: stroke,
                style: { stroke: 'var(--dsw-alias-bg-layer-2)' },
              }),
              arcNodes,
              h('text', { className: 'du-donut-rate', x: 64, y: 62, textAnchor: 'middle' }, centerValue),
              h('text', { className: 'du-donut-caption', x: 64, y: 80, textAnchor: 'middle' }, centerLabel),
              ),
              h('div', { className: 'du-cache-legend' },
                sectors.map(sector => h('div', { key: sector.key, className: 'du-cache-legend-row' },
                  h('span', { className: 'du-cache-swatch', style: { background: sector.color } }),
                  h('span', { className: 'du-cache-legend-label' }, t(sector.label)),
                  h('button', {
                    type: 'button',
                    className: 'du-cache-legend-value',
                    title: numberTitle(sector.value, t),
                    onClick: () => onCopy(`cache-${sector.key}`, sector.value),
                  }, formatAmount(sector.value, t)),
                  h('span', { className: 'du-cache-share' }, shareText(sector.value, total)),
                )),
              ),
            )
          : h('div', { className: 'du-cache-empty', title: t('cache.empty') }, '—'),
        h('div', { className: 'du-cache-saved' },
          h('span', null, t('cache.saved')),
          h('b', { title: typeof saved === 'number' && saved > 0 ? cny(saved) : '—' },
            typeof saved === 'number' && saved > 0 ? cny(saved) : '—'),
        ),
      )
    }

    function ModelTable({ period, t }) {
      const rows = Array.isArray(period.models) ? period.models : []
      if (rows.length === 0) return h('div', { className: 'du-skeleton' }, t('models.empty'))
      return h('div', { className: 'du-table-wrap' },
        h('table', { className: 'du-table' },
          h('thead', null, h('tr', null,
            h('th', null, t('models.model')),
            h('th', { className: 'num' }, t('models.tokens')),
            h('th', { className: 'num' }, t('models.cost')),
          )),
          h('tbody', null, rows.map((row) => h('tr', { key: `${row.provider}/${row.model}` },
            h('td', { className: 'truncate', title: `${row.provider}/${row.model}` }, row.label ?? row.model),
            h('td', { className: 'num' }, group(row.tokens)),
            h('td', { className: 'num' }, row.priced === true ? cny(row.costCny) : '—'),
          ))),
        ))
    }

    function buildSessionTree(rows) {
      const list = rows.filter(row => row !== null && typeof row === 'object' && typeof row.id === 'string')
      const byId = new Map(list.map(row => [row.id, row]))
      const children = new Map()
      const roots = []
      for (const row of list) {
        const parent = typeof row.parentSession === 'string' && row.parentSession !== row.id && byId.has(row.parentSession)
          ? row.parentSession
          : null
        if (parent === null) {
          roots.push(row)
        } else {
          const bucket = children.get(parent) ?? []
          bucket.push(row)
          children.set(parent, bucket)
        }
      }
      const totals = new Map()
      const totalOf = (row, stack) => {
        const memo = totals.get(row.id)
        if (memo !== undefined) return memo
        if (stack.has(row.id)) {
          return {
            tokens: row.tokens ?? 0,
            costCny: row.costCny ?? 0,
            pricedTokens: row.pricedTokens ?? 0,
            unpricedTokens: row.unpricedTokens ?? 0,
            lastAt: row.lastAt ?? 0,
          }
        }
        stack.add(row.id)
        let total = {
          tokens: row.tokens ?? 0,
          costCny: row.costCny ?? 0,
          pricedTokens: row.pricedTokens ?? 0,
          unpricedTokens: row.unpricedTokens ?? 0,
          lastAt: row.lastAt ?? 0,
        }
        for (const child of children.get(row.id) ?? []) {
          const childTotal = totalOf(child, stack)
          total = {
            tokens: total.tokens + childTotal.tokens,
            costCny: total.costCny + childTotal.costCny,
            pricedTokens: total.pricedTokens + childTotal.pricedTokens,
            unpricedTokens: total.unpricedTokens + childTotal.unpricedTokens,
            lastAt: Math.max(total.lastAt, childTotal.lastAt),
          }
        }
        stack.delete(row.id)
        totals.set(row.id, total)
        return total
      }
      const byTotal = (left, right) => totalOf(right, new Set()).tokens - totalOf(left, new Set()).tokens
      const rendered = []
      const visited = new Set()
      const visit = (row, depth) => {
        if (visited.has(row.id)) return
        visited.add(row.id)
        rendered.push({ row, depth, total: totalOf(row, new Set()) })
        for (const child of [...(children.get(row.id) ?? [])].sort(byTotal)) visit(child, depth + 1)
      }
      for (const root of [...roots].sort(byTotal)) visit(root, 0)
      // Cycles or a missing parent leave rows unreachable; show them as roots.
      for (const row of list) {
        if (!visited.has(row.id)) visit(row, 0)
      }
      return rendered
    }

    function SessionTable({ period, t }) {
      const rows = Array.isArray(period.sessions) ? period.sessions : []
      if (rows.length === 0) return h('div', { className: 'du-skeleton' }, t('sessions.empty'))
      const tree = buildSessionTree(rows)
      return h('div', { className: 'du-table-wrap' },
        h('table', { className: 'du-table' },
          h('thead', null, h('tr', null,
            h('th', null, t('sessions.session')),
            h('th', { className: 'num' }, t('sessions.tokens')),
            h('th', { className: 'num' }, t('sessions.cost')),
            h('th', { className: 'num' }, t('sessions.last')),
          )),
          h('tbody', null, tree.map(({ row, depth, total }) => h('tr', { key: row.id },
            h('td', { className: 'truncate', title: row.id },
              h('span', { style: depth > 0 ? { paddingLeft: `${depth * 14}px` } : undefined },
                row.title ?? row.id.slice(0, 8),
                row.origin === 'subagent' || (row.delegationDepth ?? 0) > 0
                  ? h('span', { className: 'du-chip' }, t('sessions.subagent'))
                  : null,
              ),
            ),
            h('td', { className: 'num' }, group(total.tokens)),
            h('td', { className: 'num' }, total.pricedTokens > 0 ? cny(total.costCny) : '—'),
            h('td', { className: 'num' }, timeText(total.lastAt)),
          ))),
        ))
    }

    function TurnUsageRow({
      turn: turnLocation, sessionId, t, useDocumentPortal, useChat, turnStore, ensureTurnData,
    }) {
      const Portal = useDocumentPortal()
      const [open, setOpen] = useState(false)
      const [position, setPosition] = useState(null)
      const anchorRef = useRef(null)
      const openTimer = useRef(0)
      const closeTimer = useRef(0)
      const turnData = turnLocation?.data?.get?.('turn-tail')
      const direct = turnData?.tokenUsage
      // The turn-tail data is published from the log's turn/end, so its turn is
      // the log base. Prefer it over the engine's TurnLocation numbering.
      const turnNumber = typeof turnData?.turn === 'number' ? turnData.turn : turnLocation?.turn
      const snapshot = useSyncExternalStore(turnStore.subscribe, turnStore.getSnapshot)
      const turnOrder = useChat(snapshot => snapshot.timeline.turnOrder)
      const entry = snapshot.bySession[sessionId]
      const primary = typeof turnNumber === 'number' ? entry?.turns?.[turnNumber] : undefined
      const ordinal = Array.isArray(turnOrder) ? turnOrder.indexOf(turnLocation?.turn) : -1
      const orderedFallback = ordinal >= 0 && Array.isArray(entry?.ordered) ? entry.ordered[ordinal] : undefined
      const costed = primary ?? orderedFallback
      const delegatedTokens = costed?.tokensDelegated ?? 0
      const spawned = costed?.spawned === true || (costed?.spawnedCount ?? 0) > 0
      const delegatedSources = Array.isArray(costed?.delegatedFrom) ? costed.delegatedFrom : []
      const widePopover = delegatedTokens > 0
      useEffect(() => {
        if (typeof turnNumber === 'number') ensureTurnData(sessionId, turnNumber)
      }, [ensureTurnData, entry, sessionId, turnNumber])
      const clearTimers = useCallback(() => {
        if (openTimer.current !== 0) window.clearTimeout(openTimer.current)
        if (closeTimer.current !== 0) window.clearTimeout(closeTimer.current)
        openTimer.current = 0
        closeTimer.current = 0
      }, [])
      const show = useCallback(() => {
        clearTimers()
        openTimer.current = window.setTimeout(() => {
          const node = anchorRef.current
          if (node === null) return
          const rect = node.getBoundingClientRect()
          const above = rect.top > 190
          setPosition({
            left: Math.max(12, Math.min(rect.left, window.innerWidth - (widePopover ? 456 : 260))),
            top: above ? rect.top - 8 : rect.bottom + 8,
            transform: above ? 'translateY(-100%)' : 'none',
          })
          setOpen(true)
        }, 160)
      }, [clearTimers, widePopover])
      const hide = useCallback(() => {
        clearTimers()
        closeTimer.current = window.setTimeout(() => setOpen(false), 220)
      }, [clearTimers])
      const keep = useCallback(() => {
        if (closeTimer.current !== 0) window.clearTimeout(closeTimer.current)
        closeTimer.current = 0
      }, [])
      useEffect(() => () => clearTimers(), [clearTimers])
      useEffect(() => {
        if (!open) return undefined
        const close = () => setOpen(false)
        window.addEventListener('scroll', close, true)
        window.addEventListener('resize', close)
        return () => {
          window.removeEventListener('scroll', close, true)
          window.removeEventListener('resize', close)
        }
      }, [open])
      const tokens = costed?.tokens ?? direct?.totalTokens ?? 0
      if ((costed === undefined && direct === undefined) || !(tokens > 0)) return null
      const delegationUnavailable = entry?.status === 'error'
        || (entry?.unreadableDescendants ?? 0) > 0
        || (entry?.status === 'ready' && (entry?.descendantCount ?? 0) > 0 && costed === undefined)
      const priced = costed !== undefined && costed.pricedTokens > 0
      const cost = priced ? costed.costCny : undefined
      const head = t('turn.usage', { tokens: turnTokens(tokens) })
      let text = cost === undefined ? head : `${head} · ${cny(cost)}`
      if (delegatedTokens > 0) text += t('turn.delegatedSuffix', { tokens: turnTokens(delegatedTokens) })
      const sideValue = (count, part, sidePriced) => {
        const base = `${group(count)} tok`
        return sidePriced && Number.isFinite(part) ? `${base} · ${cny(part)}` : base
      }
      const sideRows = (side) => {
        if (side === undefined || side === null) return []
        const sidePriced = Number(side.pricedTokens) > 0
        const rows = [
          { key: 'input', label: t('turn.input'), value: sideValue(side.input ?? 0, side.costs?.input, sidePriced) },
          { key: 'output', label: t('turn.output'), value: sideValue(side.output ?? 0, side.costs?.output, sidePriced) },
          { key: 'cacheRead', label: t('turn.cacheRead'), value: sideValue(side.cacheRead ?? 0, side.costs?.cacheRead, sidePriced) },
        ]
        if ((side.cacheWrite ?? 0) > 0) {
          rows.push({
            key: 'cacheWrite',
            label: t('turn.cacheWrite'),
            value: sideValue(side.cacheWrite, side.costs?.cacheWrite, sidePriced),
          })
        }
        return rows
      }
      const selfSide = costed?.self ?? {
        input: costed?.input ?? direct?.uncachedInputTokens ?? 0,
        output: costed?.output ?? direct?.outputTokens ?? 0,
        cacheRead: costed?.cacheRead ?? direct?.cacheReadTokens ?? 0,
        cacheWrite: costed?.cacheWrite ?? direct?.cacheWriteTokens ?? 0,
        tokens: costed?.tokensSelf ?? direct?.totalTokens ?? 0,
        costCny: priced ? costed?.costSelf ?? cost : undefined,
        costs: costed?.costs,
        pricedTokens: priced ? tokens : 0,
        unpricedTokens: priced ? 0 : tokens,
      }
      const delegatedSide = costed?.delegated
      const selfRows = sideRows(selfSide)
      const delegatedRows = sideRows(delegatedSide)
      const showTwoColumns = delegatedTokens > 0 && delegatedSide !== undefined
      return h('span', {
        ref: anchorRef,
        className: 'du-turn',
        tabIndex: 0,
        'aria-label': [
          text,
          spawned ? t('turn.spawned') : null,
          delegationUnavailable ? t('turn.delegatedUnavailable') : null,
        ].filter(Boolean).join(' '),
        onMouseEnter: show,
        onMouseLeave: hide,
        onFocus: show,
        onBlur: hide,
      }, text,
      spawned
        ? h('span', {
            className: 'du-turn-spawn',
            title: t('turn.spawned'),
            'aria-hidden': 'true',
          }, ' ⟳')
        : null,
      delegationUnavailable
        ? h('span', {
            className: 'du-turn-warn',
            title: t('turn.delegatedUnavailable'),
            'aria-hidden': 'true',
          }, ' *')
        : null,
      open && position !== null
        ? h(Portal, {
            onKeyDown: (event) => {
              if (event.key === 'Escape') setOpen(false)
            },
          }, h('div', {
            className: 'du-turn-pop' + (showTwoColumns ? ' du-turn-pop-wide' : ''),
            role: 'tooltip',
            style: { left: `${position.left}px`, top: `${position.top}px`, transform: position.transform },
            onMouseEnter: keep,
            onMouseLeave: hide,
            onFocus: keep,
            onBlur: hide,
          },
          h('div', { className: 'du-turn-pop-title' }, t('turn.title')),
          showTwoColumns
            ? h('div', { className: 'du-turn-cols' },
                h('div', { className: 'du-turn-col' },
                  h('div', { className: 'du-turn-col-title' }, t('turn.self')),
                  selfRows.map(row => h('div', { key: row.key, className: 'du-turn-pop-row' },
                    h('span', null, row.label),
                    h('b', null, row.value),
                  )),
                ),
                h('div', { className: 'du-turn-col' },
                  h('div', { className: 'du-turn-col-title' }, t('turn.delegatedTitle')),
                  delegatedRows.map(row => h('div', { key: row.key, className: 'du-turn-pop-row' },
                    h('span', null, row.label),
                    h('b', null, row.value),
                  )),
                ),
              )
            : selfRows.map(row => h('div', { key: row.key, className: 'du-turn-pop-row' },
                h('span', null, row.label),
                h('b', null, row.value),
              )),
          spawned ? h('div', { className: 'du-turn-pop-source' }, t('turn.spawned')) : null,
          delegatedSources.map((source, index) => {
            if (!Number.isInteger(source?.turn)) return null
            const amount = typeof source.costCny === 'number' && source.costCny > 0
              ? t('turn.delegatedFrom', { cost: cny(source.costCny), turn: source.turn })
              : t('turn.delegatedFromUnpriced', {
                  tokens: formatAmount(typeof source.tokens === 'number' ? source.tokens : 0, t),
                  turn: source.turn,
                })
            return h('div', { key: `source-${source.turn}-${index}`, className: 'du-turn-pop-source' }, amount)
          }),
          cost === undefined ? null : h('div', { className: 'du-turn-pop-row du-turn-pop-total' },
            h('span', null, t('turn.cost')),
            h('b', null, cny(cost)),
          ),
          costed?.overflow ? h('div', { className: 'du-turn-pop-note' }, t('turn.overflow')) : null,
          delegationUnavailable ? h('div', { className: 'du-turn-pop-note' }, t('turn.delegatedUnavailable')) : null,
          ))
        : null)
    }

    function BalanceTrend({ daily, history, t }) {
      const days = Array.isArray(daily) ? daily.slice(-7) : []
      if (days.length === 0) {
        return h('div', { className: 'du-balance-block' },
          h('div', { className: 'du-balance-block-head' },
            h('span', { className: 'du-balance-title' }, t('balance.trendTitle')),
          ),
          h('div', { className: 'du-muted' }, '—'),
        )
      }
      const balances = new Map()
      for (const entry of Array.isArray(history) ? history : []) {
        if (entry?.currency === 'CNY' && typeof entry.balance === 'number' && Number.isFinite(entry.balance)) {
          balances.set(entry.date, entry.balance)
        }
      }
      const points = days.map(day => ({
        date: day.date,
        spend: typeof day.costCny === 'number' && Number.isFinite(day.costCny) ? day.costCny : 0,
        balance: balances.has(day.date) ? balances.get(day.date) : undefined,
      }))
      const spends = points.map(point => point.spend)
      const balanceValues = points.map(point => point.balance).filter(value => typeof value === 'number')
      const spendMax = Math.max(1, ...spends)
      const balanceMin = balanceValues.length > 0 ? Math.min(...balanceValues) : 0
      const balanceMax = balanceValues.length > 0 ? Math.max(...balanceValues) : 0
      const balanceRange = balanceMax - balanceMin || Math.max(1, Math.abs(balanceMax) * 0.1)
      const width = 300
      const height = 140
      const padding = { left: 38, right: 42, top: 20, bottom: 24 }
      const plotWidth = width - padding.left - padding.right
      const plotHeight = height - padding.top - padding.bottom
      const xAt = (index) => days.length <= 1
        ? padding.left + plotWidth / 2
        : padding.left + (index / (days.length - 1)) * plotWidth
      const spendY = (value) => padding.top + (1 - value / spendMax) * plotHeight
      const balanceY = (value) => padding.top + (1 - (value - balanceMin) / balanceRange) * plotHeight
      const barWidth = Math.max(8, (plotWidth / days.length) * 0.52)
      const linePath = points.map((point, index) => {
        if (typeof point.balance !== 'number') return null
        const previous = points[index - 1]
        const prefix = index === 0 || typeof previous?.balance !== 'number' ? 'M' : 'L'
        return `${prefix}${xAt(index).toFixed(1)} ${balanceY(point.balance).toFixed(1)}`
      }).filter(Boolean).join(' ')
      const totalSpend = spends.reduce((sum, value) => sum + value, 0)
      return h('div', { className: 'du-balance-block' },
        h('div', { className: 'du-balance-block-head' },
          h('span', { className: 'du-balance-title' }, t('balance.trendTitle')),
          h('span', { className: 'du-trend-legend' },
            h('span', { className: 'du-legend-item' },
              h('span', { className: 'du-legend-swatch du-swatch-spend' }),
              t('balance.trendSpend'),
            ),
            h('span', { className: 'du-legend-item' },
              h('span', { className: 'du-legend-swatch du-swatch-balance' }),
              t('balance.trendBalance'),
            ),
          ),
        ),
        h('svg', {
          className: 'du-balance-trend',
          viewBox: `0 0 ${width} ${height}`,
          role: 'img',
          'aria-label': t('balance.chartAria'),
        },
        [0, 0.5, 1].map(fraction => {
          const value = spendMax * fraction
          const y = spendY(value)
          return h('g', { key: `grid-${fraction}` },
            h('line', { className: 'du-trend-grid', x1: padding.left, y1: y, x2: width - padding.right, y2: y }),
            h('text', { x: padding.left - 4, y: y + 3, textAnchor: 'end', className: 'du-trend-axis' }, cny(value)),
          )
        }),
        points.map((point, index) => point.spend > 0
          ? h('rect', {
              key: `bar-${point.date}`,
              className: 'du-trend-bar',
              x: xAt(index) - barWidth / 2,
              y: spendY(point.spend),
              width: barWidth,
              height: height - padding.bottom - spendY(point.spend),
              rx: 2,
            })
          : null),
        balanceValues.length > 0
          ? [
              h('line', {
                key: 'balance-axis',
                className: 'du-trend-axis-line',
                x1: width - padding.right,
                y1: padding.top,
                x2: width - padding.right,
                y2: height - padding.bottom,
              }),
              h('text', { key: 'balance-max', x: width - padding.right + 4, y: padding.top + 3, className: 'du-trend-axis' }, cny(balanceMax)),
              h('text', { key: 'balance-min', x: width - padding.right + 4, y: height - padding.bottom + 3, className: 'du-trend-axis' }, cny(balanceMin)),
            ]
          : null,
        linePath ? h('path', { className: 'du-trend-line', d: linePath }) : null,
        points.map((point, index) => typeof point.balance === 'number'
          ? h('circle', {
              key: `dot-${point.date}`,
              className: 'du-trend-dot',
              cx: xAt(index),
              cy: balanceY(point.balance),
              r: 2.4,
            }, h('title', null, `${point.date} · ${cny(point.balance)}`))
          : null),
        points.map((point, index) => h('text', {
          key: `label-${point.date}`,
          x: xAt(index),
          y: height - 8,
          textAnchor: index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle',
          className: 'du-trend-axis',
        }, shortDate(point.date))),
        ),
        balanceValues.length === 0 ? h('div', { className: 'du-muted' }, t('balance.trendEmpty')) : null,
        totalSpend <= 0 ? h('div', { className: 'du-muted' }, t('balance.trendSpendEmpty')) : null,
      )
    }

    function BalanceDays({ daily, balance, t }) {
      const days = Array.isArray(daily) ? daily.slice(-7) : []
      let firstActive = -1
      for (let index = 0; index < days.length; index += 1) {
        if ((days[index].tokens ?? 0) > 0) {
          firstActive = index
          break
        }
      }
      const count = firstActive >= 0 ? days.length - firstActive : 0
      const total = firstActive >= 0
        ? days.slice(firstActive).reduce((sum, day) => sum + (typeof day.costCny === 'number' ? day.costCny : 0), 0)
        : 0
      const average = count > 0 ? total / count : null
      const daysLeft = balance !== undefined && average !== null && average > 0 ? balance / average : null
      const value = balance === undefined || average === null || daysLeft === null
        ? '—'
        : daysLeft < 1
          ? t('balance.daysLessThanOne')
          : t('balance.daysValue', { days: Math.floor(daysLeft) })
      const warning = daysLeft !== null && daysLeft < 3
      return h('div', { className: 'du-balance-block du-inline-stat' },
        h('div', null,
          h('div', { className: 'du-balance-title' }, t('balance.daysTitle')),
          h('div', { className: 'du-muted' },
            balance === undefined
              ? t('balance.noCny')
              : t('balance.daysAverage', { cost: average === null ? '—' : cny(average) }),
          ),
        ),
        h('div', { className: 'du-balance-value' + (warning ? ' du-balance-warning' : '') }, value),
      )
    }

    function TodayShare({ today, balance, t }) {
      const cost = typeof today?.costCny === 'number' ? today.costCny : undefined
      const percent = cost !== undefined && balance !== undefined && balance > 0
        ? (cost / balance) * 100
        : null
      const display = percent === null ? '—' : `${trimDecimal(percent.toFixed(1))}%`
      const width = percent === null ? 0 : Math.max(0, Math.min(100, percent))
      return h('div', { className: 'du-balance-block' },
        h('div', { className: 'du-balance-block-head' },
          h('span', { className: 'du-balance-title' }, t('balance.shareTitle')),
          h('span', { className: 'du-balance-value' }, display),
        ),
        h('div', { className: 'du-share-track' },
          h('div', { className: 'du-share-fill', style: { width: `${width}%` } }),
        ),
        balance === undefined ? h('div', { className: 'du-muted' }, t('balance.noCny')) : null,
      )
    }

    function ModelShare({ today, t }) {
      const models = Array.isArray(today?.models) ? today.models : []
      if (models.length === 0) {
        return h('div', { className: 'du-balance-block' },
          h('div', { className: 'du-balance-title' }, t('balance.modelsTitle')),
          h('div', { className: 'du-muted' }, t('balance.modelsEmpty')),
        )
      }
      const total = typeof today?.tokens === 'number' && today.tokens > 0
        ? today.tokens
        : models.reduce((sum, model) => sum + (typeof model.tokens === 'number' ? model.tokens : 0), 0)
      const sorted = [...models].sort((left, right) => (right.tokens ?? 0) - (left.tokens ?? 0))
      const rows = sorted.slice(0, 4)
      const rest = sorted.slice(4)
      if (rest.length > 0) {
        const tokens = rest.reduce((sum, model) => sum + (typeof model.tokens === 'number' ? model.tokens : 0), 0)
        const allPriced = rest.every(model => model.priced === true)
        const cost = allPriced
          ? rest.reduce((sum, model) => sum + (model.costCny ?? 0), 0)
          : 0
        rows.push({
          label: t('balance.modelsOther'),
          tokens,
          costCny: cost,
          priced: allPriced,
        })
      }
      return h('div', { className: 'du-balance-block' },
        h('div', { className: 'du-balance-title' }, t('balance.modelsTitle')),
        rows.map((model, index) => {
          const tokens = typeof model.tokens === 'number' ? model.tokens : 0
          const share = total > 0 ? (tokens / total) * 100 : 0
          const label = model.label ?? model.model ?? '—'
          return h('div', { key: `${label}-${index}`, className: 'du-model-share' },
            h('div', { className: 'du-model-share-head' },
              h('span', { className: 'du-model-share-name', title: label }, label),
              h('span', { className: 'du-model-share-token' }, formatAmount(tokens, t)),
              h('span', { className: 'du-model-share-cost' }, model.priced === true ? cny(model.costCny) : '—'),
            ),
            h('div', { className: 'du-model-share-track' },
              h('div', { className: 'du-model-share-fill', style: { width: `${Math.max(0, Math.min(100, share))}%` } }),
            ),
          )
        }),
      )
    }

    function ThresholdControl({ summary, t, saveSettings, onSaved }) {
      const [draft, setDraft] = useState(String(summary?.settings?.thresholdCny ?? 50))
      const [saving, setSaving] = useState(false)
      const [message, setMessage] = useState(null)
      useEffect(() => {
        setDraft(String(summary?.settings?.thresholdCny ?? 50))
      }, [summary?.settings?.thresholdCny])
      const save = async () => {
        const value = Number(draft)
        if (!Number.isFinite(value) || value < 0 || value > 1e9) {
          setMessage({ tone: 'warn', key: 'balance.thresholdFailed' })
          return
        }
        setSaving(true)
        setMessage(null)
        try {
          const result = await saveSettings({ thresholdCny: value })
          if (result?.status === 'ok') {
            setMessage({ tone: 'success', key: 'balance.thresholdSaved' })
            await onSaved()
          } else {
            setMessage({ tone: 'warn', key: 'balance.thresholdFailed' })
          }
        } catch {
          setMessage({ tone: 'warn', key: 'balance.thresholdFailed' })
        } finally {
          setSaving(false)
        }
      }
      return h('div', { className: 'du-balance-block' },
        h('div', { className: 'du-balance-title' }, t('balance.thresholdTitle')),
        h('div', { className: 'du-threshold-row' },
          h('span', { className: 'du-threshold-currency' }, '¥'),
          h('input', {
            type: 'number',
            min: 0,
            step: 1,
            value: draft,
            'aria-label': t('balance.thresholdTitle'),
            onChange: (event) => setDraft(event.target.value),
          }),
          h('button', {
            type: 'button',
            className: 'du-btn',
            disabled: saving,
            onClick: save,
          }, saving ? t('loading') : t('balance.thresholdSave')),
        ),
        message
          ? h('div', {
              className: message.tone === 'success' ? 'du-muted du-success' : 'du-warn',
            }, t(message.key))
          : null,
      )
    }

    function BalanceCard({
      store, t, loadBalance, saveSettings, onSettingsSaved, summary, calibrating, message, apiKeyMissing, onCalibrate, onReset,
    }) {
      const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot)
      const balance = snapshot.balance
      const error = snapshot.balanceError
      const loading = snapshot.balanceLoading
      const cnyWallet = cnyWalletOf(balance)
      const balanceCny = cnyBalanceOf(balance)
      const thresholdCny = summary?.settings?.thresholdCny ?? 50
      const lowBalance = cnyWallet !== undefined && Number(cnyWallet.total) < thresholdCny
      const balanceHistory = Array.isArray(balance?.history)
        ? balance.history
        : (summary?.balanceHistory ?? [])
      useEffect(() => {
        loadBalance(false)
      }, [loadBalance])
      return h('section', { className: 'du-card', 'aria-busy': loading },
        h('div', { className: 'du-card-head' },
          h('h2', { className: 'du-section-title' }, t('balance.title'), h('span', { className: 'du-tag' }, t('balance.tag'))),
          loading ? h('span', { className: 'du-muted' }, t('loading')) : null,
        ),
        error
          ? h('div', null,
              h('p', { className: 'du-error' }, t(balanceErrorKey(error.code))),
              h('button', { type: 'button', className: 'du-btn', onClick: () => loadBalance(true) }, t('retry')),
            )
          : balance
            ? h('div', null,
                (balance.wallets ?? []).length === 0
                  ? h('p', { className: 'du-muted' }, t('balance.empty'))
                  : (balance.wallets ?? []).map((wallet, index) => h('div', { key: `${wallet.currency}-${index}`, className: 'du-wallet' },
                      h('div', null,
                        h('div', {
                          className: 'du-wallet-total' + (wallet.currency === 'CNY' && lowBalance ? ' du-wallet-low' : ''),
                        }, `${wallet.currency === 'USD' ? '$' : '¥'}${walletText(wallet.total)}`),
                        h('div', { className: 'du-muted' }, t('balance.total')),
                      ),
                      h('div', { className: 'du-wallet-sub' },
                        h('span', null, `${t('balance.granted')} `, h('b', null, `${wallet.currency === 'USD' ? '$' : '¥'}${walletText(wallet.granted)}`)),
                        h('span', null, `${t('balance.toppedUp')} `, h('b', null, `${wallet.currency === 'USD' ? '$' : '¥'}${walletText(wallet.toppedUp)}`)),
                      ),
                    )),
                balance.isAvailable === false ? h('p', { className: 'du-warn' }, t('balance.unavailableFlag')) : null,
                h('p', { className: 'du-muted' }, t('balance.updated', { time: timeText(balance.fetchedAt) })),
              )
            : h('div', { className: 'du-skeleton' }, t('balance.loading')),
        lowBalance ? h('p', { className: 'du-warn' }, t('balance.thresholdLow')) : null,
        h('div', { className: 'du-balance-insights' },
          h(BalanceTrend, { daily: summary?.daily, history: balanceHistory, t }),
          h(BalanceDays, { daily: summary?.daily, balance: balanceCny, t }),
          h(TodayShare, { today: summary?.periods?.today, balance: balanceCny, t }),
          h(ThresholdControl, { summary, t, saveSettings, onSaved: onSettingsSaved }),
        ),
        h('div', { className: 'du-cal' },
          h('div', { className: 'du-cal-head' },
            h('div', { className: 'du-cal-actions' },
              summary?.calibration
                ? h(CalibrationBadge, { calibration: summary.calibration, t, withNote: true })
                : h('span', { title: apiKeyMissing ? t('balance.noKey') : undefined },
                    h('button', {
                      type: 'button',
                      className: 'du-btn',
                      disabled: calibrating || summary === null || apiKeyMissing,
                      onClick: onCalibrate,
                    }, calibrating ? t('calibration.busy') : summary?.baseline ? t('calibration.actionAgain') : t('calibration.action')),
                  ),
              summary?.baseline || summary?.calibration
                ? h('button', {
                    type: 'button',
                    className: 'du-link',
                    disabled: calibrating,
                    onClick: onReset,
                  }, t('calibration.reset'))
                : null,
            ),
          ),
          summary?.baseline && !summary?.calibration
            ? h('p', { className: 'du-muted' }, t('calibration.baselineAt', { time: timeText(summary.baseline.at) }))
            : null,
          apiKeyMissing ? h('p', { className: 'du-muted' }, t('calibration.noKey')) : null,
          message ? h('p', { className: `du-cal-message du-${message.tone}` }, t(message.key, message.params)) : null,
        ),
      )
    }

    function UsageCard({ summary, t }) {
      const [copied, setCopied] = useState(null)
      const copiedTimer = useRef(0)
      const copyNumber = useCallback(async (key, value) => {
        const text = group(value)
        let ok = false
        try {
          if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText !== undefined) {
            await navigator.clipboard.writeText(text)
            ok = true
          }
        } catch {
          ok = false
        }
        if (!ok) {
          try {
            const area = document.createElement('textarea')
            area.value = text
            area.style.position = 'fixed'
            area.style.opacity = '0'
            document.body.appendChild(area)
            area.focus()
            area.select()
            ok = document.execCommand('copy')
            area.remove()
          } catch {
            ok = false
          }
        }
        setCopied({ key, ok })
        if (copiedTimer.current !== 0) window.clearTimeout(copiedTimer.current)
        copiedTimer.current = window.setTimeout(() => setCopied(null), 1500)
      }, [])
      useEffect(() => () => {
        if (copiedTimer.current !== 0) window.clearTimeout(copiedTimer.current)
      }, [])
      const exportCsv = () => {
        if (summary?.periods === undefined) return
        const periods = ['today', 'week', 'month'].map(key => summary.periods[key])
        const header = [
          t('usage.metric'),
          t('usage.today'),
          t('usage.week'),
          t('usage.month'),
          t('usage.shareToday'),
          t('usage.shareWeek'),
          t('usage.shareMonth'),
        ]
        const rows = [header]
        for (const metric of USAGE_METRICS) {
          const values = periods.map(period => (period && period.tokens > 0
            ? String(period[metric.key] ?? 0)
            : '—'))
          const shares = periods.map(period => {
            if (!(period && period.tokens > 0)) return '—'
            return metric.key === 'tokens' ? '100%' : shareText(period[metric.key], period.tokens)
          })
          rows.push([t(metric.label), ...values, ...shares])
        }
        const csv = '\uFEFF' + rows
          .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
          .join('\r\n')
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `usage-${new Date().toISOString().slice(0, 10)}.csv`
        document.body.appendChild(link)
        link.click()
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 0)
      }
      const periods = summary?.periods
      const hasUnpriced = ['today', 'week', 'month'].some(key => (periods?.[key]?.unpricedTokens ?? 0) > 0)
      return h('section', { className: 'du-card' },
        h('div', { className: 'du-card-head' },
          h('h2', { className: 'du-section-title' }, t('usage.title')),
          h('div', { className: 'du-card-tools' },
            copied ? h('span', { className: 'du-copied' }, copied.ok ? t('usage.copied') : t('usage.copyFailed')) : null,
            h(CalibrationBadge, { calibration: summary?.calibration ?? null, t, withNote: true }),
            h('button', {
              type: 'button',
              className: 'du-btn',
              disabled: summary === null || periods === undefined,
              onClick: exportCsv,
            }, t('usage.export')),
          ),
        ),
        summary
          ? h('div', null,
              h(UsageTable, { summary, t, onCopy: copyNumber }),
              h('div', { className: 'du-usage-costs' },
                h('span', null, t('usage.cost')),
                ['today', 'week', 'month'].map(key => h('span', { key },
                  `${t('usage.' + key)} `,
                  h('b', null, periods?.[key]?.tokens > 0 ? cny(periods[key].costCny) : '—'),
                )),
              ),
              hasUnpriced ? h('p', { className: 'du-warn' }, t('usage.unpricedAny')) : null,
              h(CacheDonut, { period: periods?.today, t, onCopy: copyNumber }),
              h(ModelShare, { today: summary?.periods?.today, t }),
            )
          : h('div', { className: 'du-skeleton' }, t('loading')),
      )
    }

    function UsagePage({
      store, t, loadSummary, loadBalance, onBack, calibrateRequest, resetCalibration, saveSettings, clearTurns,
    }) {
      const [period, setPeriod] = useState('today')
      const [calibrating, setCalibrating] = useState(false)
      const [calibrationMessage, setCalibrationMessage] = useState(null)
      const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot)
      const summary = snapshot.summary
      const summaryError = snapshot.summaryError
      const loading = snapshot.summaryLoading || snapshot.balanceLoading
      const apiKeyMissing = snapshot.balanceError?.code === 'no-key'
      useEffect(() => {
        loadSummary(false)
        loadBalance(false)
        const onFocus = () => {
          loadSummary(false)
          loadBalance(false)
        }
        window.addEventListener('focus', onFocus)
        return () => window.removeEventListener('focus', onFocus)
      }, [loadSummary, loadBalance])
      const selected = summary?.periods?.[period]
      const refresh = () => {
        loadSummary(true)
        loadBalance(true)
      }
      const runCalibration = async () => {
        if (calibrating) return
        setCalibrating(true)
        setCalibrationMessage(null)
        try {
          const value = await calibrateRequest()
          if (value?.status === 'baseline-created') {
            setCalibrationMessage({ tone: 'info', key: 'calibration.baselineCreated' })
            await loadSummary(true)
            clearTurns()
          } else if (value?.status === 'ok') {
            setCalibrationMessage({
              tone: 'success',
              key: 'calibration.ok',
              params: { coefficient: coefficientText(value.coefficient) },
            })
            await loadSummary(true)
            clearTurns()
          } else if (value?.status === 'topped-up') {
            setCalibrationMessage({ tone: 'warn', key: 'calibration.toppedUp' })
          } else if (value?.status === 'insufficient') {
            setCalibrationMessage({ tone: 'warn', key: 'calibration.insufficient' })
          } else if (value?.status === 'no-balance') {
            setCalibrationMessage({
              tone: 'error',
              key: 'calibration.noBalance',
              params: { reason: t(calibrationReasonKey(value.reason)) },
            })
          } else if (value?.status === 'storage-error') {
            setCalibrationMessage({ tone: 'error', key: 'calibration.storageError' })
          } else {
            setCalibrationMessage({ tone: 'error', key: 'calibration.failed' })
          }
        } catch {
          setCalibrationMessage({ tone: 'error', key: 'calibration.failed' })
        } finally {
          setCalibrating(false)
        }
      }
      const runReset = async () => {
        if (calibrating) return
        setCalibrating(true)
        setCalibrationMessage(null)
        try {
          const value = await resetCalibration()
          if (value?.status === 'reset') {
            setCalibrationMessage({ tone: 'info', key: 'calibration.resetDone' })
            await loadSummary(true)
            clearTurns()
          } else {
            setCalibrationMessage({ tone: 'error', key: 'calibration.resetFailed' })
          }
        } catch {
          setCalibrationMessage({ tone: 'error', key: 'calibration.resetFailed' })
        } finally {
          setCalibrating(false)
        }
      }
      return h('div', { className: 'du-page' },
        h('header', { className: 'du-header' },
          h('div', null,
            h('h1', { className: 'du-title' }, t('page.title')),
            h('p', { className: 'du-subtitle' }, t('page.subtitle')),
          ),
          h('div', { className: 'du-actions' },
            h('button', { type: 'button', className: 'du-btn', onClick: onBack }, t('page.back')),
            h('button', { type: 'button', className: 'du-btn du-btn-primary', disabled: loading, onClick: refresh }, t('page.refresh')),
          ),
        ),
        h('div', { className: 'du-grid' },
          h(BalanceCard, {
            store,
            t,
            loadBalance,
            summary,
            calibrating,
            message: calibrationMessage,
            apiKeyMissing,
            saveSettings,
            onSettingsSaved: () => loadSummary(true),
            onCalibrate: runCalibration,
            onReset: runReset,
          }),
          summaryError
            ? h('section', { className: 'du-card' },
                h('h2', { className: 'du-section-title' }, t('usage.title')),
                h('p', { className: 'du-error' }, summaryError.code === 'connection' ? t('error.connection') : t('error.failed')),
                h('button', { type: 'button', className: 'du-btn', onClick: () => loadSummary(true) }, t('retry')),
              )
            : h(UsageCard, { summary, t }),
        ),
        summary && summary.periods?.today
          ? h('section', { className: 'du-card', style: { marginBottom: '16px' } },
              h('div', { className: 'du-card-head' },
                h('h2', { className: 'du-section-title' }, t('hourly.title')),
              ),
              h(HourlyBars, { hourly: summary.periods.today.hourly, t }),
            )
          : null,
        summary && Array.isArray(summary.daily)
          ? h('section', { className: 'du-card', style: { marginBottom: '16px' } },
              h('div', { className: 'du-card-head' },
                h('h2', { className: 'du-section-title' }, t('daily.title')),
                h('span', { className: 'du-muted' }, t('daily.total', {
                  value: group(summary.daily.reduce((sum, day) => sum + (day.tokens ?? 0), 0)),
                })),
              ),
              h(DailyLineChart, { daily: summary.daily, t }),
            )
          : null,
        summary
          ? h('div', { className: 'du-detail-head' },
              h('h2', { className: 'du-detail-title' }, t('usage.detailTitle')),
              h(SegmentTabs, { value: period, onChange: setPeriod, t }),
            )
          : null,
        summary
          ? h('div', { className: 'du-grid' },
              h('section', { className: 'du-card' },
                h('h2', { className: 'du-section-title' }, t('models.title')),
                h(ModelTable, { period: selected ?? summary.periods.today, t }),
              ),
              h('section', { className: 'du-card' },
                h('h2', { className: 'du-section-title' }, t('sessions.title')),
                h(SessionTable, { period: selected ?? summary.periods.today, t }),
              ),
            )
          : null,
        h('div', { className: 'du-note' },
          h('p', null, t('note.scope')),
          summary ? h('p', null, t('note.price')) : null,
          summary?.calibration ? h('p', null, t('note.calibration')) : null,
          summary && summary.unreadableSessions?.length > 0
            ? h('p', { className: 'du-warn' }, t('note.unreadable', { count: summary.unreadableSessions.length }))
            : null,
          summary ? h('p', null, t('note.updated', { time: timeText(summary.generatedAt) })) : null,
        ),
      )
    }

    return {
      inject: ['slots', 'locale', 'layout', 'connection'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh: DICTIONARIES.zh, en: DICTIONARIES.en }), 'balance-and-usage: dictionaries')
        ctx.effect(() => {
          const style = document.createElement('style')
          style.setAttribute('data-plugin', PACKAGE)
          style.textContent = CSS
          document.head.appendChild(style)
          return () => style.remove()
        }, 'balance-and-usage: styles')
        const t = ctx.locale.bind(NS)
        const lifetime = new AbortController()
        ctx.effect(() => () => lifetime.abort(), 'balance-and-usage: requests')

        let snapshot = {
          summary: null,
          summaryAt: 0,
          summaryLoading: false,
          summaryError: null,
          balance: null,
          balanceAt: 0,
          balanceLoading: false,
          balanceError: null,
        }
        const listeners = new Set()
        const emit = () => {
          for (const listener of [...listeners]) listener()
        }
        const update = (patch) => {
          snapshot = { ...snapshot, ...patch }
          emit()
        }
        const store = {
          getSnapshot: () => snapshot,
          subscribe: (listener) => {
            listeners.add(listener)
            return () => { listeners.delete(listener) }
          },
        }

        const call = async (method, payload) => {
          const result = await ctx.connection.rpc.call(CHANNEL, method, payload, lifetime.signal)
          if (result === null || typeof result !== 'object' || result.ok !== true) {
            const error = new Error(result?.error?.message ?? 'RPC request failed')
            error.code = result?.error?.code
            throw error
          }
          return result.value
        }
        const calibrateRequest = () => call('calibrate', {})
        const resetCalibration = () => call('reset-calibration', {})
        const saveSettings = (payload) => call('set-settings', payload)

        let turnSnapshot = { bySession: {} }
        let turnEpoch = 0
        const turnListeners = new Set()
        const emitTurns = () => {
          for (const listener of [...turnListeners]) listener()
        }
        const updateTurnSession = (sessionId, patch) => {
          const current = turnSnapshot.bySession[sessionId] ?? {}
          turnSnapshot = {
            ...turnSnapshot,
            bySession: { ...turnSnapshot.bySession, [sessionId]: { ...current, ...patch } },
          }
          emitTurns()
        }
        const turnStore = {
          getSnapshot: () => turnSnapshot,
          subscribe: (listener) => {
            turnListeners.add(listener)
            return () => { turnListeners.delete(listener) }
          },
        }
        const clearTurns = () => {
          turnEpoch += 1
          turnSnapshot = { bySession: {} }
          emitTurns()
        }
        const ensureTurnData = (sessionId, turn) => {
          if (typeof sessionId !== 'string' || !Number.isInteger(turn)) return
          const current = turnSnapshot.bySession[sessionId]
          if (current !== undefined) {
            if (current.loading === true) return
            if (current.turns?.[turn] !== undefined) return
            if (current.missing?.includes(turn)) return
          }
          const missingBefore = current?.missing ?? []
          const epoch = turnEpoch
          updateTurnSession(sessionId, { loading: true, error: null })
          call('turns', { sessionId }).then((value) => {
            if (lifetime.signal.aborted || epoch !== turnEpoch) return
            if (value?.status === 'ok') {
              const turns = {}
              const ordered = []
              for (const item of value.turns ?? []) {
                if (item !== null && typeof item === 'object' && Number.isInteger(item.turn)) {
                  turns[item.turn] = item
                  ordered.push(item)
                }
              }
              ordered.sort((left, right) => left.turn - right.turn)
              const missing = [...new Set([...missingBefore, turn])].filter(candidate => turns[candidate] === undefined)
              updateTurnSession(sessionId, {
                status: 'ready',
                turns,
                ordered,
                descendantCount: Number.isInteger(value.descendantCount) ? value.descendantCount : 0,
                unreadableDescendants: Array.isArray(value.unreadableDescendants) ? value.unreadableDescendants.length : 0,
                missing,
                loading: false,
                error: null,
              })
            } else {
              updateTurnSession(sessionId, {
                status: 'error',
                loading: false,
                error: value?.code ?? 'failed',
                missing: [...new Set([...missingBefore, turn])],
              })
            }
          }).catch(() => {
            if (lifetime.signal.aborted || epoch !== turnEpoch) return
            updateTurnSession(sessionId, {
              status: 'error',
              loading: false,
              error: 'connection',
              missing: [...new Set([...missingBefore, turn])],
            })
          })
        }

        let summaryRequest = null
        let summaryGeneration = 0
        const loadSummary = (force) => {
          if (lifetime.signal.aborted) return Promise.resolve()
          if (!force && snapshot.summary !== null && Date.now() - snapshot.summaryAt < 15_000) return Promise.resolve()
          if (!force && summaryRequest !== null) return summaryRequest
          const generation = ++summaryGeneration
          update({ summaryLoading: true })
          const request = (async () => {
            try {
              const value = await call('summary', {
                timezoneOffsetMinutes: -new Date().getTimezoneOffset(),
                force: force === true,
              })
              if (lifetime.signal.aborted || generation !== summaryGeneration) return
              if (value?.status === 'ok') {
                update({ summary: value, summaryAt: Date.now(), summaryLoading: false, summaryError: null })
              } else {
                update({
                  summaryLoading: false,
                  summaryError: { code: value?.code ?? 'failed', detail: value?.detail },
                })
              }
            } catch (error) {
              if (lifetime.signal.aborted || generation !== summaryGeneration) return
              update({
                summaryLoading: false,
                summaryError: { code: error?.code === 'balance-and-usage/forbidden' ? 'failed' : 'connection', detail: error instanceof Error ? error.message : String(error) },
              })
            } finally {
              if (summaryRequest === request) summaryRequest = null
            }
          })()
          summaryRequest = request
          return request
        }

        let balanceRequest = null
        let balanceGeneration = 0
        const loadBalance = (force) => {
          if (lifetime.signal.aborted) return Promise.resolve()
          if (!force && snapshot.balance !== null && Date.now() - snapshot.balanceAt < 15_000) return Promise.resolve()
          if (!force && balanceRequest !== null) return balanceRequest
          const generation = ++balanceGeneration
          update({ balanceLoading: true })
          const request = (async () => {
            try {
              const value = await call('balance', {
                force: force === true,
                timezoneOffsetMinutes: -new Date().getTimezoneOffset(),
              })
              if (lifetime.signal.aborted || generation !== balanceGeneration) return
              if (value?.status === 'ok') {
                update({ balance: value, balanceAt: Date.now(), balanceLoading: false, balanceError: null })
              } else {
                update({
                  balanceLoading: false,
                  balanceError: { code: value?.code ?? 'failed', detail: value?.detail },
                })
              }
            } catch (error) {
              if (lifetime.signal.aborted || generation !== balanceGeneration) return
              update({
                balanceLoading: false,
                balanceError: { code: 'connection', detail: error instanceof Error ? error.message : String(error) },
              })
            } finally {
              if (balanceRequest === request) balanceRequest = null
            }
          })()
          balanceRequest = request
          return request
        }

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 30,
          locale: NS,
          label: () => t('entry.label'),
        }, (props) => h(SidebarEntry, {
          ...props,
          store,
          loadSummary,
          loadBalance,
          openPage: () => ctx.layout.selectPanel(PANEL_ID),
        })))

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
        }, (props) => h(UsagePage, {
          ...props,
          store,
          loadSummary,
          loadBalance,
          calibrateRequest,
          resetCalibration,
          saveSettings,
          clearTurns,
          onBack: () => ctx.layout.selectPanel(null),
        })))

        ctx.slots.inject('conversation.chat.turnTail', () => ctx.slots.register({
          name: 'conversation.chat.turnTail',
          id: 'balance-usage-turn',
          order: 50,
          locale: NS,
        }, (props) => h(TurnUsageRow, {
          ...props,
          turnStore,
          ensureTurnData,
        })))

        ctx.effect(() => () => { turnListeners.clear() }, 'balance-and-usage: turn listeners')

        ctx.effect(() => () => {
          try {
            if (ctx.layout.panelInfo.getSnapshot().activePanelId === PANEL_ID) ctx.layout.selectPanel(null)
          } catch {
            // The layout service may already be gone during a Host unload.
          }
        }, 'balance-and-usage: leave panel')
      },
    }
  },
})
