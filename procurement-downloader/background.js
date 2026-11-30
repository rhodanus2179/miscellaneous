importScripts("page.js");
const SEARCH = "https://www.p-portal.go.jp/pps-web-biz/UAA01/OAA0101";
const ORDER = ["search","results","detail","method","input","confirm","download","awaiting","downloading"];
const LABEL = {search:"検索画面を開いています",results:"案件を検索中",detail:"公示本文を取得中",method:"連絡先入力方法を選択中",input:"連絡先を入力中",confirm:"連絡先を照合中",download:"添付資料を確認中",awaiting:"Chromeのダウンロード開始待ち",downloading:"ダウンロード中",done:"保存完了",error:"停止",cancelled:"中止"};
const fields = ["companyName","name","telephoneNum","mailAddress"];
const strip = s => String(s ?? "").trim().replace(/\s*(?:\[[^\[\]]*(?:方式|競争入札|企画競争|随意契約)[^\[\]]*\]|［[^［］]*(?:方式|競争入札|企画競争|随意契約)[^［］]*］|〔[^〔〕]*(?:方式|競争入札|企画競争|随意契約)[^〔〕]*〕|【[^【】]*(?:方式|競争入札|企画競争|随意契約)[^【】]*】|[（(][^()（）]*(?:方式|競争入札|企画競争|随意契約)[^()（）]*[）)])\s*$/u,"").trim();
const active = j => j && ORDER.includes(j.stage);
let queue = Promise.resolve();
function serial(fn) {
  const result = queue.then(fn);
  queue = result.catch(()=>{});
  return result;
}
const get = async()=> (await chrome.storage.session.get("job")).job;
async function save(j) {
  await chrome.storage.session.set({job:j});
  await chrome.action.setBadgeText({text:active(j)?"…":j.stage==="done"?"OK":j.stage==="error"?"!":""});
  await chrome.action.setBadgeBackgroundColor({color:j.stage==="error"?"#b91c1c":"#23664c"});
}
async function finish(j,stage,message) {
  const result = {...j,stage,message,endedAt:Date.now()};
  delete result.profile;
  await save(result);
  await chrome.alarms.clear("pd-timeout");
}
async function next(j,stage,extra={}) {
  const n={...j,...extra,stage,stageAt:Date.now(),message:LABEL[stage]};
  await save(n);
  return n;
}
function permitted(url) {
  try {
    const u=new URL(url);
    return (u.origin==="https://www.p-portal.go.jp" && u.pathname.startsWith("/pps-web-biz/UAA01/")) || (u.origin==="https://www.geps.go.jp" && u.pathname.startsWith("/biz-contract/UKB06/"));
  } catch {return false;}
}
async function run(tabId) {
  let j=await get();
  if(!active(j) || ["awaiting","downloading"].includes(j.stage) || !j.tabs.includes(tabId)) return;
  const tab=await chrome.tabs.get(tabId).catch(()=>null);
  if(!tab || tab.status!=="complete" || !permitted(tab.url)) return;
  const args={query:j.query,title:j.title,number:j.number};
  if(["input","confirm"].includes(j.stage)) args.profile=j.profile;
  const invoke=async(act)=>(await chrome.scripting.executeScript({target:{tabId},world:"MAIN",func:pageStep,args:[j.stage,args,act]}))[0]?.result;
  let plan;
  try {plan=await invoke(false);} catch {return;}
  if(!plan || plan.wait) return;
  if(plan.error) {await finish(j,"error",plan.error);return;}
  if(!plan.ready) return;
  const old=j;
  const extra={currentTab:tabId};
  if(plan.number) {extra.number=plan.number;args.expectedNumber=plan.number;}
  const stage=ORDER[ORDER.indexOf(j.stage)+1];
  await next(j,stage,extra);
  // Stage is persisted before navigation, so reloading cannot repeat a submission.
  try {
    if(old.stage==="detail") {
      await chrome.tabs.update(tabId,{url:plan.url});
    } else {
      const result=await invoke(true);
      if(result?.error) await finish(await get(),"error",result.error);
      else if(result?.wait) await finish(await get(),"error","操作前に画面が変化しました。");
    }
  } catch {
    // Navigation can destroy the JS execution context. The next page or timeout
    // determines success; never retry a submit automatically.
  }
}
async function adopt(source,child) {
  const j=await get();
  if(!active(j) || j.stage!=="detail" || !j.tabs.includes(source) || j.tabs.includes(child)) return;
  await save({...j,tabs:[...j.tabs,child]});
  await run(child);
}
async function start(msg,sender) {
  if(!sender.tab?.id || !/^https:\/\/www\.env\.go\.jp\/kanbo\/chotatsu\/chotatsu_\d+\.html$/.test(sender.url||"")) return {ok:false,message:"環境省の公告ページから開始してください。"};
  if(active(await get())) return {ok:false,message:"別の案件を処理中です。"};
  const {profile}=await chrome.storage.local.get("profile");
  if(!profile || fields.some(k=>typeof profile[k]!=="string" || !profile[k].trim())) {
    await chrome.runtime.openOptionsPage();
    return {ok:false,message:"先に連絡先を設定してください。"};
  }
  const title=String(msg.title||"").trim(), query=strip(title);
  if(!query || query.length>254) return {ok:false,message:"件名を取得できません。"};
  const tab=await chrome.tabs.create({url:"about:blank",active:true,openerTabId:sender.tab.id});
  const snapshot=Object.fromEntries(fields.map(k=>[k,profile[k].trim()]));
  snapshot.notify=profile.notify===true;
  const j={stage:"search",title,query,profile:snapshot,tabs:[tab.id],currentTab:tab.id,stageAt:Date.now(),message:LABEL.search};
  await save(j);
  await chrome.alarms.create("pd-timeout",{periodInMinutes:0.5});
  try {await chrome.tabs.update(tab.id,{url:SEARCH});}
  catch {await finish(j,"error","検索画面を開けませんでした。");return {ok:false,message:"検索画面を開けませんでした。"};}
  return {ok:true,message:"処理を開始しました。"};
}
chrome.runtime.onMessage.addListener((msg,sender,send)=>{
  serial(async()=>{
    if(msg.type==="START") return start(msg,sender);
    if(msg.type==="OPTIONS") {await chrome.runtime.openOptionsPage();return {ok:true};}
    if(sender.tab) return {ok:false};
    const j=await get();
    if(msg.type==="STATUS") return {stage:j?.stage||"idle",title:j?.title||"",message:j?.message||"待機中",label:LABEL[j?.stage]||"待機中"};
    if(msg.type==="STOP") {
      if(active(j)) await finish(j,"cancelled","中止しました。既に送信した情報や開始済みの保存は取り消されません。");
      return {ok:true};
    }
    return {ok:false};
  }).then(send,()=>send({ok:false,message:"拡張機能の処理に失敗しました。"}));
  return true;
});
chrome.tabs.onUpdated.addListener((id,change)=>{if(change.status==="complete") serial(()=>run(id));});
chrome.tabs.onCreated.addListener(tab=>{if(tab.openerTabId) serial(()=>adopt(tab.openerTabId,tab.id));});
chrome.webNavigation.onCreatedNavigationTarget.addListener(d=>{serial(()=>adopt(d.sourceTabId,d.tabId));},{url:[{hostEquals:"www.p-portal.go.jp",pathPrefix:"/pps-web-biz/UAA01/"}]});
chrome.tabs.onRemoved.addListener(id=>{serial(async()=>{
  const j=await get();
  if(!active(j)||!j.tabs.includes(id)||["awaiting","downloading"].includes(j.stage)) return;
  const remaining=j.tabs.filter(t=>t!==id);
  if(!remaining.length||j.currentTab===id&&j.stage!=="detail") await finish(j,"error","作業用タブが閉じられました。");
  else await save({...j,tabs:remaining});
});});
function downloadMatch(item) {
  return [item.url,item.finalUrl].some(url=>{
    try {const u=new URL(url);return u.origin==="https://www.geps.go.jp"&&u.pathname==="/biz-contract/UKB06/OKB06_M04_B01";} catch{return false;}
  });
}
async function downloadState(j,item) {
  if(item.state==="complete") await finish(j,"done","Chromeでファイルの保存が完了しました。");
  else if(item.state==="interrupted") await finish(j,"error","Chromeのダウンロードが中断されました。");
}
chrome.downloads.onCreated.addListener(item=>{serial(async()=>{
  let j=await get();
  if(j?.stage!=="awaiting"||!downloadMatch(item)||Date.parse(item.startTime)<j.stageAt-2000) return;
  j=await next(j,"downloading",{downloadId:item.id});
  const [latest]=await chrome.downloads.search({id:item.id});
  if(latest) await downloadState(j,latest);
});});
chrome.downloads.onChanged.addListener(delta=>{serial(async()=>{
  const j=await get();
  if(j?.stage==="downloading"&&j.downloadId===delta.id&&delta.state) await downloadState(j,{state:delta.state.current});
});});
chrome.alarms.onAlarm.addListener(a=>{if(a.name==="pd-timeout") serial(async()=>{
  const j=await get();
  if(!active(j)) {await chrome.alarms.clear("pd-timeout");return;}
  if(j.stage==="downloading") {
    const [item]=await chrome.downloads.search({id:j.downloadId});
    if(item) await downloadState(j,item);
  } else if(Date.now()-j.stageAt>120000) {
    await finish(j,"error",LABEL[j.stage]+"：画面遷移または保存開始を確認できませんでした。作業用タブ・Chromeのダウンロード履歴を確認してください。自動再送は行いません。");
  }
});});
chrome.runtime.onInstalled.addListener(()=>{chrome.storage.local.setAccessLevel({accessLevel:"TRUSTED_CONTEXTS"}).catch(()=>{});});
