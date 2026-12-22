# Firestore 安全與 Firebase Auth 分期加固方案

線上 Firebase 專案：`dojo-app-816e4`（Firestore Native `(default)`）

## 現況風險（Phase 0 → 已識別）

- 原本線上 `firestore.rules` 為 `allow read, write: if true;`，任何取得公開 Web Config 的人均可讀寫或刪除整個資料庫。
- `public/dojo/index.html` 目前未呼叫 `firebase.auth()`，並將教練密碼寫在前端程式碼內。
- `members` collection 同時混合了 **公開顯示欄位**（`name`、`rank`、`role`、`title`、`badges`）與 **敏感個人資料**（`phone`、`dob`、`emergency`、`pin`、`fedId`）。

## Phase 1：過渡性結構驗證規則（`firebase/firestore.rules`）

為避免鎖死現有線上 `/dojo/` 及 `30秒小修煉` 用戶，Phase 1 先做以下非破壞性收緊：

- 預設拒絕所有未知 collection（`match /{document=**} { allow read, write: if false; }`）。
- **`rhythmPlays`**：僅允許符合 schema 嘅 `create`（驗證 `src`、`difficulty`、`createdAt`、`weekKey`），禁止公開 `read`、`update`、`delete`。
- **`rhythmScores`**：公開 `read`，僅允許符合 schema 及數值範圍嘅 `create`，禁止 `update`、`delete`（防改分／刪榜）。
- **`members` / `schedules` / `locations` / `attendance` / `achievements`**：暫時保留讀寫以確保線上 App 零中斷，同時加入欄位白名單（`hasOnly`）、型別同長度限制，阻擋垃圾資料、任意新欄位及超大文件攻擊。

> ⚠️ **注意**：Phase 1 **未解決** 敏感個資公開讀取與未授權修改/刪除問題，應盡快排期進行 Phase 2。

## Phase 2：正式安全架構（建議下一步）

1. **啟用 Firebase Authentication**
   - 教練／管理員：Google Sign-In（並以 Custom Claims `role == 'coach'` 標記）。
   - 門人／家長：Google Sign-In 或匿名＋綁定流程（移除前端硬編碼教練密碼及明文 `pin`）。
2. **拆分公開名冊與私密個資**
   - `publicMembers/{memberId}`：只放 `name`、`rank`、`role`、`title`、`badges`、`status`（供「30秒小修煉」及木牌榜公開讀取）。
   - `membersPrivate/{memberId}`：放 `phone`、`dob`、`emergency`、`fedId` 等敏感資料，只限 **本人或教練** 讀取。
3. **收緊 Phase 2 `firestore.rules`**
   - `schedules` / `locations` / `publicMembers`：公開可讀，僅教練可寫。
   - `membersPrivate` / `attendance` / `achievements`：僅教練（或本人只讀自己紀錄）可讀寫。
   - `rhythmScores`：公開可讀；`memberId != null` 時要求 `request.auth != null` 驗證身分，避免冒名上榜。
   - `rhythmScores` / `rhythmPlays`：維持禁止用戶端 `update` / `delete`（異常紀錄只由教練後端撤銷）。
4. **輪替教練密碼**
   - 由於現行 `/dojo/index.html` 曾暴露於公開網站及 JS 內，完成 Phase 2 Auth 切換後，請勿再重用舊教練密碼。
