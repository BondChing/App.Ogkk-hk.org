# 榮心館 App（`app.ogkk-hk.org`）

本 Repo 統一管理 **`https://app.ogkk-hk.org`** 的 Web 程式碼、道場錄靜態 PWA、Netlify 部署設定與 Firebase 規則／通知文件。

## 目錄結構

| 路徑 | 內容 |
| :--- | :--- |
| `src/`、`index.html` | 榮心館開屏 Gate ＋「30秒小修煉」（React 19 + TypeScript + Vite 6 + Tailwind v4 + HashRouter） |
| `public/dojo/` | OGKK 榮心館道場錄單檔 PWA（已修正 `/dojo/sw.js` 註冊與 `manifest.json` scope） |
| `public/.well-known/assetlinks.json` | Android TWA（`org.ogkk_hk.app.twa`）網域驗證檔 |
| `public/_headers`、`public/_redirects`、`netlify.toml` | Netlify build、MIME/CORS/SW headers 與重導規則 |
| `public/eishinkan.apk` | Android 安裝檔下載 |
| `public/email-assets/` | 電郵外鏈圖片資源 |
| `firebase/firestore.rules` | Firestore 安全規則（Phase 1 過渡性結構驗證版，非破壞性） |
| `firebase/firebase.json`、`firebase/.firebaserc` | Firebase 設定（預設專案：`dojo-app-816e4`） |
| `firebase/fcm-setup.md`、`firebase/templates/` | Web / iOS / Android FCM 推播通知接通指南與範本 |
| `docs/AUTH_SECURITY_PLAN.md` | Phase 2 Firebase Auth 遷移與個資拆分方案 |
| `docs/specs/` | 產品與遊戲規格文件 |

> 🔒 **安全提醒**：本 Repo 為公開倉庫，切勿提交 `signing.keystore`、Service Account JSON、APNs `.p8` 或任何密碼／token。

## 本地開發與建置

```bash
npm install
npm run dev      # 開發伺服器 http://localhost:45217
npm run build    # 輸出至 dist/（Vite 會自動複製 public/ 入 dist/）
npm run preview  # 預覽 dist/
```

## 部署

- **Netlify**：連結本 Repo 後，Netlify 會自動讀取 `netlify.toml`（Build command: `npm run build`，Publish directory: `dist`）。
- **Firebase Rules**：審核通過後可透過 Firebase CLI 或 GCP/Firebase Rules API 發布至 `dojo-app-816e4`。

## 相關網址

- 正式網址：https://app.ogkk-hk.org
- 道場錄：https://app.ogkk-hk.org/dojo/
- 地區挑戰：https://app.ogkk-hk.org/?src=taipo ｜ https://app.ogkk-hk.org/?src=tst
- APK 下載：https://app.ogkk-hk.org/eishinkan.apk
- Android Asset Links：https://app.ogkk-hk.org/.well-known/assetlinks.json
