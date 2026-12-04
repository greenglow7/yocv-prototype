/* The Yo-ID shell (docs/superpowers/specs/2026-11-22-yoid-shell-design.md). It owns the signed-in person, the record,
   the hash route, the bar, the two drawers, the hero, the tab pages and the footer. app.js owns the CV steps and is
   mounted into the CV tab's container with the record handed to it. Routes: #/, #/wallet, #/passport,
   #/opportunities, #/skills, #/cv and #/cv/2 to #/cv/4. sessionStorage holds two keys: the chosen person's id and
   the person's Yo-ID QR (docs/superpowers/specs/2026-12-01-yoid-qr-design.md), both dropped on sign out. */
(()=>{
'use strict';
const C=window.YoCV,E=C.escapeHTML;
const fill=(t,v={})=>String(t??'').replace(/\{(\w+)\}/g,(m,k)=>v[k]==null?'':String(v[k]));
const $=s=>document.querySelector(s);
const ROUTES=['#/','#/wallet','#/passport','#/opportunities','#/skills','#/cv'],DEADLINE_MS=30000;
let copy=window.YoCVCopy.en;
// person: {id, displayName, firstName, town, trade}. signedOut keeps the token account for Log in while hiding it.
const S={cfg:null,person:null,record:null,selector:null,sessionId:null,qr:null,busyQr:false,tab:null,step:0,offline:false,signedOut:false,busy:false,list:false,open:{},filter:'all',sub:'completed'};
// The withdraw secret of the QR made in this page lives here only, never in sessionStorage.
// qrGen counts sign-ins and sign-outs, so a QR answer that arrives for an earlier person is dropped.
let cv=null,pendingAction=null,toastTimer,qrSecret=null,qrGen=0;
const sample=()=>S.cfg?.accounts?.source==='sample';
const who=()=>S.signedOut?null:S.person;
const stored=()=>{try{return sessionStorage.getItem('yoid.person');}catch{return null;}};
function store(id){try{if(id)sessionStorage.setItem('yoid.person',id);else sessionStorage.removeItem('yoid.person');}catch{}}
/* The Yo-ID QR key: {personId, checkId, code, url, qrSvg, expiresAt}, never the withdraw secret. */
const storedQr=()=>{try{const q=JSON.parse(sessionStorage.getItem('yoid.qr')||'null');return q&&typeof q==='object'?q:null;}catch{return null;}};
function storeQr(q){try{if(q)sessionStorage.setItem('yoid.qr',JSON.stringify({personId:q.personId,checkId:q.checkId,code:q.code,url:q.url,qrSvg:q.qrSvg,expiresAt:q.expiresAt}));else sessionStorage.removeItem('yoid.qr');}catch{}}
const longDate=iso=>{const d=new Date(iso);return isNaN(d)?'':new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'}).format(d);};
const tabOf=route=>copy.tabs.find(t=>t.route===route)||copy.tabs[0];
const draft=()=>window.YoCVApp?.draftStatus?.()||{step:0,accepted:0,ready:false,dirty:false};
const tradeLabel=id=>S.cfg?.roles?.find(r=>r.tradeId&&r.tradeId===id)?.name||'';
function route(){
 const h=location.hash||'#/',m=/^#\/cv(?:\/([2-4]))?$/.exec(h);
 /* A fragment that is not a route (the skip link's #main) is in-page navigation: keep the tab and the step. */
 if(!h.startsWith('#/')&&S.tab)return {tab:S.tab,step:S.step||0};
 if(m)return {tab:'#/cv',step:m[1]?Number(m[1])-1:0};
 return {tab:ROUTES.includes(h)?h:'#/',step:0};
}
/* Inline icons: simple strokes, nothing from Yoma's repository. */
const svg=(d,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PATHS={
 close:'<path d="M6 6l12 12M18 6L6 18"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 sunLow:'<path d="M8 15a4 4 0 0 1 8 0M12 5v2M5.6 8.6l1.4 1.4M18.4 8.6L17 10M3 15h2M19 15h2M4 19h16"/>',
 moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
 chevron:'<path d="M9 6l6 6-6 6"/>',
 arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
 wallet:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 15h2"/>',
 passport:'<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M9 17h6"/>',
 trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M10 17h4v4"/>',
 bolt:'<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
 doc:'<path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6"/>',
 ring:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5"/>',
 login:'<path d="M10 17l5-5-5-5M15 12H3M13 3h6v18h-6"/>',
 check:'<path d="M5 12l4 4L19 6"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 bookmark:'<path d="M6 3h12v18l-6-4-6 4z"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
 qr:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h3v3h-3zM19 14h1M14 19h1M17 19h3v1"/>'
};
const icon=(name,size)=>svg(PATHS[name],size);
const initials=name=>String(name??'').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
function hashHue(name){let h=0;for(const ch of String(name??''))h=(h*31+ch.codePointAt(0))%360;return h;}
const avatarHTML=(p,size)=>p?`<span class="avatar-face" style="background:hsl(${hashHue(p.displayName)} 45% 30%);width:${size}px;height:${size}px;font-size:${Math.max(14,Math.round(size*0.36))}px">${E(initials(p.displayName))}</span>`
 :`<span class="avatar-face generic" style="width:${size}px;height:${size}px">${icon('user',Math.round(size*0.55))}</span>`;
/* The greeting by local hour; the first name in orange; no name on a cold offline start. */
function greetingHTML(){
 const h=new Date().getHours(),ic=icon(h<12?'sun':h<18?'sunLow':'moon',28),first=who()?.firstName;
 if(!first)return `<span class="time-icon">${ic}</span><span>${E(copy.greetingNoName)}</span>`;
 const text=h<12?copy.greetingMorning:h<18?copy.greetingAfternoon:copy.greetingEvening,[before,after]=text.split('{first}');
 return `<span class="time-icon">${ic}</span><span>${E(before)}<span class="first">${E(first)}</span>${E(after||'')}</span>`;
}
function heroLine(){
 if(S.tab!=='#/')return tabOf(S.tab).blurb;
 const d=draft();return d.step>0?fill(copy.heroCvDraft,{n:d.step+1}):copy.heroCvNone;
}
const pillsHTML=()=>copy.tabs.map(t=>`<a class="pill${t.route===S.tab?' current':''}" href="${E(t.route)}" ${t.route===S.tab?'aria-current="page"':''}><span aria-hidden="true">${t.emoji}</span>${E(t.label)}</a>`).join('');
/* Views: pure functions of the record (and the draft status or the sub-tab), so tests can run them in Node. Every
   count comes from the record; the record holds no ZLTO figure and no identity credential, so none is shown. */
const empty={completions:[],credentials:[],selfAttested:[],wallet:null};
const list=v=>Array.isArray(v)?v:[];
/* Skills from completions first, then self-attested ones, de-duplicated by name in first-seen order. partners counts
   the organisations whose completions taught the skill. */
function skillsOf(record){
 const seen=new Map();
 for(const c of list(record?.completions))for(const s of list(c.skills))if(s?.name){
  const org=c.organizationName||'',hit=seen.get(s.name);
  if(!hit)seen.set(s.name,{name:s.name,source:'completion',issuer:org,partners:org?[org]:[]});
  else if(hit.source==='completion'&&org&&!hit.partners.includes(org))hit.partners.push(org);
 }
 for(const a of list(record?.selfAttested))if(a?.name&&!seen.has(a.name))seen.set(a.name,{name:a.name,source:'self',issuer:'',partners:[]});
 return [...seen.values()];
}
const first=s=>{const ch=[...String(s??'').trim()][0];return ch?ch.toUpperCase():'';};
const crumb=(label,count)=>`<nav class="breadcrumb" aria-label="Breadcrumb"><a href="#/">${E(copy.breadcrumbRoot)}</a><span aria-hidden="true">›</span><span>${E(label)}${count!=null?` <span class="count">${count}</span>`:''}</span></nav>`;
const intro=text=>`<div class="card intro">${icon('info')}<p>${E(text)}</p></div>`;
const emptyHTML=(title,body,ic='ring')=>`<div class="empty"><span class="empty-icon">${icon(ic,28)}</span><h2>${E(title)}</h2><p>${E(body)}</p></div>`;
const emptyInline=(title,body)=>`<p class="empty-title">${E(title)}</p><p class="muted">${E(body)}</p>`;
const openLink=(route,label)=>`<a class="section-link" href="${E(route)}">${E(label)}${icon('arrow',16)}</a>`;
const oppCounts=r=>({completed:list(r.completions).length,pending:0,declined:0,saved:0});
/* The four circles: a green disc in a 2 px orange border, with an orange ring for the share of all four counts. The
   count and its label sit under the disc in ink, because white 14 px text on the green falls short of 4.5:1. */
function circlesHTML(r){
 const n=oppCounts(r),total=n.completed+n.pending+n.declined+n.saved;
 const items=[['completed','check',copy.circleCompleted],['pending','clock',copy.circlePending],['declined','close',copy.circleDeclined],['saved','bookmark',copy.circleSaved]];
 return `<ul class="circles">${items.map(([k,ic,label])=>{const pct=total?Math.round(n[k]/total*100):0;
  return `<li><span class="circle" style="background:conic-gradient(var(--orange) 0 ${pct}%,var(--green) 0)"><span class="circle-face">${icon(ic,24)}</span></span><span class="circle-count">${n[k]}</span><span class="circle-label">${E(label)}</span></li>`;}).join('')}</ul>`;
}
const SECTIONS={
 wallet:()=>({tint:'gold',ic:'wallet',title:copy.tabs[1].label,count:null,preview:copy.walletSetup,body:`<p class="muted">${E(copy.walletSetupBody)}</p>`,route:'#/wallet',link:copy.openWallet}),
 passport:r=>{const n=list(r.credentials).length;return {tint:'lilac',ic:'passport',title:copy.tabs[2].label,count:n,preview:n?fill(copy.passportPreview,{n}):copy.passportEmpty,
  body:n?`<div class="chip-row"><span class="type-pill"><span class="dot learning" aria-hidden="true"></span>${E(copy.typeLearning)} <strong>${n}</strong></span></div>`:emptyInline(copy.passportEmpty,copy.passportEmptyBody),route:'#/passport',link:copy.openPassport};},
 opportunities:r=>{const n=oppCounts(r);return {tint:'blue',ic:'trophy',title:copy.tabs[3].label,count:null,preview:fill(copy.oppsPreview,{c:n.completed,p:n.pending,d:n.declined,s:n.saved}),
  body:n.completed?circlesHTML(r):emptyInline(copy.oppsEmpty,copy.oppsEmptyBody),route:'#/opportunities',link:copy.openOpportunities};},
 skills:r=>{const all=skillsOf(r);return {tint:'mint',ic:'bolt',title:copy.tabs[4].label,count:all.length,preview:all.length?all.slice(0,3).map(s=>s.name).join(' · '):copy.skillsEmpty,
  body:all.length?`<div class="chip-row">${all.slice(0,8).map(s=>`<span class="skill-chip">${E(s.name)}</span>`).join('')}</div>`:emptyInline(copy.skillsEmpty,copy.skillsEmptyBody),route:'#/skills',link:copy.openSkills};}
};
function sectionCard(key,record,open,prefix='ov'){
 const s=SECTIONS[key](record||empty),id=`${prefix}-${key}-body`;
 return `<div class="section-card" data-section="${key}" ${open?'open':''}><button class="section-head" aria-expanded="${!!open}" aria-controls="${id}" data-toggle="${key}"><span class="icon-square ${s.tint}">${icon(s.ic)}</span><span class="section-text"><span class="section-title">${E(s.title)}${s.count!=null?` <span class="count">· ${s.count}</span>`:''}</span><span class="section-preview">${E(s.preview)}</span></span><span class="chevron">${icon('chevron',16)}</span></button><div class="section-body" id="${id}">${s.body}${openLink(s.route,s.link)}</div></div>`;
}
function cvCard(d){
 const ready=!!d?.ready,drafting=!ready&&d?.step>0;
 const note=ready?copy.cvTileReady:drafting?fill(copy.cvTileDraft,{n:d.step+1,k:d.accepted||0}):copy.cvTileNote,label=drafting?copy.continueCvTile:copy.openCv;
 return `<div class="section-card cv-card span-2" open><div class="section-head static"><span class="icon-square ${ready||drafting?'lilac':'grey'}">${icon('doc')}</span><span class="section-text"><span class="section-title">${E(copy.cvTileTitle)}</span><span class="section-preview">${E(note)}</span></span>${openLink('#/cv',label)}</div></div>`;
}
/* The My Yo-ID QR card: Make my QR on a grey square, then the code, the date, Show my QR and Revoke on purple. */
function qrCard(qr,busy=false){
 const actions=qr?`<button class="pill" data-action="show-qr">${E(copy.yoidQrShow)}</button><button class="pill" data-action="revoke-qr">${E(copy.yoidQrRevoke)}</button>`
  :`<button class="pill" data-action="make-qr"${busy?' disabled':''}>${E(busy?copy.yoidQrMaking:copy.yoidQrMake)}</button>`;
 const note=qr?fill(copy.yoidQrMade,{code:qr.code,date:longDate(qr.expiresAt)}):copy.yoidQrNote;
 return `<div class="section-card qr-card span-2" data-section="qr" open><div class="section-head static"><span class="icon-square ${qr?'lilac':'grey'}">${icon('qr')}</span><span class="section-text"><span class="section-title">${E(copy.yoidQrTitle)}</span><span class="section-preview">${E(note)}</span></span><div class="qr-actions">${actions}</div></div></div>`;
}
/* The dialog body: the server's QR as an image (never drawn here), the code, who can see it, the date and Revoke. */
function qrDialogHTML(qr){
 return `<img class="show-qr-img" src="${E('data:image/svg+xml;utf8,'+encodeURIComponent(String(qr.qrSvg||'')))}" alt="${E(copy.yoidQrAlt)}" width="288" height="288">`
  +`<p class="verify-code show-qr-code">${E(fill(copy.verifyCode,{code:qr.code}))}</p><p>${E(copy.yoidQrPoint)}</p>`
  +`<p class="fine-print">${E(copy.showWho)}</p><p class="fine-print">${E(fill(copy.verifyUntil,{date:longDate(qr.expiresAt)}))}</p>`
  +`<div class="dialog-actions"><button class="secondary" data-action="revoke-qr">${E(copy.yoidQrRevoke)}</button></div>`;
}
const yomaOpp=id=>`https://yoma.world/opportunities/${encodeURIComponent(id)}`;
/* The pill rows of the Passport filter and the Opportunities sub-tabs: buttons with aria-pressed. */
const pillRow=(label,items)=>`<div class="pill-row" role="group" aria-label="${E(label)}">${items.map(i=>`<button class="pill${i.on?' current':''}" aria-pressed="${i.on}" ${i.data}>${i.dot?'<span class="dot learning" aria-hidden="true"></span>':''}${E(i.label)} ${i.n}</button>`).join('')}</div>`;
const band=issuer=>`<div class="cred-band"><span class="issuer-mark" aria-hidden="true">${first(issuer)?E(first(issuer)):icon('passport',22)}</span></div>`;
function credCard(c){
 return `<div class="cred-card">${band(c.issuer)}<div class="cred-body"><div class="cred-top"><span class="type-chip">${E(copy.typeLearning)}</span><span class="status-pill">${E(c.status||copy.statusIssued)}</span></div>`
  +`<h3 class="cred-title">${E(c.title)}</h3>${(h=>h?`<span class="tag recorded handoff">${E(h)}</span>`:'')(C.handoffOf(c,S.cfg?.journey,copy))}<p class="cred-issuer">${E(c.issuer||copy.issuerNotStated)}</p>${c.month?`<p class="muted">${E(fill(copy.issuedOn,{month:c.month}))}</p>`:''}`
  +`<button class="cred-button" data-credential="${E(c.id)}" aria-haspopup="dialog">${E(copy.viewCredential)}</button></div></div>`;
}
function oppCard(c){
 const skills=list(c.skills).filter(s=>s?.name);
 return `<div class="cred-card">${band(c.organizationName)}<div class="cred-body"><div class="cred-top"><span class="type-chip">${E(copy.typeLearning)}</span><span class="tag recorded">${E(copy.completedBadge)}</span></div>`
  +`<h3 class="cred-title">${E(c.title)}</h3><p class="cred-issuer">${E(c.organizationName||copy.issuerNotStated)}</p>${c.month?`<p class="muted">${E(c.month)}</p>`:''}`
  +(skills.length?`<p class="cred-sub">${E(copy.skillsDeveloped)}</p><div class="chip-row">${skills.map(s=>`<span class="chip">${E(s.name)}</span>`).join('')}</div>`:'')
  +(c.opportunityId?`<a class="cred-button" href="${E(yomaOpp(c.opportunityId))}" rel="noopener">${E(copy.viewOpportunity)}</a>`:'')+`</div></div>`;
}
const views={
 skillsOf,qrCard,
 overview:(record,d,open={},qr=null,busy=false)=>`<div class="grid-2">${Object.keys(SECTIONS).map(k=>sectionCard(k,record,open[k])).join('')}${qrCard(qr,busy)}${cvCard(d)}</div>`,
 wallet:()=>crumb(copy.tabs[1].label)+`<div class="grid-2"><div class="card"><h2 class="card-title">${E(copy.walletMine)}</h2><p class="muted">${E(copy.walletMineNote)}</p><div class="wallet-pending"><span class="icon-square gold">${icon('wallet')}</span><div><p class="empty-title">${E(copy.walletSetup)}</p><p class="muted">${E(copy.walletSetupBody)}</p></div></div></div>`
  +`<div class="card"><h2 class="card-title">${E(copy.walletHow)}</h2><p class="muted">${E(copy.walletHowNote)}</p><ul class="bullets">${copy.walletHowBullets.map(b=>`<li>${icon('check',18)}<span>${E(b)}</span></li>`).join('')}</ul></div></div>`,
 passport:(r,filter='all')=>{const creds=list(r.credentials),n=creds.length;
  if(!n)return crumb(copy.tabs[2].label,0)+intro(copy.passportIntro)+emptyHTML(copy.passportEmpty,copy.passportEmptyBody,'passport');
  return crumb(copy.tabs[2].label,n)+intro(copy.passportIntro)
   +pillRow(copy.tabs[2].label,[{label:copy.filterAll,n,on:filter!=='learning',data:'data-filter="all"'},{label:copy.typeLearning,n,on:filter==='learning',data:'data-filter="learning"',dot:true}])
   +`<div class="cred-grid">${creds.map(credCard).join('')}</div>`;},
 credentialDetail:(r,id)=>{
  const c=list(r?.credentials).find(x=>x.id===id);if(!c)return '';
  const done=list(r.completions).find(x=>x.evidenceId&&x.evidenceId===c.completionId),skills=list(c.skills).filter(Boolean);
  const rows=[[copy.detailStatus,c.status||copy.statusIssued],[copy.detailIssuer,c.issuer||copy.issuerNotStated],[copy.detailDate,c.month||''],[copy.detailSkills,skills.join(', ')]].filter(([,v])=>v);
  return `<p class="cred-title">${E(c.title)}</p><span class="type-chip">${E(copy.typeLearning)}</span><dl class="detail-rows">${rows.map(([k,v])=>`<div><dt>${E(k)}</dt><dd>${E(v)}</dd></div>`).join('')}</dl>`
   +(done?.opportunityId?`<a class="section-link" href="${E(yomaOpp(done.opportunityId))}" rel="noopener">${E(copy.openOnYoma)}${icon('arrow',16)}</a>`:'');
 },
 opportunities:(r,sub='completed')=>{const n=oppCounts(r),keys=['completed','pending','declined','saved'],labels=[copy.oppsCompleted,copy.oppsPending,copy.oppsDeclined,copy.oppsSaved];
  const cur=keys.includes(sub)?sub:'completed';
  const body=cur==='completed'&&n.completed?`<div class="cred-grid">${list(r.completions).map(oppCard).join('')}</div>`:emptyHTML(copy.oppsEmpty,copy.oppsEmptyBody,'trophy');
  return crumb(copy.tabs[3].label,n.completed)+intro(copy.oppsIntro)+pillRow(copy.tabs[3].label,keys.map((k,i)=>({label:labels[i],n:n[k],on:k===cur,data:`data-subtab="${k}"`})))+body;},
 skills:r=>{const all=skillsOf(r);
  if(!all.length)return crumb(copy.tabs[4].label,0)+intro(copy.skillsIntro)+emptyHTML(copy.skillsEmpty,copy.skillsEmptyBody,'bolt');
  return crumb(copy.tabs[4].label,all.length)+intro(copy.skillsIntro)+`<div class="skill-grid">${all.map(s=>{const k=s.partners.length;
   const by=s.source==='self'?`<span>${E(copy.selfAttested)}</span>`:`<span class="issuer-dots" aria-hidden="true">${s.partners.map(p=>`<span class="issuer-dot">${E(first(p))}</span>`).join('')}</span><span>${E(fill(k>1?copy.skillIssuedByMany:copy.skillIssuedBy,{n:k||1}))}</span>`;
   return `<div class="skill-tile"><p class="skill-name">${E(s.name)}</p><p class="skill-by">${by}</p></div>`;}).join('')}</div>`;}
};
const signedOutHTML=()=>`<div class="card signed-out"><span class="empty-icon">${icon('ring',28)}</span><h2>${E(copy.signedOutTitle)}</h2><p>${E(copy.signedOutBody)}</p><button class="primary" data-action="login">${E(copy.logIn)}</button></div>`;
function tabViewHTML(tab){
 if(S.signedOut)return signedOutHTML();
 const label=tabOf(tab).label;
 if(tab==='#/cv')return crumb(label);
 if(!S.record)return S.busy?`<div class="card" role="status">${E(copy.reading)}</div>`:emptyHTML(label,copy.recordOffline);
 switch(tab){
  case '#/wallet':return views.wallet(S.record);
  case '#/passport':return views.passport(S.record,S.filter);
  case '#/opportunities':return views.opportunities(S.record,S.sub);
  case '#/skills':return views.skills(S.record);
  default:return views.overview(S.record,draft(),S.open,S.qr,S.busyQr);
 }
}
/* Drawers */
function menuDrawerHTML(){
 const ext=[[copy.menuHome,'https://yoma.world/'],[copy.menuAbout,'https://yoma.world/about'],[copy.menuOpportunities,'https://yoma.world/opportunities'],[copy.menuMarketplace,'https://yoma.world/marketplace']];
 return `<div class="drawer-head"><span class="wordmark dark" aria-hidden="true">yoma</span><button class="icon-button close-dialog" aria-label="${E(copy.closeMenu)}">${icon('close')}</button></div>`
  +`<nav class="drawer-rows" aria-label="Yoma">${ext.map(([l,u])=>`<a class="drawer-row" href="${u}" rel="noopener">${icon('globe')}${E(l)}</a>`).join('')}</nav><hr>`
  +`<nav class="drawer-rows" aria-label="${E(copy.breadcrumbRoot)}"><a class="drawer-row current" href="#/" aria-current="page">${icon('passport')}${E(copy.menuYoid)}</a><a class="drawer-row" href="card.html">${icon('doc')}${E(copy.menuYocard)}</a></nav><hr>`
  +(who()?`<div class="drawer-pad"><button class="secondary wide" data-action="signout">${E(copy.signOut)}</button></div>`:'')
  +`<div class="drawer-foot"><span>${E(copy.footerPrototype)}</span><button class="text-button" data-action="about">${E(copy.aboutPrototype)}</button></div>`;
}
// Offline, only the account read before going offline (spec section 5); none on a cold offline start.
function accounts(){
 if(S.offline)return S.person?[S.person]:[];
 if(sample())return S.cfg.accounts.personas.map(p=>({id:p.id,displayName:p.displayName,firstName:p.firstName,town:p.city,trade:tradeLabel(p.trade)}));
 return S.person?[S.person]:[];
}
function accountListHTML(){
 const cur=who()?.id;
 return `<div class="account-list" role="group" aria-label="${E(copy.switchAccount)}">${accounts().map(a=>`<button class="account-row${a.id===cur?' current':''}" data-account="${E(a.id)}" aria-current="${a.id===cur}">${avatarHTML(a,36)}<span class="choice-text"><strong>${E(a.displayName)}</strong><small>${E([a.trade,a.town].filter(Boolean).join(' · '))}</small></span></button>`).join('')}</div>`;
}
function userDrawerHTML(){
 const p=who(),canSwitch=accounts().length>0&&!(S.offline&&!S.record);
 const band=`<div class="drawer-band"><button class="icon-button close-dialog" aria-label="${E(copy.closeMenu)}">${icon('close')}</button>${avatarHTML(p,80)}<p class="drawer-name">${E(p?p.displayName:copy.drawerAccount)}</p>${p?.town?`<p class="drawer-town">${E(p.town)}</p>`:''}`
  +`<div class="drawer-pills">${canSwitch&&p?`<button class="pill" data-action="switch" aria-expanded="${S.list}">${E(copy.switchAccount)}</button>`:''}${p&&S.record?`<button class="pill" data-action="show-qr">${E(copy.yoidQrTitle)}</button>`:''}<button class="pill" data-action="about">${E(copy.aboutPrototype)}</button></div></div>`;
 const body=S.list||!p?(canSwitch?accountListHTML():`<p class="drawer-note">${E(copy.recordOffline)}</p>`)
  :S.record?`<div class="drawer-cards">${Object.keys(SECTIONS).map(k=>sectionCard(k,S.record,S.open['d-'+k],'d')).join('')}</div>`:`<p class="drawer-note">${E(copy.recordOffline)}</p>`;
 return band+body+(p?`<div class="drawer-pad"><button class="secondary small wide" data-action="signout">${E(copy.signOut)}</button></div>`:'');
}
const drawerHTML=d=>d.id==='menu-drawer'?menuDrawerHTML():userDrawerHTML();
function openDrawer(id){const d=$(id);if(!d)return;d.innerHTML=drawerHTML(d);if(!d.open)d.showModal();}
function closeDrawers(){for(const d of document.querySelectorAll('dialog.drawer[open]'))d.close();}
/* Dialog plumbing: the confirm dialog, the toast, the close buttons and the backdrop click. */
/* cancelLabel names the cancel button for one confirm (Revoke reads Keep my QR); without it the page's own label is put back. */
let keepLabel=null;
function confirm(title,text,label,fn,cancelLabel){pendingAction=fn;const keep=$('#confirm-cancel');if(keep){keepLabel??=keep.textContent;keep.textContent=cancelLabel||keepLabel;}$('#confirm-title').textContent=title;$('#confirm-copy').textContent=text;$('#confirm-action').textContent=label;$('#confirm-dialog').showModal();}
function notify(text){const el=$('#toast');el.textContent=text;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),3200);}
function modeLabel(){const m=S.cfg?.mode||{};return S.offline?copy.modeOffline:m.mode==='live'?fill(copy.modeLive,{model:m.model||m.provider}):copy.modeSample;}
/* Rendering. The whole shell on a route or person change; the draft bits alone on a CV state change. The greeting
   takes focus only on a tab switch the person made (a hashchange), never on boot or a sign-in render. */
function render(opts={}){
 const {tab,step}=route(),changed=opts.fromHash===true&&S.tab!==null&&S.tab!==tab;S.tab=tab;S.step=step;
 const p=who(),av=$('#avatar-button'),login=$('#login-button');
 av.hidden=S.signedOut;av.innerHTML=avatarHTML(p,44);av.setAttribute('aria-label',p?p.displayName:copy.drawerAccount);
 login.hidden=!S.signedOut;login.innerHTML=icon('login',18)+E(copy.logIn);
 $('#menu-button').setAttribute('aria-label',copy.openMenu);$('.language').title=copy.languageOnly;
 $('#greeting').innerHTML=greetingHTML();
 const info=$('#yoid-info');info.innerHTML=icon('info',22);info.setAttribute('aria-label',copy.whatIsYoid);
 $('#hero-line').textContent=heroLine();
 $('#tabs').innerHTML=pillsHTML();
 $('#tab-view').innerHTML=tabViewHTML(tab);
 const showCv=tab==='#/cv'&&!S.signedOut;
 $('#view').hidden=!showCv;
 if(showCv)cv?.showStep(step);
 renderFooter();
 for(const d of document.querySelectorAll('dialog.drawer[open]'))d.innerHTML=drawerHTML(d);
 if(changed){closeDrawers();window.scrollTo({top:0,behavior:'instant'});document.getElementById('greeting').focus({preventScroll:true});}
}
function renderFooter(){
 $('#footer-mode').textContent=modeLabel()+'.';
 $('#footer-fictional').textContent=sample()?copy.footerFictional:'';
 const about=$('#about-mode');if(about)about.textContent=modeLabel()+(sample()?'. '+copy.footerFictional:'.');
}
function renderDraftBits(){
 if(!S.tab)return;
 $('#hero-line').textContent=heroLine();
 const card=$('#tab-view .cv-card');if(card)card.outerHTML=cvCard(draft());
 renderFooter();
}
/* The credential detail dialog: Status, Issuer, Date issued, Skills and the Yoma link when the record holds one. */
function openDetail(id){
 const body=views.credentialDetail(S.record,id);if(!body)return;
 $('#detail-title').textContent=copy.credentialTitle;$('#detail-body').innerHTML=body;$('#detail-dialog').showModal();
}
/* Server access, with the 30 s deadline app.js uses. */
async function post(path,body){
 const ac=new AbortController(),t=setTimeout(()=>ac.abort(),DEADLINE_MS);let res;
 try{res=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:ac.signal});}
 catch(e){throw Object.assign(new Error(e?.name==='AbortError'?copy.errTimeout:copy.errServer),{network:true});}
 finally{clearTimeout(t);}
 const data=await res.json().catch(()=>({}));
 if(!res.ok)throw Object.assign(new Error(data.error?.message||copy.errServer),{code:data.error?.code||''});
 return data;
}
/* The Yo-ID QR: make, show, revoke (spec 2026-12-01-yoid-qr, section 5). */
function showQr(){
 if(!S.qr){makeQr();return;}
 closeDrawers();
 $('#yoid-qr-body').innerHTML=qrDialogHTML(S.qr);
 const d=$('#yoid-qr-dialog');if(!d.open)d.showModal();
}
/* Focus goes back to the card's button after the dialog closes, else to the avatar button. */
function focusQr(){
 const t=$('#tab-view'),b=t?.querySelector('[data-action="show-qr"]')||t?.querySelector('[data-action="make-qr"]');
 (b||$('#avatar-button'))?.focus();
}
/* A session ends after 30 minutes idle or a server restart. On session_expired the record is opened again once for a
   new session id (S.record and the CV app are left alone) and the call is retried once with it; retry is true then.
   A sign-in or sign-out while the record is reopening wins: the new id is not kept and the call is not retried. */
