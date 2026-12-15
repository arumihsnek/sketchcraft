#!/usr/bin/env node
// Does a plugin's main.js load, and does it add the commands its plugin.json names (#594)? The app runs a plugin in a
// sandboxed worker with only `sketchcraft` to call; here main.js gets the same two calls and nothing else to start with.
// Nothing it adds is run. It is a stranger's code, and node:vm keeps mistakes in, not attacks: so it runs in a Node of its own
// with no files, programs or environment (--permission), for a few seconds at most, on a runner with nothing to steal.
//   loadProblems(mainJsText, commands) → ["…"]
import { spawnSync } from 'node:child_process';

const RUNNER = `
const vm = require('node:vm');
const { main, random } = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
const say = process.stdout.write.bind(process.stdout);
const commands = [], tools = [];
const box = vm.createContext(Object.create(null), { codeGeneration: { strings: false, wasm: false } });
// the API is made inside the context, so nothing of this side is handed over but two plain functions that take text
box.__add = (kind, id) => void (kind === 'tool' ? tools : commands).push(String(id).slice(0, 200));
vm.runInContext("const __a = __add; delete globalThis.__add; globalThis.self = globalThis; globalThis.console = { log() {}, warn() {}, error() {}, info() {} }; globalThis.sketchcraft = Object.freeze({ command(id) { __a('command', '' + id); }, tool(id) { __a('tool', '' + id); } });", box);
let error = null;
try { vm.runInContext(main, box, { filename: 'main.js', timeout: 3000 }); } catch (e) { try { error = String(e && e.message || e).slice(0, 300); } catch { error = 'it threw something'; } }
say('\\n' + random + JSON.stringify({ commands, tools, error }));
process.exit(0);
`;

export function loadProblems(main, commands) {
  // marks the runner's own answer: main.js can't know it, so it can't print one
  const random = `<<${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}>>`;
  const r = spawnSync(process.execPath, ['--permission', '--max-old-space-size=256', '--no-warnings', '-e', RUNNER], { input: JSON.stringify({ main, random }), encoding: 'utf8', timeout: 10_000, env: {}, maxBuffer: 1 << 20 });
  const at = (r.stdout ?? '').lastIndexOf(random);
  if (at < 0) return [`main.js didn't load: ${r.error?.code === 'ETIMEDOUT' ? 'it took over 10 seconds' : 'it stopped the program that loads it'}`];
  const got = JSON.parse(r.stdout.slice(at + random.length));
  if (got.error) return [`main.js didn't load: ${got.error}`];
  return commands.filter((c) => !(c.tool ? got.tools : got.commands).includes(c.id)).map((c) => `plugin.json names the ${c.tool ? 'tool' : 'command'} "${c.id}" but main.js doesn't add it (sketchcraft.${c.tool ? 'tool' : 'command'}("${c.id}", …))`);
}
