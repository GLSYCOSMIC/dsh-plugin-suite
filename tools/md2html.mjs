#!/usr/bin/env node
/**
 * Minimal Markdown -> printable HTML for this repository's docs.
 * Covers only the constructs the docs use: h1-h4, tables, fenced code,
 * bullet/ordered lists, blockquotes, horizontal rules, and inline
 * code / bold / links.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/`|\*\*|\[|\]|\(|\)/g, '')
    .trim()
    .replace(/[^\w\u4e00-\u9fff]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'section'
}

function inline(text) {
  const codes = []
  let out = escapeHtml(text)
  out = out.replace(/`([^`]+)`/g, (_, code) => {
    codes.push(`<code>${code}</code>`)
    return `\u0000${codes.length - 1}\u0000`
  })
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, text, href) =>
    /^(https?:|#)/i.test(href)
      ? `<a href="${href}">${text}</a>`
      : `<span class="xref">${text}</span>`)
  out = out.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)])
  return out
}

function render(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const headings = []
  const used = new Map()
  const html = []
  let i = 0

  const uniqueId = (raw) => {
    let id = slugify(raw)
    const seen = used.get(id) ?? 0
    used.set(id, seen + 1)
    return seen === 0 ? id : `${id}-${seen}`
  }

  const flushList = (items, ordered) => {
    if (items.length === 0) return
    const tag = ordered ? 'ol' : 'ul'
    html.push(`<${tag}>${items.map((it) => `<li>${inline(it)}</li>`).join('')}</${tag}>`)
    items.length = 0
  }

  let listItems = []
  let listOrdered = false

  const closeList = () => flushList(listItems, listOrdered)

  while (i < lines.length) {
    const line = lines[i]

    if (line.startsWith('```')) {
      closeList()
      const lang = line.slice(3).trim()
      const buf = []
      i += 1
      while (i < lines.length && !lines[i].startsWith('```')) {
        buf.push(lines[i])
        i += 1
      }
      i += 1
      const cls = lang ? ` class="lang-${escapeHtml(lang)}"` : ''
      html.push(`<pre><code${cls}>${escapeHtml(buf.join('\n'))}</code></pre>`)
      continue
    }

    if (/^\s*$/.test(line)) {
      closeList()
      i += 1
      continue
    }

    if (line.trim() === '---') {
      closeList()
      html.push('<hr>')
      i += 1
      continue
    }

    const heading = /^(#{1,4})\s+(.*)$/.exec(line)
    if (heading) {
      closeList()
      const level = heading[1].length
      const text = heading[2].trim()
      const id = uniqueId(text)
      headings.push({ level, text, id })
      html.push(`<h${level} id="${id}">${inline(text)}</h${level}>`)
      i += 1
      continue
    }

    if (line.startsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|?\s*$/.test(lines[i + 1])) {
      closeList()
      const cells = (row) =>
        row
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((c) => c.trim())
      const header = cells(line)
      i += 2
      const rows = []
      while (i < lines.length && lines[i].startsWith('|')) {
        rows.push(cells(lines[i]))
        i += 1
      }
      const head = `<thead><tr>${header.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead>`
      const body = rows.length
        ? `<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody>`
        : ''
      html.push(`<table>${head}${body}</table>`)
      continue
    }

    if (/^>\s?/.test(line)) {
      closeList()
      const buf = []
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^>\s?/, ''))
        i += 1
      }
      html.push(`<blockquote>${inline(buf.join(' '))}</blockquote>`)
      continue
    }

    const bullet = /^[-*]\s+(.*)$/.exec(line)
    const ordered = /^\d+\.\s+(.*)$/.exec(line)
    if (bullet || ordered) {
      const isOrdered = Boolean(ordered)
      if (listItems.length > 0 && isOrdered !== listOrdered) closeList()
      listOrdered = isOrdered
      listItems.push((bullet ?? ordered)[1])
      i += 1
      continue
    }

    closeList()
    html.push(`<p>${inline(line)}</p>`)
    i += 1
  }

  closeList()
  return { html: html.join('\n'), headings }
}

const [, , ...args] = process.argv
if (args.length < 3) {
  console.error('usage: md2html.mjs <out.html> <title> <doc.md> [<doc.md> ...]')
  process.exit(1)
}

const [outPath, title, ...docPaths] = args

let pkgVersion = ''
try {
  pkgVersion = JSON.parse(readFileSync(resolve(dirname(outPath), '..', 'package.json'), 'utf8')).version ?? ''
} catch {
  pkgVersion = ''
}
const versionLine = pkgVersion ? ` · v${escapeHtml(pkgVersion)}` : ''
const sections = []
for (const docPath of docPaths) {
  const markdown = readFileSync(resolve(docPath), 'utf8')
  const { html, headings } = render(markdown)
  sections.push({ name: basename(docPath), html, headings })
}

const toc = sections
  .flatMap((section) =>
    section.headings
      .filter((h) => h.level === 2)
      .map((h) => `<li><a href="#${h.id}">${escapeHtml(h.text)}</a></li>`),
  )
  .join('\n')

const body = sections
  .map((section, index) => `<section class="doc${index > 0 ? ' doc-break' : ''}">${section.html}</section>`)
  .join('\n')

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<style>
  @page { size: A4; margin: 16mm 14mm 18mm; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body {
    margin: 0;
    font-family: "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif;
    font-size: 10.5pt;
    line-height: 1.62;
    color: #1a1a1a;
  }
  .cover { height: 252mm; display: flex; flex-direction: column; justify-content: center; break-after: page; }
  .cover h1 { font-size: 26pt; margin: 0 0 6mm; border: none; padding: 0; }
  .cover .sub { font-size: 11pt; color: #666; margin: 0 0 2mm; }
  .cover .meta { margin-top: 14mm; font-size: 9.5pt; color: #888; }
  .toc { margin-top: 12mm; font-size: 10pt; }
  .toc h2 { font-size: 10pt; color: #888; font-weight: 500; border: none; padding: 0; margin: 0 0 3mm; }
  .toc ul { columns: 2; column-gap: 10mm; margin: 0; padding-left: 5mm; }
  .toc li { margin: 0 0 1.4mm; break-inside: avoid; }
  .toc a { color: #2d5bff; text-decoration: none; }
  .doc-break { break-before: page; }
  h1 { font-size: 18pt; margin: 0 0 5mm; padding-bottom: 2.5mm; border-bottom: 1.5pt solid #ddd; }
  h2 { font-size: 13.5pt; margin: 8mm 0 3mm; padding-bottom: 1.5mm; border-bottom: 0.8pt solid #e6e6e6; break-after: avoid; }
  h3 { font-size: 11.5pt; margin: 6mm 0 2mm; break-after: avoid; }
  h4 { font-size: 10.5pt; margin: 5mm 0 2mm; break-after: avoid; }
  p { margin: 0 0 2.6mm; }
  ul, ol { margin: 0 0 2.8mm; padding-left: 6mm; }
  li { margin: 0 0 1.2mm; }
  a { color: #2d5bff; }
  .xref { color: #444; border-bottom: 0.6pt dotted #bbb; }
  code {
    font-family: "Cascadia Mono", Consolas, monospace;
    font-size: 9pt;
    background: #f2f4f7;
    padding: 0.4mm 1.2mm;
    border-radius: 1mm;
    word-break: break-word;
  }
  pre {
    background: #f6f8fa;
    border: 0.6pt solid #e3e6ea;
    border-radius: 1.6mm;
    padding: 3mm 3.5mm;
    margin: 0 0 3mm;
    overflow: hidden;
    break-inside: avoid;
  }
  pre code { background: none; padding: 0; font-size: 8.4pt; line-height: 1.5; white-space: pre-wrap; word-break: break-word; }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 0 0 3.4mm;
    font-size: 9pt;
    break-inside: auto;
  }
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
  th, td { border: 0.6pt solid #d8dde3; padding: 1.6mm 2mm; text-align: left; vertical-align: top; word-break: break-word; }
  th { background: #f2f4f7; font-weight: 600; }
  blockquote { margin: 0 0 3mm; padding: 2mm 3mm; border-left: 2pt solid #d8dde3; color: #555; background: #fafbfc; }
  hr { border: none; border-top: 0.8pt solid #e6e6e6; margin: 5mm 0; }
</style>
</head>
<body>
<div class="cover">
  <h1>${escapeHtml(title)}</h1>
  <p class="sub">DeepSeek Harness 插件开发文档</p>
  <p class="sub">dsh-plugin-balance-usage${versionLine}</p>
  <div class="toc">
    <h2>目录</h2>
    <ul>${toc}</ul>
  </div>
  <p class="meta">生成于 ${new Date().toLocaleDateString('sv-SE')} · 由仓库内的 docs/*.md 渲染</p>
</div>
${body}
</body>
</html>`

writeFileSync(outPath, html, 'utf8')
console.log(`wrote ${outPath} (${html.length} bytes, ${sections.length} docs, ${toc ? toc.split('</li>').length - 1 : 0} toc entries)`)
