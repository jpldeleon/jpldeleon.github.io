const fs = require('fs');
const path = require('path');
const { minify } = require('html-minifier-terser');

async function build() {
  const source = fs.readFileSync(path.join(__dirname, 'index.src.html'), 'utf8');

  const result = await minify(source, {
    collapseWhitespace: true,
    conservativeCollapse: true, // keeps one space, so inline text doesn't merge
    removeComments: true,
    minifyCSS: true,
    minifyJS: true
  });

  fs.writeFileSync(path.join(__dirname, 'index.html'), result);
  console.log('Minified: index.html');
}

build().catch(error => {
  console.error(error);
  process.exitCode = 1;
});