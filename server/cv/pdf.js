'use strict';
/* The CV as a PDF (spec 2026-12-01 section 7). The same Cv and the same order as renderCvHtml in core.js and the Word
   file: the name, the contact line, the optional lines, the profile, Experience, Skills, Learning recorded on Yoma,
   Education when given, the references line, the sample line when cv.sample, and the QR block when cv.verify is set.
   PDF 1.4 by hand, like the Word and QR writers: a catalog, a page tree, one uncompressed content stream per page, the
   three built-in fonts Helvetica, Helvetica-Bold and Helvetica-Oblique in WinAnsiEncoding, an info dictionary and a
   correct xref table. A4, 595 by 842 pt, 51 pt margins (18 mm). Text is measured from the Core 14 metric tables typed
   in below, so wrapping is exact. A Latin letter with a mark WinAnsi lacks (the dotted vowels and consonants of Yoruba
   and Igbo names, a tilde on an i) prints as its base letter; characters WinAnsi cannot hold at all (emoji, other
   scripts) are dropped and the spaces around them collapsed; the typographic marks WinAnsi does hold are mapped to
   their codes. No photo, no font file. */
const PAGE_W=595,PAGE_H=842,MARGIN=51,GRAY=0.45,RULE_GRAY=0.7,QR_SIDE=32/25.4*72;
const FONT_NAME={R:'Helvetica',B:'Helvetica-Bold',I:'Helvetica-Oblique'},FONT_ID={R:'F1',B:'F2',I:'F3'};
const fill=(t,v={})=>String(t??'').replace(/\{(\w+)\}/g,(m,k)=>v[k]==null?'':String(v[k]));
const rep=(n,v)=>new Array(n).fill(v);
const r2=n=>Math.round(n*100)/100;

/* Advance widths in 1/1000 em from the Adobe Core 14 AFM files, by WinAnsi code: 0x20 to 0x7E, then 0x80 to 0x9F
   (the five codes WinAnsi leaves undefined are 0), then 0xA0 to 0xFF. Helvetica-Oblique shares Helvetica's widths. */
const HELVETICA=[
  // 0x20 space ! " # $ % & ' ( ) * + , - . /
  278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,
  // 0x30 digits, : ; < = > ? @
  ...rep(10,556),278,278,584,584,584,556,1015,
  // 0x41 A to Z
  667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,
  // 0x5B [ \ ] ^ _ `
  278,278,278,469,556,333,
  // 0x61 a to z
  556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,
  // 0x7B { | } ~
  334,260,334,584
];
const HELVETICA_HIGH=[
  // 0x80 Euro, undefined, quotesinglbase, florin, quotedblbase, ellipsis, dagger, daggerdbl, circumflex, perthousand, Scaron, guilsinglleft, OE, undefined, Zcaron, undefined
  556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,
  // 0x90 undefined, quoteleft, quoteright, quotedblleft, quotedblright, bullet, endash, emdash, tilde, trademark, scaron, guilsinglright, oe, undefined, zcaron, Ydieresis
  0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667
];
const HELVETICA_LATIN=[
  // 0xA0 nbspace ¡ ¢ £ ¤ ¥ ¦ § ¨ © ª « ¬ soft hyphen ® ¯
  278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,
  // 0xB0 ° ± ² ³ ´ µ ¶ · ¸ ¹ º » ¼ ½ ¾ ¿
  400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,
  // 0xC0 À to Å, Æ, Ç, È to Ë, Ì to Ï
  ...rep(6,667),1000,722,...rep(4,667),...rep(4,278),
  // 0xD0 Ð Ñ, Ò to Ö, ×, Ø, Ù to Ü, Ý Þ ß
  722,722,...rep(5,778),584,778,...rep(4,722),667,667,611,
  // 0xE0 à to å, æ, ç, è to ë, ì to ï
  ...rep(6,556),889,500,...rep(4,556),...rep(4,278),
  // 0xF0 ð ñ, ò to ö, ÷, ø, ù to ü, ý þ ÿ
  556,556,...rep(5,556),584,611,...rep(4,556),500,556,500
];
const HELVETICA_BOLD=[
  278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,
  ...rep(10,556),333,333,584,584,584,611,975,
  722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,
  333,278,333,584,556,333,
  556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,
  389,280,389,584
];
const HELVETICA_BOLD_HIGH=[
  556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,
  0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667
];
const HELVETICA_BOLD_LATIN=[
  278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,
  400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,
  ...rep(6,722),1000,722,...rep(4,667),...rep(4,278),
  722,722,...rep(5,778),584,778,...rep(4,722),667,667,611,
  ...rep(6,556),889,556,...rep(4,556),...rep(4,278),
  611,611,...rep(5,611),584,611,...rep(4,611),556,611,556
];
function table(ascii,high,latin){
  const t=[...rep(32,0),...ascii,0,...high,...latin];
  if(t.length!==256)throw new Error('metric table with '+t.length+' entries');
  return t;
}
const WIDTHS={R:table(HELVETICA,HELVETICA_HIGH,HELVETICA_LATIN),B:table(HELVETICA_BOLD,HELVETICA_BOLD_HIGH,HELVETICA_BOLD_LATIN)};
WIDTHS.I=WIDTHS.R;

