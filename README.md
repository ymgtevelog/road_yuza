# The Road to YUZA（山形ドライブ R112 / Yamagata Drive R112）

山形市の文翔館から月山を越えて、遊佐町の十六羅漢岩まで。国道112号・7号の 11 市町村をめぐる 3D ドライブゲームです（「[山形ドライブ R13](https://github.com/ymgtevelog/yamagata_r13)」の続編）。
芋煮・さくらんぼ・月山の雪・米俵から荷を選んで、遊佐まで運びます。見せ場だけを走る「5分のおためし便」もあります。
無料・広告なし・アプリ内購入なし。iPhone・Android・パソコンのブラウザで遊べます。画面の文字は日本語と英語です。

**In English:** a free 3D driving game from Yamagata City over Mt. Gassan to the Juroku Rakan Rocks in Yuza, on the Sea of Japan coast of northern Japan. No ads, no purchases. Menus and guides are in English; road signs, shops and vehicles stay in Japanese. Play: https://ymgtevelog.github.io/road_yuza/play/?lang=en · About: https://ymgtevelog.github.io/road_yuza/e/

- ブラウザで遊ぶ：https://ymgtevelog.github.io/road_yuza/play/
- ゲームの紹介：https://ymgtevelog.github.io/road_yuza/
- 英語の説明ページ（English）：https://ymgtevelog.github.io/road_yuza/e/
- 操作説明の動画（YouTube・約90秒）：https://www.youtube.com/watch?v=6t1lnP3KmEM
- プライバシーポリシー：https://ymgtevelog.github.io/road_yuza/privacy.html
- Android の APK：https://ymgtevelog.github.io/road_yuza/#android （ver 1.0.0・約 11.1 MB、Android 8.0 以降）
- BGM：[山形たびめぐり音楽帳](https://www.youtube.com/playlist?list=PLCg-62_Qkruc)（制作・発信：[山形イベログ](https://www.youtube.com/@ymgt_evelog)）
- パッケージ名：`jp.ymgtevelog.roadtoyuza`

不具合の報告やお問い合わせは、Discord サーバー「[山形ドライブ R13](https://discord.gg/DbBp5qREY)」（前作と共通）または ymgt.evelog@gmail.com へお願いします。

本アプリは個人が制作した非公式のゲームで、山形県・各市町村・国・道の駅などの公式アプリではありません。道路・施設の配置や距離はゲーム用に構成したものです。芋煮銀行・カラオケ こまいぬ・芋煮交通・月山トンネルなどの名前と、ゴールの芋煮会は架空の設定です。

## このリポジトリについて

| パス | 内容 |
|---|---|
| `docs/` | GitHub Pages で公開するページ（ゲームの紹介・プライバシーポリシー） |
| `docs/e/` | 英語の説明ページ |
| `docs/play/` | ブラウザ版のゲーム本体（Android アプリ版と同じ内容を、ブラウザで動くようにしたもの） |
| `docs/v/` | 結果カードの「記録の確認用」QR コードの内容を確かめるページ |
| `docs/download/` | 紹介ページから配布する Android 版の APK（最新版のみ置く） |

署名鍵（`*.jks` など）やパスワードは、このリポジトリに置かないでください（`.gitignore` で除外しています）。

## 使っているもの

- 3D の描画：[three.js](https://threejs.org/)（MIT License。`docs/play/lib/three.min.js`）
- 遠景の山並み：国土地理院「[地理院タイル](https://maps.gsi.go.jp/development/ichiran.html)」の標高タイルをもとに計算

## 著作権

ゲームのプログラム・画像の著作権は山形イベログに帰属します（three.js を除く）。ブラウザ版と APK の配布のためにファイルを公開していますが、無断での転載・再配布はご遠慮ください。
BGM の市町村ソングの利用条件は、[山形たびめぐり音楽帳](https://www.youtube.com/playlist?list=PLCg-62_Qkruc)の各動画の説明欄をご覧ください。
