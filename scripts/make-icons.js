// Renders the app icon and splash screen from HTML with Playwright.
// Usage: node scripts/make-icons.js   (needs Playwright + Chromium)
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const root=path.join(__dirname,'..'),font=f=>'file://'+path.join(root,'www','fonts',f);
const face=`@font-face{font-family:R;font-weight:700;src:url(${font('readex-pro-arabic-700-normal.woff2')})}@font-face{font-family:R;font-weight:700;src:url(${font('readex-pro-latin-700-normal.woff2')});unicode-range:U+0000-00FF}`;
const star=(x,y,s,c)=>`<svg style="position:absolute;left:${x}px;top:${y}px" width="${s}" height="${s}" viewBox="0 0 120 120"><path d="M60 10l14 32 34 3-26 23 8 34-30-18-30 18 8-34-26-23 34-3z" fill="${c}"/></svg>`;
const STAR='M60 8c3 0 5 2 6.4 5l11 23.6 25.8 3c3.2.4 5.3 2 6.1 4.5s0 5-2.4 7.1L87.6 68.9l5.3 25.4c.7 3.2-.3 5.6-2.4 7.1s-4.8 1.6-7.6 0L60 88.6l-22.9 12.8c-2.8 1.6-5.5 1.5-7.6 0s-3.1-3.9-2.4-7.1l5.3-25.4-19.3-17.7c-2.4-2.2-3.2-4.6-2.4-7.1s2.9-4.1 6.1-4.5l25.8-3 11-23.6C55 10 57 8 60 8z';
const bigStar=(s,x,y)=>`<svg style="position:absolute;left:${x}px;top:${y}px" width="${s}" height="${s}" viewBox="0 0 120 120"><path d="${STAR}" fill="#ffc93c" stroke="#f0a91c" stroke-width="3"/><ellipse cx="47" cy="62" rx="4.5" ry="6.5" fill="#2b2d42"/><ellipse cx="73" cy="62" rx="4.5" ry="6.5" fill="#2b2d42"/><path d="M50 74q10 9 20 0" fill="none" stroke="#2b2d42" stroke-width="4" stroke-linecap="round"/><circle cx="40" cy="72" r="5" fill="#ff9f7a" opacity=".6"/><circle cx="80" cy="72" r="5" fill="#ff9f7a" opacity=".6"/></svg>`;
const icon=`<html><head><style>${face}body{margin:0}</style></head><body><div style="position:relative;width:1024px;height:1024px;background:linear-gradient(160deg,#5b8cf5,#3b6fe0 60%,#2f5cc8);overflow:hidden">
${bigStar(780,122,140)}${star(110,150,110,'#fff1c2')}${star(830,90,80,'#fff1c2')}${star(860,800,60,'#fff1c2')}</div></body></html>`;
const splash=`<html><head><style>${face}body{margin:0}</style></head><body><div style="position:relative;width:2732px;height:2732px;background:#fff7ea;display:grid;place-items:center;font-family:R">
<div style="text-align:center"><div style="position:relative;display:inline-block;width:520px;height:520px;border-radius:120px;background:linear-gradient(160deg,#5b8cf5,#3b6fe0);overflow:hidden">${bigStar(420,50,60)}</div>
<div style="font-weight:700;font-size:220px;color:#2b2d42;margin-top:40px">نجمة</div></div></div></body></html>`;
(async()=>{const b=await chromium.launch(),p=await b.newPage();
 const shot=async(html,w,file)=>{await p.setViewportSize({width:w,height:w});await p.setContent(html);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);await p.screenshot({path:file,clip:{x:0,y:0,width:w,height:w}})};
 await shot(icon,1024,path.join(root,'assets','icon-only.png'));
 await shot(splash,2732,path.join(root,'assets','splash.png'));fs.copyFileSync(path.join(root,'assets','splash.png'),path.join(root,'assets','splash-dark.png'));
 // PWA icons
 for(const s of [180,192,512]){await p.setViewportSize({width:s,height:s});await p.setContent(`<body style="margin:0"><img src="file://${path.join(root,'assets','icon-only.png')}" width="${s}" height="${s}">`);await p.waitForTimeout(150);await p.screenshot({path:path.join(root,'www','icons',`icon-${s}.png`)})}
 await b.close();console.log('icons ready')})();