// The code points WinAnsi holds outside Latin-1, by their WinAnsi code.
const WIN_MAP=new Map([[0x20AC,0x80],[0x201A,0x82],[0x0192,0x83],[0x201E,0x84],[0x2026,0x85],[0x2020,0x86],[0x2021,0x87],[0x02C6,0x88],[0x2030,0x89],
  [0x0160,0x8A],[0x2039,0x8B],[0x0152,0x8C],[0x017D,0x8E],[0x2018,0x91],[0x2019,0x92],[0x201C,0x93],[0x201D,0x94],[0x2022,0x95],[0x2013,0x96],
  [0x2014,0x97],[0x02DC,0x98],[0x2122,0x99],[0x0161,0x9A],[0x203A,0x9B],[0x0153,0x9C],[0x017E,0x9E],[0x0178,0x9F]]);
const winCode=cp=>(cp>=0x20&&cp<=0x7E)||(cp>=0xA0&&cp<=0xFF)?cp:WIN_MAP.get(cp)??null;
// The character WinAnsi prints for ch, with its code, or null. A letter WinAnsi holds is kept as it is; one it does
// not hold is folded to its base letter (NFD, marks removed) when that base is in WinAnsi, so 'ẹ' prints as 'e' and
// 'ĩ' as 'i'; a combining mark on its own, an emoji or a letter of another script has no base here and is dropped.
function winChar(ch){
  const c=winCode(ch.codePointAt(0));
  if(c!=null)return {ch,code:c};
  const base=[...ch.normalize('NFD').replace(/\p{M}/gu,'')];
  if(base.length!==1)return null;
  const b=winCode(base[0].codePointAt(0));
  return b==null?null:{ch:base[0],code:b};
}
// Tabs and line breaks become spaces; anything WinAnsi cannot hold is dropped and the doubled or outer spaces it
// leaves go with it. winAnsi gives one character per WinAnsi byte, the string the content stream writes; printable
// keeps the characters as they print (the layout items a test reads say '•' and '–', not their codes, and 'e' for 'ẹ').
function mapText(text,toCode){
  let out='';
  // NFC first, so a letter typed as base plus combining mark is one character before the fold.
  for(const ch of String(text??'').normalize('NFC').replace(/[\t\n\r]+/g,' ')){const w=winChar(ch);if(w)out+=toCode?String.fromCharCode(w.code):w.ch;}
  return out.replace(/ {2,}/g,' ').trim();
}
const winAnsi=text=>mapText(text,true),printable=text=>mapText(text,false);
// Width in points. Takes raw text or the WinAnsi string: a character under 0x100 is read as its code, so a mapped
// en dash (0x96) and a raw one (U+2013) measure the same; a folded letter measures as its base; a dropped one has no width.
function textWidth(text,font='R',size=11){
  const w=WIDTHS[font]||WIDTHS.R;let sum=0;
  for(const ch of String(text??'')){const cp=ch.codePointAt(0),c=winChar(ch)?.code??(cp<256?cp:null);if(c!=null)sum+=w[c];}
  return sum*size/1000;
}
// Lines of at most width points, broken on spaces; a word wider than the line is broken by character.
function wrap(text,font,size,width){
  const lines=[];let line='';
  const push=()=>{if(line)lines.push(line);line='';};
  for(const word of text.split(' ')){
    if(!word)continue;
    if(textWidth(word,font,size)>width){
      push();let part='';
      for(const ch of word){if(part&&textWidth(part+ch,font,size)>width){lines.push(part);part='';}part+=ch;}
      line=part;continue;
    }
    const next=line?line+' '+word:word;
    if(line&&textWidth(next,font,size)>width){push();line=word;}else line=next;
  }
  push();
  return lines.length?lines:[''];
}
// The dark modules of the server's QR SVG as rectangles in SVG units, with the viewBox side. Only the server's own
// 'M x y h s v s h -s z' runs are read (core.js verifyFor already limits the path to that alphabet).
function qrModules(svg){
  const vb=/viewBox="0 0 (\d+) (\d+)"/.exec(String(svg??'')),d=/<path d="([^"]*)"/.exec(String(svg??''));
  if(!vb||!d)return null;
  const rects=[...d[1].matchAll(/M(\d+) (\d+)h(\d+)v(\d+)h-\d+z/g)].map(m=>({x:+m[1],y:+m[2],w:+m[3],h:+m[4]}));
  return rects.length?{side:Math.max(+vb[1],+vb[2]),rects}:null;
}

