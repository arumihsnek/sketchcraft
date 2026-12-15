#!/usr/bin/env node
// Build viewmath/ (the 3D view's per-move maths, in Rust) as the WebAssembly module the window loads, and write it to
// app/src/viewmath.wasm.ts. That file is checked in, so working on the interface needs no Rust; CI builds it again and
// fails when the two differ.
//   node tools/viewmath/build.mjs           write it (after changing viewmath/src)
//   node tools/viewmath/build.mjs --check   only compare
// Needs the Rust version in rust-toolchain.toml with its wasm32-unknown-unknown target:
//   rustup target add wasm32-unknown-unknown --toolchain <version>
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'app/src/viewmath.wasm.ts');
const version = /^channel *= *"(.+)"/m.exec(fs.readFileSync(path.join(ROOT, 'rust-toolchain.toml'), 'utf8'))[1];
const which = (tool) => execFileSync('rustup', ['which', '--toolchain', version, tool], { encoding: 'utf8' }).trim();
const target = path.join(process.env.CARGO_TARGET_DIR ?? path.join(ROOT, 'target'), 'viewmath');
const TRIPLE = 'wasm32-unknown-unknown';

// the exact compiler (a cargo from elsewhere on the PATH would give other bytes), and only what WebAssembly had from the
// start: the app's window on macOS 10.15 is Safari 13's (#665)
const env = { ...process.env, RUSTC: which('rustc'), RUSTFLAGS: '-C target-cpu=mvp -C link-arg=--export=__heap_base -C link-arg=-zstack-size=65536 -C strip=symbols' };
delete env.CARGO_ENCODED_RUSTFLAGS;
const profile = ['lto="fat"', 'codegen-units=1', 'panic="abort"'].flatMap((x) => ['--config', `profile.release.${x}`]);
execFileSync(which('cargo'), ['build', '--locked', '--release', '-p', 'sketchcraft-viewmath', '--lib', '--target', TRIPLE, '--target-dir', target, ...profile], { cwd: ROOT, env, stdio: 'inherit' });
const bytes = fs.readFileSync(path.join(target, TRIPLE, 'release/viewmath.wasm'));

const module = new WebAssembly.Module(bytes);
const names = WebAssembly.Module.exports(module).map((e) => e.name);
// a table of functions is there only for std's panic messages, which need newer WebAssembly (see viewmath/src/lib.rs)
const sections = new Set();
for (let i = 8; i < bytes.length; ) {
  sections.add(bytes[i++]);
  let size = 0;
  for (let shift = 0, b = 0x80; b & 0x80; shift += 7) size |= ((b = bytes[i++]) & 0x7f) << shift;
  i += size;
}
const ELEMENTS = 9;
if (WebAssembly.Module.imports(module).length || sections.has(ELEMENTS)) {
  console.error('viewmath: something in viewmath/src can panic or call out, so the module would not load in older web views. Use `get` rather than `[i]`.');
  process.exit(1);
}

const text = `// Made by tools/viewmath/build.mjs from viewmath/ (Rust ${version}). Don't edit it: change the Rust and run that again.\nexport const VIEWMATH =\n  "${bytes.toString('base64')}";\n`;
if (process.argv.includes('--check')) {
  if (fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text) console.log(`viewmath: app/src/viewmath.wasm.ts is what viewmath/ builds (${bytes.length} bytes)`);
  else {
    console.error('viewmath: app/src/viewmath.wasm.ts is not what viewmath/ builds. Run: node tools/viewmath/build.mjs');
    process.exit(1);
  }
} else {
  fs.writeFileSync(OUT, text);
  console.log(`viewmath: ${bytes.length} bytes (${names.filter((n) => !/^(memory|__)/.test(n)).join(', ')})`);
}
