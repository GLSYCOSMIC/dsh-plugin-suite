/**
 * Host half of the Balance and usage plugin.
 *
 * The Host owns two reads for one owner-only RPC channel:
 * - local token spend, folded from the committed Session logs through `ctx.sessionQuery`;
 * - the real Platform wallet balances, read with the saved DeepSeek API key through
 *   `ctx.deepseekAuth` and the official `GET /user/balance` endpoint.
 *
 * Nothing is appended to a Session log and no other service state is changed.
 * @module dsh-plugin-balance-usage
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const name = 'balance-and-usage'

/** Owner-only logical RPC channel of this plugin. */
export const CHANNEL = '/dsh-plugin-balance-usage'

/** Public unit prices of DeepSeek's API, in CNY per 1M tokens, at high (peak) hours. */
const PEAK_PRICES = {
  'deepseek-flash': {
    label: 'DeepSeek-V4.1-Flash',
    inputMiss: 2,
    inputHit: 0.04,
    output: 8,
  },
  'deepseek-v4-pro': {
    label: 'DeepSeek-V4-Pro',
    inputMiss: 9,
    inputHit: 0.3,
    output: 27,
  },
}

/** Legacy model names billed at the Flash price by the provider. */
const MODEL_ALIASES = {
  'deepseek-v4-flash': 'deepseek-flash',
  'deepseek-v4-flash-vision-exp': 'deepseek-flash',
}

/** High-hour windows in Beijing time, as [startHour, endHourExclusive). */
const PEAK_WINDOWS = [[9, 12], [14, 18]]

/** Peak hours are Beijing time (UTC+8), per the published price list. */
const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000

const MINUTE_MS = 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

/** Summary reuse window; live Sessions are re-read only after it expires. */
const SUMMARY_TTL_MS = 20_000

/** Wallet reuse window. */
const BALANCE_TTL_MS = 20_000

/** Longest wait for one Platform wallet request. */
const BALANCE_TIMEOUT_MS = 15_000

/** Parallel Session-log reads while folding local usage. */
const SESSION_READ_CONCURRENCY = 3

/** Persisted reconciliation state format. */
const CALIBRATION_VERSION = 1

/** Persisted settings format. */
const SETTINGS_VERSION = 1

/** Balance-warning threshold when no settings file exists, in CNY. */
const DEFAULT_THRESHOLD_CNY = 50

/** Persisted balance-history format and retention. */
const BALANCE_HISTORY_VERSION = 1
const BALANCE_HISTORY_DAYS = 30

/** Accepted coefficient range; outside it a ratio is treated as a bad measurement. */
const MIN_COEFFICIENT = 0.25
const MAX_COEFFICIENT = 4

/** A spend change at or below ¥0.01 cannot calibrate. */
const MIN_SPEND_DELTA = 0.01

/** A balance change below this positive value is treated as unchanged. */
const MIN_BALANCE_DELTA = 0.000001

/**
 * Resolve the billing price of one model id.
 * @param {string} model - provider model id.
 * @returns {{ label: string, inputMiss: number, inputHit: number, output: number } | undefined}
 */
export function priceFor(model) {
  const id = MODEL_ALIASES[model] ?? model
  return PEAK_PRICES[id]
}

/**
 * Whether one instant falls in a published high-price window.
 * Weekday high hours are 09:00–12:00 and 14:00–18:00 Beijing time; every other
 * instant is off-peak, including weekends and Chinese public holidays.
 * @param {number} epochMs - event time.
 * @returns {boolean}
 */
export function isPeakAt(epochMs) {
  const date = new Date(epochMs + BEIJING_OFFSET_MS)
  const day = date.getUTCDay()
  if (day === 0 || day === 6) return false
  const hour = date.getUTCHours() + date.getUTCMinutes() / 60
  return PEAK_WINDOWS.some(([start, end]) => hour >= start && hour < end)
}

/**
 * Normalize one reported token usage into disjoint buckets.
 * @param {object | undefined} usage - assistant message usage.
 * @returns {{ input: number, output: number, cacheRead: number, cacheWrite: number, total: number }}
 */
export function usageTokens(usage) {
  const count = (value) => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0)
  const input = count(usage?.inputTokens)
  const output = count(usage?.outputTokens)
  const cacheRead = count(usage?.cacheReadTokens)
  const cacheWrite = count(usage?.cacheWriteTokens)
  return { input, output, cacheRead, cacheWrite, total: input + output + cacheRead + cacheWrite }
}

/**
 * Price one reported usage at its event time.
 * @param {{ input: number, output: number, cacheRead: number, cacheWrite: number }} usage
 * @param {string} model - provider model id.
 * @param {number} epochMs - event time.
 * @returns {{ cost: number, priced: boolean, parts: { input: number, output: number, cacheRead: number, cacheWrite: number } }}
 */
export function eventCost(usage, model, epochMs) {
  const price = priceFor(model)
  if (price === undefined) return { cost: 0, priced: false, parts: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } }
  const factor = isPeakAt(epochMs) ? 1 : 0.5
  const parts = {
    input: usage.input * price.inputMiss / 1_000_000 * factor,
    output: usage.output * price.output / 1_000_000 * factor,
    cacheRead: usage.cacheRead * price.inputHit / 1_000_000 * factor,
    cacheWrite: usage.cacheWrite * price.inputMiss / 1_000_000 * factor,
  }
  const cost = (
    usage.input * price.inputMiss
    + usage.cacheRead * price.inputHit
    + usage.cacheWrite * price.inputMiss
    + usage.output * price.output
  ) / 1_000_000 * factor
  return { cost, priced: true, parts }
}

/** Round a monetary value for the wire and the persisted state. */
function round6(value) {
  return Math.round(value * 1e6) / 1e6
}

/** `$DSH_HOME`, falling back to `~/.dsh`. */
function dshHomeDirectory() {
  const configured = process.env.DSH_HOME
  if (typeof configured === 'string' && configured.trim() !== '') return path.resolve(configured)
  return path.join(os.homedir(), '.dsh')
}

/** Persisted reconciliation file. */
export function calibrationFilePath() {
  return path.join(dshHomeDirectory(), 'plugin-data', 'balance-usage', 'calibration.json')
}

/** Persisted balance-warning settings. */
export function settingsFilePath() {
  return path.join(dshHomeDirectory(), 'plugin-data', 'balance-usage', 'settings.json')
}

/** Persisted daily CNY balance snapshots. */
export function balanceHistoryFilePath() {
  return path.join(dshHomeDirectory(), 'plugin-data', 'balance-usage', 'balance-history.json')
}

/** The default settings value. */
export function defaultSettings() {
  return { version: SETTINGS_VERSION, thresholdCny: DEFAULT_THRESHOLD_CNY }
}

/**
 * Read the warning threshold. Any failure falls back to the default; the
 * function never throws.
 * @param {string} [file] - override for tests.
 * @returns {{ version: number, thresholdCny: number }}
 */
