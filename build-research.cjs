const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const slug = process.argv[2];
if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
  throw new Error('Usage: node build-research.cjs <project-slug>');
}
const projectDir = path.join(root, 'research', slug);
const project = JSON.parse(fs.readFileSync(path.join(projectDir, 'project.json'), 'utf8'));
const template = fs.readFileSync(path.join(root, 'research', 'project-template.html.in'), 'utf8');
const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const textSizeControl = homepage.match(/<div class="text-size">.*?<\/div>/)[0];
const award = homepage.match(/<div class="entry award-entry">([\s\S]*?)<\/div>/)[1];
const site = 'https://kyoote.github.io/';
const route = 'research/' + slug + '/';
const assetDirectory = project.assetDirectory ? project.assetDirectory + '/' : '';
const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

for (const lang of ['en', 'ja']) {
  const ja = lang === 'ja';
  const content = project[lang];
  const assets = (ja ? '../../../' + route : './') + assetDirectory;
  const shared = ja ? '../../../research/' : '../';
  const alternate = ja ? '../../../' + route : '../../ja/' + route;
  const canonical = site + (ja ? 'ja/' : '') + route;
  const pdf = project.pdf ? escape(assets + project.pdf) : '';
  const doi = project.doi ? escape(project.doi) : '';
  const thumbnail = project.thumbnail && escape(site + route + assetDirectory + project.thumbnail);
  const output = {
    lang, canonical, shared, enUrl: site + route, jaUrl: site + 'ja/' + route,
    textSizeControl: ja ? textSizeControl.replace('>Text size<', '>文字サイズ<') : textSizeControl,
    textSizeReference: escape(award.match(new RegExp('<p data-lang="' + lang + '">([^<]+)</p>'))[1]),
    title: escape(content.title), description: escape(content.description),
    name: ja ? '元永航陽' : 'Koyo Motoe',
    back: ja ? '← 戻る' : '← Back',
    languageLabel: ja ? '表示言語' : 'Language',
    languageLinks: ja
      ? '<a href="' + alternate + '" data-file-href="' + alternate + 'index.html" lang="en" hreflang="en">EN</a><span aria-current="page">JA</span>'
      : '<span aria-current="page">EN</span><a href="' + alternate + '" data-file-href="' + alternate + 'index.html" lang="ja" hreflang="ja">JA</a>',
    socialImage: thumbnail ? '<meta property="og:image" content="' + thumbnail + '">' : '',
    paperTitle: escape(project.paperTitle),
    venue: escape(content.venue),
    published: project.published
      ? ' <span class="publication-date">· ' + (ja ? '公開 ' : 'Published ') +
        '<time datetime="' + escape(project.published) + '">' +
        escape(project.published.slice(0, 7).replaceAll('-', '/')) + '</time></span>'
      : '',
    overviewHeading: ja ? '研究概要' : 'Overview',
    intro: content.intro.map(escape).join('<br>'),
    actions: [
      pdf && '<a class="primary" href="' + pdf + '" type="application/pdf">' + (ja ? '論文PDFを読む' : 'Read the paper (PDF)') + ' ↗</a>',
      doi && '<a href="' + doi + '">' + (ja ? '論文ページ' : 'Paper') + ' ↗</a>',
    ].filter(Boolean).join(' '),
    heroImage: project.gallery?.length ? '<div class="project-carousel" data-carousel' +
      (project.gallery.length > 1 ? ' data-multiple' : '') +
      (project.galleryEndPause ? ' data-end-pause="' + escape(project.galleryEndPause) + '"' : '') + '>' +
      '<div class="carousel-viewport"><div class="carousel-track">' +
      project.gallery.map((item, index) => (
        '<figure aria-hidden="' + (index > 0) + '"><img src="' + escape(assets + item.still) +
        '" data-animation="' + escape(assets + item.gif) + '" data-end="' + escape(assets + item.end) +
        '" data-duration="' + escape(item.duration) + '" width="' + escape(item.width) +
        '" height="' + escape(item.height) + '" alt="' + escape(item.alt[lang]) + '"></figure>'
      )).join('') + '</div></div>' +
      (project.gallery.length > 1 ? [
        [-1, ja ? '前の角度' : 'Previous angle'],
        [1, ja ? '次の角度' : 'Next angle'],
      ].map(([step, label]) => '<button type="button" class="carousel-arrow" data-carousel-step="' +
        step + '" aria-label="' + label + '" hidden><span aria-hidden="true">▽</span></button>').join('') : '') +
      '</div>' : project.thumbnail ? '<img class="project-thumbnail" src="' +
      escape(assets + project.thumbnail) + '" width="1200" height="675" alt="' +
      escape(content.thumbnailAlt) + '">' : '',
    sections: content.sectionsHtml.replaceAll('{{assetPath}}', assets),
    pdf: pdf ? `    <section class="pdf-preview" aria-labelledby="paper-pdf">
      <h2 id="paper-pdf">${ja ? '論文PDF' : 'Paper PDF'}</h2>
      <p><a href="${pdf}" type="application/pdf">${ja ? 'PDFを別に開く' : 'Open the PDF separately'} ↗</a></p>
      <iframe src="${pdf}" title="${ja ? '論文PDF' : 'Paper PDF'}" loading="lazy"></iframe>
    </section>` : '',
  };
  const html = template.replace(/{{(\w+)}}/g, (token, key) => {
    if (!(key in output)) throw new Error('Unknown template token: ' + token);
    return output[key];
  });
  const dir = ja ? path.join(root, 'ja', 'research', slug) : projectDir;
  fs.mkdirSync(dir, {recursive: true});
  fs.writeFileSync(path.join(dir, 'index.html'), html);
}
