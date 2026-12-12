# 退休城邦空間 UNITED RETIRE SPACE

> 讓每一個好點子，都有一個發生的地方。

退休城邦 UNITED RETIRE 旗下的場地租借平台：前台網站、會員系統、場地搜尋、即時預約、訂單與金流、租客會員中心、場地方後台、平台管理後台、權限、API 與 SEO。目前以台北市、新北市為主，可持續增加據點、場地與合作場館。

- **技術**：Next.js 15（App Router）、React 19、TypeScript、Tailwind CSS、Radix UI、Lucide
- **資料**：Supabase（PostgreSQL、Auth、Storage），可選 Cloudflare R2 圖片網域
- **金流**：綠界 ECPay、藍新 NewebPay，另有清楚標示的測試付款
- **通知**：Email（Resend）、LINE Messaging API
- **分析／SEO**：GA4、Meta Pixel、Search Console 驗證、JSON-LD、sitemap、robots、llms.txt
- **部署**：Vercel（附 `vercel.json` 排程）或任何能執行 Node.js 的平台

---

## 功能總覽

| 區域 | 路徑 | 內容 |
| --- | --- | --- |
| 前台 | `/`、`/spaces`、`/spaces/[slug]`、`/categories/[slug]` | 首頁、搜尋與篩選（日期、時段、人數、類型、設備、預算、地區、僅顯示可預約）、五種排序、場地詳情（相簿、方案、即時報價、桌機固定預約框／手機底部預約鈕）、8 個分類 SEO 頁 |
| 內容頁 | `/about`、`/how-it-works`、`/faq`、`/business`、`/contact`、`/legal/*` | 關於、預約流程、常見問題、企業合作詢問、聯絡、條款／隱私／取消政策 |
| 會員 | `/login`、`/register`、`/forgot-password`、`/account/*` | 註冊登入、忘記密碼、預約紀錄與明細、取消與退款試算、評價、收藏、個人資料（含 LINE ID） |
| 結帳 | `/checkout`、`/checkout/[id]` | 聯絡資料與發票（統編驗證）、15 分鐘時段保留倒數、選擇付款方式、付款結果 |
| 場地方 | `/host/*` | 營運總覽、場地 CRUD（基本資料、照片上傳、分類設備、營業時間、方案、FAQ、送審）、週行事曆與封鎖時段、預約審核、評價回覆 |
| 管理者 | `/admin/*` | 儀表板、預約、付款、退款處理、場地審核、會員與角色、據點、分類、設備、評價審核、FAQ、詢問單、系統狀態（環境變數檢查） |
| API | `/api/*` | `availability`、`quote`、`spaces`、`inquiries`、`health`、金流回呼、`cron/maintenance`、預約 `.ics`、管理者 CSV 匯出 |

### 預約引擎（資料庫層保證）

- 所有預約只能透過 `create_booking` RPC（SECURITY DEFINER）建立，**價格一律由伺服器計算**（`quote_booking`），前端送來的金額不被採信。
- PostgreSQL 排除約束（`btree_gist`，`tstzrange(starts_at, blocked_until)`）在資料庫層防止重複預約，含場地清潔緩衝時間。
- 計價：每 30 分鐘一格，平日／假日／晚間（18:00 後）不同單價，另有半日、全日等套裝方案；最短時數、提前預約天數、可預約範圍皆可設定。
- 狀態流程：`awaiting_approval`（需審核場地）→ `pending_payment`（15 分鐘保留；審核核准後 48 小時；ATM／超商代碼延長至繳費期限）→ `confirmed` → `completed`；逾時自動 `expired`。
- 取消政策（彈性／適中／嚴格）依距離開始時間計算退款比例，退款單交由管理者於金流後台處理後標記完成。
- 全部資料表啟用 RLS；觸發器防止會員自行提權、場地方竄改金額與時間、場地方自行上架。

### 金流原則：不假裝交易完成

- 預約**只有**在收到金流商「簽章驗證通過」的伺服器回呼（ECPay `CheckMacValue`、NewebPay `TradeSha` + AES 解密）且金額相符時，才會變為 `confirmed`。
- 瀏覽器導回頁（return URL）只顯示結果，不會改變訂單狀態。
- 回呼具冪等性；若付款時時段已失效或重複付款，會自動建立退款單。
- 未設定金鑰的金流不會出現在付款選項中。
- 測試付款（`PAYMENT_PROVIDERS` 含 `test`）會在每個畫面標示「測試」、付款紀錄 `is_test = true`，管理後台頂端顯示警告。**正式上線前務必移除。**

---

## 本機開發

