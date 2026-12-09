#!/usr/bin/env node
/*
 * weftra-skills installer — copies the skill folders into an agent's skills directory,
 * and (opt-in) wires Weftra's MCP connection into a Claude Code project.
 *
 *   npx weftra-skills install                 # skills → ~/.claude/skills (home)
 *   npx weftra-skills install --project       # skills → ./.claude/skills (current repo)
 *   npx weftra-skills install --dir PATH      # skills → PATH
 *   npx weftra-skills install --with-mcp      # also add Weftra's MCP to ./.mcp.json (Claude Code)
 *   npx weftra-skills list                    # list the skills in this package
 *
 * --with-mcp is OPT-IN. It writes the Weftra MCP server into a Claude Code .mcp.json using the
 * remote Streamable HTTP front door (POST <instance>/api/mcp). It takes the instance URL from
 * --mcp-url or $WEFTRA_URL (prompting if a TTY is available), and references the project key as
 * ${WEFTRA_PROJECT_KEY} in the config — the key is NEVER written to disk; set it in your env.
 * The instance must have the remote MCP enabled (FA_MCP_HTTP_ENABLED=true).
 *
 * Apache-2.0. This installer only copies files and writes config; it provides none of Weftra's
 * platform guarantees. Run the work governed, with evidence, in Weftra.
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

const PKG_ROOT = path.resolve(__dirname, '..');
const SKILLS_SRC = path.join(PKG_ROOT, 'skills');

function listSkills() {
  if (!fs.existsSync(SKILLS_SRC)) return [];
  return fs.readdirSync(SKILLS_SRC, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(SKILLS_SRC, d.name, 'SKILL.md')))
    .map((d) => d.name)
    .sort();
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function flagValue(args, name) {
  const i = args.indexOf(name);
  return i !== -1 && args[i + 1] ? args[i + 1] : null;
}

function resolveSkillsTarget(args) {
  const dir = flagValue(args, '--dir');
  if (dir) return path.resolve(dir);
  if (args.includes('--project')) return path.resolve('.claude', 'skills');
  return path.join(os.homedir(), '.claude', 'skills');
}

function normalizeMcpUrl(raw) {
  let u = String(raw).trim().replace(/\/+$/, '');
  if (!/^https?:\/\//.test(u)) u = 'https://' + u;
  if (!/\/api\/mcp$/.test(u)) u += '/api/mcp';
  return u;
}

function promptSync(question) {
  // Minimal synchronous prompt without dependencies; returns '' if no TTY.
  if (!process.stdin.isTTY) return '';
  try {
    process.stdout.write(question);
    const buf = Buffer.alloc(1024);
    const fd = fs.openSync('/dev/tty', 'rs');
    const n = fs.readSync(fd, buf, 0, 1024, null);
    fs.closeSync(fd);
    return buf.toString('utf8', 0, n).trim();
  } catch (_) {
    return '';
  }
}

function writeMcpConfig(url, target) {
  const file = path.join(target, '.mcp.json');
  let cfg = {};
  if (fs.existsSync(file)) {
    try { cfg = JSON.parse(fs.readFileSync(file, 'utf8')) || {}; }
    catch (_) { throw new Error(`Existing ${file} is not valid JSON; fix it or move it, then re-run.`); }
  }
  cfg.mcpServers = cfg.mcpServers || {};
  cfg.mcpServers.weftra = {
    type: 'http',
    url,
    // The project key is referenced from the environment, never written to disk.
    headers: { Authorization: 'Bearer ${WEFTRA_PROJECT_KEY}' },
  };
  fs.writeFileSync(file, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
  return file;
}

function doMcp(args) {
  let url = flagValue(args, '--mcp-url') || process.env.WEFTRA_URL || '';
  if (!url) url = promptSync('Weftra instance URL (e.g. https://weftra.example.com): ');
  if (!url) {
    console.log('\n--with-mcp: no instance URL given.');
    console.log('  Re-run with:  npx weftra-skills install --with-mcp --mcp-url https://<your-instance>');
    console.log('  or set WEFTRA_URL in your environment first.');
    return false;
  }
  const mcpUrl = normalizeMcpUrl(url);
  // .mcp.json belongs at the project root (or --mcp-dir / --home), NOT inside the skills --dir.
  const target = flagValue(args, '--mcp-dir') || (args.includes('--home') ? os.homedir() : process.cwd());
  const file = writeMcpConfig(mcpUrl, target);
  console.log('\nWeftra MCP connection written to ' + file);
  console.log('  server: weftra  →  ' + mcpUrl + '  (Streamable HTTP front door)');
  console.log('  auth:   Authorization: Bearer ${WEFTRA_PROJECT_KEY}  (read from your env, not stored)');
  console.log('\nNext:');
  console.log('  1. export WEFTRA_PROJECT_KEY=<your project key>   # a tenant credential — keep it out of commits');
  console.log('  2. Your instance must have the remote MCP on:     FA_MCP_HTTP_ENABLED=true');
  console.log('  3. Restart / reconnect your Claude Code session so it picks up the server.');
  console.log('\n(For Codex, Cursor, or other MCP clients, add the same http server + Authorization header in that client\'s MCP config.)');
  return true;
}

function main() {
  const args = process.argv.slice(2);
  const cmd = args.find((a) => !a.startsWith('-')) || 'install';
  const skills = listSkills();

  if (cmd === 'list') {
    console.log('weftra-skills — ' + skills.length + ' skill(s):');
    skills.forEach((s) => console.log('  - ' + s));
    return;
  }
  if (cmd !== 'install') {
    console.error('Unknown command: ' + cmd + '\nUsage: weftra-skills install [--project | --dir PATH] [--with-mcp [--mcp-url URL]]');
    process.exit(1);
  }

  const target = resolveSkillsTarget(args);
  if (!skills.length) { console.error('No skills found in package.'); process.exit(1); }

  fs.mkdirSync(target, { recursive: true });
  for (const s of skills) copyDir(path.join(SKILLS_SRC, s), path.join(target, s));

  console.log('Installed ' + skills.length + ' Weftra skill(s) into ' + target);
  skills.forEach((s) => console.log('  + ' + s));

  if (args.includes('--with-mcp')) doMcp(args);

  console.log('\nThese skills teach conventions; they are not Weftra itself.');
  console.log('Run the work governed, with evidence, in Weftra.');
}

main();
