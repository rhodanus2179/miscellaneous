const $=id=>document.getElementById(id);
async function refresh(){
  try {
    const r=await chrome.runtime.sendMessage({type:"STATUS"});
    $("stage").textContent=r.label||"待機中";
    $("title").textContent=r.title||"";
    $("message").textContent=r.message||"";
    $("stop").disabled=!["search","results","detail","method","input","confirm","download","awaiting","downloading"].includes(r.stage);
  } catch {$("message").textContent="状態を取得できません。";}
}
$("options").addEventListener("click",()=>chrome.runtime.openOptionsPage());
$("stop").addEventListener("click",async()=>{await chrome.runtime.sendMessage({type:"STOP"});await refresh();});
chrome.storage.onChanged.addListener((changes,area)=>{if(area==="session"&&changes.job)refresh();});
refresh();
