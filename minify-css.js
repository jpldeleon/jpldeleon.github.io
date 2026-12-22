
const fs = require('fs');
const path = require('path');
const { transform } = require('lightningcss');

const source = path.join(__dirname, 'assets/css');

const files = fs.readdirSync(source)
  .filter(file => file.endsWith('.css') && !file.endsWith('.min.css'));

for (const file of files) {
  const input = path.join(source, file);
  const output = path.join(
    source,
    file.replace(/\.css$/, '.min.css')
  );

  try {
    const original = fs.readFileSync(input);

    const result = transform({
      filename: input,
      code: original,
      minify: true
    });

    fs.writeFileSync(output, result.code);

    console.log(`Minified: ${file}`);
  } catch (error) {
    console.error(`FAILED: ${file}`, error);
    process.exitCode = 1;
  }
}

console.log('\nCSS minification finished.');
