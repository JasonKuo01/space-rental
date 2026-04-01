/**
 * 空間租借平台 — 靜態預覽
 * 示範資料結構對應 supabase/schema.sql：
 * spaces、space_photos、pricing_rules、slot_templates、profiles（出租方）
 */

// 與 lib/utils.ts 相同的標籤（供定價與固定時段顯示）
const 時段類型標籤 = {
  weekday_day: "平日白天（週一至五 06:00–18:00）",
  weekday_evening: "平日晚上（週一至五 18:00–24:00）",
  weekend: "假日（週六、週日全天）",
};

const 星期標籤 = ["週日", "週一", "週二", "週三", "週四", "週五", "週六"];

function 格式化金額(金額) {
  return `NT$ ${Number(金額).toLocaleString("zh-TW")}`;
}

/**
 * 示範空間列表（欄位與資料庫一致，id 為示範用字串）
 * 圖片使用免費圖庫網址，方便直接預覽
 */
const 空間示範資料 = [
  {
    id: "demo-001",
    name: "陽光會議室 · 南京東路",
    description:
      "挑高採光、長型會議桌，適合讀書會、小型課程與團隊討論。提供投影與白板，大樓有電梯。",
    address: "台北市松山區南京東路四段 100 號 8 樓",
    capacity: 16,
    size_sqm: 25,
    facilities: ["投影機", "白板", "無線網路", "冷氣", "飲水機"],
    booking_mode: "flexible",
    status: "active",
    profiles: { name: "張小姐", phone: "0912-345-678" },
    space_photos: [
      {
        id: "p1",
        url: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80",
        is_primary: true,
        sort_order: 0,
      },
      {
        id: "p2",
        url: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=400&q=80",
        is_primary: false,
        sort_order: 1,
      },
    ],
    pricing_rules: [
      { id: "r1", day_type: "weekday_day", price_per_hour: 800 },
      { id: "r2", day_type: "weekday_evening", price_per_hour: 1000 },
      { id: "r3", day_type: "weekend", price_per_hour: 1200 },
    ],
    slot_templates: [],
  },
  {
    id: "demo-002",
    name: "無影攝影棚 · 中和",
    description:
      "寬敞無柱空間，適合商品、人像與小型錄影。背景紙與基本燈具可租借，請提前告知需求。",
    address: "新北市中和區中山路二段 50 號 B1",
    capacity: 10,
    size_sqm: 40,
    facilities: ["音響設備", "冷氣", "無線網路", "洗手間"],
    booking_mode: "flexible",
    status: "active",
    profiles: { name: "李先生工作室", phone: "0922-888-001" },
    space_photos: [
      {
        id: "p3",
        url: "https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=800&q=80",
        is_primary: true,
        sort_order: 0,
      },
    ],
    pricing_rules: [
      { id: "r4", day_type: "weekday_day", price_per_hour: 1500 },
      { id: "r5", day_type: "weekend", price_per_hour: 2000 },
    ],
    slot_templates: [],
  },
  {
    id: "demo-003",
    name: "靜心瑜珈教室",
    description: "木質地板、鏡牆與音響，適合瑜珈、皮拉提斯與冥想課程。僅開放固定時段預約。",
    address: "台北市大安區和平東路三段 200 號 3 樓",
    capacity: 20,
    size_sqm: 35,
    facilities: ["音響設備", "瑜珈墊存放區", "冷氣", "更衣室"],
    booking_mode: "fixed",
    status: "active",
    profiles: { name: "靜心空間", phone: "02-2700-0000" },
    space_photos: [
      {
        id: "p4",
        url: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&q=80",
        is_primary: true,
        sort_order: 0,
      },
      {
        id: "p5",
        url: "https://images.unsplash.com/photo-1518611012118-696072aa579a?w=400&q=80",
        is_primary: false,
        sort_order: 1,
      },
    ],
    pricing_rules: [{ id: "r6", day_type: "weekend", price_per_hour: 900 }],
    slot_templates: [
      {
        id: "s1",
        label: "上午場",
        start_time: "09:00:00",
        end_time: "12:00:00",
        days: [1, 3, 5],
        is_active: true,
      },
      {
        id: "s2",
        label: "下午場",
        start_time: "14:00:00",
        end_time: "17:00:00",
        days: [6, 0],
        is_active: true,
      },
    ],
  },
];

