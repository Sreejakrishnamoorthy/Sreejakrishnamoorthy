import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import * as icons from 'simple-icons';
import subsetFont from 'subset-font';
const dir=path.dirname(fileURLToPath(import.meta.url));
const root=path.dirname(dir), config=JSON.parse(await fs.readFile(path.join(dir,'config.json'),'utf8'));
const font=await fs.readFile(path.join(root,'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'));
const out=path.join(dir,'cards');await fs.mkdir(out,{recursive:true});
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const rect=(x,y,w,h,fill,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="3" fill="'+fill+'" '+extra+'/>';
const txt=(x,y,s,size=25,fill='currentColor',extra='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+fill+'" '+extra+'>'+esc(s)+'</text>';
const group=(body,i=0)=>'<g class="pop" style="--d:'+Math.min(i*0.025,1.6).toFixed(2)+'s">'+body+'</g>';
const pix=(x,y,size,fill,i=0)=>group(rect(x,y,size,size,fill),i);
const bold='font-weight="700"';
const head=(label,t)=>txt(38,48,label,25,t.fg,bold);
const sub=(s,t,x=38,y=84)=>txt(x,y,s,17,t.muted);
const themes={
 dark:{bg:'#0d111b',border:'#29344a',fg:'#f3f4ff',muted:'#a4afc5',accent:'#a78bfa',sq:['#192235','#273458','#3e4685','#4d6ee8','#7795ff','#c4a4ff','#e4d6ff'],palette:['#a78bfa','#60a5fa','#22d3ee','#f472b6','#fbbf70','#818cf8']},
 light:{bg:'#f8f9ff',border:'#d2d9ed',fg:'#202338',muted:'#56637d',accent:'#6d28d9',sq:['#e5e9f7','#cbd6f5','#a5b7ee','#637ad8','#4868d2','#7745c2','#482095'],palette:['#7441cc','#2563c5','#087e9c','#c13f87','#b56a16','#4e50bc']}
};
const bitmap={
 S:['11111','10000','10000','11111','00001','00001','11111'],
 R:['11110','10001','10001','11110','10100','10010','10001'],
 E:['11111','10000','10000','11110','10000','10000','11111'],
 J:['00111','00010','00010','00010','10010','10010','01100'],
 A:['01110','10001','10001','11111','10001','10001','10001'],
 K:['10001','10010','10100','11000','10100','10010','10001'],
 I:['11111','00100','00100','00100','00100','00100','11111']
};
function rng(i){let x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);}
function sample(){
 const end=new Date('2026-12-19T00:00:00Z'),days=[];
 for(let i=364;i>=0;i--){const date=new Date(end.getTime()-i*86400000).toISOString().slice(0,10);const r=rng(i);days.push({date,contributionCount:r>.55?Math.floor(rng(i+555)*8)+1:0});}
 return {sample:true,calendar:{totalContributions:days.reduce((a,d)=>a+d.contributionCount,0),weeks:Array.from({length:Math.ceil(days.length/7)},(_,i)=>({contributionDays:days.slice(i*7,i*7+7)}))},stats:[274,18,12,31,15],followers:24,languages:[{name:'Python',size:55,color:'#3572A5'},{name:'JavaScript',size:25,color:'#f1e05a'},{name:'Java',size:12,color:'#b07219'},{name:'Other',size:8,color:'#8b949e'}]};
}
let data;try{data=JSON.parse(await fs.readFile(path.join(dir,'data/github.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;data=sample();}
const cards=[];
async function card(name,w,h,body,t,mode,usesData=false){
 const label=usesData&&data.sample?txt(w-25,31,'Sample data',15,t.muted,'text-anchor="end"'):'';
 const raw=body+label;
 const glyphs=[...new Set(raw.replace(/<[^>]*>/g,'').replace(/&[^;]+;/g,' ').split(''))].join('')+'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 /|+.-';
 const mini=await subsetFont(font,glyphs,{targetFormat:'woff2'});
 const css='@font-face{font-family:JB;src:url(data:font/woff2;base64,'+mini.toString('base64')+') format("woff2")}text{font-family:JB,monospace}.pop{animation:build 12s infinite both;animation-delay:var(--d,0s);transform-box:fill-box;transform-origin:center}@keyframes build{0%{opacity:0;transform:scale(.2)}9%,84%{opacity:1;transform:scale(1)}93%{opacity:0;transform:scale(.2)}100%{opacity:0;transform:scale(.2)}}@media(prefers-reduced-motion:reduce){.pop{animation:none!important;opacity:1;transform:none}}';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" role="img"><title>'+esc(name)+'</title><style>'+css+'</style><rect x="1" y="1" width="'+(w-2)+'" height="'+(h-2)+'" rx="16" fill="'+t.bg+'" stroke="'+t.border+'" stroke-width="2"/>'+raw+'</svg>';
 await fs.writeFile(path.join(out,name+'-'+mode+'.svg'),svg);
 if(mode==='dark')cards.push({name,w,h});
}
function icon(key,x,y,size,t,label){
 const p=icons[key]?.path;
 if(p)return '<g transform="translate('+x+' '+y+') scale('+(size/24)+')"><path d="'+p+'" fill="'+t.accent+'"/></g>';
 const mark=label==='Java'?'J':label==='MCP'?'M':label==='LinkedIn'?'in':label.slice(0,1);
 return rect(x,y,size,size,t.sq[1])+txt(x+size/2,y+size*.73,mark,size*.62,t.accent,'text-anchor="middle" '+bold);
}
function lines(s,max){const arr=[];let line='';for(const word of s.split(' ')){if(line&&line.length+word.length+1>max){arr.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)arr.push(line);return arr;}
function streakInfo(days){
 let best=[],now=[];
 for(const d of days){if(d.contributionCount>0){if(now.length&&Date.parse(d.date)-Date.parse(now.at(-1).date)!==86400000)now=[];now.push(d);if(now.length>best.length)best=[...now];}else now=[];}
 // A zero on the final day does not break the previous day's ongoing streak yet.
 if(days.at(-1)?.contributionCount===0){now=[];for(let i=days.length-2;i>=0&&days[i].contributionCount>0;i--)now.unshift(days[i]);}
 return {best,now};
}
for(const [mode,t] of Object.entries(themes)){
 let b='';
 // A centered pixel logotype and abstract contribution tiles.
 const name=config.headerName.toUpperCase().slice(0,8), step=Math.min(24,Math.floor(920/(name.length*6)));
 const nameWidth=(name.length*6-1)*step-3, start=(1280-nameWidth)/2;
 b+=txt(640,55,config.fullName,29,t.fg,'text-anchor="middle" '+bold);
 for(let side=0;side<2;side++)for(let y=0;y<7;y++)for(let x=0;x<4;x++){
   const n=side*28+y*4+x,col=t.palette[(x+y+side*2)%t.palette.length],px=(side===0?47:1163)+x*17,py=118+y*17;
   b+=rect(px,py,12,12,t.sq[0]);if(rng(n+99)>.58)b+=pix(px,py,12,col,n);
 }
 for(let k=0;k<name.length;k++)for(let y=0;y<7;y++)for(let x=0;x<5;x++){
 const lit=bitmap[name[k]]?.[y]?.[x]==='1',px=start+(k*6+x)*step,py=86+y*step;
 b+=rect(px,py,step-3,step-3,t.sq[Math.floor(rng(k*35+y*5+x)*2)]);
 if(lit)b+=pix(px,py,step-3,t.palette[k%t.palette.length],k*8+x+y);
 }
 b+=txt(640,290,config.role,27,t.fg,'text-anchor="middle" '+bold)+txt(640,330,config.location+'  /  Open to full-time roles',21,t.muted,'text-anchor="middle"');
 await card('header',1280,365,b,t,mode);
 b=head('git log --graph --oneline',t)+sub('ABOUT / experience and milestones',t);
 b+='<path d="M64 118 V'+(118+(config.about.length-1)*62)+'" stroke="'+t.sq[3]+'" stroke-width="4" class="pop"/>';
 config.about.forEach((a,i)=>{const y=126+i*62;const hash=createHash('sha1').update(a.message).digest('hex').slice(0,7);b+=group(rect(55,y-14,18,18,t.palette[i%6])+txt(100,y,hash,19,t.palette[i%6])+txt(215,y,a.message,24,t.fg)+txt(1235,y,a.date,19,t.muted,'text-anchor="end"')+(i===0?txt(215,y+24,'(HEAD -> main)',15,t.accent):''),i*8);});
 await card('about',1280,config.about.length*62+125,b,t,mode);
 b=head('TECH STACK',t)+sub('AI engineering / application development',t);
 config.stack.slice(0,16).forEach(([label,key],i)=>{const x=36+(i%8)*151,y=106+Math.floor(i/8)*116;b+=group(rect(x,y,142,105,t.sq[0])+icon(key,x+48,y+12,46,{...t,accent:t.palette[i%6]},label)+txt(x+71,y+83,label,18,t.fg,'text-anchor="middle"'),i*4);});
 await card('stack',1280,358,b,t,mode);
 b=head('GITHUB STATS',t)+sub('Contributions: last year / public repos',t);
 const labels=['Commits','PRs','Issues','Stars','Repos'],max=Math.max(1,...data.stats);
 data.stats.forEach((v,i)=>{const n=v===0?0:Math.max(1,Math.round(Math.log1p(v)/Math.log1p(max)*9));const x=46+i*112;for(let j=0;j<n;j++)b+=pix(x,322-j*22,17,t.palette[i],i*7+j)+group(rect(x+20,322-j*22,55,17,t.palette[i]),i*7+j);b+=txt(x+37,306-n*22,String(v),25,t.fg,'text-anchor="middle" '+bold)+txt(x+37,369,labels[i],18,t.muted,'text-anchor="middle"');});
 b+=txt(38,408,'Followers: '+data.followers,18,t.muted);
 await card('stats',630,438,b,t,mode,true);
 b=head('LANGUAGES',t)+sub('Public, owned, non-fork repositories',t);
 const langs=data.languages.slice(0,5),rest=data.languages.slice(5).reduce((a,l)=>a+l.size,0);if(rest)langs.push({name:'Other',size:rest,color:'#8b949e'});
 const total=langs.reduce((a,l)=>a+l.size,0);
 let allocations=langs.map(l=>({...l,percent:total?l.size/total*100:0}));let counts=allocations.map(l=>Math.floor(l.percent));if(total){let rem=100-counts.reduce((a,c)=>a+c,0);const ix=allocations.map((l,i)=>i).sort((a,b)=>(allocations[b].percent-counts[b])-(allocations[a].percent-counts[a]));for(let i=0;i<rem;i++)counts[ix[i]]++;}
 const palette=t.palette;let squares=counts.flatMap((n,i)=>Array(n).fill(palette[i]));
 for(let i=0;i<100;i++){let x=38+i%10*24,y=110+Math.floor(i/10)*24;b+=rect(x,y,20,20,t.sq[0]);if(squares[i])b+=pix(x,y,20,squares[i],i*.5);}
 allocations.forEach((l,i)=>{let y=130+i*43;b+=rect(306,y-16,18,18,palette[i])+txt(335,y,l.name.slice(0,15),18,t.fg)+txt(593,y,total?counts[i]+'%':'0%',18,t.muted,'text-anchor="end"');});
 if(!total)b+=txt(310,160,'No language data',19,t.muted);
 b+=txt(38,398,'Each square = 1% of code bytes',18,t.muted);
 await card('languages',630,438,b,t,mode,true);
 const days=data.calendar.weeks.flatMap(w=>w.contributionDays).sort((a,b)=>a.date.localeCompare(b.date));const {best,now}=streakInfo(days);const longest=new Set(best.map(d=>d.date));
 b=head('CONTRIBUTION STREAK',t)+sub('Last 12 months / longest streak highlighted',t);
 data.calendar.weeks.forEach((w,wi)=>w.contributionDays.forEach((d)=>{const day=new Date(d.date+'T00:00:00Z').getUTCDay();const x=38+wi*15,y=120+day*15;const v=d.contributionCount,level=v===0?0:v<3?2:v<6?3:4;b+=rect(x,y,12,12,t.sq[level]);if(longest.has(d.date))b+=pix(x,y,12,t.palette[2],best.findIndex(a=>a.date===d.date)*2);}));
 const metrics=[['Total',data.calendar.totalContributions],['Current streak',now.length+' '+(now.length===1?'day':'days')],['Longest streak',best.length+' '+(best.length===1?'day':'days')]];
 metrics.forEach(([l,v],i)=>{let y=123+i*68;b+=txt(900,y,l,18,t.muted)+txt(900,y+31,v,29,t.fg,bold);});
 if(best.length)b+=txt(38,273,best[0].date+' to '+best.at(-1).date+'  /  longest streak',20,t.muted);
 await card('streak',1280,335,b,t,mode,true);
 await card('projects',1280,86,head('SELECTED PROJECTS',t)+txt(1230,48,'REPOSITORIES / OPEN SOURCE',17,t.muted,'text-anchor="end"'),t,mode);
  for(const [i,p] of config.projects.entries()){
 b='';for(let j=0;j<80;j++)b+=pix(464+j%10*13,26+Math.floor(j/10)*13,10,rng(i*100+j)>.38?t.palette[i%6]:t.sq[0],j*.4);
 b+=txt(32,49,p.name,26,t.fg,bold);
 lines(p.description,34).slice(0,3).forEach((l,j)=>b+=txt(32,89+j*26,l,19,t.muted));
 b+=rect(32,179,12,12,t.palette[i%6])+txt(54,191,p.language,17,t.fg);
 let x=32;for(const tag of p.tags){const w=tag.length*11+20;b+=rect(x,214,w,27,t.sq[0])+txt(x+10,233,tag,15,t.palette[i%6]);x+=w+8;}
 await card('project-'+i,630,272,b,t,mode);
 }
 for(const [i,l] of config.links.entries()){b=group(icon(l.icon,22,21,37,{...t,accent:t.palette[i%6]},l.label)+txt(79,47,l.label,23,t.fg,bold),i*4);await card('link-'+i,300,80,b,t,mode);}
 b=head('git push origin main',t);
 for(let i=0;i<50;i++)b+=pix(38+i*19,73,15,t.palette[Math.min(5,Math.floor(i*6/50))],i);
 b+=txt(1010,89,'100%',20,t.accent)+txt(38,125,'Everything up-to-date',21,t.fg);
 await card('footer',1280,158,b,t,mode);
}
function pic(name,width,alt){
return '<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/'+name+'-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/'+name+'-light.svg"><img src="profile/cards/'+name+'-light.svg" width="'+width+'%" alt="'+esc(alt)+'"></picture>';
}
function linked(name,width,alt,url){return '<a href="'+esc(url)+'">'+pic(name,width,alt)+'</a>';}
const rows=[
 pic('header',100,config.fullName+' - '+config.role),pic('about',100,'About: '+config.about.map(a=>a.message).join('; ')),pic('stack',100,'Technical stack: '+config.stack.map(s=>s[0]).join(', ')),
 pic('stats',49,'GitHub statistics'+(data.sample?' (sample data)':''))+' '+pic('languages',49,'Languages'+(data.sample?' (sample data)':'')),
 pic('streak',100,'Contribution streak'+(data.sample?' (sample data)':'')),pic('projects',100,'Selected projects'),
 ...[0,2].map(i=>config.projects.slice(i,i+2).map((p,j)=>linked('project-'+(i+j),49,p.name+': '+p.description,p.url)).join(' ')),
 config.links.map((l,i)=>linked('link-'+i,23,l.label,l.url)).join(' '),pic('footer',100,'Everything up-to-date')
];
const readme='<div align="center">\n'+rows.map(r=>'<p align="center">'+r+'</p>').join('\n')+'\n</div>\n';
await fs.writeFile(path.join(root,'README.md'),readme);
const previewBody=async mode=>{
 let content='';
 for(const row of rows){
 let r=row.replace(/<source[^>]*>/g,'');r=r.replace(/-light\.svg/g,'-'+mode+'.svg');
 let found=[...r.matchAll(/src="(profile\/cards\/[^"]+)"/g)];
 for(const m of found){let bytes=await fs.readFile(path.join(root,m[1]));r=r.replace(m[0],'src="data:image/svg+xml;base64,'+bytes.toString('base64')+'"');}
 content+='<div class="row">'+r+'</div>';
 }
 return content;
};
const preview='<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sreeja - GitHub profile preview</title><style>body{margin:0;font:15px system-ui;background:#0d1117;color:#f0f6fc}header{position:sticky;top:0;background:#20243c;padding:16px;z-index:10;display:flex;align-items:center;gap:12px}button{background:#6d28d9;color:white;border:0;padding:8px 14px;border-radius:7px;cursor:pointer}main{max-width:896px;margin:24px auto;padding:20px;border:1px solid #30363d;border-radius:8px}.row{display:flex;justify-content:center;gap:8px;margin:7px 0}.row img{max-width:100%;height:auto;vertical-align:middle}.row a:has(img[width="49%"]){width:49%}.row a:has(img[width="23%"]){width:23%}.row picture:has(img[width="100%"]){display:block;width:100%}.row>picture:has(img[width="49%"]){display:block;width:49%}.row img[width="49%"],.row img[width="100%"]{width:100%}.row a picture{display:block;width:100%}.row a img{width:100%}body.light{background:#fff;color:#202338}body.light main{border-color:#d0d7de}body.light header{background:#e5e9f7;color:#202338}[hidden]{display:none}</style><header><strong>GitHub profile preview</strong><button onclick="show(0)">Dark</button><button onclick="show(1)">Light</button></header><main id="dark">'+await previewBody('dark')+'</main><main id="light" hidden>'+await previewBody('light')+'</main><script>function show(n){document.body.classList.toggle("light",!!n);document.getElementById("dark").hidden=!!n;document.getElementById("light").hidden=!n}</script></html>';
await fs.writeFile(path.join(root,'preview.html'),preview);
console.log('Rendered',cards.length*2,'SVG cards, README and self-contained preview.');