async function retryEnded(call){
 try{return await call(S.sessionId,false);}
 catch(e){
  if(e.code!=='session_expired')throw e;
  const gen=qrGen,{sessionId}=await post('/api/cv/record',S.selector);
  if(gen!==qrGen)throw e;
  S.sessionId=sessionId;
  return call(sessionId,true);
 }
}
async function makeQr(){
 if(S.busyQr||!who())return;
 closeDrawers();
 const gen=qrGen,personId=who().id;
 const cvLines=window.YoCVApp?.checkCv?.()??null;
 S.busyQr=true;render();
 try{
  // The retry sends no CV lines: the new session has no review to check them against.
  const r=await retryEnded((sessionId,retry)=>post('/api/yoid/qr',{sessionId,...(cvLines&&!retry?{cv:cvLines}:{})}));
  if(gen!==qrGen)return;
  S.qr={personId,checkId:r.checkId,code:r.code,url:r.url,qrSvg:r.qrSvg,expiresAt:r.expiresAt};
  qrSecret=r.withdrawSecret||null;
  storeQr(S.qr);
  S.busyQr=false;render();
  notify(copy.yoidQrDone);
  showQr();
 }catch(e){
  if(gen!==qrGen)return;
  if(e.network)S.offline=true;
  S.busyQr=false;render();
  notify(e.message||copy.errYoidQr);
 }
}
function dropQr(){S.qr=null;qrSecret=null;storeQr(null);}
function revokeQr(){
 if(!S.qr)return;
 confirm(copy.yoidRevokeTitle,copy.yoidRevokeCopy,copy.yoidQrRevoke,async()=>{
  const qr=S.qr;if(!qr)return;
  const gen=qrGen,stale=()=>gen!==qrGen||S.qr?.checkId!==qr.checkId;
  const done=(text=copy.yoidRevokeDone)=>{dropQr();$('#yoid-qr-dialog').close();render();notify(text);focusQr();};
  const path='/api/yoid/qr/'+encodeURIComponent(qr.checkId)+'/withdraw',secret=qrSecret;
  try{
   await (secret?post(path,{withdrawSecret:secret}):retryEnded(sessionId=>post(path,{sessionId})));
   if(stale())return;
   done();
  }catch(e){
   if(stale())return;
   // The server no longer holds the check, or it is already withdrawn: nothing behind the QR to revoke.
   if(e.code==='not_found'||e.code==='withdrawn'){done();return;}
   // Without the secret the server answers forbidden for a QR made before it restarted: it cannot be revoked from
   // here and runs to its date, so the card stops offering Revoke and offers a new QR.
   if(!secret&&e.code==='forbidden'){done(fill(copy.yoidQrOrphan,{date:longDate(qr.expiresAt)}));return;}
   if(e.network)S.offline=true;
   notify(e.message||copy.errWithdraw);
  }
 },copy.yoidRevokeKeep);
}
/* A stored QR is kept only for the person it was made for (Review Focus 4); any other is removed. */
function adoptQr(){
 const q=storedQr(),id=who()?.id;
 if(q&&id&&q.personId===id)S.qr=q;else{S.qr=null;storeQr(null);}
}
const personOf=p=>({id:p.id,displayName:p.displayName||'',firstName:p.firstName||'',town:p.city||'',trade:tradeLabel(p.trade)});
const personOfUser=u=>({id:'token',displayName:u?.displayName||'',firstName:u?.firstName||'',town:u?.city||'',trade:''});
/* Sign in: sample mode reads the persona by id (the first one when the id is unknown) and stores the id; token mode
   posts an empty selector, stores nothing and names the account from the record. The CV draft is cleared first. A QR
   held for the previous person leaves before anything renders; the stored one is kept only for the new person. */