// --- 登入身分（對應 profiles.role：renter / owner / admin）---
const 身分選項 = [
  { id: "renter", label: "我要租借空間" },
  { id: "owner", label: "我要出租空間" },
  { id: "admin", label: "平台管理員" },
];

// 角色字串與資料庫一致：renter、owner、admin
let 登入狀態 = { 已登入: false, 角色: null };

// --- 畫面狀態 ---
let 目前搜尋關鍵字 = "";
let 目前空間編號 = null; // null 表示首頁列表

const 根節點 = document.getElementById("app-root");
const 導覽首頁 = document.getElementById("nav-home");
const 導覽瀏覽 = document.getElementById("nav-browse");
const 登入對話框 = document.getElementById("login-dialog");

function 取得主圖(空間) {
  const 相片列 = 空間.space_photos || [];
  const 主圖 = 相片列.find((p) => p.is_primary) || 相片列[0];
  return 主圖 ? 主圖.url : null;
}

function 取得最低時價(空間) {
  const 規則 = 空間.pricing_rules || [];
  if (!規則.length) return null;
  return Math.min(...規則.map((r) => r.price_per_hour));
}

function 篩選空間() {
  const q = 目前搜尋關鍵字.trim().toLowerCase();
  if (!q) return 空間示範資料.filter((s) => s.status === "active");
  return 空間示範資料.filter((s) => {
    if (s.status !== "active") return false;
    const 設施字串 = (s.facilities || []).join(" ");
    const 全文 = `${s.name} ${s.address || ""} ${設施字串}`.toLowerCase();
    return 全文.includes(q);
  });
}

const 圖示 = {
  搜尋:
    '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
  地點:
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
  人數:
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  坪數:
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>',
  返回:
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>',
};