/* layoutCv: the pages as items a test can read, {kind:'text', x, y, size, font, text, gray?} with y the baseline,
   {kind:'rule', x1, y1, x2, y2, width, gray?} and {kind:'rect', x, y, w, h}. Blocks are measured before they are
   placed; one that does not fit moves to the next page; a section or entry heading moves with its first line. The
   header on later pages and the footer on every page are added once the page count is known. */
function layoutCv(cv,copy,{pageWidth=PAGE_W,pageHeight=PAGE_H,margin=MARGIN}={}){
  const W=pageWidth-2*margin,TOP=pageHeight-margin,BOTTOM=margin,RIGHT=pageWidth-margin,units=[];
  const lh=size=>size*1.3;
  const text=(items,x,y,size,font,t,gray)=>{if(t!=='')items.push({kind:'text',x:r2(x),y:r2(y),size,font,text:t,...(gray?{gray}:{})});};
  const rule=(items,y,width,gray)=>items.push({kind:'rule',x1:margin,y1:r2(y),x2:RIGHT,y2:r2(y),width,gray});
  const centred=(items,y,size,font,t,gray)=>text(items,margin+(W-textWidth(t,font,size))/2,y,size,font,t,gray);
  const unit=u=>units.push({before:0,keep:false,...u});
  // A paragraph of wrapped lines at x, with an optional glyph hanging in front of its first line.
  const para=(t,{size=11,font='R',gray=0,x=margin,width=W,before=0,after=0,keep=false,glyph=''}={})=>{
    const lines=wrap(printable(t),font,size,width);
    unit({h:lines.length*lh(size)+after,before,keep,draw(items,top){
      if(glyph)text(items,margin,top-size,size,font,glyph,gray);
      lines.forEach((l,i)=>text(items,x,top-size-i*lh(size),size,font,l,gray));
    }});
  };
  const bullet=t=>para(t,{x:margin+14,width:W-14,before:2,glyph:'•'});
  const heading=t=>{
    const size=12;
    unit({h:lh(size)+3+6,before:14,keep:true,draw(items,top){text(items,margin,top-size,size,'B',printable(t));rule(items,top-size-3,0.5,RULE_GRAY);}});
  };
  // The name block: the name, its rule, the contact line and the optional lines, all centred. Each wraps like a
  // paragraph (a long name, or an email beside a town, is wider than the page), and the rule sits under the last
  // line of the name.
  const name=printable(cv.name),contact=printable([cv.contact?.phone,cv.contact?.email,cv.contact?.town].filter(Boolean).join(' · '));
  const optional=[['cvDateOfBirth','dateOfBirth'],['cvIdNumber','idNumber'],['cvStateOfOrigin','stateOfOrigin']].filter(([,k])=>cv.optional?.[k]).map(([l,k])=>printable(fill(copy.cvOptionalLine,{label:copy[l],value:cv.optional[k]})));
  const nameLines=wrap(name,'B',20,W),small=[contact,...optional].filter(Boolean).flatMap(l=>wrap(l,'R',10,W));
  const nameH=nameLines.length*lh(20);
  unit({h:nameH+6+small.length*lh(10),draw(items,top){
    nameLines.forEach((l,i)=>centred(items,top-20-i*lh(20),20,'B',l));
    rule(items,top-nameH+1,0.75,0.3);
    small.forEach((l,i)=>centred(items,top-nameH-6-10-i*lh(10),10,'R',l,GRAY));
  }});
  if(cv.profile)para(cv.profile,{before:10,after:10});
  if(cv.experience?.length){
    heading(copy.cvExperience);
    for(const e of cv.experience){
      const title=printable(e.title),dates=printable(e.months),place=printable(e.place),dw=dates?textWidth(dates,'R',10):0;
      const lines=wrap(title,'B',11,dates?W-dw-8:W);
      unit({h:lines.length*lh(11)+(place?lh(10):0),before:8,keep:true,draw(items,top){
        lines.forEach((l,i)=>text(items,margin,top-11-i*lh(11),11,'B',l));
        if(dates)text(items,RIGHT-dw,top-11,10,'R',dates);
        if(place)text(items,margin,top-lines.length*lh(11)-10,10,'R',place,GRAY);
      }});
      for(const b of e.bullets||[])bullet(b);
    }
  }
  if(cv.skills?.length){heading(copy.cvSkills);for(const k of cv.skills)bullet(k.label?fill(copy.cvSkillLine,k):k.name);}
  if(cv.learning?.length){heading(copy.learningHeading);for(const l of cv.learning)bullet(l);}
  if(cv.education){heading(copy.cvEducation);para(cv.education);}
  para(copy.cvReferences,{before:10});
  if(cv.sample)para(copy.cvSampleFooter,{size:9,gray:GRAY,before:12});
  if(cv.verify){
    const qr=qrModules(cv.verify.qrSvg),side=qr?QR_SIDE:0,x=margin+side+(qr?12:0),width=W-side-(qr?12:0);
    const scan=wrap(printable(copy.verifyScan),'B',11,width),code=wrap(printable(fill(copy.verifyCode,{code:cv.verify.code})),'R',11,width),url=wrap(printable(cv.verify.url),'R',9,width);
    const textH=(scan.length+code.length)*lh(11)+url.length*lh(9);
    unit({h:Math.max(side,textH),before:12,draw(items,top){
      if(qr){const s=side/qr.side;for(const r of qr.rects)items.push({kind:'rect',x:r2(margin+r.x*s),y:r2(top-(r.y+r.h)*s),w:r2(r.w*s),h:r2(r.h*s)});}
      let y=top;
      for(const l of scan){text(items,x,y-11,11,'B',l);y-=lh(11);}
      for(const l of code){text(items,x,y-11,11,'R',l);y-=lh(11);}
      for(const l of url){text(items,x,y-9,9,'R',l,GRAY);y-=lh(9);}
    }});
  }
  // Pagination. A unit with keep goes with what follows it up to the next unit without keep; a group taller than
  // a page is placed unit by unit.
  const pages=[],MAX=TOP-BOTTOM;let items=null,y=0,atTop=true;
  const newPage=()=>{items=[];pages.push({items});y=TOP;atTop=true;};
  newPage();
  for(let i=0;i<units.length;i++){
    const u=units[i];let need=u.h,k=i;
    while(units[k].keep&&k+1<units.length){k++;need+=units[k].before+units[k].h;}
    if(need>MAX)need=u.h;
    if(!atTop&&y-u.before-need<BOTTOM)newPage();
    const before=atTop?0:u.before;
    y-=before;u.draw(items,y);y-=u.h;atTop=false;
  }
  const total=pages.length;
  pages.forEach((p,i)=>{
    const label=printable(fill(copy.pdfPage,{n:i+1,total})),lw=textWidth(label,'R',9);
    // The header name is cut at the first wrapped line, so a long name ends before the page label.
    if(i>0){text(p.items,margin,pageHeight-margin+14,9,'R',wrap(name,'R',9,W-lw-8)[0],GRAY);text(p.items,RIGHT-lw,pageHeight-margin+14,9,'R',label,GRAY);}
    text(p.items,margin+(W-lw)/2,margin/2,9,'R',label,GRAY);
  });
  return {pages,total};
}

