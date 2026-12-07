// Renders the app icon and splash screen from HTML with Playwright.
// Usage: node scripts/make-icons.js   (needs Playwright + Chromium)
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const root=path.join(__dirname,'..'),font=f=>'file://'+path.join(root,'www','fonts',f);
const face=`@font-face{font-family:R;font-weight:700;src:url(${font('readex-pro-arabic-700-normal.woff2')})}@font-face{font-family:R;font-weight:700;src:url(${font('readex-pro-latin-700-normal.woff2')});unicode-range:U+0000-00FF}`;
const star=(x,y,s,c)=>`<svg style="position:absolute;left:${x}px;top:${y}px" width="${s}" height="${s}" viewBox="0 0 120 120"><path d="M60 10l14 32 34 3-26 23 8 34-30-18-30 18 8-34-26-23 34-3z" fill="${c}"/></svg>`;
const icon=`<html><head><style>${face}body{margin:0}</style></head><body><div style="position:relative;width:1024px;height:1024px;background:linear-gradient(160deg,#5b8cf5,#3b6fe0 60%,#2f5cc8);overflow:hidden;font-family:R">
<div style="position:absolute;left:0;right:0;bottom:0;height:120px;background:#ffc93c"></div>
<div style="position:absolute;inset:0;display:grid;place-items:center;padding-bottom:230px;color:#fff;font-weight:700;font-size:520px;line-height:1">مِ</div>
${star(690,120,220,'#ffc93c')}${star(170,200,90,'#fff1c2')}</div></body></html>`;
const splash=`<html><head><style>${face}body{margin:0}</style></head><body><div style="position:relative;width:2732px;height:2732px;background:#fff7ea;display:grid;place-items:center;font-family:R">
<div style="text-align:center"><div style="display:inline-grid;place-items:center;width:520px;height:520px;border-radius:120px;background:linear-gradient(160deg,#5b8cf5,#3b6fe0);color:#fff;font-weight:700;font-size:330px;line-height:1;padding-bottom:40px;box-sizing:border-box">مِ</div>
<div style="font-weight:700;font-size:220px;color:#2b2d42;margin-top:40px">مِران</div></div></div></body></html>`;
(async()=>{const b=await chromium.launch(),p=await b.newPage();
 const shot=async(html,w,file)=>{await p.setViewportSize({width:w,height:w});await p.setContent(html);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);await p.screenshot({path:file,clip:{x:0,y:0,width:w,height:w}})};
 await shot(icon,1024,path.join(root,'assets','icon-only.png'));
 await shot(splash,2732,path.join(root,'assets','splash.png'));fs.copyFileSync(path.join(root,'assets','splash.png'),path.join(root,'assets','splash-dark.png'));
 // PWA icons
 for(const s of [180,192,512]){await p.setViewportSize({width:s,height:s});await p.setContent(`<body style="margin:0"><img src="file://${path.join(root,'assets','icon-only.png')}" width="${s}" height="${s}">`);await p.waitForTimeout(150);await p.screenshot({path:path.join(root,'www','icons',`icon-${s}.png`)})}
 await b.close();console.log('icons ready')})();
