#!/usr/bin/env node
// Update the GitHub owner/repository used by the suite manifest, docs and links.
// Usage: node tools/configure-github.mjs <owner>/<repo>
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const raw = (process.argv[2] ?? '').trim()
const repo = raw
  .replace(/^https?:\/\/github\.com\//i, '')
  .replace(/\.git$/i, '')
  .replace(/\/+$/, '')
if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) {
  console.error('Usage: node tools/configure-github.mjs <owner>/<repo>')
  process.exit(1)
}
const [owner, name] = repo.split('/')
const currentRepo = 'GLSYCOSMIC/dsh-plugin-suite'

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else out.push(full)
  }
  return out
}

const changed = []
for (const file of walk(root)) {
  if (!/\.(md|json|yml|yaml|mjs|ps1|txt)$/i.test(file)) continue
  const before = fs.readFileSync(file, 'utf8')
  const after = before.split(currentRepo).join(repo)
  if (after !== before) {
    fs.writeFileSync(file, after)
    changed.push(path.relative(root, file))
  }
}

// Add repository metadata to the manifests when it is still absent.
const manifests = [
  [path.join(root, 'package.json'), ''],
  [path.join(root, 'packages', 'balance-usage', 'package.json'), 'packages/balance-usage'],
  [path.join(root, 'packages', 'sidebar-toolkit', 'package.json'), 'packages/sidebar-toolkit'],
  [path.join(root, 'packages', 'suite', 'package.json'), 'packages/suite'],
]
for (const [manifestPath, directory] of manifests) {
  if (!fs.existsSync(manifestPath)) continue
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  manifest.repository = {
    type: 'git',
    url: `git+https://github.com/${owner}/${name}.git`,
    ...(directory === '' ? {} : { directory }),
  }
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n')
  changed.push(path.relative(root, manifestPath))
}

console.log(`GitHub repository: ${owner}/${name}`)
console.log(`updated ${changed.length} file(s):`)
for (const file of [...new Set(changed)].sort()) console.log(`  ${file}`)
console.log('Next: review the diff, commit, tag with tools/release.mjs, and push the tag.')