async function signIn(id){
 const personas=S.cfg.accounts.personas||[],persona=sample()?(personas.find(p=>p.id===id)||personas[0]||null):null;
 if(sample()&&!persona){S.person=null;render();return;}
 const selector=sample()?{persona:persona.id}:{};
 qrGen++;
 Object.assign(S,{signedOut:false,busy:true,record:null,selector,sessionId:null,qr:null,busyQr:false,list:false,open:{},filter:'all',sub:'completed'});
 qrSecret=null;
 if(persona){S.person=personOf(persona);store(persona.id);adoptQr();}
 // The record goes first, then the draft: clearDraft re-applies whatever record app.js holds, so clearing the
 // draft alone would leave the previous person's ticks, role and contact name under the new name until the new
 // record arrives, or for good when the read fails.
 window.YoCVApp.useRecord(null,null,null);
 window.YoCVApp.clearDraft();
 render();
 try{
  const {sessionId,record}=await post('/api/cv/record',selector);
  S.record=record;S.sessionId=sessionId;S.offline=false;
  if(!persona){S.person=personOfUser(record.user);adoptQr();}
  window.YoCVApp.useRecord(record,selector,sessionId);
 }catch(e){
  if(e.network){S.offline=true;cv?.goOffline();}
  else notify(e.message);
 }
 S.busy=false;render();
}
function signOut(){
 closeDrawers();
 qrGen++;
 Object.assign(S,{signedOut:true,record:null,selector:null,sessionId:null,busyQr:false,list:false,open:{}});
 if(sample())S.person=null;
 store(null);dropQr();
 window.YoCVApp.useRecord(null,null,null);
 window.YoCVApp.clearDraft();
 render();
}
function chooseAccount(id){
 const same=!!who()&&who().id===id;
 closeDrawers();
 if(same)return;
 const d=draft();
 if(who()&&(d.step>0||d.dirty))confirm(copy.switchTitle,copy.switchCopy,copy.switchAccount,()=>signIn(id));else signIn(id);
}
/* ?as=<id> signs in as that persona and leaves the address; else the stored person, else the first persona. */
function resolvePerson(){
 const url=new URL(location.href),as=url.searchParams.get('as');
 if(as!=null){url.searchParams.delete('as');history.replaceState(null,'',url.pathname+url.search+url.hash);}
 if(!sample())return null;
 const ids=S.cfg.accounts.personas.map(p=>p.id);
 return [as,stored()].find(id=>id&&ids.includes(id))||ids[0]||null;
}
function bind(){
 window.addEventListener('hashchange',()=>render({fromHash:true}));
 document.addEventListener('yocv:draft',event=>{if(event.detail?.offline)S.offline=true;renderDraftBits();});
 $('#menu-button').onclick=()=>openDrawer('#menu-drawer');
 $('#avatar-button').onclick=()=>{S.list=false;openDrawer('#user-drawer');};
 $('#login-button').onclick=()=>{S.list=true;openDrawer('#user-drawer');};
 $('#yoid-info').onclick=()=>$('#yoid-dialog').showModal();
 $('#yoid-qr-dialog')?.addEventListener('close',focusQr);
 $('#about-button').onclick=()=>$('#about-dialog').showModal();
 $('#reset-button').onclick=()=>confirm(copy.resetTitle,copy.resetCopy,copy.resetAction,()=>{window.YoCVApp.clearDraft();S.open={};render();notify(copy.resetDone);});
 $('#confirm-action').onclick=()=>{$('#confirm-dialog').close();const action=pendingAction;pendingAction=null;action?.();};
 document.addEventListener('click',event=>{
  const t=event.target;
  if(t instanceof HTMLDialogElement&&t.open){const r=t.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)t.close();return;}
  if(t.closest('#view'))return;
  const close=t.closest('.close-dialog');if(close){close.closest('dialog')?.close();pendingAction=null;return;}
  if(t.closest('dialog.drawer a')){closeDrawers();return;}
  const button=t.closest('button');if(!button||button.disabled)return;
  const d=button.dataset;
  if(d.account!==undefined){chooseAccount(d.account);return;}
  if(d.credential!==undefined){openDetail(d.credential);return;}
  if(d.filter||d.subtab){if(d.filter)S.filter=d.filter;else S.sub=d.subtab;$('#tab-view').innerHTML=tabViewHTML(S.tab);$(`#tab-view [data-${d.filter?'filter':'subtab'}="${d.filter||d.subtab}"]`)?.focus();return;}
  if(d.toggle){const card=button.closest('.section-card'),key=(card.closest('dialog')?'d-':'')+d.toggle,open=!S.open[key];S.open[key]=open;card.toggleAttribute('open',open);button.setAttribute('aria-expanded',String(open));return;}
  switch(d.action){
   case 'login':S.list=true;openDrawer('#user-drawer');break;
   case 'signout':signOut();break;
   // openDrawer replaces the drawer's markup, which removes the pressed button; focus goes to the current (or first)
   // account row when the list opens and back to the Switch account pill when it closes, so the keyboard stays in the dialog.
   case 'switch':{S.list=!S.list;openDrawer('#user-drawer');const dr=$('#user-drawer');(S.list?dr.querySelector('.account-row.current')||dr.querySelector('.account-row'):dr.querySelector('[data-action="switch"]'))?.focus();break;}
   case 'about':closeDrawers();$('#about-dialog').showModal();break;
   case 'make-qr':makeQr();break;
   case 'show-qr':showQr();break;
   case 'revoke-qr':revokeQr();break;
  }
 });
}
async function boot(){
 let cfg;
 try{
  const res=await fetch('/api/cv/config',{cache:'no-store'});
  if(!res.ok)throw new Error('config '+res.status);
  cfg=await res.json();
 }catch{
  S.offline=true;
  cfg={copy:window.YoCVCopy.en,rules:window.YoCVRules.RULES,roles:[],accounts:{source:null,personas:[]},mode:{mode:'sample',provider:'browser-local',model:null}};
 }
 S.cfg=cfg;copy=cfg.copy||copy;
 cv=window.YoCVApp.mount(document.querySelector('#view'),{copy,cfg,offline:S.offline,confirm,notify});
 bind();
 if(S.offline||!cfg.accounts.source){render();return;}
 const id=resolvePerson();
 if(sample()&&!id){render();return;}
 await signIn(id);
}
window.YoID={signIn,signOut,chooseAccount,openTab:r=>{location.hash=r;},render,person:()=>who(),record:()=>S.record,qr:()=>S.qr,views};
boot();
})();
