# Project memory

## Product intent & audience

- AI 聊天應用，串接 OpenRouter 模型；使用者可設定自己的 OpenRouter API Key、模型名稱與 user persona。
- 使用者資料儲存於 Supabase（含 `user_settings` 資料表：`user_id`, `username`, `openrouter_api_key`, `model_name`, `default_user_persona`）。
- 有「MY（我的設定頁）」供使用者管理個人設定。

## Brand personality & voice

- UI 文案使用繁體中文，語氣親切（如「已儲存 ✓」）；錯誤訊息需具體（顯示 Supabase 錯誤原因與代碼），不用籠統的「儲存失敗」。

## Visual design & UX direction

- 品牌色含桃粉色（用於選中態高亮，如模型快速切換膠囊）。
- MY 頁模型欄位下方提供一鍵快速切換推薦免費模型的膠囊按鈕：`openrouter/free`、`google/gemma-4-31b-it:free`、`baidu/ernie-5.5-flash-preview:free`；點擊即填入，目前選中者高亮。

## Decisions, constraints & rationale

- `user_settings` 寫入一律用 upsert 並指定 `onConflict: 'user_id'`，避免重複新增觸發 unique 衝突（先前「儲存失敗」的根因）。
- 預設 `model_name` 為 `openrouter/free`，資料庫欄位預設值已同步更新。
- Supabase 寫入失敗時須在畫面顯示具體錯誤訊息與錯誤代碼。
- 技術環境：Vite + React（見 `.bolt/prompt` 的整體開發規範）。

## Open questions & assumptions

- 假設 `user_settings` 以 `user_id` 為唯一鍵；未驗證 RLS 政策是否允許 upsert。
- 推薦免費模型清單由使用者指定，日後可能變動。