export function readSettings(file = settingsFilePath()) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (parsed === null || typeof parsed !== 'object' || parsed.version !== SETTINGS_VERSION) return defaultSettings()
    const threshold = Number(parsed.thresholdCny)
    if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1e9) return defaultSettings()
    return { version: SETTINGS_VERSION, thresholdCny: round6(threshold) }
  } catch {
    return defaultSettings()
  }
}

/**
 * Atomically replace the settings file.
 * @param {{ thresholdCny: number }} settings
 * @param {string} [file] - override for tests.
 * @returns {boolean}
 */
export function writeSettings(settings, file = settingsFilePath()) {
  const threshold = Number(settings?.thresholdCny)
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1e9) return false
  return writeJsonAtomic(file, {
    version: SETTINGS_VERSION,
    thresholdCny: round6(threshold),
  })
}

/**
 * Atomically write one JSON document, creating its directory.
 * @param {string} file
 * @param {unknown} value
 * @returns {boolean}
 */
function writeJsonAtomic(file, value) {
  let temporary
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    temporary = `${file}.${process.pid}.${Date.now()}.tmp`
    fs.writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 })
    fs.renameSync(temporary, file)
    return true
  } catch {
    if (temporary !== undefined) {
      try {
        fs.rmSync(temporary, { force: true })
      } catch {
        // Best-effort cleanup; the write already failed.
      }
    }
    return false
  }
}

/**
 * Read stored daily CNY balance snapshots. Invalid entries are dropped.
 * @param {string} [file] - override for tests.
 * @returns {Array<{ date: string, currency: string, balance: number, at: number }>}
 */
export function readBalanceHistory(file = balanceHistoryFilePath()) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (parsed === null || typeof parsed !== 'object' || parsed.version !== BALANCE_HISTORY_VERSION) return []
    if (!Array.isArray(parsed.entries)) return []
    const entries = []
    for (const raw of parsed.entries) {
      if (raw === null || typeof raw !== 'object') continue
      if (typeof raw.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.date)) continue
      if (raw.currency !== 'CNY') continue
      const balance = Number(raw.balance)
      if (!Number.isFinite(balance) || balance < 0) continue
      const at = Number(raw.at)
      entries.push({
        date: raw.date,
        currency: 'CNY',
        balance: round6(balance),
        at: Number.isFinite(at) ? at : 0,
      })
    }
    return entries.sort((left, right) => left.date.localeCompare(right.date))
  } catch {
    return []
  }
}

/**
 * Atomically replace the balance-history document.
 * @param {Array<object>} entries
 * @param {string} [file] - override for tests.
 * @returns {boolean}
 */
export function writeBalanceHistory(entries, file = balanceHistoryFilePath()) {
  return writeJsonAtomic(file, { version: BALANCE_HISTORY_VERSION, entries })
}

/** Local YYYY-MM-DD date for an instant and a client offset. */
export function localDateText(epochMs, offsetMinutes) {
  const date = new Date(epochMs + offsetMinutes * MINUTE_MS)
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`
}

/**
 * Record today's CNY balance from one successful balance value. One entry per
 * local date; older-than-30-day dates are dropped; failures return the stored
 * history unchanged.
 * @param {object} value - successful balance RPC value (`wallets`).
 * @param {number} [offsetMinutes] - client timezone offset; server local when omitted.
 * @param {number} [nowMs]
 * @param {string} [file] - override for tests.
 * @returns {Array<object>}
 */
export function recordBalanceHistory(value, offsetMinutes, nowMs = Date.now(), file = balanceHistoryFilePath()) {
  const current = readBalanceHistory(file)
  if (value?.status !== 'ok' || !Array.isArray(value.wallets)) return current
  const wallet = value.wallets.find(candidate => candidate?.currency === 'CNY')
  if (wallet === undefined) return current
  const balance = Number(wallet.total)
  if (!Number.isFinite(balance) || balance < 0) return current
  const offset = Number.isInteger(offsetMinutes) && offsetMinutes >= -840 && offsetMinutes <= 840
    ? offsetMinutes
    : -new Date(nowMs).getTimezoneOffset()
  const date = localDateText(nowMs, offset)
  const cutoff = localDateText(nowMs - (BALANCE_HISTORY_DAYS - 1) * DAY_MS, offset)
  const byDate = new Map(current.filter(entry => entry.date >= cutoff && entry.date <= date).map(entry => [entry.date, entry]))
  byDate.set(date, { date, currency: 'CNY', balance: round6(balance), at: nowMs })
  const entries = [...byDate.values()].sort((left, right) => left.date.localeCompare(right.date))
  writeBalanceHistory(entries, file)
  return entries
}

/** An uncalibrated state; also the value reset writes. */
export function emptyCalibrationState() {
  return { version: CALIBRATION_VERSION, baseline: null, calibration: null }
}

/** Project a stored baseline, or null when its shape is invalid. */
function normalizeBaseline(value) {
  if (value === null || typeof value !== 'object') return null
  const { at, currency, balance, spend } = value
  if (!Number.isFinite(at) || at < 0) return null
  if (currency !== 'CNY' && currency !== 'USD') return null
  if (!Number.isFinite(balance) || balance < 0) return null
  if (!Number.isFinite(spend) || spend < 0) return null
  const balances = {}
  if (value.balances !== null && typeof value.balances === 'object') {
    for (const [key, amount] of Object.entries(value.balances)) {
      if ((key === 'CNY' || key === 'USD') && Number.isFinite(amount) && amount >= 0) balances[key] = amount
    }
  }
  return { at, currency, balance, balances, spend }
}

/** Project a stored calibration result, or null when its shape is invalid. */
function normalizeCalibration(value) {
  if (value === null || typeof value !== 'object') return null
  const { coefficient, calibratedAt, since, deltaBalance, deltaSpend, currency } = value
  if (!Number.isFinite(coefficient) || coefficient <= 0) return null
  if (!Number.isFinite(calibratedAt) || calibratedAt < 0) return null
  if (!Number.isFinite(since) || since < 0) return null
  if (!Number.isFinite(deltaBalance) || deltaBalance <= 0) return null
  if (!Number.isFinite(deltaSpend) || deltaSpend <= 0) return null
  if (currency !== 'CNY' && currency !== 'USD') return null
  return {
    coefficient: clampCoefficient(coefficient),
    calibratedAt,
    since,
    deltaBalance: round6(deltaBalance),
    deltaSpend: round6(deltaSpend),
    currency,
  }
}

/**
 * Read the persisted reconciliation state. Every failure (missing file,
 * unreadable file, malformed JSON, invalid shape) is an uncalibrated state;
 * this function never throws.
 * @param {string} [file] - override for tests.
 * @returns {{ version: number, baseline: object | null, calibration: object | null }}
 */
export function readCalibrationState(file = calibrationFilePath()) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (parsed === null || typeof parsed !== 'object' || parsed.version !== CALIBRATION_VERSION) {
      return emptyCalibrationState()
    }
    return {
      version: CALIBRATION_VERSION,
      baseline: normalizeBaseline(parsed.baseline),
      calibration: normalizeCalibration(parsed.calibration),
    }
  } catch {
    return emptyCalibrationState()
  }
}

/**
 * Atomically replace the persisted reconciliation state.
 * A temporary file in the same directory is written and renamed over the
 * target; a failure removes the temporary file and reports false.
 * @param {object} state - complete state to write.
 * @param {string} [file] - override for tests.
 * @returns {boolean} whether the file now holds the state.
 */
export function writeCalibrationState(state, file = calibrationFilePath()) {
  let temporary
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    temporary = `${file}.${process.pid}.${Date.now()}.tmp`
    fs.writeFileSync(temporary, `${JSON.stringify(state, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 })
    fs.renameSync(temporary, file)
    return true
  } catch {
    if (temporary !== undefined) {
      try {
        fs.rmSync(temporary, { force: true })
      } catch {
        // The temporary file is best-effort cleanup; the write already failed.
      }
    }
    return false
  }
}

