'use strict';
// Local adapter (spec §5.5): wraps the template bullet in core.js so
// sample mode runs through the same pipeline, validators and metadata.
// It deliberately has no complete(): the YoCard draft pipeline treats a
// provider without complete() as sample mode and uses its own local draft.
const {ProviderError}=require('./errors.js');
const {RULES}=require('../../cv-rules.js');

// A menu name counts only as a whole phrase in the answer, any case.
const namedIn=(name,text)=>new RegExp('(?<![\\p{L}\\p{N}])'+String(name).trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\p{L}\\p{N}])','iu').test(String(text??''));

function createLocalProvider(core,{rules=RULES}={}){
  if(!core||typeof core.templateBullet!=='function')throw new ProviderError('provider_not_configured','The local provider needs core.templateBullet.',{retryable:false});
  return {
    name:'local',
    model:null,
    // Spec 7: the template bullets, and a skill only when the person named it in what or outcome.
    async cvBullets({entry,menuNames,nowIso}={}){
      // Spec 2026-12-01 section 5: every template bullet (one or two); an older core without templateBullets gives its one.
      // The entry arrives masked, so the second bullet is not checked here: draftEntry checks every bullet after restoring names.
      const e=entry||{},list=typeof core.templateBullets==='function'?core.templateBullets(e,rules,{nowIso,check:false}):[core.templateBullet(e,rules,{nowIso})].filter(Boolean);
      const bullets=list.map(r=>({text:r.text,usedNumbers:core.numbersIn(r.text).map(n=>n.raw),sourceFields:r.sourceFields,sourceQuote:String(e.what??'').trim()}));
      const skills=[];
      for(const name of Array.isArray(menuNames)?menuNames:[]){
        if(!String(name??'').trim())continue;
        const answer=[e.what,e.outcome].find(t=>namedIn(name,t));
        if(answer)skills.push({name,sourceQuote:String(answer).trim()});
      }
      return {bullets,skills};
    },
    // Try another version: the template variant at the line's position, or null (a custom instruction needs a model).
    async rewriteBullet({entry,instruction,nowIso,position=0}={}){
      if(typeof core.rewriteTemplate!=='function')return null;
      const e=entry||{},{bullet}=core.rewriteTemplate(e,rules,{kind:instruction?.kind,skill:instruction?.skill,position,nowIso});
      return bullet?{text:bullet.text,usedNumbers:core.numbersIn(bullet.text).map(n=>n.raw),sourceFields:bullet.sourceFields,sourceQuote:String(e.what??'').trim()}:null;
    }
  };
}

module.exports={createLocalProvider};