function 渲染首頁(搜尋後保持焦點) {
  const 列表 = 篩選空間();
  const 卡片html = 列表
    .map((空間) => {
      const 圖網址 = 取得主圖(空間);
      const 最低價 = 取得最低時價(空間);
      const 標籤前3 = (空間.facilities || []).slice(0, 3);
      const 剩餘數 = (空間.facilities || []).length - 標籤前3.length;

      return `
        <article class="card" data-space-id="${空間.id}" role="button" tabindex="0">
          <div class="card__img-wrap">
            ${
              圖網址
                ? `<img src="${圖網址}" alt="${escapeHtml(空間.name)}" loading="lazy" />`
                : `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--warm-300);">${圖示.坪數}</div>`
            }
            <span class="card__badge card__badge--active">可預約</span>
          </div>
          <div class="card__body">
            <h3 class="card__title">${escapeHtml(空間.name)}</h3>
            ${
              空間.address
                ? `<div class="card__meta">${圖示.地點}<span class="line-clamp">${escapeHtml(空間.address)}</span></div>`
                : ""
            }
            <div class="card__stats">
              ${
                空間.capacity
                  ? `<span>${圖示.人數}最多 ${空間.capacity} 人</span>`
                  : ""
              }
              ${
                空間.size_sqm
                  ? `<span>${圖示.坪數}${空間.size_sqm} 坪</span>`
                  : ""
              }
            </div>
            ${
              標籤前3.length
                ? `<div class="card__tags">${標籤前3.map((f) => `<span class="badge">${escapeHtml(f)}</span>`).join("")}${剩餘數 > 0 ? `<span class="badge" style="color:var(--warm-400)">+${剩餘數}</span>` : ""}</div>`
                : ""
            }
            <div class="card__footer">
              <div>
                ${
                  最低價 != null
                    ? `<span class="card__price">${格式化金額(最低價)}</span><span class="card__price-suffix"> / 小時起</span>`
                    : `<span class="card__price-suffix">尚未設定價格</span>`
                }
              </div>
              <span class="card__link">查看詳情 →</span>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  根節點.innerHTML = `
    <section class="hero" aria-label="標題與搜尋">
      <div class="hero__inner">
        <h1>找到屬於你的空間</h1>
        <p>彈性時段・透明收費・輕鬆預約</p>
        <div class="hero__search">
          ${圖示.搜尋}
          <input type="search" id="search-input" placeholder="搜尋空間名稱或地點..." autocomplete="off" value="${escapeHtml(目前搜尋關鍵字)}" />
          <button type="button" class="btn-primary" id="search-btn">搜尋</button>
        </div>
      </div>
    </section>
    <section class="section" aria-labelledby="spaces-heading">
      <div class="section__head">
        <h2 id="spaces-heading" class="section-title">所有空間</h2>
        <span class="section__count">${列表.length} 個空間</span>
      </div>
      ${
        列表.length === 0
          ? `<div class="empty" role="status">
              <p>目前沒有符合條件的空間</p>
              <p>試試其他關鍵字，或清空搜尋</p>
            </div>`
          : `<div class="grid-spaces">${卡片html}</div>`
      }
    </section>
    <section class="features" aria-label="平台說明">
      <div class="features__inner">
        <div>
          <div class="features__icon" aria-hidden="true">🔍</div>
          <h3>輕鬆找空間</h3>
          <p>瀏覽詳情、看照片，挑選最適合的場地</p>
        </div>
        <div>
          <div class="features__icon" aria-hidden="true">📅</div>
          <h3>彈性預約</h3>
          <p>選你想要的時段，實時顯示是否可用</p>
        </div>
        <div>
          <div class="features__icon" aria-hidden="true">🏠</div>
          <h3>出租你的空間</h3>
          <p>上架空間、設定價格，開始獲得收益</p>
        </div>
      </div>
    </section>
  `;

  綁定首頁事件();
  // 重新建立 DOM 後，若使用者正在搜尋，把焦點還給搜尋框
  if (搜尋後保持焦點) {
    const 搜尋框 = document.getElementById("search-input");
    if (搜尋框) {
      搜尋框.focus();
      const 長度 = 搜尋框.value.length;
      搜尋框.setSelectionRange(長度, 長度);
    }
  }
}

function escapeHtml(字串) {
  const d = document.createElement("div");
  d.textContent = 字串;
  return d.innerHTML;
}

/**
 * 繪製右上角：未登入顯示「登入」；已登入顯示身分下拉與登出
 */
function 渲染導覽認證區() {
  const 容器 = document.getElementById("nav-auth");
  if (!容器) return;

  if (!登入狀態.已登入) {
    容器.innerHTML =
      '<button type="button" class="btn-secondary" id="nav-login-btn" style="padding:0.45rem 1rem;font-size:0.875rem">登入</button>';
    const 登入按鈕 = document.getElementById("nav-login-btn");
    if (登入按鈕 && 登入對話框) {
      登入按鈕.addEventListener("click", () => 登入對話框.showModal());
    }
    return;
  }

  const 選項html = 身分選項
    .map(
      (o) =>
        `<option value="${o.id}" ${登入狀態.角色 === o.id ? "selected" : ""}>${escapeHtml(o.label)}</option>`
    )
    .join("");

  容器.innerHTML = `
    <div class="auth-bar">
      <span class="auth-bar__label">目前身分</span>
      <select class="auth-bar__role" id="nav-role-select" aria-label="切換身分">${選項html}</select>
      <button type="button" class="auth-bar__logout" id="nav-logout-btn">登出</button>
    </div>
  `;

  const 下拉 = document.getElementById("nav-role-select");
  const 登出鍵 = document.getElementById("nav-logout-btn");
  if (下拉) {
    下拉.addEventListener("change", (e) => {
      const 目標 = e.target;
      if (目標 instanceof HTMLSelectElement) 登入狀態.角色 = 目標.value;
    });
  }
  if (登出鍵) {
    登出鍵.addEventListener("click", () => {
      登入狀態 = { 已登入: false, 角色: null };
      渲染導覽認證區();
    });
  }
}