/**
 * Keep a measured coefficient inside the accepted range.
 * @param {number} value - raw balance/spend ratio.
 * @returns {number} coefficient in [0.25, 4].
 */
export function clampCoefficient(value) {
  if (!Number.isFinite(value) || value <= 0) return 1
  return round6(Math.min(MAX_COEFFICIENT, Math.max(MIN_COEFFICIENT, value)))
}

/** The CNY wallet when present, then USD, then the first reported wallet. */
function selectWallet(wallets, preferred) {
  const list = Array.isArray(wallets) ? wallets : []
  if (preferred !== undefined && preferred !== null) {
    return list.find(wallet => wallet?.currency === preferred)
  }
  return list.find(wallet => wallet?.currency === 'CNY')
    ?? list.find(wallet => wallet?.currency === 'USD')
    ?? list[0]
}

/**
 * Evaluate one reconciliation attempt against the persisted state.
 * Pure: the caller persists `state` when it is not the same reference.
 * @param {object} state - current persisted state.
 * @param {Array<object>} wallets - Platform wallets (`currency`, `total` strings).
 * @param {number} currentSpend - raw local cumulative estimate in CNY.
 * @param {number} now - current epoch time.
 * @returns {{ state: object, result: object }}
 */
export function evaluateCalibration(state, wallets, currentSpend, now) {
  const baseline = state?.baseline ?? null
  const wallet = selectWallet(wallets, baseline?.currency)
  if (wallet === undefined) {
    return {
      state,
      result: { status: 'no-balance', reason: baseline === null ? 'no-wallet' : 'currency-unavailable' },
    }
  }
  const balance = Number(wallet.total)
  if (!Number.isFinite(balance) || balance < 0) {
    return { state, result: { status: 'no-balance', reason: 'invalid-balance' } }
  }
  if (baseline === null) {
    const balances = {}
    for (const item of Array.isArray(wallets) ? wallets : []) {
      const amount = Number(item?.total)
      if ((item?.currency === 'CNY' || item?.currency === 'USD') && Number.isFinite(amount) && amount >= 0) {
        balances[item.currency] = amount
      }
    }
    return {
      state: {
        version: CALIBRATION_VERSION,
        baseline: {
          at: now,
          currency: wallet.currency,
          balance,
          balances,
          spend: round6(currentSpend),
        },
        calibration: null,
      },
      result: { status: 'baseline-created' },
    }
  }
  // Positive means the wallet was charged (spent), negative means it grew.
  const deltaBalance = round6(baseline.balance - balance)
  const deltaSpend = round6(currentSpend - baseline.spend)
  if (deltaBalance <= 0) return { state, result: { status: 'topped-up' } }
  if (deltaBalance < MIN_BALANCE_DELTA || deltaSpend <= MIN_SPEND_DELTA) {
    return { state, result: { status: 'insufficient' } }
  }
  const coefficient = clampCoefficient(deltaBalance / deltaSpend)
  return {
    state: {
      version: CALIBRATION_VERSION,
      baseline,
      calibration: {
        coefficient,
        calibratedAt: now,
        since: baseline.at,
        deltaBalance,
        deltaSpend,
        currency: wallet.currency,
      },
    },
    result: { status: 'ok', coefficient, deltaBalance, deltaSpend, since: baseline.at },
  }
}

/**
 * Sum the raw (uncalibrated) estimated spend of every parsed Session.
 * @param {Array<object>} sessions - parsed Session records.
 * @returns {number} CNY estimate.
 */
export function rawSpendOf(sessions) {
  let total = 0
  for (const session of sessions) {
    for (const entry of session.usage) total += eventCost(entry.usage, entry.model, entry.time).cost
  }
  return round6(total)
}

/**
 * Local period starts for one client timezone.
 * @param {number} nowMs - current epoch time.
 * @param {number} offsetMinutes - minutes east of UTC (Asia/Shanghai is 480).
 * @returns {{ today: number, yesterday: number, week: number, month: number, daily: number }}
 */
export function localStarts(nowMs, offsetMinutes) {
  const local = nowMs + offsetMinutes * MINUTE_MS
  const localDate = new Date(local)
  const dayStart = Math.floor(local / DAY_MS) * DAY_MS
  const daysSinceMonday = (localDate.getUTCDay() + 6) % 7
  const weekStart = dayStart - daysSinceMonday * DAY_MS
  const monthStart = Date.UTC(localDate.getUTCFullYear(), localDate.getUTCMonth(), 1)
  return {
    today: dayStart - offsetMinutes * MINUTE_MS,
    yesterday: dayStart - DAY_MS - offsetMinutes * MINUTE_MS,
    week: weekStart - offsetMinutes * MINUTE_MS,
    month: monthStart - offsetMinutes * MINUTE_MS,
    // Fourteen local days including today, oldest first.
    daily: dayStart - 13 * DAY_MS - offsetMinutes * MINUTE_MS,
  }
}

/**
 * Read the latest accepted title recorded in a Session log.
 * @param {Array<object>} events - chronological Session events.
 * @returns {string | undefined}
 */
function titleOf(events) {
  let title
  for (const event of events) {
    if (event?.type !== 'session/title') continue
    const value = event.data?.title
    if (typeof value === 'string' && value.trim() !== '') title = value
  }
  return title
}

/**
 * Convert one raw Session snapshot into the small usage record the fold needs.
 * Inherited prefix events are skipped so a fork is never billed twice.
 * @param {object} snapshot - `sessionQuery.readSession` result or a live session snapshot.
 * @param {{ id: string, createdAt: number, origin?: string, parentSession?: string, delegationDepth?: number }} header - Session header facts.
 * @returns {object} the usage entries, title, parentage, and Turn boundaries.
 */
