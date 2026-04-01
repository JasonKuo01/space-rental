# 好空間 — 空間租借平台

Next.js 14 + Supabase + Tailwind CSS

---

## 啟動步驟

### 1. 建立 Supabase 專案

1. 前往 [supabase.com](https://supabase.com) 建立新專案
2. 進入 **SQL Editor**，貼上並執行 `supabase/schema.sql` 全部內容
3. 進入 **Storage** > **New bucket**，建立名稱為 `space-photos` 的 bucket，勾選 **Public bucket**

### 2. 設定環境變數

```bash
cp .env.local.example .env.local
```

編輯 `.env.local`，填入：

| 變數 | 位置 | 說明 |
|------|------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | Dashboard > Settings > API | 你的 Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Dashboard > Settings > API | anon public key |
| `NEXT_PUBLIC_STORAGE_BUCKET` | — | 填入 `space-photos` |

### 3. 本機執行

```bash
npm install
npm run dev
```

打開 http://localhost:3000

---

## 部署到 Zeabur

1. 把專案 push 到 GitHub
2. 前往 [zeabur.com](https://zeabur.com) 建立新服務
3. 選擇 GitHub repo，Zeabur 自動偵測 Next.js
4. 在 Zeabur 的 **Environment Variables** 加入 `.env.local` 裡的三個變數
5. Deploy！

---

## 功能說明

### 身份與角色

| 角色 | 路徑 | 功能 |
|------|------|------|
| 租借方 | `/` `/spaces/:id` `/bookings` | 瀏覽、預約、查看我的預約 |
| 出租方 | `/owner/*` | 上架空間、設定時段與定價、管理預約 |
| 管理者 | `/admin/*` | 審核空間、查看所有預約、管理會員 |

> 預設新用戶都是「租借方」。要升級為出租方或管理者，需直接在 Supabase 的 `profiles` 表修改 `role` 欄位。

### 建立管理者帳號

在 Supabase SQL Editor 執行：

```sql
UPDATE profiles SET role = 'admin' WHERE id = '你的 user id';
```

### 空間上架流程

1. 出租方上架空間後，status 預設為 `pending`（待審核）
2. 管理者在後台審核並點「上架」，status 改為 `active`
3. 上架後才會出現在首頁供租借方瀏覽

### 防重複預約

資料庫層有觸發器（trigger）防止同一空間同一天時段重疊，即使多人同時提交也不會雙重預約。

---

## 專案結構

```
├── app/
│   ├── page.tsx              首頁（空間列表）
│   ├── spaces/[id]/          空間詳情 + 預約
│   ├── bookings/             我的預約
│   ├── (auth)/login|register 登入/註冊
│   ├── owner/                出租方後台
│   └── admin/                平台管理後台
├── components/               共用元件
├── lib/
│   ├── supabase/             Supabase 客戶端、型別
│   └── utils.ts              工具函式、常數
├── supabase/
│   └── schema.sql            資料庫 Schema
└── middleware.ts             路由保護
```