// A PDF literal string: parentheses and backslashes escaped, every byte outside printable ASCII as an octal escape.
const pdfString=s=>'('+[...String(s)].map(ch=>{const c=ch.charCodeAt(0);
  return ch==='('||ch===')'||ch==='\\'?'\\'+ch:c<0x20||c>0x7E?'\\'+(c&0xFF).toString(8).padStart(3,'0'):ch;}).join('')+')';
function contentOf(items){
  return items.map(i=>{
    if(i.kind==='text')return (i.gray||0)+' g BT /'+FONT_ID[i.font]+' '+i.size+' Tf '+i.x+' '+i.y+' Td '+pdfString(winAnsi(i.text))+' Tj ET';
    if(i.kind==='rule')return (i.gray||0)+' G '+i.width+' w '+i.x1+' '+i.y1+' m '+i.x2+' '+i.y2+' l S';
    if(i.kind==='rect')return '0 g '+i.x+' '+i.y+' '+i.w+' '+i.h+' re f';
    return '';
  }).filter(Boolean).join('\n');
}
/* cvToPdf: object 1 the catalog, 2 the page tree, 3 the info dictionary, 4 to 6 the fonts, then a content stream and
   a page object per page. The file is built as a Latin-1 string (every character one byte), so offsets are lengths. */
