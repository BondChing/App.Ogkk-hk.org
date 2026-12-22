# FCM 推播通知接通指南（榮心館 App）

Firebase 專案 **`dojo-app-816e4`** 已開通 `fcm.googleapis.com` 與 `fcmregistrations.googleapis.com`（Messaging Sender ID：`744079980760`）。

本文件整理好 **Web PWA / Android TWA / iOS 殼層** 三端接通 FCM 所需步驟。

---

## 1. Web Push / PWA（`https://app.ogkk-hk.org/dojo/`）

目前 `/dojo/sw.js` 已修復註冊路徑與 `/dojo/` scope；如需啟用瀏覽器推播：

1. 前往 **Firebase Console → `dojo-app-816e4` → Project settings → Cloud Messaging → Web configuration**。
2. 在 **Web Push certificates** 按 **Generate key pair**，取得公開 VAPID Key。
3. 將 `firebase/templates/firebase-messaging-sw.js` 複製至 `public/dojo/firebase-messaging-sw.js`（或合併進 `public/dojo/sw.js`），填入現有公開 Web `apiKey`。
4. 在前端載入 `firebase-messaging-compat.js`，於用戶點擊「開啟通知」按鈕時呼叫：
   - `Notification.requestPermission()`
   - `messaging.getToken({ vapidKey: '<YOUR_VAPID_KEY>', serviceWorkerRegistration: reg })`
5. **待 Phase 2 Firebase Auth 完成後**，將 token 寫入 `fcmTokens/{uid}`（只允許本人寫入、後端讀取發送），避免把裝置 token 暴露在公開 collection。

---

## 2. iOS 殼層（`nested-rongxin` / Xcode）

Drive 備份入面的 `nested-rongxin` 專案已內建 `PushNotifications.swift`、`AppDelegate.swift` 同 `WKScriptMessageHandler` 事件橋接（`push-token`、`push-permission-request`、`push-permission-state`、`push-notification`、`push-notification-click`），但目前仲係 **PWABuilder 範本占位值**：

| 檔案 | 目前狀態 | 需要改做 |
| :--- | :--- | :--- |
| `GoogleService-Info.plist` | `pwabuilder-ios-template` / `000000000000` | 在 Firebase Console 為 `dojo-app-816e4` 新增 iOS App（填入正式 Bundle ID，例如 `org.ogkk-hk.app`），下載正式 `GoogleService-Info.plist` 覆蓋。 |
| `Settings.swift` | `gcmMessageIDKey = "00000000000"` | 改為 `let gcmMessageIDKey = "744079980760"`。 |
| Apple Developer / Firebase Console | 未上載 APNs 憑證 | 在 Apple Developer 產生 APNs Auth Key (`.p8`)，上載至 **Firebase Console → Project settings → Cloud Messaging → Apple app configuration**（填 Key ID 與 Team ID）。 |
| `AppDelegate.swift` | 已預留 `didRegisterForRemoteNotificationsWithDeviceToken` | 保持 Firebase swizzling 啟用，或取消註解 `Messaging.messaging().apnsToken = deviceToken`。 |

---

## 3. Android TWA（`org.ogkk_hk.app.twa`）

- 已將 `assetlinks.json` 移至網站根目錄 **`public/.well-known/assetlinks.json`**，並加上 `public/_headers` 與 `netlify.toml` 設定 JSON MIME type 與 CORS。
- 確認 `https://app.ogkk-hk.org/.well-known/assetlinks.json` 回傳 `200 application/json` 後，Android TWA 即可正常驗證網域（並啟用 Chrome Notification Delegation）。
- Android 簽章檔（`signing.keystore`）**切勿放入本公開 GitHub Repo**，請妥善保留於私人 Google Drive / 密碼管理器。

---

## 4. 通知發送方式建議

- 建議透過 **Firebase Admin SDK（FCM HTTP v1 API）** 在伺服器端（例如 Cloud Functions / Cloud Run / 本機自動化腳本）發送通知。
- **切勿**在前端或公開 GitHub Repo 擺放 Service Account JSON 或 Legacy Server Key。
- 注意：`firebase-tools` CLI 目前環境嘅 `FIREBASE_TOKEN` 返回 401；日後如需喺 CI / 遠端執行 Firebase 部署，請改用有效期內嘅 Service Account 或更新 token。