function 綁定登入對話框() {
  const 取消 = document.getElementById("login-cancel");
  const 送出 = document.getElementById("login-submit");
  if (取消 && 登入對話框) {
    取消.addEventListener("click", () => 登入對話框.close());
  }
  if (送出 && 登入對話框) {
    送出.addEventListener("click", () => {
      const 選取 = document.querySelector('input[name="login-role"]:checked');
      if (!(選取 instanceof HTMLInputElement)) return;
      登入狀態 = { 已登入: true, 角色: 選取.value };
      登入對話框.close();
      渲染導覽認證區();
    });
  }
}

function 綁定首頁事件() {
  const 輸入 = document.getElementById("search-input");
  const 按鈕 = document.getElementById("search-btn");
  if (輸入) {
    輸入.addEventListener("input", (e) => {
      目前搜尋關鍵字 = e.target.value;
      渲染首頁(true);
    });
    輸入.addEventListener("keydown", (e) => {
      if (e.key === "Enter") e.preventDefault();
    });
  }
  if (按鈕) {
    按鈕.addEventListener("click", () => 渲染首頁(false));
  }

  document.querySelectorAll(".card[data-space-id]").forEach((el) => {
    const id = el.getAttribute("data-space-id");
    const 開啟 = () => {
      目前空間編號 = id;
      更新導覽狀態();
      渲染();
    };
    el.addEventListener("click", 開啟);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        開啟();
      }
    });
  });
}

function 時間顯示(時間字串) {
  return (時間字串 || "").slice(0, 5);
}

