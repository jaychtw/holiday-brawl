/* Bundle the web build as a single file for direct, offline play. No dependencies. */
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f));
const assets=fs.readdirSync(path.join(__dirname,'assets')).filter(s=>s.endsWith('.webp'));
const pack=Object.fromEntries(assets.map(f=>[f.slice(0,-5),'data:image/webp;base64,'+read('assets/'+f).toString('base64')]));
const html=read('index.html').toString()
 .replace('assets/display.otf','data:font/otf;base64,'+read('assets/display.otf').toString('base64'))
 .replace('assets/logo.webp',pack.logo)
 .replace('</head>',()=>'<!--\n'+read('assets/OFL.txt')+'\n-->\n</head>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,p)=>'<script>\n'+(p==='atlas.js'?'globalThis.PACK='+JSON.stringify(pack)+';\n':'')+read(p).toString()+'\n</script>');
fs.writeFileSync(process.argv[2]||'Holiday-Brawl.html',html);
