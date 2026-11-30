const {test}=require("node:test");
const assert=require("node:assert/strict");
const {pageStep}=require("../page.js");
const fs=require("node:fs");
const vm=require("node:vm");
const query="令和８年度テスト委託業務";
const title=query+"〔総合評価落札方式〕";
function row({number="0000000000000000001",name=title,organ="環境省",cancel=false,cancelText="",notice=true}={}){
  const link={textContent:"公示本文",click(){this.clicked=true;}};
  const cancelLink={textContent:cancelText||"取消公告"};
  return {link,querySelector(s){
    if(s.includes("/articleNm"))return {textContent:name};
    if(s.includes("/procurementOrgan"))return {textContent:organ};
    if(s.includes("/procurementItemNo"))return {textContent:number};
    if(s.includes(".torikesi"))return cancel?cancelLink:null;
    return null;
  },querySelectorAll(s){
    if(s.includes("a.koukoku"))return notice?[link]:[];
    return [...(notice?[link]:[]),...(cancel||cancelText?[cancelLink]:[])];
  }};
}
function run(rows,act=false,args={}){
  global.document={title:"調達情報の検索",getElementById:()=>null,querySelector:s=>s==="h3.search-result"?{}:null,querySelectorAll:()=>rows};
  global.location={origin:"https://www.p-portal.go.jp",pathname:"/pps-web-biz/UAA01/OAA0100"};
  return pageStep("results",{query,title,...args},act);
}
const cases=[
["通常案件",()=>{const a=row({name:query+"[総合評価落札方式]"});assert.equal(run([a],true).number,"0000000000000000001");assert.equal(a.link.clicked,true);}],
["取消・再公告",()=>{const a=row({cancel:true}),b=row({number:"0000000000000000002"});assert.equal(run([a,b],true).number,"0000000000000000002");assert.equal(a.link.clicked,undefined);assert.equal(b.link.clicked,true);}],
["取消・再公告（逆順）",()=>assert.equal(run([row({number:"0000000000000000002"}),row({cancel:true})]).number,"0000000000000000002")],
["取消クラスがないが取消公告の表示あり",()=>assert.equal(run([row({cancelText:"取消公告"}),row({number:"0000000000000000002"})]).number,"0000000000000000002")],
["取消のみ",()=>{const a=row({cancel:true});assert.match(run([a],true).error,/取消済み/);assert.equal(a.link.clicked,undefined);}],
["取消と複数の有効案件",()=>assert.match(run([row({cancel:true}),row(),row({number:"0000000000000000002"})]).error,/複数/)],
["完全件名一致でも取消済みなら除外",()=>assert.equal(run([row({cancel:true}),row({name:query+"［総合評価落札方式］",number:"0000000000000000002"})]).number,"0000000000000000002")],
["他省庁は除外",()=>assert.match(run([row({cancel:true}),row({organ:"他省庁"})]).error,/取消済み/)],
["公示本文なし",()=>assert.match(run([row({notice:false})]).error,/公示本文/)],
["該当なし",()=>assert.match(run([]).error,/見つかりません/)],
["操作前に対象番号変更",()=>{const a=row();assert.match(run([a],true,{expectedNumber:"0000000000000000002"}).error,/変化/);assert.equal(a.link.clicked,undefined);}],
["検索用件名の括弧処理",()=>{const js=fs.readFileSync(require.resolve("../background.js"),"utf8");const line=js.split("\n").find(l=>l.startsWith("const strip ="));const strip=vm.runInNewContext(line+"\nstrip");assert.equal(strip(title),query);assert.equal(strip(query+"[総合評価落札方式]"),query);assert.equal(strip(query+"（総合評価落札方式）"),query);}]
];
for(const [name,fn] of cases)test(name,fn);