function 渲染詳情() {
  const 空間 = 空間示範資料.find((s) => s.id === 目前空間編號);
  if (!空間) {
    目前空間編號 = null;
    渲染首頁(false);
    return;
  }

  const 相片列 = [...(空間.space_photos || [])].sort((a, b) => {
    if (a.is_primary) return -1;
    if (b.is_primary) return 1;
    return (a.sort_order || 0) - (b.sort_order || 0);
  });
  const 主圖 = 相片列[0];
  const 其餘圖 = 相片列.slice(1, 5);
  const 規則 = 空間.pricing_rules || [];
  const 槽位 = (空間.slot_templates || []).filter((s) => s.is_active);

  根節點.innerHTML = `
    <div class="detail">
      <button type="button" class="detail__back" id="detail-back">${圖示.返回} 返回列表</button>
      <div class="detail__grid">
        <div>
          <div class="detail__photos">
            ${
              主圖
                ? `<img class="detail__hero-img" src="${主圖.url}" alt="${escapeHtml(空間.name)}" />`
                : `<div class="detail__hero-img" style="display:flex;align-items:center;justify-content:center;color:var(--warm-300);">無照片</div>`
            }
            ${
              其餘圖.length
                ? `<div class="detail__thumbs">${其餘圖.map((p) => `<img src="${p.url}" alt="" loading="lazy" />`).join("")}</div>`
                : ""
            }
          </div>
          <h1 class="page-title">${escapeHtml(空間.name)}</h1>
          ${
            空間.address
              ? `<div class="detail__address">${圖示.地點}${escapeHtml(空間.address)}</div>`
              : ""
          }
          <div class="detail__stats">
            ${
              空間.capacity
                ? `<span>${圖示.人數}最多 ${空間.capacity} 人</span>`
                : ""
            }
            ${
              空間.size_sqm
                ? `<span>${圖示.坪數}${空間.size_sqm} 坪</span>`
                : ""
            }
          </div>
          ${
            (空間.facilities || []).length
              ? `<div class="card detail__block">
                  <h2 class="section-title">設施與設備</h2>
                  <div class="detail__facilities">${(空間.facilities || []).map((f) => `<span class="badge">${escapeHtml(f)}</span>`).join("")}</div>
                </div>`
              : ""
          }
          ${
            空間.description
              ? `<div class="card detail__block">
                  <h2 class="section-title">空間介紹</h2>
                  <p class="detail__desc">${escapeHtml(空間.description)}</p>
                </div>`
              : ""
          }
          ${
            規則.length
              ? `<div class="card detail__block">
                  <h2 class="section-title">收費標準</h2>
                  ${規則
                    .map(
                      (r) => `
                    <div class="pricing-row">
                      <span>${時段類型標籤[r.day_type] || r.day_type}</span>
                      <span>${格式化金額(r.price_per_hour)} / 小時</span>
                    </div>
                  `
                    )
                    .join("")}
                </div>`
              : ""
          }
          ${
            空間.booking_mode === "fixed" && 槽位.length
              ? `<div class="card detail__block">
                  <h2 class="section-title">可租借時段</h2>
                  ${槽位
                    .map(
                      (slot) => `
                    <div class="slot-row">
                      <div>
                        <strong>${escapeHtml(slot.label)}</strong>
                        <span style="color:var(--warm-500);margin-left:0.35rem">${時間顯示(slot.start_time)} – ${時間顯示(slot.end_time)}</span>
                      </div>
                      <div style="display:flex;flex-wrap:wrap;gap:0.25rem">
                        ${slot.days.map((d) => `<span class="badge">${星期標籤[d]}</span>`).join("")}
                      </div>
                    </div>
                  `
                    )
                    .join("")}
                </div>`
              : ""
          }
          ${
            空間.profiles
              ? `<div class="card detail__block">
                  <h2 class="section-title">出租方資訊</h2>
                  <div class="owner-box">
                    <div class="owner-avatar">${escapeHtml((空間.profiles.name || "?")[0])}</div>
                    <div>
                      <p class="owner-name">${escapeHtml(空間.profiles.name || "")}</p>
                      ${
                        空間.profiles.phone
                          ? `<p class="owner-phone">${escapeHtml(空間.profiles.phone)}</p>`
                          : ""
                      }
                    </div>
                  </div>
                </div>`
              : ""
          }
        </div>
        <aside class="detail__aside">
          <div class="detail__aside-inner">
            <div class="card detail__block">
              <h2 class="section-title">立即預約</h2>
              <p class="booking-hint">此為靜態預覽頁，無法送出預約。若已部署 Next.js 與 Supabase，請使用完整站台的預約功能。</p>
              <button type="button" class="btn-secondary" id="demo-booking-btn" style="width:100%">了解預約流程（示範）</button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  `;

  document.getElementById("detail-back").addEventListener("click", () => {
    目前空間編號 = null;
    更新導覽狀態();
    渲染();
  });
  document.getElementById("demo-booking-btn").addEventListener("click", () => {
    window.alert("正式環境：登入後可選擇日期與時段，系統會依定價規則計算金額並寫入預約紀錄。");
  });
}

function 更新導覽狀態() {
  if (導覽瀏覽) {
    導覽瀏覽.classList.toggle("site-nav__link--active", 目前空間編號 === null);
  }
}

function 渲染() {
  if (目前空間編號) {
    渲染詳情();
  } else {
    渲染首頁();
  }
}

function 回到首頁(e) {
  if (e) e.preventDefault();
  目前空間編號 = null;
  目前搜尋關鍵字 = "";
  更新導覽狀態();
  渲染();
}

if (導覽首頁) 導覽首頁.addEventListener("click", 回到首頁);
if (導覽瀏覽) 導覽瀏覽.addEventListener("click", 回到首頁);

綁定登入對話框();
渲染導覽認證區();
渲染();
