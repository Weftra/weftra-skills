#!/usr/bin/env node
/*
 * weftra-skills installer — copies the skill folders into an agent's skills directory.
 * Model-agnostic: works for any agent that loads skills from a directory of <name>/SKILL.md.
 *
 *   npx weftra-skills install            # → ~/.claude/skills (home)
 *   npx weftra-skills install --project  # → ./.claude/skills (current repo)
 *   npx weftra-skills install --dir PATH # → PATH
 *   npx weftra-skills list               # list the skills in this package
 *
 * Apache-2.0. This installer only copies files; it provides none of Weftra's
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

function resolveTarget(args) {
  const dirFlag = args.indexOf('--dir');
  if (dirFlag !== -1 && args[dirFlag + 1]) return path.resolve(args[dirFlag + 1]);
  if (args.includes('--project')) return path.resolve('.claude', 'skills');
  return path.join(os.homedir(), '.claude', 'skills');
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
    console.error('Unknown command: ' + cmd + '\nUsage: weftra-skills install [--project | --dir PATH]');
    process.exit(1);
  }

  const target = resolveTarget(args);
  if (!skills.length) { console.error('No skills found in package.'); process.exit(1); }

  fs.mkdirSync(target, { recursive: true });
  for (const s of skills) copyDir(path.join(SKILLS_SRC, s), path.join(target, s));

  console.log('Installed ' + skills.length + ' Weftra skill(s) into ' + target);
  skills.forEach((s) => console.log('  + ' + s));
  console.log('\nThese skills teach conventions; they are not Weftra itself.');
  console.log('Run the work governed, with evidence, in Weftra.');
}

main();