export function parseSnapshot(snapshot, header) {
  const events = Array.isArray(snapshot?.events) ? snapshot.events : []
  const inherited = typeof snapshot?.inheritedEventCount === 'number' ? snapshot.inheritedEventCount : 0
  const usage = []
  const turnStarts = new Map()
  const turnEnds = {}
  for (const event of events) {
    if (!event || typeof event !== 'object') continue
    if (typeof event.seq === 'number' && event.seq < inherited) continue
    if (event.type === 'turn/start' && typeof event.data?.turn === 'number' && Number.isFinite(event.time)) {
      turnStarts.set(event.data.turn, event.time)
      continue
    }
    if (event.type === 'turn/end' && typeof event.data?.turn === 'number' && Number.isFinite(event.time)) {
      turnEnds[event.data.turn] = event.time
      continue
    }
    if (event.type !== 'assistant/message') continue
    const tokens = usageTokens(event.data?.usage)
    if (tokens.total <= 0) continue
    const source = event.data?.message?.source
    usage.push({
      turn: typeof event.data?.turn === 'number' ? event.data.turn : null,
      time: typeof event.time === 'number' && Number.isFinite(event.time) ? event.time : header.createdAt,
      provider: typeof source?.provider === 'string' ? source.provider : 'unknown',
      model: typeof source?.model === 'string' ? source.model : 'unknown',
      usage: tokens,
    })
  }
  return {
    id: header.id,
    title: titleOf(events),
    createdAt: header.createdAt,
    origin: header.origin,
    parentSession: typeof header.parentSession === 'string' && header.parentSession !== '' ? header.parentSession : null,
    delegationDepth: typeof header.delegationDepth === 'number' ? header.delegationDepth : null,
    turnStarts: [...turnStarts.entries()]
      .map(([turn, time]) => ({ turn, time }))
      .sort((left, right) => left.time - right.time || left.turn - right.turn),
    turnEnds,
    usage,
  }
}

/**
 * Fold parsed Sessions into today, this week, and this month.
 * @param {Array<object>} sessions - parsed Session records.
 * @param {number} nowMs - current epoch time.
 * @param {number} offsetMinutes - minutes east of UTC.
 * @param {number} [coefficient] - reconciliation multiplier applied to every amount.
 * @returns {object} the wire summary value.
 */
