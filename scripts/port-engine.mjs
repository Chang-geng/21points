// 将 shared 引擎移植到 functions/engine（Deno 就绪：修复相对导入扩展名）
// 用法：node scripts/port-engine.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(root, 'shared', 'src');
const dst = resolve(root, 'functions', 'engine');
mkdirSync(dst, { recursive: true });

const files = ['types.ts', 'cards.ts', 'rod.ts', 'scoring.ts', 'series.ts', 'chat.ts', 'ai.ts', 'GameEngine.ts'];

const localMods = ['types', 'cards', 'rod', 'scoring', 'series', 'chat', 'ai', 'GameEngine'];

for (const f of files) {
  let code = readFileSync(resolve(src, f), 'utf8');
  for (const m of localMods) {
    code = code.split(`'./${m}'`).join(`'./${m}.ts'`);
  }
  writeFileSync(resolve(dst, f), code, 'utf8');
  console.log(`ported ${f}`);
}