function cvToPdf(cv,copy){
  const {pages}=layoutCv(cv,copy);
  const objects=[],add=body=>objects.push(body);
  add('<< /Type /Catalog /Pages 2 0 R >>');
  add(null);
  add('<< /Title '+pdfString(winAnsi(cv.name)+' CV')+' /Producer (YoCV) >>');
  for(const f of ['R','B','I'])add('<< /Type /Font /Subtype /Type1 /BaseFont /'+FONT_NAME[f]+' /Encoding /WinAnsiEncoding >>');
  const kids=[];
  for(const p of pages){
    const content=contentOf(p.items);
    const c=add('<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream');
    kids.push(add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+PAGE_W+' '+PAGE_H+'] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents '+c+' 0 R >>'));
  }
  objects[1]='<< /Type /Pages /Kids ['+kids.map(k=>k+' 0 R').join(' ')+'] /Count '+kids.length+' >>';
  let out='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const offsets=[];
  objects.forEach((body,i)=>{offsets.push(out.length);out+=(i+1)+' 0 obj\n'+body+'\nendobj\n';});
  const xref=out.length,size=objects.length+1;
  out+='xref\n0 '+size+'\n0000000000 65535 f \n'+offsets.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('');
  out+='trailer\n<< /Size '+size+' /Root 1 0 R /Info 3 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  return Buffer.from(out,'latin1');
}

module.exports={cvToPdf,layoutCv,winAnsi,printable,textWidth,wrap,qrModules,PAGE_W,PAGE_H,MARGIN};
