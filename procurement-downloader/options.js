const form=document.getElementById("settings");
const status=document.getElementById("status");
const keys=["companyName","name","telephoneNum","mailAddress"];
(async()=>{
  const {profile}=await chrome.storage.local.get("profile");
  if(profile){for(const k of keys) form.elements[k].value=profile[k]||"";form.elements.notify.checked=profile.notify===true;}
})();
form.addEventListener("submit",async e=>{
  e.preventDefault();
  const profile=Object.fromEntries(keys.map(k=>[k,form.elements[k].value.trim()]));
  if(keys.some(k=>!profile[k])){status.textContent="すべての項目を入力してください。";return;}
  profile.notify=form.elements.notify.checked;
  await chrome.storage.local.set({profile});
  status.textContent="保存しました。";
});
document.getElementById("clear").addEventListener("click",async()=>{
  await chrome.storage.local.remove("profile");
  form.reset();
  status.textContent="削除しました。既に実行中の案件には反映されません。";
});
