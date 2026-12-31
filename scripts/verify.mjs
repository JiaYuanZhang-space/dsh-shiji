#!/usr/bin/env node
/**
 * Release verification for Shiji. No network and no dependency install.
 * It checks the bundle manifest, DSH compatibility range, shipped files,
 * locale metadata, detail documents, original artwork, optional storefront
 * screenshots, README links, client constraints and syntax before publish.
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import semver from 'semver'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const failures = []
let checks = 0
const check = (condition, message) => {
  checks += 1
  if (!condition) failures.push(message)
}
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8')
const exists = (relative) => fs.existsSync(path.join(root, relative))
const fileStat = (relative) => fs.statSync(path.join(root, relative))
const insideRoot = (relative) => {
  const resolved = path.resolve(root, relative)
  return resolved === root || resolved.startsWith(root + path.sep)
}

const pkg = JSON.parse(read('package.json'))
const REQUIRED_PACKAGE = '@jiayuanzhang-space/dsh-shiji'
const REQUIRED_VERSION = '1.0.0'

check(pkg.name === REQUIRED_PACKAGE, `package.name must be ${REQUIRED_PACKAGE}`)
check(semver.valid(pkg.version) === REQUIRED_VERSION, `package.version must be ${REQUIRED_VERSION}`)
check(pkg.type === 'module', 'package.type must be module')
check(pkg.license === 'MIT', 'package.license must be MIT')
check(pkg.main === './index.js', 'package.main must point to ./index.js')
check(pkg.repository?.url?.includes('github.com/JiaYuanZhang-space/dsh-shiji'), 'repository must point to the planned GitHub repo')
check(pkg.publishConfig?.access === 'public', 'scoped package must publish publicly')
check(!pkg.dependencies || Object.keys(pkg.dependencies).length === 0, 'runtime dependencies must stay empty')
for (const script of ['preinstall', 'install', 'postinstall']) {
  check(!pkg.scripts || !pkg.scripts[script], `install-time script is not allowed: ${script}`)
}
check(typeof pkg.scripts?.test === 'string', 'package.scripts.test is required')
check(typeof pkg.scripts?.verify === 'string', 'package.scripts.verify is required')
check(typeof pkg.scripts?.prepack === 'string', 'package.scripts.prepack is required')
check(!fs.readdirSync(root).some((name) => name.endsWith('.tgz')), 'remove local .tgz files before publish')

// Exports must resolve to real files inside this package.
for (const [subpath, target] of Object.entries(pkg.exports || {})) {
  const value = typeof target === 'string' ? target : target?.default
  if (subpath.includes('*')) continue
  check(typeof value === 'string' && insideRoot(value) && exists(value), `exports ${subpath} must resolve to a shipped file`)
}
check(pkg.exports?.['./client'] === './client.js', 'exports ./client must point to client.js')
check(pkg.exports?.['./icon'] === './icon.svg', 'exports ./icon must point to icon.svg')

// Bundle and client manifest.
check(pkg.dsh?.bundle?.patch === './cordis.patch.yml', 'dsh.bundle.patch must point to cordis.patch.yml')
check(exists('cordis.patch.yml'), 'cordis.patch.yml must exist')
if (exists('cordis.patch.yml')) {
  const patch = read('cordis.patch.yml')
  check(patch.includes('- insert:') && patch.includes(`name: '${pkg.name}'`), 'cordis.patch.yml must insert this package')
  check(patch.includes('id: shiji'), 'cordis.patch.yml must use the stable row id shiji')
}
check(pkg.dsh?.client?.platform === 'web', 'dsh.client.platform must be web (Desktop renders the same web client)')
check(pkg.dsh?.client?.immediately === true, 'dsh.client.immediately must be true so the sidebar entry appears before opening the panel')
check(
  JSON.stringify(pkg.dsh?.client?.inject) ===
    JSON.stringify(['@deepseek-ai/dsh-client-ui-slots', '@deepseek-ai/dsh-client-locale']),
  'dsh.client.inject must list exactly the two ordering dependencies used',
)

// DSH semver range: current, whole 0.3/0.4 lines, explicit prereleases, and no guessed 0.5.
const range = pkg.engines?.dsh
check(typeof range === 'string' && semver.validRange(range), 'engines.dsh must be a valid semver range')
if (typeof range === 'string') {
  for (const version of ['0.3.0-rc.3', '0.3.0', '0.3.0-rc.4', '0.3.8', '0.4.0-rc.1', '0.4.0-rc.2', '0.4.0', '0.4.9']) {
    check(semver.satisfies(version, range), `engines.dsh should accept ${version}`)
  }
  for (const version of ['0.2.9', '0.3.0-alpha.1', '0.5.0-rc.1', '0.5.0', '1.0.0']) {
    check(!semver.satisfies(version, range), `engines.dsh must not claim untested ${version}`)
  }
}
check(semver.satisfies('22.12.0', pkg.engines?.node || '>=22'), 'engines.node should accept Node 22')

// Shipped files and developer files.
const requiredFiles = [
  'index.js',
  'engine.js',
  'platform.js',
  'client.js',
  'watchers/windows-watcher.ps1',
  'watchers/macos-watcher.js',
  'cordis.patch.yml',
  'icon.svg',
  'README.md',
  'README.en.md',
  'PRIVACY.md',
  'CHANGELOG.md',
  'LICENSE',
  'docs/DETAIL.md',
  'docs/DETAIL.zh.md',
  'docs/preview.svg',
  'docs/ARCHITECTURE.md',
  'docs/PUBLISHING.md',
  'locale/zh.json',
  'locale/en.json',
  'market/JiaYuanZhang-space__dsh-shiji.yml',
  'assets/icon-180.png',
  'assets/icon-512.png',
  '.github/workflows/ci.yml',
  '.github/workflows/release.yml',
  'scripts/smoke-watcher.mjs',
]
for (const file of requiredFiles) check(exists(file), `required file missing: ${file}`)
const files = Array.isArray(pkg.files) ? pkg.files : []
for (const entry of [
  'index.js',
  'engine.js',
  'platform.js',
  'client.js',
  'watchers',
  'cordis.patch.yml',
  'locale',
  'docs',
  'icon.svg',
  'assets',
  'README.md',
  'README.en.md',
  'CHANGELOG.md',
  'LICENSE',
  'PRIVACY.md',
  'test',
  'scripts',
  'market',
]) {
  check(files.includes(entry), `package.files must include ${entry}`)
}
for (const entry of files) check(exists(entry), `package.files entry does not exist: ${entry}`)

// Locales and detail documents.
const localeZh = JSON.parse(read('locale/zh.json'))
const localeEn = JSON.parse(read('locale/en.json'))
for (const [name, locale] of [['zh', localeZh], ['en', localeEn]]) {
  check(typeof locale.meta?.title === 'string' && locale.meta.title.length >= 3, `${name} meta.title missing`)
  check(typeof locale.meta?.description === 'string' && locale.meta.description.length >= 40, `${name} meta.description too short`)
  check(typeof locale.meta?.detail === 'string' && locale.meta.detail.endsWith('.md'), `${name} meta.detail must name a markdown file`)
  check(locale.meta.title.toLowerCase().includes(name === 'zh' ? '时迹' : 'shiji'), `${name} title should name the product`)
  const detailPath = locale.meta.detail
  check(typeof detailPath === 'string' && insideRoot(detailPath) && exists(detailPath), `${name} detail document missing`)
  if (typeof detailPath === 'string' && exists(detailPath)) {
    const lines = read(detailPath).trim().split(/\r?\n/).filter(Boolean)
    check(lines.length === 1, `${name} detail document must be exactly one image line`)
    const match = lines[0]?.match(/^!\[[^\]]+\]\(([^)/]+\.svg)\)$/)
    check(Boolean(match), `${name} detail line must contain one local SVG image and alt text`)
    if (match) {
      const imagePath = `docs/${match[1]}`
      check(exists(imagePath), `${name} detail image missing: ${imagePath}`)
      if (exists(imagePath)) {
        const svg = read(imagePath)
        check(/width="640"\s+height="300"/.test(svg) || /width="640"\s+height="300"/.test(svg.replace(/\n/g, ' ')), 'preview.svg must be 640x300')
        check(svg.includes('viewBox="0 0 640 300"'), 'preview.svg must have a 640x300 viewBox')
        check(!/<(text|script|style|image|foreignObject)\b/i.test(svg), 'preview.svg must be text-free and self-contained')
        check(!/\son[a-z]+\s*=/i.test(svg), 'preview.svg must not contain event handlers')
        check(!/href\s*=\s*["']https?:/i.test(svg), 'preview.svg must not fetch remote resources')
        check(Buffer.byteLength(svg) <= 1024 * 1024, 'preview.svg should stay under 1 MiB')
      }
    }
  }
}

// Original icon and raster derivatives for storefronts.
const icon = read('icon.svg')
check(/width="36"\s+height="36"/.test(icon), 'icon.svg must be 36x36')
check(icon.includes('viewBox="0 0 36 36"'), 'icon.svg must use a 36x36 viewBox')
check(Buffer.byteLength(icon) <= 256 * 1024, 'icon.svg must be <= 256 KiB')
check(!/<(text|script|style|image|foreignObject)\b/i.test(icon), 'icon.svg must be self-contained vector artwork')
check(!/\son[a-z]+\s*=/i.test(icon), 'icon.svg must not contain event handlers')

function pngInfo(relative) {
  const buffer = fs.readFileSync(path.join(root, relative))
  const signature = buffer.subarray(0, 8).toString('hex')
  const isPng = signature === '89504e470d0a1a0a'
  return {
    isPng,
    width: isPng ? buffer.readUInt32BE(16) : 0,
    height: isPng ? buffer.readUInt32BE(20) : 0,
    bytes: buffer.length,
  }
}
for (const [file, size] of [['assets/icon-180.png', 180], ['assets/icon-512.png', 512]]) {
  if (!exists(file)) continue
  const info = pngInfo(file)
  check(info.isPng, `${file} is not a PNG`)
  check(info.width === size && info.height === size, `${file} must be ${size}x${size}`)
  check(info.bytes >= 1000 && info.bytes <= 256 * 1024, `${file} has an unexpected size`)
}

// Optional storefront screenshots. They are never synthesized from a mock
// page: when present they must be real PNGs inside the package. The feature
// illustration in docs/DETAIL*.md is validated unconditionally above.
if (exists('screenshots.json')) {
  const raw = JSON.parse(read('screenshots.json'))
  const screenshots = Array.isArray(raw) ? raw : Array.isArray(raw.screenshots) ? raw.screenshots : []
  check(screenshots.length >= 1 && screenshots.length <= 8, 'screenshots.json must list 1-8 images')
  check(new Set(screenshots).size === screenshots.length, 'screenshots.json should not repeat images')
  for (const image of screenshots) {
    check(typeof image === 'string' && !image.startsWith('/') && !image.includes('..') && insideRoot(image), `screenshot path must be package-relative: ${image}`)
    if (typeof image !== 'string' || !insideRoot(image) || !exists(image)) {
      if (typeof image === 'string') check(false, `screenshot missing: ${image}`)
      continue
    }
    const info = pngInfo(image)
    check(info.isPng, `screenshot is not a PNG: ${image}`)
    check(info.width >= 800 && info.height >= 480, `screenshot is too small: ${image} (${info.width}x${info.height})`)
    check(info.bytes >= 10_000, `screenshot looks empty: ${image} (${info.bytes} bytes)`)
  }
}

// Marketplace listing draft.
if (exists('market/JiaYuanZhang-space__dsh-shiji.yml')) {
  const listing = read('market/JiaYuanZhang-space__dsh-shiji.yml')
  check(listing.includes('url: https://github.com/JiaYuanZhang-space/dsh-shiji'), 'listing url must match package repository')
  check(listing.includes('name: JiaYuanZhang-space/dsh-shiji'), 'listing name must be owner/repo')
  check(/^category: usage$/m.test(listing), 'listing category should be usage')
  check(/^  en: .+\.$/m.test(listing), 'listing description.en must be one line ending in a period')
  check(/^  zh: .+。$/m.test(listing), 'listing description.zh must be one line ending with a full stop')
  check(listing.includes('assets/icon-180.png'), 'listing icon should point at the GitHub-hosted raster icon')
  check(!listing.includes('": '), 'listing should not contain an accidental nested key')
  check(!/^#/m.test(listing), 'listing YAML must not contain comments')
}

// Changelog and READMEs.
const changelog = read('CHANGELOG.md')
check(changelog.includes(`## [${REQUIRED_VERSION}]`), 'CHANGELOG must contain the current version section')
for (const file of ['README.md', 'README.en.md']) {
  const text = read(file)
  for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
    let target = match[1].trim().replace(/^<|>$/g, '')
    if (/^(https?:|mailto:|#)/.test(target)) continue
    target = target.split('#')[0]
    check(target !== '' && insideRoot(target) && exists(target), `${file} has a broken relative link: ${match[1]}`)
  }
  for (const phrase of ['docs/ARCHITECTURE.md', 'docs/PUBLISHING.md', 'docs/preview.svg']) {
    check(text.includes(phrase), `${file} should reference ${phrase}`)
  }
}

// Client constraints: public APIs and theme tokens only.
const client = read('client.js')
check(client.includes("window.__ModuleLoader__.load({") && client.includes(`id: '${pkg.name}'`), 'client.js loader id must match package name')
check(!client.includes('@deepseek-ai/dsh-client-'), 'client.js must not import a private Harness Client package')
check(!/from ['"]@deepseek-ai\//.test(client), 'client.js must be a standalone module-loader factory')
check(client.includes("ctx.slots.inject('sidebar.panellist'"), 'sidebar.panellist slot registration missing')
check(client.includes("ctx.slots.inject('main'"), 'main slot registration missing')
check(client.includes("key: 'shiji'"), 'main panel key shiji missing')
check(client.includes("id: 'shiji'"), 'sidebar panel id shiji missing')
const cssMatch = client.match(/const CSS = String\.raw`([\s\S]*?)`\n\n/)
check(Boolean(cssMatch), 'client CSS block not found')
if (cssMatch) {
  const css = cssMatch[1]
  check(!/#[0-9a-fA-F]{3,8}\b/.test(css), 'client CSS must not contain literal hex colours')
  check(!/\brgba?\(/.test(css) && !/\bhsla?\(/.test(css), 'client CSS must not contain literal rgb/hsl colours')
  for (const token of [
    '--dsw-alias-bg-base',
    '--dsw-alias-bg-layer-1',
    '--dsw-alias-bg-layer-2',
    '--dsw-alias-bg-overlay',
    '--dsw-alias-border-l1',
    '--dsw-alias-border-l2',
    '--dsw-alias-brand-primary',
    '--dsw-alias-label-primary',
    '--dsw-alias-label-secondary',
    '--dsw-alias-state-success-primary',
    '--dsw-alias-state-warn-primary',
    '--dsw-alias-state-error-primary',
    '--dsw-alias-state-idle-primary',
    '--dsw-font-family',
  ]) {
    check(css.includes(token), `client CSS must reference ${token}`)
  }
  check(css.includes('@container'), 'client layout should use width-based container queries')
  check(css.includes('prefers-reduced-motion'), 'client should respect prefers-reduced-motion')
  check(!/(^|\n)\s*(html|body|:root)\s*\{/.test(css), 'client CSS must stay scoped (no html/body/:root selectors)')
}
check(!/console\.(log|error|warn)\(['"]SJ_/.test(client), 'temporary debug logging must not ship')
check(!/__STYLES__|__COMPONENTS__|__PANEL__/.test(client), 'client placeholders left behind')

// Syntax checks for every JavaScript file that ships.
for (const file of [
  'index.js',
  'engine.js',
  'platform.js',
  'client.js',
  'watchers/macos-watcher.js',
  'scripts/smoke-watcher.mjs',
  'scripts/verify.mjs',
  'test/engine.test.mjs',
  'test/platform.test.mjs',
  'test/host.test.mjs',
  'test/client.test.mjs',
]) {
  if (!exists(file)) continue
  try {
    execFileSync(process.execPath, ['--check', path.join(root, file)], { stdio: 'pipe' })
  } catch (error) {
    failures.push(`syntax check failed: ${file}: ${String(error.stderr || error.message).slice(0, 300)}`)
  }
  checks += 1
}

// The Windows watcher is parsed as PowerShell when a PowerShell binary exists.
if (process.platform === 'win32' && exists('watchers/windows-watcher.ps1')) {
  try {
    const script = [
      "$errors = $null",
      "$tokens = $null",
      "[System.Management.Automation.Language.Parser]::ParseFile(",
      `  '${path.join(root, 'watchers', 'windows-watcher.ps1').replace(/'/g, "''")}',`,
      '  [ref]$tokens, [ref]$errors) | Out-Null',
      'if ($errors.Count -gt 0) { $errors | ForEach-Object { Write-Error $_.Message }; exit 1 }',
    ].join('\n')
    execFileSync('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', script], {
      stdio: 'pipe',
    })
    checks += 1
  } catch (error) {
    failures.push(`PowerShell syntax check failed: ${String(error.stderr || error.message).slice(0, 300)}`)
  }
}

check(fileStat('client.js').size <= 512 * 1024, 'client.js should remain small enough for a fast slot factory (< 512 KiB)')
check(!/(C:\\Users|\/Users\/|[A-Z]:\\)/.test(client), 'client.js should not contain local machine paths')

if (failures.length > 0) {
  console.error(`Shiji verify failed (${failures.length} of ${checks} checks):`)
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}
console.log(`Shiji verify passed (${checks} checks).`)
