// This function is serialized into the page by chrome.scripting.executeScript.
// All selectors are derived from the supplied HTML; no session tokens are copied.
function pageStep(stage, args, act) {
  const norm = s => String(s ?? "").normalize("NFKC").replace(/\s+/gu,"").trim();
  const strip = s => String(s ?? "").trim().replace(/\s*(?:\[[^\[\]]*(?:方式|競争入札|企画競争|随意契約)[^\[\]]*\]|［[^［］]*(?:方式|競争入札|企画競争|随意契約)[^［］]*］|〔[^〔〕]*(?:方式|競争入札|企画競争|随意契約)[^〔〕]*〕|【[^【】]*(?:方式|競争入札|企画競争|随意契約)[^【】]*】|[（(][^()（）]*(?:方式|競争入札|企画競争|随意契約)[^()（）]*[）)])\s*$/u,"").trim();
  const same = s => norm(strip(s)) === norm(args.query);
  const txt = el => el?.textContent?.trim() ?? "";
  const q = s => document.querySelector(s);
  const id = s => document.getElementById(s);
  const err = message => ({error:message});
  const wait = () => ({wait:true});
  const ready = extra => ({ready:true,...extra});
  const btn = (el, label) => el && !el.disabled && el.getClientRects().length && norm(el.value || txt(el)) === norm(label);
  const fill = (el,v) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set;
    setter.call(el,v);
    el.dispatchEvent(new Event("input",{bubbles:true}));
    el.dispatchEvent(new Event("change",{bubbles:true}));
  };
  const title = document.title.split(" - ")[0].trim();
  const heading = txt(id("h1")) || title;
  const portal = location.origin === "https://www.p-portal.go.jp" && location.pathname.startsWith("/pps-web-biz/UAA01/");
  const geps = location.origin === "https://www.geps.go.jp" && location.pathname.startsWith("/biz-contract/UKB06/");
  if (!portal && !geps) return err("対応範囲外の画面です。");
  if (stage === "search") {
    if (!portal || title !== "調達情報の検索") return wait();
    const input = id("case-name"), search = id("OAA0102");
    if (q("h3.search-result") || !input || !btn(search,"検索")) return err("新規検索画面を確認できません。");
    if (args.query.length > input.maxLength && input.maxLength > 0) return err("件名が入力上限を超えています。");
    if (act) { fill(input,args.query); search.click(); }
    return ready();
  }
  if (stage === "results") {
    if (!portal || title !== "調達情報の検索" || !q("h3.search-result")) return wait();
    const rows = [...document.querySelectorAll("table.main-summit-info > tbody > tr")];
    const matches = rows.filter(row => same(txt(row.querySelector('td[id$="/articleNm"]'))) && norm(txt(row.querySelector('td[id$="/procurementOrgan"]'))) === "環境省");
    // A cancelled row may retain its original public notice link.
    const cancelled = row => !!row.querySelector('td[id$="/procurementImplementNoticeBean"] .torikesi') ||
      [...row.querySelectorAll('td[id$="/procurementImplementNoticeBean"] a, td[id$="/procurementImplementNoticeBean"] button')]
        .some(el => /^(?:取消|取り消し|取消し)(?:公告|公示)$/.test(norm(txt(el) || el.value)));
    const live = matches.filter(row => !cancelled(row));
    if (matches.length && !live.length) return err("一致する案件はすべて取消済みです。再公告が見つかりません。");
    const exact = live.filter(row => norm(txt(row.querySelector('td[id$="/articleNm"]'))) === norm(args.title));
    const candidates = exact.length ? exact : live;
    if (candidates.length !== 1) return err(candidates.length ? "取消済み案件を除いても一致する案件が複数あります。" : "一致する公開中の環境省案件が見つかりません。");
    const row = candidates[0];
    const links = [...row.querySelectorAll('td[id$="/procurementImplementNoticeBean"] a.koukoku.info-button')].filter(a => txt(a)==="公示本文");
    if (links.length !== 1) return err("公示本文を一意に特定できません。");
    const number = txt(row.querySelector('td[id$="/procurementItemNo"]'));
    if (!/^\d+$/.test(number)) return err("調達案件番号を確認できません。");
    if (act && args.expectedNumber && number !== args.expectedNumber) return err("操作前に対象案件が変化しました。");
    if (act) links[0].click();
    return ready({number});
  }
  if (stage === "detail") {
    if (!portal || title !== "調達情報の詳細") return wait();
    const form = id("tri_WAB0102FM01");
    if (!form) return err("調達情報詳細の形式が異なります。");
    const cell = label => txt([...form.querySelectorAll("tr")].find(r=>txt(r.querySelector("th"))===label)?.querySelector("td"));
    if (!same(cell("調達案件名称")) || norm(cell("調達機関"))!=="環境省" || cell("調達案件番号")!==args.number) return err("詳細画面の案件が検索結果と一致しません。");
    const links = [...form.querySelectorAll("a[href]")].filter(a=>norm(txt(a))==="調達資料1ダウンロードURL");
    if (links.length!==1) return err("調達資料１ダウンロードURLがありません。");
    const url = new URL(links[0].href);
    if (url.origin!=="https://www.geps.go.jp" || url.pathname!=="/biz-contract/UKB06/OKB06_M01_B01") return err("資料リンクが対応するGEPSのURLではありません。");
    return ready({url:url.href});
  }
  if (!geps) return wait();
  const next = id("Next");
  const fields = ["companyName","name","telephoneNum","mailAddress"];
  if (stage === "method") {
    if (heading!=="連絡先情報入力方法選択") return wait();
    if (!same(txt(id("WKB06_M01_01_procurementPutAppBean_articleName"))) || norm(txt(id("WKB06_M01_01_procurementPutOfficeOrgBean_govDeptCd")))!=="環境省") return err("GEPSの案件名称・府省等名称が一致しません。");
    const radio = id("WKB06_M01_01_contactInfoFlg2");
    if (!radio || radio.type!=="radio" || radio.disabled || !btn(next,"次へ")) return err("連絡先入力方法の選択画面が変更されています。");
    if (act) {if(!radio.checked) radio.click(); if(!radio.checked) return err("連絡先入力方法を選択できません。"); next.click();}
    return ready();
  }
  if (stage === "input") {
    if (heading!=="利用者情報入力") return wait();
    const form = id("WKB06_M02_02");
    const els = fields.map(k=>form?.querySelector('input[name="downloadUser.'+k+'"]'));
    if (els.some(el=>!el || el.disabled || el.readOnly) || !btn(next,"次へ")) return err("利用者情報の入力欄が変更されています。");
    if (fields.some((k,i)=>!args.profile[k] || (els[i].maxLength>0 && args.profile[k].length>els[i].maxLength))) return err("連絡先設定に不備があります。");
    if (act) {fields.forEach((k,i)=>fill(els[i],args.profile[k])); if(els.some((el,i)=>el.value!==args.profile[fields[i]] || !el.checkValidity())) return err("入力値が受理されません。"); next.click();}
    return ready();
  }
  if (stage === "confirm") {
    if (heading!=="利用者情報確認") return wait();
    if (!fields.every(k=>txt(id("WKB06_M03_01_downloadUser_"+k))===args.profile[k])) return err("確認画面の連絡先が設定と一致しません。");
    const check = id("WKB06_M03_01_downLoadHistory_updateInformFlg");
    if (!check || check.disabled || !btn(next,"次へ")) return err("利用者情報確認画面が変更されています。");
    if (act) {if(check.checked!==args.profile.notify) check.click(); if(check.checked!==args.profile.notify) return err("更新通知の設定を反映できません。"); next.click();}
    return ready();
  }
  if (stage === "download") {
    if (heading!=="調達資料一式ダウンロード") return wait();
    if (!same(txt(id("WKB06_M04_01_procurementPutAppBean_articleName"))) || norm(txt(id("WKB06_M04_01_procurementPutOfficeOrgBean_govDeptCd")))!=="環境省") return err("ダウンロード画面の案件が一致しません。");
    const download = id("DownLoad");
    if (!id("WKB06_M04_01_materialList") || !btn(download,"ダウンロード")) return err("ダウンロードボタンが確認できません。");
    if (act) download.click();
    return ready();
  }
  return wait();
}
if (typeof module !== "undefined") module.exports = {pageStep};