需求：Node.js 20+、[Supabase CLI](https://supabase.com/docs/guides/cli)、Docker。

```bash
npm install
npx supabase start          # 啟動本機 Supabase（會自動套用 migrations 與 seed.sql）
cp .env.local.example .env.local
# 將 supabase start 顯示的 API URL、anon key、service_role key 填入 .env.local
npm run dev                 # http://localhost:3000
```

重設資料庫：`npx supabase db reset`

### 建立第一位管理者

先在網站註冊帳號，再於 Supabase SQL Editor 執行：

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

角色：`member`（租客）、`host`（場地方，可於 `/admin/users` 指派，並在 `/admin/spaces` 以 Email 綁定為場地管理人員；場地方自行建立的場地會自動綁定）、`admin`。

### 指令

| 指令 | 說明 |
| --- | --- |
| `npm run dev` | 開發伺服器 |
| `npm run build` / `npm start` | 正式建置與啟動 |
| `npm run lint` / `npm run typecheck` | ESLint／TypeScript 檢查 |
| `npm test` | 金流簽章單元測試（含綠界官方範例） |
| `psql … -f supabase/tests/00_supabase_stub.sql -f supabase/migrations/*.sql -f supabase/seed.sql -f supabase/tests/01_booking_engine.sql` | 在一般 PostgreSQL 16 驗證預約引擎（重複預約、計價、取消、權限） |

---

## 部署到正式環境

1. **Supabase**：建立專案，依序執行 `supabase/migrations/0001_init.sql`、`0002_grants.sql`（或 `npx supabase link && npx supabase db push`）。需要範例資料時執行 `supabase/seed.sql`；**正式上線前請替換範例據點地址、照片與場地內容**。
2. **Auth 設定**：Authentication → URL Configuration，Site URL 設為正式網址，Redirect URLs 加入 `https://你的網域/auth/callback`。正式環境建議開啟 Email 驗證並設定自訂 SMTP。
3. **環境變數**：依 `.env.local.example` 在 Vercel（或部署平台）設定。所有金鑰只透過環境變數提供；`SUPABASE_SERVICE_ROLE_KEY` 與各金流 HashKey 絕不可加 `NEXT_PUBLIC_` 前綴。
4. **排程**：`vercel.json` 每 10 分鐘呼叫 `/api/cron/maintenance`（釋放逾時保留、將已結束預約標記完成）。Vercel 會自動帶入 `CRON_SECRET`；其他平台請以 `Authorization: Bearer $CRON_SECRET` 呼叫。
5. **金流**：設定正式金鑰並將 `ECPAY_ENV` / `NEWEBPAY_ENV` 改為 `production`，`PAYMENT_PROVIDERS` 移除 `test`。

### 金流回呼網址

系統送出交易時會自動帶入以下網址（以 `NEXT_PUBLIC_SITE_URL` 組成），商家後台無須另外設定，但網域必須可由外部連線（本機測試可用 ngrok 等通道）。

| 金流 | 伺服器通知 | 取號通知（ATM／超商） | 瀏覽器導回 |
| --- | --- | --- | --- |
| ECPay | `/api/payments/ecpay/notify` | `/api/payments/ecpay/payment-info` | `/api/payments/ecpay/return` |
| NewebPay | `/api/payments/newebpay/notify` | 同通知網址 | `/api/payments/newebpay/return` |

綠界提供公開測試商店（MerchantID `3002607`），可於 `ECPAY_ENV=stage` 時使用其官方文件中的測試 HashKey／HashIV 與測試信用卡。

### 通知

未設定 `RESEND_API_KEY` 或 `LINE_CHANNEL_ACCESS_TOKEN` 時，通知不會發送，`notifications` 資料表記錄為 `skipped`，可於 `/admin/system` 查看。會員在個人資料填寫 LINE userId 後才會收到 LINE 推播（需加入官方帳號好友）。

---

## 擴充

- **新增據點／合作場館**：`/admin/locations`（可標記為合作場館），再於場地方後台建立場地並送審。
- **新增分類、設備、FAQ**：分別在 `/admin/categories`、`/admin/amenities`、`/admin/faqs` 管理，分類頁與 sitemap 會自動更新。
- **新增金流**：於 `lib/payments/` 實作 `start`（產生送出表單）與簽章驗證的回呼路由，並加入 `availableProviders()`。
- **圖片改用 Cloudflare R2**：設定 `NEXT_PUBLIC_R2_PUBLIC_HOST`，照片以完整 URL 儲存於 `space_photos.url`。

## 專案結構

```
app/
  (site)/        前台、會員、結帳頁面
  account/       租客會員中心
  host/          場地方後台
  admin/         平台管理後台
  actions/       Server Actions（auth、booking、host、admin…）
  api/           Route handlers（金流回呼、排程、API）
components/      UI 元件
lib/             Supabase client、驗證、SEO、金流、通知、資料存取
supabase/
  migrations/    資料庫結構、函式、RLS
  seed.sql       分類、設備、FAQ 與範例場地
  tests/         預約引擎 SQL 測試
tests/           Node 單元測試
```

## 尚待提供／注意事項

- 範例據點地址、場地照片（Unsplash）與內容僅供展示流程，請替換為實際資料。
- 法律頁面（服務條款、隱私權政策、取消政策）為範本，上線前請由法務審閱。
- 電子發票尚未串接：結帳會收集發票類型與統編，需另行串接發票加值中心。
