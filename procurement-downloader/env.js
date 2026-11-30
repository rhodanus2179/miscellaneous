(() => {
  if (!/^\/kanbo\/chotatsu\/chotatsu_\d+\.html$/.test(location.pathname)) return;
  const heading = document.querySelector("h1.c-title__text");
  if (!heading || !heading.textContent.trim() || document.getElementById("pd-panel")) return;
  const panel = document.createElement("div");
  panel.id = "pd-panel";
  panel.style.cssText = "margin:16px 0;padding:12px;background:#f3f8f5;border:1px solid #a2b8aa;border-radius:6px;color:#183c2a;font:14px/1.5 sans-serif";
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "調達資料を一括ダウンロード";
  button.style.cssText = "background:#23664c;color:white;padding:9px 16px;border:0;border-radius:5px;cursor:pointer;font:inherit;font-weight:bold";
  const settings = document.createElement("button");
  settings.type = "button";
  settings.textContent = "連絡先設定";
  settings.style.cssText = "margin-left:12px;padding:7px 12px;font:inherit;cursor:pointer";
  const status = document.createElement("p");
  status.setAttribute("role","status");
  status.style.margin = "8px 0 0";
  status.textContent = "登録した連絡先をGEPSへ送信し、資料を取得します。";
  panel.append(button,settings,status);
  heading.insertAdjacentElement("afterend",panel);
  settings.addEventListener("click", e => { if(e.isTrusted) chrome.runtime.sendMessage({type:"OPTIONS"}).catch(()=>{}); });
  button.addEventListener("click", async e => {
    if (!e.isTrusted) return;
    button.disabled = true;
    try {
      const r = await chrome.runtime.sendMessage({type:"START", title:heading.textContent.trim()});
      status.textContent = r.message;
      if(r.ok) status.textContent += " 進捗・停止は拡張機能アイコンから確認できます。";
    } catch { status.textContent = "拡張機能との通信に失敗しました。ページを再読み込みしてください。"; }
    finally {button.disabled = false;}
  });
})();
