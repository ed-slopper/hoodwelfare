// Run before each release: node bump.cjs
// Stamps every script and stylesheet with a version so browsers never mix old and new files.
const fs = require('fs'), v = Date.now().toString(36); let s = fs.readFileSync('index.html', 'utf8');
s = s.replace(/(<script type="importmap">)([\s\S]*?)(<\/script>)/, (_, a, j, z) => { const m = JSON.parse(j); for (const k of Object.keys(m.imports)) if (k.startsWith('./src/')) delete m.imports[k]; for (const f of fs.readdirSync('src')) if (f !== 'main.js') m.imports['./src/' + f] = `./src/${f}?v=${v}`; return a + JSON.stringify(m) + z; });
s = s.replace(/src\/main\.js(\?v=\w+)?/g, 'src/main.js?v=' + v).replace(/([\w-]+\.css)(\?v=\w+)?/g, (_, f) => f + '?v=' + v);
fs.writeFileSync('index.html', s); console.log('version', v);
