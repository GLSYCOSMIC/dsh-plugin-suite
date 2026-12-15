#!/usr/bin/env node
// Repository checks for the DSH plugin suite. No external dependencies.
// Usage: node tools/verify.mjs [--strict]
// --strict makes placeholder GitHub coordinates a failure (used by release.mjs).
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const strict = process.argv.includes('--strict')
let failures = 0
const fail = (message) => {
  failures += 1
  console.error(`FAIL ${message}`)
}
const warn = (message) => console.warn(`WARN ${message}`)

function walk(dir, out = []) {
  let entries
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist') continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else out.push(full)
  }
  return out
}

const files = walk(root)
const textExtensions = /\.(js|mjs|cjs|json|yml|yaml|md|svg|ps1|txt)$/i
const textFiles = files.filter(file => textExtensions.test(file))

// 1. JavaScript syntax. Node's --check decides module syntax from the extension,
// so each file is checked as a temporary .mjs copy.
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-suite-verify-'))
try {
  const jsFiles = files.filter(file => /\.(js|mjs)$/i.test(file))
  jsFiles.forEach((file, index) => {
    const target = path.join(tempDir, `check-${index}.mjs`)
    fs.writeFileSync(target, fs.readFileSync(file))
    const result = spawnSync(process.execPath, ['--check', target], { stdio: 'inherit' })
    if (result.status !== 0) fail(`syntax: ${path.relative(root, file)}`)
  })
  console.log(`syntax: checked ${jsFiles.length} JavaScript files`)
} finally {
  fs.rmSync(tempDir, { recursive: true, force: true })
}

// 2. JSON.
const jsonFiles = files.filter(file => /\.json$/i.test(file))
for (const file of jsonFiles) {
  try {
    JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    fail(`json: ${path.relative(root, file)}: ${error instanceof Error ? error.message : error}`)
  }
}
console.log(`json: checked ${jsonFiles.length} files`)

// 3. Package contracts.
const packageDirs = ['balance-usage', 'sidebar-toolkit', 'suite']
const manifests = new Map()
for (const dir of packageDirs) {
  const manifestPath = path.join(root, 'packages', dir, 'package.json')
  if (!fs.existsSync(manifestPath)) {
    fail(`missing package: packages/${dir}/package.json`)
    continue
  }
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    manifests.set(dir, manifest)
    for (const required of ['name', 'version', 'type', 'license', 'exports', 'files']) {
      if (manifest[required] === undefined) fail(`packages/${dir}/package.json: missing "${required}"`)
    }
    for (const file of ['index.js', 'cordis.patch.yml', 'icon.svg', 'README.md']) {
      if (!fs.existsSync(path.join(root, 'packages', dir, file))) fail(`packages/${dir}/${file} is missing`)
    }
  } catch (error) {
    fail(`packages/${dir}/package.json: ${error instanceof Error ? error.message : error}`)
  }
}

const usage = manifests.get('balance-usage')
const toolkit = manifests.get('sidebar-toolkit')
const suite = manifests.get('suite')
if (usage?.name !== 'dsh-plugin-balance-usage') fail('packages/balance-usage: wrong package name')
if (toolkit?.name !== 'dsh-plugin-sidebar-toolkit') fail('packages/sidebar-toolkit: wrong package name')
if (suite?.name !== 'dsh-plugin-suite') fail('packages/suite: wrong package name')
if (usage && !fs.existsSync(path.join(root, 'packages', 'balance-usage', 'client.js'))) fail('balance-usage: client.js missing')
if (toolkit && !fs.existsSync(path.join(root, 'packages', 'sidebar-toolkit', 'client.js'))) fail('sidebar-toolkit: client.js missing')
if (toolkit && !fs.existsSync(path.join(root, 'packages', 'sidebar-toolkit', 'native-capture.ps1'))) fail('sidebar-toolkit: native-capture.ps1 missing')

if (suite) {
  const deps = suite.dependencies ?? {}
  for (const [name, dir] of [
    ['dsh-plugin-balance-usage', 'balance-usage'],
    ['dsh-plugin-sidebar-toolkit', 'sidebar-toolkit'],
  ]) {
    const spec = deps[name]
    if (typeof spec !== 'string' || !spec.startsWith('github:')) {
      fail(`packages/suite/package.json: ${name} must be a github: dependency`)
      continue
    }
    if (!spec.includes(`path:/packages/${dir}`)) fail(`packages/suite/package.json: ${name} must use path:/packages/${dir}`)
    if (!spec.includes('#v')) fail(`packages/suite/package.json: ${name} must pin a release tag (#v...)`)
    if (spec.includes('REPLACE_OWNER') || spec.includes('REPLACE_REPO')) {
      if (strict) fail(`packages/suite/package.json: ${name} still has placeholder GitHub coordinates`)
      else warn(`packages/suite/package.json: ${name} has placeholder GitHub coordinates (run tools/configure-github.mjs)`)
    }
  }
}

// 4. Cross-package leakage.
const readPackage = (dir, name) => {
  const file = path.join(root, 'packages', dir, name)
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''
}
for (const name of ['index.js', 'client.js']) {
  const usageText = readPackage('balance-usage', name)
  for (const token of ['dsh-plugin-sidebar-toolkit', 'dsh-plugin-suite', 'native-capture.ps1', 'restart-app', 'capture-start']) {
    if (usageText.includes(token)) fail(`packages/balance-usage/${name}: still mentions ${token}`)
  }
  const toolkitText = readPackage('sidebar-toolkit', name)
  for (const token of ['dsh-plugin-balance-usage', 'dsh-plugin-suite', '/dsh-plugin-balance-usage', 'UsagePage', 'SidebarEntry']) {
    if (toolkitText.includes(token)) fail(`packages/sidebar-toolkit/${name}: still mentions ${token}`)
  }
}

// 5. Personal data / secret patterns.
const sensitive = [
  ['personal Windows path', /C:\\Users\\/i],
  ['machine user name', new RegExp('Len' + 'ovo')],
  ['old local plugin id', new RegExp('5f7a' + '123f')],
  ['local view package', new RegExp('@dsh-' + 'local')],
  ['API key-like token', /sk-[A-Za-z0-9]{10,}/],
]
for (const file of textFiles) {
  if (file.endsWith('package-lock.json') || file.endsWith('pnpm-lock.yaml')) continue
  const text = fs.readFileSync(file, 'utf8')
  for (const [label, pattern] of sensitive) {
    if (pattern.test(text)) fail(`personal/secret pattern (${label}) in ${path.relative(root, file)}`)
  }
}

if (failures > 0) {
  console.error(`\n${failures} check(s) failed`)
  process.exitCode = 1
} else {
  console.log('\nall checks passed')
}
