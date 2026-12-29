#!/usr/bin/env node
'use strict';
// 只读格式检查，仅读取明确传入的本地目录或仓库内演练样本。
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const yaml=require('./vendor/js-yaml.min.js'), spec=require('./fields.json');
const training=path.join(__dirname,'..','training');
const norm=s=>String(s??'').normalize('NFC').trim().toLowerCase();
const fmt=s=>String(s??'').normalize('NFC').trim();
const stem=s=>s.replace(/\.(md|markdown)$/i,'');
const mapadd=(m,k,v)=>{if(!k)return;if(!m.has(k))m.set(k,new Set());m.get(k).add(v)};
const strip=s=>s.replace(/^﻿/,'').replace(/\r\n?/g,'\n');
const titles=s=>norm(s).normalize('NFKC').replace(/[\p{P}\p{Z}\s]+/gu,'');
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function cleanDOI(v){return norm(v).replace(/^(?:(?:https?:\/\/)?(?:dx\.)?doi\.org\/|doi\s*[:：]\s*)/i,'')}
function isbn(v){
 const s=fmt(v).replace(/[\s-]/g,'').toUpperCase();let t=s;
 if(/^\d{9}[0-9X]$/.test(s)){
  if([...s].reduce((a,n,i)=>a+(10-i)*(n==='X'?10:+n),0)%11!==0)return '';
  t='978'+s.slice(0,9);
 }else if(!/^97[89]\d{10}$/.test(s))return '';
 const digit=(10-[...t.slice(0,12)].reduce((a,n,i)=>a+Number(n)*(i%2?3:1),0)%10)%10;
 return s.length===10?t+digit:t[12]===String(digit)?t:'';
}
function readFile(f,max){const st=fs.lstatSync(f);if(!st.isFile()||st.isSymbolicLink()||st.size>max)throw Error('非普通文件或超过检查上限');return strip(new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(f)))}
function list(root){
 const stat=fs.lstatSync(root);if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('需指定普通目录');
 const rows=[],skipped={folders:0,links:0};
 function scan(rel){for(const item of fs.readdirSync(path.join(root,rel),{withFileTypes:true})){
  const file=path.posix.join(rel,item.name);if(item.isSymbolicLink()){skipped.links++;continue}
  if(item.name.startsWith('.')||item.name.startsWith('~')||['过程稿','模板','templates','node_modules'].includes(norm(item.name))){if(item.isDirectory())skipped.folders++;continue}
  if(item.isDirectory()){scan(file);continue}
  if(!item.isFile()||!(/\.(md|markdown)$/i.test(item.name))||/^(?:_模板\s*[-－]|.*模板\.(?:md|markdown)$)/i.test(item.name))continue;
  if(rows.length>=10000)throw Error('超过 10000 篇，请分库盘点');
  rows.push([file,path.join(root,file)]);
 }}scan('');rows.sort(([a],[b])=>a<b?-1:a>b?1:0);return {rows,skipped};
}
function header(lines){
 if(lines[0]?.trim()!=='---')return [{},0];let end=lines.findIndex((s,i)=>i>0&&/^(?:---|\.\.\.)\s*$/.test(s));
 if(end===-1)throw Error('分隔符');const raw=lines.slice(1,end).join('\n');if(raw.length>131072)throw Error('属性过长');
 let depth=0,steps=0;const obj=yaml.load(raw,{schema:yaml.JSON_SCHEMA,listener(e){if(e==='open'){if(++depth>64||++steps>20000)throw Error('属性过深')}else depth--}});
 if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('属性需为键值映射');
 for(const v of Object.values(obj))if(v&&typeof v==='object'&&(!Array.isArray(v)||v.some(x=>typeof x==='object')))throw Error('嵌套属性待复核');
 return [obj,end+1];
}
function audit(root,books,details=false){
 const {rows,skipped}=list(root);const counts={notes:rows.length,readable:0,withHeader:0,literature:0,links:0,resolved:0,footnotes:0,located:0,books:books?.length??null,uniqueCandidates:0};
 const issues=[],byName=new Map(),paths=new Map(),ids=new Map(),lookup=new Map(),own=new Map();
 function flag(code,file,line=0,field=''){issues.push({code,file,line,field})}
 for(const [file]of rows){mapadd(paths,norm(stem(file)),file);mapadd(byName,norm(stem(path.posix.basename(file))),file);if(/[:*?"<>|\\]|(?:^|\/)(?:con|aux|prn|nul|com[1-9]|lpt[1-9])(?:\.|\/|$)|[ .]\//i.test(file))flag('NAME_PORTABILITY',file)}
 if(!rows.length)flag('EMPTY_SCOPE','');for(const matches of paths.values())if(matches.size>1)for(const f of matches)flag('PATH_COLLISION',f);
 const index=byName.get('文献索引');if(index?.size>1)for(const f of index)flag('MULTIPLE_INDEX',f);
 if(books)books.forEach((b,i)=>{
  const file='CSL #'+(i+1);
  if(!b||typeof b!=='object'||Array.isArray(b)||typeof b.title!=='string'||!b.title.trim()){flag('CSL_TITLE',file);return}
  if(!b.type)flag('CSL_TYPE',file);
  if(!b.author?.length&&!b.editor?.length)flag('CSL_CREATOR',file);
  if(!b.issued?.['date-parts']?.[0]?.[0]&&!b.issued?.raw&&!b.issued?.literal)flag('CSL_YEAR',file);
  for(const key of [b.id,b['citation-key'],b.citationKey])if(fmt(key))mapadd(ids,'key:'+fmt(key),i);
  if(b.DOI){const d=cleanDOI(b.DOI);if(!/^10\.\d{4,9}\/\S+$/.test(d))flag('CSL_DOI_FORMAT',file);else mapadd(ids,'doi:'+d,i)}
  if(b.ISBN){const k=isbn(b.ISBN);if(!k)flag('CSL_ISBN_REVIEW',file);else mapadd(ids,'isbn:'+k,i)}
  mapadd(lookup,titles(b.title),i);
 });
 for(const [k,set]of ids)if(set.size>1)for(const i of set)flag('CSL_SHARED_ID','CSL #'+(i+1),0,k.split(':')[0]);
 const fieldSet=new Set(spec.requiredKeys),plain=s=>s==null||typeof s==='string';
 for(const [file,full] of rows){
  let lines;try{lines=readFile(full,2097152).split('\n');counts.readable++}catch{flag('READ_OR_SIZE',file);continue}
  let attrs={},first=0;try{[attrs,first]=header(lines)}catch{flag('HEADER_REVIEW',file,1);continue}
  if(first)counts.withHeader++;
  const lit=(file.split('/').includes('文献')&&!/索引|规范|导航|引用格式/.test(path.posix.basename(file)))||(Array.isArray(attrs.tags)?attrs.tags.includes('文献笔记'):attrs.tags==='文献笔记')||has(spec.types,attrs.type);
  if(lit){counts.literature++;
   const keys=Object.keys(attrs).filter(k=>fieldSet.has(k));
   if(keys.length===fieldSet.size&&keys.some((k,i)=>k!==spec.requiredKeys[i]))flag('FIELD_ORDER',file,1);
   if(['article','article-journal','chapter'].includes(attrs.type))flag('LEGACY_TYPE',file,1,'type');
   if(Array.isArray(attrs.tags)&&(attrs.tags[0]!=='文献笔记'||new Set(attrs.tags.map(norm)).size!==attrs.tags.length))flag('TAG_ORDER_OR_REPEAT',file,1,'tags');
   for(const key of fieldSet){if(!has(attrs,key)){flag('FIELD_ABSENT',file,1,key);continue}
    const val=attrs[key];if(spec.core.includes(key)&&!fmt(val))flag('CORE_EMPTY',file,1,key);
    if(spec.years.includes(key)){if(val!=null&&(!Number.isSafeInteger(val)||val===0))flag('YEAR_TYPE',file,1,key)}
    else if(key==='read_date'){if(val!=null&&(!/^\d{4}-\d\d-\d\d$/.test(val)||!Number.isFinite(Date.parse(val))||new Date(val).toISOString().slice(0,10)!==val))flag('DATE_FORMAT',file,1,key)}
    else if(key==='tags'){if(!Array.isArray(val)||!val.includes('文献笔记')||!val.some(v=>typeof v==='string'&&v!=='文献笔记'&&v.trim())||val.some(v=>typeof v!=='string'||v.startsWith('#')))flag('TAGS_REVIEW',file,1,key)}
    else if(!plain(val))flag('TEXT_TYPE',file,1,key);
   }
   for(const key of ['verification','zotero_status'])if(!spec[key].includes(attrs[key]))flag('STATE_REVIEW',file,1,key);
   if(/^(?:[a-z]:[\\/]|[\\/]|~|file:|https?:)|(?:^|[\\/])\.\.(?:[\\/]|$)/i.test(fmt(attrs.source_file)))flag('SOURCE_PATH',file,1,'source_file');
   const signals=[];const no=cleanDOI(attrs.doi||(/^https?:\/\/(?:dx\.)?doi\.org\//i.test(fmt(attrs.source_file))?attrs.source_file:'')),code=isbn(attrs.isbn),ck=fmt(attrs.zotero_citekey);
   if(no){if(!/^10\.\d{4,9}\/\S+$/.test(no))flag('DOI_FORMAT',file,1);else signals.push('doi:'+no)}
   if(attrs.isbn&&!code)flag('ISBN_REVIEW',file,1);if(code&&!['chapter','bookSection'].includes(attrs.type))signals.push('isbn:'+code);
   if(ck){if(ck.startsWith('@'))flag('KEY_PREFIX',file,1);signals.push('key:'+ck.replace(/^@/,''))}
   for(const sig of signals)mapadd(own,sig,file);
   if(books){const matches=new Set();for(const sig of signals){const a=ids.get(sig);if(!a)flag('ID_NOT_IN_EXPORT',file,1,sig.split(':')[0]);else for(const i of a)matches.add(i)}
    if(matches.size>1)flag('MAIN_CONFLICT',file,1);
    else if(matches.size===1){counts.uniqueCandidates++;const b=books[[...matches][0]];
     if(titles(attrs.title)!==titles(b.title))flag('TITLE_DIFF',file,1);
     const y=b.issued?.['date-parts']?.[0]?.[0];if(y&&attrs.year&&String(y)!==String(attrs.year))flag('EDITION_YEAR_DIFF',file,1);
     if(has(spec.types,attrs.type)&&spec.types[attrs.type]!==b.type)flag('TYPE_DIFF',file,1)
    }else if(lookup.has(titles(attrs.title)))flag('TITLE_ONLY',file,1);else flag('NO_CANDIDATE',file,1);
   }
  }
  const sections=[];
  const defs=new Map(),refs=[];let chapter=0,fence='',inSection=false,linked=false,quote=null;
  for(let n=first;n<lines.length;n++){
   const raw=lines[n];const block=raw.match(/^\s{0,3}(`{3,}|~{3,})/);if(fence){if(raw.trim().startsWith(fence)&&!raw.trim().slice(fence.length).trim())fence='';continue}if(block){fence=block[1];continue}
   const l=raw.replace(/`+[^`]*`+/g,' ');if(/^#\s/.test(l))chapter=n+1;
   if(lit&&/^##\s/.test(l))sections.push(l.slice(2).trim());
   if(/^#{1,6}\s/.test(l))inSection=/关联笔记|相关笔记/.test(l);
   if(/^\s*\|/.test(l)){
    const cells=l.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(x=>x.trim());
    const col=cells.findIndex(x=>/^(原文[（(]摘录[）)]|直接引文|原文)$/.test(x));
    if(col>=0&&lit&&/摘要|仅元数据/.test(fmt(attrs.read_mode)))flag('QUOTE_SCOPE',file,n+1);
    if(col>=0)quote=[col,cells.findIndex(x=>/^(页码|定位|位置|出处)$/.test(x))];
    else if(quote&&cells[quote[0]]&&!cells.every(x=>/^:?-+:?$/.test(x))&&(!cells[quote[1]]||/^(摘要|待核实|待补|未知|[-—]+)$/.test(cells[quote[1]])))flag('QUOTE_LOCATOR',file,n+1);
   }else quote=null;
   for(const m of l.matchAll(/(?<!\\)\[\[([^\]\n]+)\]\]/g)){
    const part=stem(m[1].split('|')[0].replace(/\\$/,'').split('#')[0].trim());if(!part||/\.(?:pdf|png|jpe?g|docx?|zip|webp|svg)$/i.test(part))continue;
    counts.links++;const sets=part.includes('/')?paths:byName;const set=sets.get(norm(part));
    if(!set)flag('TARGET_UNSEEN',file,n+1);else if(set.size>1)flag('AMBIGUOUS',file,n+1);else{counts.resolved++;const tgt=[...set][0];if(!part.includes('/')&&(path.posix.dirname(tgt)!==path.posix.dirname(file)||tgt.startsWith('索引/')))flag('SHORT_CROSS_LINK',file,n+1);if(inSection&&tgt!==file)linked=true}
   }
   const d=l.match(/^ {0,3}\[\^([^\]\s]+)\]:/);if(d){if(!defs.has(d[1]))defs.set(d[1],[]);defs.get(d[1]).push({chapter,line:n+1,used:false})}
   for(const m of l.matchAll(/\[\^([^\]\s]+)\](?!:)/g))refs.push({key:m[1],chapter,line:n+1});
  }
  if(lit){
   const required=['零、一句话概括','四、主要论断','九、关联笔记','十、后续行动'];
   const selected=sections.filter(t=>required.includes(t));
   if(selected.join('|')!==required.join('|'))flag('SECTION_LAYOUT',file);
  }
  if(lit&&!linked)flag('ASSOCIATION_SECTION',file);if(fence)flag('FENCE_REVIEW',file);
  for(const arr of defs.values()){const seen=new Set();for(const d of arr){if(seen.has(d.chapter))flag('DUPLICATE_FOOTNOTE',file,d.line);seen.add(d.chapter)}}
  for(const f of refs){counts.footnotes++;let opt=defs.get(f.key)||[];if(opt.length>1)opt=opt.filter(x=>x.chapter===f.chapter);if(opt.length===1){counts.located++;opt[0].used=true}else flag('FOOTNOTE_REVIEW',file,f.line)}
  for(const a of defs.values())for(const d of a)if(!d.used)flag('UNUSED_DEFINITION',file,d.line);
 }
 for(const [id,set]of own)if(set.size>1)for(const f of set)flag('SHARED_MAIN_ID',f,1,id.split(':')[0]);
 const byCode={};for(const issue of issues)byCode[issue.code]=(byCode[issue.code]||0)+1;
 return {version:spec.version,mode:'read-only',counts,skipped,reviewCount:issues.length,byCode,...(details?{issues}:{})};
}
function main(){
 const args=process.argv.slice(2);if(!args.length||args.includes('--help')){console.log('node tools/check.cjs --self-test   或   node tools/check.cjs --vault <目录> [--csl <书目.json>] [--details]');return}
 const self=args.length===1&&args[0]==='--self-test';let root,cs,details=false;
 if(self){root=path.join(training,'vault');cs=path.join(training,'books.json')}
 else for(let i=0;i<args.length;i++){const a=args[i];if(a==='--details')details=true;else if(['--vault','--csl'].includes(a)&&args[i+1]&&!args[i+1].startsWith('--')){if(a==='--vault')root=args[++i];else cs=args[++i]}else throw Error('参数错误')}
 if(!root||path.resolve(root)===path.parse(path.resolve(root)).root)throw Error('无有效目录');
 const books=cs?JSON.parse(readFile(cs,24*1048576)):null;if(cs&&(!Array.isArray(books)||!books.length||!books.every(x=>x&&typeof x==='object'&&!Array.isArray(x)&&!has(x,'itemType'))))throw Error('格式错误');
 const data=audit(root,books,details);
 if(self){assert.deepEqual(data.counts,{notes:6,readable:6,withHeader:4,literature:2,links:8,resolved:8,footnotes:2,located:2,books:2,uniqueCandidates:2});assert.equal(data.reviewCount,0);assert.equal(data.skipped.folders,1);data.selfTest='PASS'}
 console.log(JSON.stringify(data,null,2));if(data.reviewCount)process.exitCode=1;
}
if(require.main===module)try{main()}catch(err){console.error('未完成：请核对参数、普通目录、UTF-8、CSL 数组、读取权限及演练基线。不输出私人路径或正文。');process.exitCode=2}
module.exports={audit,cleanDOI,isbn};
