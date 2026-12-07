// Copies the Arabic + Latin font files into www/fonts so the app works offline.
const fs=require('fs'),path=require('path');
const out=path.join(__dirname,'..','www','fonts');fs.mkdirSync(out,{recursive:true});
const fams=[['readex-pro','Readex Pro',[400,600,700]],['tajawal','Tajawal',[400,500,700]]];
const ranges={arabic:'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC',latin:'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'};
let css='';
for(const [id,name,ws] of fams)for(const w of ws)for(const sub of ['arabic','latin']){
  const f=`${id}-${sub}-${w}-normal.woff2`;
  fs.copyFileSync(path.join(__dirname,'..','node_modules','@fontsource',id,'files',f),path.join(out,f));
  css+=`@font-face{font-family:'${name}';font-style:normal;font-weight:${w};font-display:swap;src:url(${f}) format('woff2');unicode-range:${ranges[sub]}}\n`;
}
fs.writeFileSync(path.join(out,'fonts.css'),css);console.log('fonts ready:',fs.readdirSync(out).length,'files');
