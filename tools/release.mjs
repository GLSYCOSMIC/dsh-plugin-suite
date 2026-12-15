#!/usr/bin/env node
// Bump every package to one version, repin the suite dependencies, verify,
// then commit and tag. Pushing is left to the maintainer.
// Usage: node tools/release.mjs <version> [--no-git]
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const version = args.find(arg => !arg.startsWith('--'))
const noGit = args.includes('--no-git')
if (!version || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
  console.error('Usage: node tools/release.mjs <semver> [--no-git]')
  process.exit(1)
}

const manifests = [
  path.join(root, 'package.json'),
  path.join(root, 'packages', 'balance-usage', 'package.json'),
  path.join(root, 'packages', 'sidebar-toolkit', 'package.json'),
  path.join(root, 'packages', 'suite', 'package.json'),
]
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n')

const suite = read(manifests[3])
const deps = suite.dependencies ?? {}
const parseSpec = (spec) => {
  const match = typeof spec === 'string' ? spec.match(/^github:([^#]+)#v([^&]+)&path:(\/packages\/.+)$/) : null
  return match ? { repo: match[1], subdir: match[3] } : null
}
const specs = {}
for (const name of ['dsh-plugin-balance-usage', 'dsh-plugin-sidebar-toolkit']) {
  const parsed = parseSpec(deps[name])
  if (parsed === null) {
    console.error(`Cannot parse ${name} dependency: ${String(deps[name])}`)
    console.error('Run "node tools/configure-github.mjs <owner>/<repo>" first.')
    process.exit(1)
  }
  specs[name] = parsed
}

for (const file of manifests) {
  const manifest = read(file)
  manifest.version = version
  write(file, manifest)
}
suite.version = version
for (const name of Object.keys(specs)) {
  suite.dependencies[name] = `github:${specs[name].repo}#v${version}&path:${specs[name].subdir}`
}
write(manifests[3], suite)

const verify = spawnSync(process.execPath, [path.join(root, 'tools', 'verify.mjs'), '--strict'], { cwd: root, stdio: 'inherit' })
if (verify.status !== 0) {
  console.error('verify failed; the version changes are still on disk — fix them or revert with git.')
  process.exit(verify.status ?? 1)
}

if (noGit) {
  console.log(`Versions bumped to ${version}. Commit and tag v${version} yourself.`)
  process.exit(0)
}

const git = (gitArgs) => {
  const result = spawnSync('git', gitArgs, { cwd: root, stdio: 'inherit' })
  if (result.status !== 0) {
    console.error(`git ${gitArgs.join(' ')} failed`)
    process.exit(result.status ?? 1)
  }
}
git(['add', '-A'])
git(['commit', '-m', `release v${version}`])
git(['tag', `v${version}`])
console.log(`Created tag v${version}.`)
console.log('Remaining manual steps:')
console.log('  1. Add this version to docs/CHANGELOG.md and update the install examples in README.md / README.zh.md if they pin a tag.')
console.log(`  2. Push: git push origin HEAD && git push origin v${version}`)
