// Validates a release before the npm publish workflow runs.
//
// The single source of truth is `package.json` `version` plus the git tag
// `v<version>` pointing at a commit that is on `origin/main`. Nothing in this
// script, the workflow or the README pins a version number: read it from
// package.json, or pass `--version` explicitly.
//
// Usage (inside the repository):
//   node scripts/release.mjs check --tag v0.2.0 --version 0.2.0
//   node scripts/release.mjs check --tag v0.2.0            # version from package.json
//   node scripts/release.mjs notes --version 0.2.0        # changelog section for GitHub Release
//   node scripts/release.mjs notes --version 0.2.0 --out "$RUNNER_TEMP/release-notes.md"
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));

const args = process.argv.slice(2);
const command = args[0];
const flag = (name) => {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? undefined : args[index + 1];
};

// Release tags are `v` + a semver version. A prerelease suffix
// (`v1.2.3-beta.1`) is matched by the pattern but then rejected by the stable
// `X.Y.Z` check below: this workflow publishes stable releases only, and
// `check:pack` (`version is a stable semver`) would refuse a prerelease
// package anyway.
const TAG_PATTERN = /^v(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/;
const VERSION_PATTERN = /^\d+\.\d+\.\d+$/;

const fail = (message) => {
  console.error(`release check failed: ${message}`);
  process.exit(1);
};

const git = (...gitArgs) => spawnSync('git', gitArgs, { cwd: root, encoding: 'utf8' });

/** Prints the CHANGELOG section for `version`, without the heading line. */
function changelogSection(version) {
  const text = readFileSync(resolve(root, 'CHANGELOG.md'), 'utf8');
  const lines = text.split('\n');
  const heading = new RegExp(`^## ${version.replace(/\./g, '\\.')}(?:\\s|$)`);
  const start = lines.findIndex((line) => heading.test(line));
  if (start === -1) fail(`CHANGELOG.md has no section for ${version}`);
  // The section ends at the next `## ` heading, so the notes cannot bleed
  // into an older release.
  const end = lines.findIndex((line, index) => index > start && /^##\s/.test(line));
  const body = lines.slice(start + 1, end === -1 ? lines.length : end);
  while (body.length && body[0].trim() === '') body.shift();
  while (body.length && body[body.length - 1].trim() === '') body.pop();
  if (!body.length) fail(`CHANGELOG.md section for ${version} is empty`);
  return body.join('\n');
}

function check() {
  const tag = flag('tag') ?? process.env.GITHUB_REF_NAME;
  const version = flag('version') ?? process.env.VERSION ?? pkg.version;
  if (!tag) fail('no tag; pass --tag vX.Y.Z or set GITHUB_REF_NAME');

  const match = TAG_PATTERN.exec(tag);
  if (!match) fail(`tag ${tag} must match v<major>.<minor>.<patch> (optionally -prerelease)`);
  const tagVersion = match[1];
  if (!VERSION_PATTERN.test(tagVersion)) fail(`tag ${tag} must name a stable X.Y.Z version`);
  if (tagVersion !== version) {
    fail(`tag ${tag} does not match package.json version ${version}; bump the version or the tag`);
  }
  if (pkg.name !== '@llm011/prism-ui') fail(`unexpected package name ${pkg.name}`);

  // The tag is pushed from a commit that must already be on the default
  // branch: an unmerged branch tag must never reach npm.
  const head = git('rev-parse', 'HEAD').stdout.trim();
  const main = git('rev-parse', 'origin/main').stdout.trim();
  if (!head || !main) fail('cannot resolve HEAD or origin/main; check out the repository with tags/fetch-depth 0');
  const ancestor = git('merge-base', '--is-ancestor', 'HEAD', 'origin/main');
  if (ancestor.status !== 0) {
    fail(`HEAD ${head.slice(0, 12)} is not an ancestor of origin/main ${main.slice(0, 12)}`);
  }
  // If the tag already exists locally, it must point at the commit being built.
  if (git('rev-parse', '--verify', '--quiet', `refs/tags/${tag}`).status === 0) {
    const tagged = git('rev-parse', `${tag}^{commit}`).stdout.trim();
    if (tagged !== head) fail(`tag ${tag} points at ${tagged.slice(0, 12)}, not HEAD ${head.slice(0, 12)}`);
  }
  // The CHANGELOG must describe the version being published.
  const notes = changelogSection(version);
  console.log(`release check: ${pkg.name}@${version} tag ${tag} on origin/main (${head.slice(0, 12)}), ${notes.split('\n').length} changelog lines`);
}

function notes() {
  const version = flag('version') ?? process.env.VERSION ?? pkg.version;
  if (!VERSION_PATTERN.test(version)) fail(`version ${version} must be X.Y.Z`);
  const body = changelogSection(version);
  const title = `${pkg.name} ${version}`;
  const out = flag('out');
  if (out) {
    writeFileSync(resolve(out), body + '\n', 'utf8');
    console.log(`title: ${title}`);
    console.log(`body: ${out}`);
  } else {
    console.log(`title: ${title}`);
    console.log('');
    console.log(body);
  }
}

if (command === 'check') check();
else if (command === 'notes') notes();
else fail('usage: release.mjs check --tag vX.Y.Z | notes --version X.Y.Z [--out file]');
