const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const replacements = [
  ['<html lang="en">', '<html lang="ja">'],
  ['<title>Koyo Motoe | Research &amp; Portfolio</title>', '<title>元永航陽 | 研究・ポートフォリオ</title>'],
  ['<meta name="description" content="Koyo Motoe, a graduate student at Meiji University researching human–computer interaction and human performance modeling.">', '<meta name="description" content="元永航陽の研究ポートフォリオ。明治大学大学院でヒューマンコンピュータインタラクションとパフォーマンスモデリングを研究しています。">'],
  ['<link rel="canonical" href="https://kyoote.github.io/">', '<link rel="canonical" href="https://kyoote.github.io/ja/">'],
  ['<div class="lang" aria-label="Language"><a href="./" data-file-href="./index.html" lang="en" hreflang="en" aria-current="page">EN</a><a href="ja/" data-file-href="ja/index.html" lang="ja" hreflang="ja" aria-label="日本語">JA</a></div>', '<div class="lang" aria-label="表示言語"><a href="../" data-file-href="../index.html" lang="en" hreflang="en" aria-label="English">EN</a><a href="./" data-file-href="./index.html" lang="ja" hreflang="ja" aria-current="page">JA</a></div>'],
  ['<span>Text size</span>', '<span>文字サイズ</span>'],
  ['href="research/text-size.css"', 'href="../research/text-size.css"'],
  ['src="research/text-size.js"', 'src="../research/text-size.js"'],
];

let japanese = source;
for (const [original, localized] of replacements) {
  if (!japanese.includes(original)) {
    throw new Error('Missing English page markup: ' + original);
  }
  japanese = japanese.replace(original, localized);
}

const output = path.join(root, 'ja');
fs.mkdirSync(output, {recursive: true});
fs.writeFileSync(path.join(output, 'index.html'), japanese);