export function summarize(sessions, nowMs, offsetMinutes, coefficient = 1) {
  const factor = Number.isFinite(coefficient) && coefficient > 0 ? coefficient : 1
  const starts = localStarts(nowMs, offsetMinutes)
  const dayLabel = (index) => {
    const date = new Date(starts.daily + index * DAY_MS + offsetMinutes * MINUTE_MS)
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`
  }
  const daily = Array.from({ length: 14 }, (_, index) => ({
    date: dayLabel(index),
    input: 0,
    output: 0,
    cacheRead: 0,
    cacheWrite: 0,
    tokens: 0,
    costCny: 0,
  }))
  const createPeriod = (from) => ({
    from,
    to: nowMs,
    input: 0,
    output: 0,
    cacheRead: 0,
    cacheWrite: 0,
    tokens: 0,
    costCny: 0,
    cacheSavedCny: 0,
    pricedTokens: 0,
    unpricedTokens: 0,
    models: new Map(),
    sessions: new Map(),
    hourly: Array.from({ length: 24 }, (_, hour) => ({
      hour,
      input: 0,
      output: 0,
      cacheRead: 0,
      cacheWrite: 0,
      tokens: 0,
      costCny: 0,
    })),
  })
  const periods = {
    today: createPeriod(starts.today),
    week: createPeriod(starts.week),
    month: createPeriod(starts.month),
    // Yesterday 00:00 through yesterday at this same local time.
    yesterday: createPeriod(starts.yesterday),
  }
  periods.yesterday.to = nowMs - DAY_MS
  const keys = ['today', 'week', 'month', 'yesterday']
  const earliest = Math.min(starts.month, starts.daily, starts.yesterday)

  for (const session of sessions) {
    const title = session.title
    for (const entry of session.usage) {
      if (entry.time < earliest || entry.time > nowMs) continue
      const { cost, priced } = eventCost(entry.usage, entry.model, entry.time)
      const price = priceFor(entry.model)
      const peakFactor = isPeakAt(entry.time) ? 1 : 0.5
      const saved = price === undefined
        ? 0
        : entry.usage.cacheRead * (price.inputMiss - price.inputHit) * peakFactor / 1_000_000
      if (entry.time >= starts.daily) {
        const day = daily[Math.min(13, Math.floor((entry.time - starts.daily) / DAY_MS))]
        day.input += entry.usage.input
        day.output += entry.usage.output
        day.cacheRead += entry.usage.cacheRead
        day.cacheWrite += entry.usage.cacheWrite
        day.tokens += entry.usage.total
        day.costCny += cost
      }
      for (const key of keys) {
        const period = periods[key]
        if (entry.time < period.from) continue
        if (key === 'yesterday' && entry.time > period.to) continue
        const tokens = entry.usage
        period.input += tokens.input
        period.output += tokens.output
        period.cacheRead += tokens.cacheRead
        period.cacheWrite += tokens.cacheWrite
        period.tokens += tokens.total
        period.costCny += cost
        period.cacheSavedCny += saved
        if (priced) period.pricedTokens += tokens.total
        else period.unpricedTokens += tokens.total

        const modelKey = `${entry.provider}\u0000${entry.model}`
        let model = period.models.get(modelKey)
        if (model === undefined) {
          const price = priceFor(entry.model)
          model = {
            provider: entry.provider,
            model: entry.model,
            label: price?.label ?? entry.model,
            priced,
            input: 0,
            output: 0,
            cacheRead: 0,
            cacheWrite: 0,
            tokens: 0,
            costCny: 0,
          }
          period.models.set(modelKey, model)
        }
        model.input += tokens.input
        model.output += tokens.output
        model.cacheRead += tokens.cacheRead
        model.cacheWrite += tokens.cacheWrite
        model.tokens += tokens.total
        model.costCny += cost

        let sessionRow = period.sessions.get(session.id)
        if (sessionRow === undefined) {
          sessionRow = {
            id: session.id,
            title: title ?? session.id.slice(0, 8),
            origin: session.origin,
            parentSession: session.parentSession ?? null,
            delegationDepth: session.delegationDepth ?? null,
            createdAt: session.createdAt,
            lastAt: entry.time,
            tokens: 0,
            costCny: 0,
            pricedTokens: 0,
            unpricedTokens: 0,
          }
          period.sessions.set(session.id, sessionRow)
        }
        sessionRow.lastAt = Math.max(sessionRow.lastAt, entry.time)
        sessionRow.tokens += tokens.total
        sessionRow.costCny += cost
        if (priced) sessionRow.pricedTokens += tokens.total
        else sessionRow.unpricedTokens += tokens.total

        if (key === 'today' || key === 'yesterday') {
          const hour = new Date(entry.time + offsetMinutes * MINUTE_MS).getUTCHours()
          const bucket = period.hourly[hour]
          bucket.input += tokens.input
          bucket.output += tokens.output
          bucket.cacheRead += tokens.cacheRead
          bucket.cacheWrite += tokens.cacheWrite
          bucket.tokens += tokens.total
          bucket.costCny += cost
        }
      }
    }
  }

  const roundCost = (value) => Math.round(value * 1e6) / 1e6
  const finishPeriod = (period, includeHourly) => {
    const models = [...period.models.values()]
      .map((model) => ({ ...model, costCny: roundCost(model.costCny * factor) }))
      .sort((left, right) => right.tokens - left.tokens)
    const rows = [...period.sessions.values()]
      .map((row) => ({ ...row, costCny: roundCost(row.costCny * factor) }))
      .sort((left, right) => right.tokens - left.tokens || right.lastAt - left.lastAt)
    const value = {
      from: period.from,
      to: period.to,
      input: period.input,
      output: period.output,
      cacheRead: period.cacheRead,
      cacheWrite: period.cacheWrite,
      tokens: period.tokens,
      costCny: roundCost(period.costCny * factor),
      // Cache savings use the published price difference directly; the
      // reconciliation coefficient belongs to spend estimates, not this
      // counterfactual, so it is intentionally not applied.
      cacheSavedCny: roundCost(period.cacheSavedCny),
      pricedTokens: period.pricedTokens,
      unpricedTokens: period.unpricedTokens,
      models,
      sessions: rows,
    }
    if (includeHourly) {
      value.hourly = period.hourly.map((bucket) => ({ ...bucket, costCny: roundCost(bucket.costCny * factor) }))
    }
    return value
  }

  return {
    status: 'ok',
    generatedAt: nowMs,
    timezoneOffsetMinutes: offsetMinutes,
    periods: {
      today: finishPeriod(periods.today, true),
      week: finishPeriod(periods.week, false),
      month: finishPeriod(periods.month, false),
      yesterday: finishPeriod(periods.yesterday, true),
    },
    daily: daily.map(day => ({ ...day, costCny: roundCost(day.costCny * factor) })),
    sessionCount: sessions.length,
    unreadableSessions: [],
    pricing: {
      currency: 'CNY',
      highHours: '09:00–12:00, 14:00–18:00 (Beijing time, weekdays)',
      offPeakFactor: 0.5,
    },
  }
}

/**
 * Fold one parsed Session into exact per-Turn token and cost rows.
 * The same `eventCost` prices every committed assistant message, so a row
 * always agrees with the period and daily totals.
 * @param {{ usage: Array<object> }} session - parsed Session record.
 * @param {number} [coefficient] - reconciliation multiplier applied to every amount.
 * @returns {Array<object>} rows in ascending Turn order.
 */
export function aggregateTurns(session, coefficient = 1) {
  const factor = Number.isFinite(coefficient) && coefficient > 0 ? coefficient : 1
  const turns = new Map()
  for (const entry of session.usage) {
    if (typeof entry.turn !== 'number') continue
    const tokens = entry.usage
    const { cost, priced, parts } = eventCost(tokens, entry.model, entry.time)
    let row = turns.get(entry.turn)
    if (row === undefined) {
      row = {
        turn: entry.turn,
        input: 0,
        output: 0,
        cacheRead: 0,
        cacheWrite: 0,
        tokens: 0,
        costCny: 0,
        costs: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
        pricedTokens: 0,
        unpricedTokens: 0,
      }
      turns.set(entry.turn, row)
    }
    row.input += tokens.input
    row.output += tokens.output
    row.cacheRead += tokens.cacheRead
    row.cacheWrite += tokens.cacheWrite
    row.tokens += tokens.total
    row.costCny += cost
    row.costs.input += parts.input
    row.costs.output += parts.output
    row.costs.cacheRead += parts.cacheRead
    row.costs.cacheWrite += parts.cacheWrite
    if (priced) row.pricedTokens += tokens.total
    else row.unpricedTokens += tokens.total
  }
  const roundCost = (value) => Math.round(value * 1e6) / 1e6
  return [...turns.values()]
    .filter(row => row.tokens > 0)
    .sort((left, right) => left.turn - right.turn)
    .map(row => ({
      ...row,
      costCny: roundCost(row.costCny * factor),
      costs: {
        input: roundCost(row.costs.input * factor),
        output: roundCost(row.costs.output * factor),
        cacheRead: roundCost(row.costs.cacheRead * factor),
        cacheWrite: roundCost(row.costs.cacheWrite * factor),
      },
    }))
}

/** A zeroed split-side accumulator for one Turn row. */
function zeroTurnSide() {
  return {
    input: 0,
    output: 0,
    cacheRead: 0,
    cacheWrite: 0,
    tokens: 0,
    costCny: 0,
    costs: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    pricedTokens: 0,
    unpricedTokens: 0,
  }
}

/** Copy one self row's totals into the "this Session" side shape. */
function selfTurnSide(row) {
  return {
    input: row.input,
    output: row.output,
    cacheRead: row.cacheRead,
    cacheWrite: row.cacheWrite,
    tokens: row.tokens,
    costCny: row.costCny,
    costs: { ...row.costs },
    pricedTokens: row.pricedTokens,
    unpricedTokens: row.unpricedTokens,
  }
}

/**
 * Fold one parsed Session plus its parsed descendant Sessions into per-Turn
 * rows. Descendant usage is attributed by event time to the parent Turn whose
 * window contains it:
 *
 * - a window runs from its `turn/start` to the next `turn/start`;
 * - the final window ends at its own `turn/end`, or stays open while unclosed;
 * - an event outside every window falls into the latest Turn whose start
 *   precedes it (the last Turn for events after the Session ended) and marks
 *   that row `overflow: true`.
 *
 * Descendant events are never counted in the parent's own `self` side, and
 * the page period totals remain the single all-session fold.
 * @param {object} target - parsed parent Session.
 * @param {Array<object>} descendants - parsed descendant Sessions.
 * @param {number} [coefficient] - reconciliation multiplier.
 * @returns {Array<object>} per-Turn rows with self/delegated splits.
 */
export function aggregateTurnsWithDelegated(target, descendants, coefficient = 1) {
  const factor = Number.isFinite(coefficient) && coefficient > 0 ? coefficient : 1
  const selfRows = aggregateTurns(target, factor)
  const starts = []
  for (const entry of Array.isArray(target?.turnStarts) ? target.turnStarts : []) {
    if (Number.isInteger(entry?.turn) && Number.isFinite(entry?.time)) starts.push({ turn: entry.turn, start: entry.time })
  }
  const covered = new Set(starts.map(entry => entry.turn))
  const usageStart = new Map()
  for (const entry of Array.isArray(target?.usage) ? target.usage : []) {
    if (!Number.isInteger(entry?.turn) || !Number.isFinite(entry?.time)) continue
    const current = usageStart.get(entry.turn)
    if (current === undefined || entry.time < current) usageStart.set(entry.turn, entry.time)
  }
  for (const row of selfRows) {
    if (covered.has(row.turn)) continue
    starts.push({ turn: row.turn, start: usageStart.get(row.turn) ?? (Number.isFinite(target?.createdAt) ? target.createdAt : 0) })
    covered.add(row.turn)
  }
  starts.sort((left, right) => left.start - right.start || left.turn - right.turn)
  const windows = starts.map((entry, index) => {
    const ownEnd = typeof target?.turnEnds?.[entry.turn] === 'number' ? target.turnEnds[entry.turn] : Infinity
    return {
      turn: entry.turn,
      start: entry.start,
      end: index + 1 < starts.length ? starts[index + 1].start : ownEnd,
    }
  })

  const rows = new Map()
  const ensure = (turn) => {
    let row = rows.get(turn)
    if (row !== undefined) return row
    row = {
      turn,
      input: 0,
      output: 0,
      cacheRead: 0,
      cacheWrite: 0,
      tokensSelf: 0,
      tokensDelegated: 0,
      tokens: 0,
      costSelf: 0,
      costDelegated: 0,
      costCny: 0,
      costsSelf: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
      costsDelegated: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
      costs: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
      self: zeroTurnSide(),
      delegated: zeroTurnSide(),
      pricedTokens: 0,
      unpricedTokens: 0,
      overflow: false,
      // The Row where each descendant Session's first Turn started, plus the
      // source-Turn breakdown of this Row's delegated spend.
      spawned: false,
      spawnedCount: 0,
      delegatedFrom: [],
      sources: new Map(),
    }
    rows.set(turn, row)
    return row
  }

  for (const selfRow of selfRows) {
    const row = ensure(selfRow.turn)
    row.input = selfRow.input
    row.output = selfRow.output
    row.cacheRead = selfRow.cacheRead
    row.cacheWrite = selfRow.cacheWrite
    row.tokensSelf = selfRow.tokens
    row.tokens = selfRow.tokens
    row.costSelf = selfRow.costCny
    row.costCny = selfRow.costCny
    row.self = selfTurnSide(selfRow)
    row.pricedTokens = selfRow.pricedTokens
    row.unpricedTokens = selfRow.unpricedTokens
  }
  // Keep every parent Turn, including empty ones, so the Client can align by
  // ordinal when its own turn numbering differs from the log's.
  for (const window of windows) ensure(window.turn)

  const attribute = (time) => {
    if (windows.length === 0 || !Number.isFinite(time)) return undefined
    let selected = windows[0]
    for (const window of windows) {
      if (time >= window.start) selected = window
      else break
    }
    const inside = time >= selected.start && time < selected.end
    return { turn: selected.turn, overflow: !inside }
  }

  const sourceTurnOf = (session) => {
    const first = Array.isArray(session?.turnStarts) && session.turnStarts.length > 0
      ? session.turnStarts[0].time
      : session?.createdAt
    const assigned = attribute(first)
    return assigned?.turn
  }

  for (const session of Array.isArray(descendants) ? descendants : []) {
    const sourceTurn = sourceTurnOf(session)
    if (Number.isInteger(sourceTurn)) {
      const sourceRow = ensure(sourceTurn)
      sourceRow.spawned = true
      sourceRow.spawnedCount += 1
    }
    for (const entry of Array.isArray(session?.usage) ? session.usage : []) {
      const assigned = attribute(entry.time)
      if (assigned === undefined) continue
      const tokens = entry.usage
      const { cost, priced, parts } = eventCost(tokens, entry.model, entry.time)
      const row = ensure(assigned.turn)
      const delegated = row.delegated
      delegated.input += tokens.input
      delegated.output += tokens.output
      delegated.cacheRead += tokens.cacheRead
      delegated.cacheWrite += tokens.cacheWrite
      delegated.tokens += tokens.total
      delegated.costCny += cost * factor
      delegated.costs.input += parts.input * factor
      delegated.costs.output += parts.output * factor
      delegated.costs.cacheRead += parts.cacheRead * factor
      delegated.costs.cacheWrite += parts.cacheWrite * factor
      if (priced) delegated.pricedTokens += tokens.total
      else delegated.unpricedTokens += tokens.total
      if (Number.isInteger(sourceTurn)) {
        let source = row.sources.get(sourceTurn)
        if (source === undefined) {
          source = { turn: sourceTurn, tokens: 0, costCny: 0, pricedTokens: 0, unpricedTokens: 0 }
          row.sources.set(sourceTurn, source)
        }
        source.tokens += tokens.total
        source.costCny += cost * factor
        if (priced) source.pricedTokens += tokens.total
        else source.unpricedTokens += tokens.total
      }
      if (assigned.overflow) row.overflow = true
    }
  }

  for (const row of rows.values()) {
    const self = row.self
    const delegated = row.delegated
    delegated.costCny = round6(delegated.costCny)
    delegated.costs = {
      input: round6(delegated.costs.input),
      output: round6(delegated.costs.output),
      cacheRead: round6(delegated.costs.cacheRead),
      cacheWrite: round6(delegated.costs.cacheWrite),
    }
    row.costSelf = round6(self.costCny)
    row.costDelegated = delegated.costCny
    row.costsSelf = { ...self.costs }
    row.costsDelegated = { ...delegated.costs }
    row.costs = {
      input: round6(row.costsSelf.input + row.costsDelegated.input),
      output: round6(row.costsSelf.output + row.costsDelegated.output),
      cacheRead: round6(row.costsSelf.cacheRead + row.costsDelegated.cacheRead),
      cacheWrite: round6(row.costsSelf.cacheWrite + row.costsDelegated.cacheWrite),
    }
    row.input = self.input + delegated.input
    row.output = self.output + delegated.output
    row.cacheRead = self.cacheRead + delegated.cacheRead
    row.cacheWrite = self.cacheWrite + delegated.cacheWrite
    row.tokensSelf = self.tokens
    row.tokensDelegated = delegated.tokens
    row.tokens = row.tokensSelf + row.tokensDelegated
    row.costCny = round6(row.costSelf + row.costDelegated)
    row.pricedTokens = self.pricedTokens + delegated.pricedTokens
    row.unpricedTokens = self.unpricedTokens + delegated.unpricedTokens
    row.delegatedFrom = [...row.sources.values()]
      .map(source => ({
        turn: source.turn,
        tokens: source.tokens,
        costCny: round6(source.costCny),
        pricedTokens: source.pricedTokens,
        unpricedTokens: source.unpricedTokens,
      }))
      .sort((left, right) => left.turn - right.turn)
    delete row.sources
  }

  return [...rows.values()].sort((left, right) => left.turn - right.turn)
}

/**
 * Validate and project the official balance response.
 * @param {unknown} payload - parsed JSON body.
 * @returns {{ isAvailable: boolean | null, wallets: Array<object> }}
 * @throws {Error} when the body is not a balance document.
 */
export function parseBalance(payload) {
  if (payload === null || typeof payload !== 'object') throw new Error('balance response is not an object')
  const infos = payload.balance_infos
  if (!Array.isArray(infos)) throw new Error('balance response has no balance_infos')
  const decimal = /^-?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i
  const wallets = infos.map((info, index) => {
    if (info === null || typeof info !== 'object') throw new Error(`balance_infos[${index}] is not an object`)
    const total = info.total_balance
    const granted = info.granted_balance
    const toppedUp = info.topped_up_balance
    for (const [field, value] of [['total_balance', total], ['granted_balance', granted], ['topped_up_balance', toppedUp]]) {
      if (typeof value !== 'string' || !decimal.test(value)) throw new Error(`balance_infos[${index}].${field} is not a decimal string`)
    }
    const currency = info.currency === 'USD' ? 'USD' : info.currency === 'CNY' ? 'CNY' : undefined
    if (currency === undefined) throw new Error(`balance_infos[${index}].currency is not CNY or USD`)
    return { currency, total, granted, toppedUp }
  })
  return { isAvailable: typeof payload.is_available === 'boolean' ? payload.is_available : null, wallets }
}

/** Map into `fn` with at most `limit` operations in flight. */
async function mapLimit(items, limit, fn) {
  const results = new Array(items.length)
  let next = 0
  const worker = async () => {
    while (true) {
      const index = next
      next += 1
      if (index >= items.length) return
      results[index] = await fn(items[index], index)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}

/** A plain Session snapshot for a live Session when `sessionQuery` is absent. */
function liveSnapshot(session) {
  const events = typeof session.snapshotEvents === 'function' ? session.snapshotEvents() : []
  return {
    session: session.header,
    inheritedEventCount: session.inheritedEventCount,
    events,
  }
}

/** A failure result carrying one stable machine code. */
function failure(code, message) {
  return { ok: false, error: { code: `balance-and-usage/${code}`, message, details: {} } }
}

/**
 * Install the owner-only RPC channel for the browser half.
 * @param {object} ctx - Host plugin context.
 */
export function apply(ctx) {
  /** Parsed persisted Sessions; a persisted log is immutable after it is written. */
  const persistedCache = new Map()
  let summaryCache
  let summaryPending
  let balanceCache

  const readSession = async (record, signal) => {
    const id = record.header.id
    if (record.live !== true) {
      const cached = persistedCache.get(id)
      if (cached !== undefined) return cached
    }
    signal.throwIfAborted()
    const query = ctx.get('sessionQuery')
    let snapshot
    if (query !== undefined) {
      snapshot = await query.readSession(id)
    } else {
      const sessions = ctx.get('sessions')
      const session = sessions?.get(id)
      if (session === undefined) throw new Error('Session is not available')
      snapshot = liveSnapshot(session)
    }
    const header = snapshot?.session ?? record.header
    const parsed = parseSnapshot(snapshot, {
      id,
      createdAt: header?.createdAt ?? record.header.createdAt,
      origin: header?.origin ?? record.header.origin,
      parentSession: header?.parentSession ?? record.header.parentSession,
      delegationDepth: header?.delegationDepth ?? record.header.delegationDepth,
    })
    if (record.live !== true) persistedCache.set(id, parsed)
    return parsed
  }

  const listRecords = async (signal) => {
    const query = ctx.get('sessionQuery')
    if (query !== undefined) return await query.listSessions(signal)
    const sessions = ctx.get('sessions')
    return (sessions?.list() ?? []).map((session) => ({
      header: session.header,
      live: true,
      persisted: false,
    }))
  }

  const collect = async (signal) => {
    const records = await listRecords(signal)
    const unreadable = []
    let read = 0
    const parsed = await mapLimit(records, SESSION_READ_CONCURRENCY, async (record) => {
      try {
        const value = await readSession(record, signal)
        read += 1
        return value
      } catch (error) {
        if (signal.aborted) throw error
        unreadable.push({
          id: record.header.id,
          message: error instanceof Error ? error.message : String(error),
        })
        return undefined
      }
    })
    return { sessions: parsed.filter((value) => value !== undefined), unreadable, read, records }
  }

  const buildSummary = async (payload, signal) => {
    const offset = payload?.timezoneOffsetMinutes
    if (!Number.isInteger(offset) || offset < -840 || offset > 840) {
      throw new Error('timezoneOffsetMinutes must be an integer between -840 and 840')
    }
    const force = payload?.force === true
    const now = Date.now()
    const starts = localStarts(now, offset)
    const calibrationState = readCalibrationState()
    const settings = readSettings()
    // Every summary call refreshes today's balance snapshot when a balance was
    // already fetched; the balance RPC itself also records, so the first page
    // load is covered even before the next summary.
    const freshBalance = balanceCache !== undefined && now - balanceCache.at < BALANCE_TTL_MS
      ? balanceCache.value
      : undefined
    const balanceHistory = recordBalanceHistory(freshBalance, offset, now)
    const coefficient = calibrationState.calibration?.coefficient ?? 1
    const key = [
      offset,
      starts.today,
      starts.week,
      starts.month,
      coefficient,
      calibrationState.calibration?.calibratedAt ?? 0,
      calibrationState.baseline?.at ?? 0,
    ].join(':')
    if (!force && summaryCache !== undefined && summaryCache.key === key && now - summaryCache.at < SUMMARY_TTL_MS) {
      return { ...summaryCache.value, settings, balanceHistory }
    }
    if (!force && summaryPending !== undefined && summaryPending.key === key) return summaryPending.promise
    const promise = (async () => {
      const collected = await collect(signal)
      const value = summarize(collected.sessions, Date.now(), offset, coefficient)
      value.unreadableSessions = collected.unreadable
      value.settings = settings
      value.balanceHistory = balanceHistory
      value.calibration = calibrationState.calibration === null ? null : {
        coefficient: calibrationState.calibration.coefficient,
        calibratedAt: calibrationState.calibration.calibratedAt,
        since: calibrationState.calibration.since,
        deltaBalance: calibrationState.calibration.deltaBalance,
        deltaSpend: calibrationState.calibration.deltaSpend,
        currency: calibrationState.calibration.currency,
      }
      value.baseline = calibrationState.baseline === null ? null : {
        at: calibrationState.baseline.at,
        currency: calibrationState.baseline.currency,
        spend: calibrationState.baseline.spend,
      }
      summaryCache = { key, at: Date.now(), value }
      return value
    })()
    summaryPending = { key, promise }
    try {
      return await promise
    } finally {
      if (summaryPending?.promise === promise) summaryPending = undefined
    }
  }

  const buildBalance = async (payload, signal) => {
    const force = payload?.force === true
    const now = Date.now()
    const offset = Number.isInteger(payload?.timezoneOffsetMinutes) && payload.timezoneOffsetMinutes >= -840 && payload.timezoneOffsetMinutes <= 840
      ? payload.timezoneOffsetMinutes
      : -new Date(now).getTimezoneOffset()
    if (!force && balanceCache !== undefined && now - balanceCache.at < BALANCE_TTL_MS) {
      const history = recordBalanceHistory(balanceCache.value, offset, now)
      const value = { ...balanceCache.value, history }
      balanceCache = { at: now, value }
      return value
    }
    const auth = ctx.get('deepseekAuth')
    if (auth === undefined) return { status: 'error', code: 'unavailable' }
    let authorization
    try {
      authorization = await auth.authorize({
        consumer: 'balance-and-usage',
        accepts: ['api-key'],
        billing: 'api-key',
        destination: { path: '/user/balance' },
        apiKeyHeaders: ['authorization'],
      }, signal)
    } catch (error) {
      if (signal.aborted) throw error
      const code = error?.code === 'INVALID_CREDENTIAL' ? 'invalid-key'
        : error?.code === 'UNRESOLVED_CONNECTION' ? 'unavailable' : 'failed'
      return { status: 'error', code, detail: error instanceof Error ? error.message : String(error) }
    }
    if (authorization === undefined) return { status: 'error', code: 'no-key' }
    let response
    try {
      response = await fetch(authorization.endpoint, {
        method: 'GET',
        redirect: 'error',
        headers: authorization.headers,
        signal: AbortSignal.any([signal, AbortSignal.timeout(BALANCE_TIMEOUT_MS)]),
      })
    } catch (error) {
      if (signal.aborted) throw error
      return { status: 'error', code: 'network', detail: error instanceof Error ? error.message : String(error) }
    }
    if (response.status === 401 || response.status === 403) {
      try {
        await authorization.reject?.()
      } catch {
        // A rejected credential is reported as the Platform's rejection either way.
      }
      return { status: 'error', code: 'rejected' }
    }
    if (!response.ok) return { status: 'error', code: 'http', detail: `HTTP ${response.status}` }
    let payloadValue
    try {
      payloadValue = await response.json()
    } catch (error) {
      return { status: 'error', code: 'invalid-response', detail: error instanceof Error ? error.message : String(error) }
    }
    let parsed
    try {
      parsed = parseBalance(payloadValue)
    } catch (error) {
      return { status: 'error', code: 'invalid-response', detail: error instanceof Error ? error.message : String(error) }
    }
    const value = {
      status: 'ok',
      fetchedAt: Date.now(),
      isAvailable: parsed.isAvailable,
      wallets: parsed.wallets,
    }
    value.history = recordBalanceHistory(value, offset, now)
    balanceCache = { at: Date.now(), value }
    return value
  }

  const calibrate = async (signal) => {
    const balance = await buildBalance({ force: true }, signal)
    if (balance.status !== 'ok') {
      return { status: 'no-balance', reason: balance.code ?? 'unavailable' }
    }
    const collected = await collect(signal)
    const currentSpend = rawSpendOf(collected.sessions)
    const state = readCalibrationState()
    const outcome = evaluateCalibration(state, balance.wallets, currentSpend, Date.now())
    if (outcome.state !== state) {
      if (!writeCalibrationState(outcome.state)) return { status: 'storage-error', reason: 'write' }
      summaryCache = undefined
    }
    return outcome.result
  }

  const resetCalibration = () => {
    if (!writeCalibrationState(emptyCalibrationState())) return { status: 'storage-error', reason: 'write' }
    summaryCache = undefined
    return { status: 'reset' }
  }

  const saveSettings = (payload) => {
    const threshold = Number(payload?.thresholdCny)
    if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1e9) {
      return { status: 'error', code: 'invalid-threshold' }
    }
    if (!writeSettings({ thresholdCny: threshold })) {
      return { status: 'error', code: 'storage' }
    }
    summaryCache = undefined
    return { status: 'ok', settings: readSettings() }
  }

  const handler = async (endpoint, payload, signal, peer) => {
    if (peer?.principal?.kind !== 'owner') return failure('forbidden', 'Owner access is required.')
    try {
      if (endpoint === 'summary') {
        return { ok: true, value: await buildSummary(payload, signal) }
      }
      if (endpoint === 'balance') {
        return { ok: true, value: await buildBalance(payload, signal) }
      }
      if (endpoint === 'calibrate') {
        return { ok: true, value: await calibrate(signal) }
      }
      if (endpoint === 'reset-calibration') {
        return { ok: true, value: await resetCalibration() }
      }
      if (endpoint === 'set-settings') {
        return { ok: true, value: saveSettings(payload) }
      }
      if (endpoint === 'turns') {
        const sessionId = payload?.sessionId
        if (typeof sessionId !== 'string' || sessionId.length === 0 || sessionId.length > 256) {
          return { ok: true, value: { status: 'error', code: 'invalid-session' } }
        }
        try {
          const collected = await collect(signal)
          const byId = new Map(collected.sessions.map(session => [session.id, session]))
          const target = byId.get(sessionId)
          if (target === undefined) {
            return { ok: true, value: { status: 'error', code: 'unavailable' } }
          }
          const childrenByParent = new Map()
          const addChild = (parent, childId) => {
            if (typeof parent !== 'string' || parent === '' || typeof childId !== 'string' || childId === '') return
            const children = childrenByParent.get(parent) ?? new Set()
            children.add(childId)
            childrenByParent.set(parent, children)
          }
          for (const record of collected.records) {
            addChild(record.header.parentSession, record.header.id)
          }
          // The parsed header is the same source the summary uses; it also
          // covers a list record whose header omits parentage.
          for (const session of collected.sessions) {
            addChild(session.parentSession, session.id)
          }
          const descendantIds = []
          const seen = new Set([sessionId])
          const queue = [sessionId]
          while (queue.length > 0) {
            const current = queue.shift()
            for (const childId of childrenByParent.get(current) ?? []) {
              if (seen.has(childId)) continue
              seen.add(childId)
              descendantIds.push(childId)
              queue.push(childId)
            }
          }
          const descendants = descendantIds
            .map(id => byId.get(id))
            .filter(value => value !== undefined)
          const unreadable = descendantIds.filter(id => !byId.has(id))
          const calibrationState = readCalibrationState()
          return {
            ok: true,
            value: {
              status: 'ok',
              sessionId,
              generatedAt: Date.now(),
              turns: aggregateTurnsWithDelegated(
                target,
                descendants,
                calibrationState.calibration?.coefficient ?? 1,
              ),
              descendantCount: descendantIds.length,
              unreadableDescendants: unreadable,
            },
          }
        } catch (error) {
          if (signal.aborted) throw error
          return { ok: true, value: { status: 'error', code: 'unavailable' } }
        }
      }
      return failure('unknown-method', `Unknown method ${String(endpoint)}`)
    } catch (error) {
      if (signal.aborted) throw error
      return failure('failed', error instanceof Error ? error.message : String(error))
    }
  }

  ctx.inject(['connection', 'webServer'], (scope) => {
    scope.connection.rpc.handle(CHANNEL, handler)
  })

  ctx.effect(() => () => {
    persistedCache.clear()
    summaryCache = undefined
    balanceCache = undefined
  }, 'balance-and-usage: cached reads')
}
