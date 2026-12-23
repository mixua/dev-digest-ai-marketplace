// Fails on user-visible string literals in TSX (AC-37). Usage: node scripts/check-i18n.mjs [files...]
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

const LETTER = /\p{L}/u;
const ATTRS = new Set(['aria-label', 'title', 'placeholder', 'alt']);
const hasText = (s) => LETTER.test(s.replace(/&[#\w]+;/g, ''));

function listFiles(dir) {
  return readdirSync(dir, { recursive: true })
    .map(String)
    .filter((f) => f.endsWith('.tsx') && !f.endsWith('.test.tsx'))
    .map((f) => join(dir, f));
}

const files = process.argv.length > 2 ? process.argv.slice(2) : listFiles('src');
let failures = 0;

for (const file of files) {
  const sf = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const report = (node, what) => {
    const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    console.error(`${file}:${line + 1}: ${what}`);
    failures++;
  };
  const isLiteral = (n) => ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n);

  const visit = (node) => {
    if (ts.isJsxText(node) && hasText(node.text)) report(node, 'literal JSX text');
    if (isLiteral(node) && hasText(node.text) && ts.isJsxExpression(node.parent)) {
      const grand = node.parent.parent;
      if (ts.isJsxElement(grand) || ts.isJsxFragment(grand)) report(node, 'string literal in JSX child');
    }
    if (ts.isJsxAttribute(node) && ATTRS.has(node.name.getText(sf)) && node.initializer) {
      const init = ts.isJsxExpression(node.initializer) ? node.initializer.expression : node.initializer;
      if (init && isLiteral(init) && hasText(init.text)) report(node, `literal ${node.name.getText(sf)} attribute`);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}

if (failures) {
  console.error(`i18n check failed: ${failures} literal(s)`);
  process.exit(1);
}
console.log(`i18n check passed (${files.length} files)`);
