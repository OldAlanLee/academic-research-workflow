'use strict';
const fs=require('node:fs'),os=require('node:os'),p=require('node:path'),assert=require('node:assert/strict');
const {audit,isbn,cleanDOI}=require('./check.cjs');
const training=p.resolve(__dirname,'../training');
const root=fs.mkdtempSync(p.join(os.tmpdir(),'arw-fixture-'));
let passed=0;
function test(label,fn){fn();passed++;console.log('通过：'+label)}
try{
 const src=p.join(training,'vault');fs.cpSync(src,root,{recursive:true});
 const books=JSON.parse(fs.readFileSync(p.join(training,'books.json'),'utf8'));
 const file=p.join(root,'文献','甲2024 - 港口条例.md');const raw=fs.readFileSync(file,'utf8');
 const run=(s=raw,b=books)=>{fs.writeFileSync(file,s);const result=audit(root,b);assert.equal(fs.readFileSync(file,'utf8'),s);return result};
 test('基线可重复且不改样本',()=>{assert.deepEqual(run(),run());assert.equal(run().reviewCount,0)});
 test('同名专题短链不能自动选择',()=>assert.equal(run(raw.replace('专题/港口史/20-研究综述','20-研究综述')).byCode.AMBIGUOUS,1));
 test('未导入目标单列',()=>assert.equal(run(raw+'\n[[缺失笔记]]').byCode.TARGET_UNSEEN,1));
 test('强标识与版次冲突',()=>{const z=structuredClone(books);z[1].DOI='10.1000/TEST(24)';assert.equal(run(raw.replace('doi: ""','doi: "10.1000/TEST(24)"'),z).byCode.MAIN_CONFLICT,1);z[0].issued['date-parts']=[[1900]];assert.equal(run(raw,z).byCode.EDITION_YEAR_DIFF,1)});
 test('同键不同项',()=>{const z=structuredClone(books);z[1].id=z[0].id;assert.equal(run(raw,z).byCode.CSL_SHARED_ID,2)});
 test('同章重号、跨章重号与代码排除',()=>{assert.equal(run(raw+'\n# 甲\n正文[^1]\n[^1]: 甲\n[^1]: 乙').byCode.DUPLICATE_FOOTNOTE,1);assert.equal(run(raw+'\n# 甲\n正文[^1]\n[^1]: 甲\n# 乙\n正文[^1]\n[^1]: 乙\n```\n[[不存在]]\n```').reviewCount,0)});
 test('日期、路径、摘录和标签',()=>{assert.equal(run(raw+'\n| # | 原文（摘录） | 页码 | 我的理解 |\n|---|---|---|---|\n|1|模拟原文||模拟理解|').byCode.QUOTE_LOCATOR,1);const r=run(raw.replace('2026-12-20','2026-02-30').replace('source_file: ""','source_file: "../blocked"').replace('  - 港口史','  - "#港口史"'));assert.equal(r.byCode.DATE_FORMAT,1);assert.equal(r.byCode.SOURCE_PATH,1);assert.equal(r.byCode.TAGS_REVIEW,1)});
 test('重复属性和缺键',()=>{assert.equal(run(raw.replace('year: 2024','year: 2024\nyear: 2024')).byCode.HEADER_REVIEW,1);assert.equal(run(raw.replace('year: 2024\n','')).byCode.FIELD_ABSENT,1)});
 test('ISBN-10/13、DOI 括号',()=>{assert.equal(isbn('0-306-40615-2'),'9780306406157');assert.equal(isbn('9780306406158'),'');assert.equal(cleanDOI('https://doi.org/10.1000/TEST(94)'),'10.1000/test(94)')});
 test('摘要模式不泄露笔记标题和目录',()=>{const s=JSON.stringify(run(raw+'\n[[不存在]]'));assert.ok(!s.includes('港口条例')&&!s.includes(root)&&!s.includes('不存在'))});
 test('旧顺序、旧类型、标签和标题',()=>{const z=run(raw.replace(/(title: .*\n)(author: .*\n)/,'$2$1').replace('type: "book"','type: "article"').replace('  - 港口史','  - 港口史\n  - 港口史').replace('九、关联笔记','相关笔记'));for(const k of ['FIELD_ORDER','LEGACY_TYPE','TAG_ORDER_OR_REPEAT','SECTION_LAYOUT'])assert.equal(z.byCode[k],1)});
 test('摘要直接引文与旧模板排除',()=>{fs.writeFileSync(p.join(root,'文献','_模板 - 文献精读笔记.md'),'演练');assert.equal(run().counts.notes,6);assert.equal(run(raw+'\n| # | 原文（摘录） | 页码 | 我的理解 |').byCode.QUOTE_SCOPE,1)});
 console.log(`共 ${passed} 组通过。`);
}finally{fs.rmSync(root,{recursive:true,force:true})}
