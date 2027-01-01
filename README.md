# miscellaneous

Small experiments, visual tools and strange little applications.

## Apps

### Circular Flow Garden

人口、ごみ発生量、分別率、異物率、処理能力、政策を操作し、自治体の資源循環フローと主要指標の変化を観察するブラウザ内完結型シミュレーター。

- App: [`circular-flow-garden/`](./circular-flow-garden/)

### Earth Pulse

地震、自然イベント、宇宙天気、ISS、昼夜の移動を、一つの「惑星の鼓動」として眺めるリアルタイム・プラネタリウム。

- App: [`earth-pulse/`](./earth-pulse/)
- Design: [`earth-pulse/DESIGN.md`](./earth-pulse/DESIGN.md)

### Condition Pulse

朝・昼・夜に3問ずつ答え、本人の平常値との差と一日のコンディションの揺らぎを観測する、端末内完結型のセルフモニタリングアプリ。

- App: [`condition-pulse/`](./condition-pulse/)
- v0.1 Design: [`condition-pulse/DESIGN.md`](./condition-pulse/DESIGN.md)
- v0.2 Design: [`condition-pulse/DESIGN_v0.2.md`](./condition-pulse/DESIGN_v0.2.md)

### Yomu Pace

日本語文章を意味のまとまりに分割し、読み戻し可能な表示と可変ペースで通読を支援する、端末内完結型の読書ペースメーカー。

v0.1は、文章貼り付け、TXT、Markdownに対応する、ビルド不要の静的JavaScriptアプリ。`yomu-pace/`配下をGitHub Pagesからそのまま配信する。

- App: [`yomu-pace/`](./yomu-pace/)
- Static requirements: [`yomu-pace/REQUIREMENTS_STATIC.md`](./yomu-pace/REQUIREMENTS_STATIC.md)
- Static design: [`yomu-pace/DESIGN_STATIC.md`](./yomu-pace/DESIGN_STATIC.md)
- Previous requirements: [`yomu-pace/REQUIREMENTS.md`](./yomu-pace/REQUIREMENTS.md)
- Previous design: [`yomu-pace/DESIGN.md`](./yomu-pace/DESIGN.md)

### Nano Workbench

Claude Webに近いチャットUIで、Chrome内蔵のGemini Nanoを利用する、画像対応・端末内完結型のローカルAIワークベンチ。コンテキストウィンドウ、使用量、画像のセッション投入状態、圧縮・再構築の過程を可視化する。

- App: [`nano-workbench/`](./nano-workbench/)
- README: [`nano-workbench/README.md`](./nano-workbench/README.md)
- v0.1 Design: [`nano-workbench/DESIGN.md`](./nano-workbench/DESIGN.md)
- v0.2 Design: [`nano-workbench/DESIGN_v0.2.md`](./nano-workbench/DESIGN_v0.2.md)

### Nano Redactor

Chrome内蔵Gemini Nanoで貼り付け文章を上から順に確認し、個人情報に該当する原文部分だけを端末内でマスクする匿名化補助ツール。LLMは検出だけを担当し、実際の置換はJavaScriptが完全一致範囲に対して行う。

- App: [`nano-redactor/`](./nano-redactor/)
- README: [`nano-redactor/README.md`](./nano-redactor/README.md)
- Design: [`nano-redactor/DESIGN.md`](./nano-redactor/DESIGN.md)

### Hash Calculator

テキストまたはファイルからSHA-256 / SHA-384 / SHA-512を計算する、端末内完結型のハッシュ計算ツール。テキストでは改行コードの統一、ファイルではドラッグ＆ドロップに対応する。

- App: [`hash-calculator/`](./hash-calculator/)

### Snake Arena

Botたちの生存競争を観戦するモードと、プレイヤーが自分のヘビを操作するモードを切り替えられる、ビルド不要のブラウザゲーム。Bot数・速度・追跡カメラを調整できる。

- App: [`snake-arena/`](./snake-arena/)
