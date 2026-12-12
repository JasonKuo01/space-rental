-- =====================================================================
-- 退休城邦空間 — 初始資料
-- 分類、設備、全站 FAQ 為正式資料；據點、場地與照片為「範例資料」，
-- 上線前請於管理後台改為實際場地資訊並上傳實景照片。
-- 本檔不建立任何評價資料：評價只能由完成預約的會員撰寫。
-- =====================================================================

-- 分類
insert into public.categories (slug, name, tagline, description, seo_title, seo_description, icon, sort_order) values
('meeting', '會議空間', '專注討論，高效決策', '配備大型螢幕、白板與穩定網路，適合董事會議、專案討論、客戶簡報與面試。', '台北會議室租借｜退休城邦空間', '台北、新北會議室出租，配備投影、白板與高速網路，以小時計費，線上即時預約。', 'presentation', 1),
('workshop', '工作坊空間', '動手做，一起學', '寬敞桌面、可移動桌椅與充足插座，適合手作、繪畫、烘焙示範及各類實作課程。', '工作坊場地租借｜退休城邦空間', '適合手作、藝術、職人課程的工作坊場地，彈性桌椅配置，台北新北線上預約。', 'palette', 2),
('classroom', '課程教室', '專業授課的穩定環境', '教室型座位、投影與麥克風設備齊全，適合企業內訓、證照課程及長期課程。', '教室租借｜課程場地出租｜退休城邦空間', '台北教室租借，提供投影、麥克風與教室型座位，適合企業內訓與證照課程。', 'graduation-cap', 3),
('book-club', '讀書會空間', '安靜溫暖的交流角落', '溫暖燈光與舒適座椅，適合讀書會、分享會、小型社群聚會。', '讀書會場地租借｜退休城邦空間', '溫暖安靜的讀書會與社群聚會空間，台北新北以小時計費，線上即時預約。', 'book-open', 4),
('brand-event', '品牌活動空間', '讓品牌被看見', '具展示動線與拍照背景，適合新品發表、快閃活動、媒體聚會及品牌體驗。', '品牌活動場地租借｜記者會場地｜退休城邦空間', '適合新品發表、快閃店與媒體活動的品牌空間，台北交通便利，提供活動規劃協助。', 'sparkles', 5),
('seminar', '講座及演講空間', '一場好演講的舞台', '劇院型座位、專業音響與講台，適合講座、論壇、發表會與直播。', '講座場地租借｜演講廳出租｜退休城邦空間', '台北講座與演講場地出租，劇院型座位、專業音響與直播設備，線上預約。', 'mic', 6),
('studio', '拍攝及創作空間', '自然光與質感背景', '大面窗自然光、多種質感背景，適合商品攝影、Podcast、影音拍攝與創作。', '攝影棚租借｜拍攝場地出租｜退休城邦空間', '自然光攝影空間與 Podcast 錄音室出租，台北新北以小時計費，即時預約。', 'camera', 7),
('private-party', '私人聚會空間', '與重要的人好好相聚', '附廚房與舒適沙發，適合生日派對、家庭聚會、求婚與小型慶祝活動。', '私人派對場地租借｜聚會空間｜退休城邦空間', '附廚房的私人聚會空間，適合生日派對、家庭聚會與小型慶祝，台北線上預約。', 'party-popper', 8)
on conflict (slug) do nothing;

-- 設備
insert into public.amenities (slug, name, icon, group_name, sort_order) values
('wifi', '高速 Wi-Fi', 'wifi', '基本設備', 1),
('aircon', '獨立空調', 'air-vent', '基本設備', 2),
('restroom', '專屬洗手間', 'bath', '基本設備', 3),
('water', '飲水機', 'glass-water', '基本設備', 4),
('elevator', '無障礙電梯', 'accessibility', '基本設備', 5),
('projector', '投影機與布幕', 'projector', '影音設備', 10),
('tv', '75 吋大型螢幕', 'monitor', '影音設備', 11),
('speaker', '專業音響', 'speaker', '影音設備', 12),
('mic', '無線麥克風', 'mic', '影音設備', 13),
('webcam', '視訊會議設備', 'video', '影音設備', 14),
('livestream', '直播設備', 'radio', '影音設備', 15),
('whiteboard', '白板', 'square-pen', '會議設備', 20),
('flipchart', '海報架', 'presentation', '會議設備', 21),
('movable-tables', '可移動桌椅', 'armchair', '會議設備', 22),
('kitchen', '開放式廚房', 'chef-hot-pot', '餐飲設備', 30),
('coffee', '咖啡機', 'coffee', '餐飲設備', 31),
('fridge', '冰箱', 'refrigerator', '餐飲設備', 32),
('natural-light', '大面採光', 'sun', '空間特色', 40),
('lighting', '攝影燈具', 'lamp', '空間特色', 41),
('backdrop', '拍攝背景布', 'image', '空間特色', 42),
('parking', '鄰近停車場', 'car', '交通', 50),
('mrt', '捷運步行 5 分鐘', 'train-front', '交通', 51)
on conflict (slug) do nothing;

-- 全站常見問題
insert into public.faqs (topic, question, answer, sort_order) values
('booking', '如何預約場地？', '選擇場地後，於預約區塊選擇日期、時段、人數與方案，確認金額後點選「立即預約」，登入會員並填寫聯絡資訊，完成付款即預約成功。系統會寄送確認信至您的 Email。', 1),
('booking', '預約後多久需要完成付款？', '即時預約場地會為您保留時段 15 分鐘，請於時限內完成付款，逾時系統將自動釋放時段。需審核的場地，於場地方核准後 48 小時內完成付款即可。', 2),
('payment', '提供哪些付款方式？', '支援信用卡、ATM 轉帳與超商代碼繳費（依綠界 ECPay、藍新 NewebPay 提供之方式）。公司行號可於預約時填寫統一編號開立發票。', 3),
('cancel', '取消預約可以退款嗎？', '依各場地取消政策辦理。彈性：使用前 24 小時取消全額退款；標準：7 天前全額、3–6 天前退 50%；嚴格：14 天前全額、7–13 天前退 50%。詳見「取消政策」頁面。', 4),
('booking', '可以提早進場布置嗎？', '租借時段即為可使用時間，若需提早進場布置或延後撤場，請將該時間一併納入預約。每筆預約後保留清潔整理時間。', 5),
('space', '可以自備餐點或外燴嗎？', '多數場地可自備餐點，部分場地附有廚房。請於使用後恢復原狀並將垃圾分類。各場地規範請見場地頁面之「租借規範」。', 6),
('space', '現場有人員協助嗎？', '場地提供自助入場指引，並於預約確認信中提供入場方式與聯絡窗口。大型活動可洽詢加購現場服務人員。', 7),
('business', '企業可以長期租用或月結嗎？', '可以。企業長期租用、教育訓練包套或月結請款，請透過「企業合作」頁面填寫需求，專人將於 1–2 個工作天內與您聯繫。', 8)
on conflict do nothing;

-- ===================== 以下為範例據點與場地 =====================
insert into public.locations (slug, name, city, district, address, lat, lng, transit_info, parking_info, sort_order) values
('daan', '退休城邦 大安館', '台北市', '大安區', '台北市大安區復興南路一段（範例地址）', 25.0418, 121.5436, '捷運忠孝復興站 2 號出口步行約 5 分鐘；公車「忠孝復興站」。', '鄰近復興南路公有停車場（步行 3 分鐘）。', 1),
('xinyi', '退休城邦 信義館', '台北市', '信義區', '台北市信義區松仁路（範例地址）', 25.0360, 121.5680, '捷運象山站 1 號出口步行約 6 分鐘。', '大樓地下停車場，依現場收費。', 2),
('banqiao', '退休城邦 板橋館', '新北市', '板橋區', '新北市板橋區縣民大道二段（範例地址）', 25.0136, 121.4628, '捷運／台鐵／高鐵板橋站步行約 4 分鐘。', '板橋車站地下停車場。', 3)
on conflict (slug) do nothing;

with loc as (select id, slug from public.locations)
insert into public.spaces (
  location_id, slug, name, subtitle, summary, description, highlights, area_ping, capacity_min, capacity_max, layouts,
  floor_info, rules, cancellation_policy, base_hourly_price, min_hours, max_hours, buffer_minutes, lead_hours,
  instant_book, status, is_featured, popularity_score, seo_title, seo_description, published_at
) values
((select id from loc where slug='daan'), 'daan-light-room', '光之會議室', '大面採光的精品會議空間',
 '12 人精品會議室，整面落地窗與實木長桌，適合董事會議、客戶簡報與策略工作坊。',
 '位於大安區巷弄內的安靜會議空間，整面落地窗引入柔和自然光，搭配北歐實木長桌與人體工學椅。配備 75 吋螢幕、視訊會議設備與白板，讓每一場討論都專注而舒適。',
 array['整面落地窗自然採光', '75 吋螢幕＋視訊設備', '捷運 5 分鐘'], 15, 4, 12,
 '[{"name":"會議型","capacity":12},{"name":"U 字型","capacity":10}]', '3 樓（有電梯）',
 E'1. 場地內禁止吸菸、明火及使用酒精類飲品（經同意者除外）。\n2. 請於租借時段內完成進場與撤場。\n3. 請維持環境整潔，垃圾請分類。\n4. 設備若有損壞，將依實際維修費用求償。',
 'moderate', 800, 2, 12, 30, 12, true, 'published', true, 120,
 '光之會議室｜大安區會議室租借｜退休城邦空間', '大安區 12 人精品會議室，落地窗自然光、75 吋螢幕與視訊設備，捷運忠孝復興站 5 分鐘，線上即時預約。', now()),
((select id from loc where slug='daan'), 'daan-atelier', '職人工作坊', '寬敞桌面的實作教室',
 '24 人工作坊空間，6 張大型實木工作桌與水槽，適合手作、繪畫、花藝與烘焙示範課程。',
 '專為實作課程設計的工作坊空間。6 張可自由組合的大型工作桌、充足插座與水槽，搭配軌道燈與可拍攝的展示牆，讓講師專心教學、學員盡情創作。',
 array['6 張大型工作桌', '附水槽與備料區', '可移動桌椅'], 28, 8, 24,
 '[{"name":"工作坊型","capacity":24},{"name":"教室型","capacity":30}]', '2 樓（有電梯）',
 E'1. 使用顏料、黏土等材料請鋪設防護墊。\n2. 水槽禁止倒入油脂與固體廢料。\n3. 結束後請恢復桌椅配置。',
 'moderate', 1200, 3, 12, 60, 24, true, 'published', true, 95,
 '職人工作坊｜台北工作坊場地租借｜退休城邦空間', '大安區 24 人工作坊場地，大型工作桌與水槽，適合手作、花藝、烘焙課程，線上預約。', now()),
((select id from loc where slug='xinyi'), 'xinyi-forum-hall', '城邦講堂', '60 人劇院型講座空間',
 '60 人講座空間，專業音響、雙投影與直播設備，適合講座、論壇、新書發表與企業說明會。',
 '挑高 3.6 米的講座空間，可依活動彈性配置劇院型、教室型或圓桌型座位。配備雙投影幕、專業音響、4 支無線麥克風與直播設備，並設有獨立休息室與報到區。',
 array['挑高 3.6 米', '雙投影＋直播設備', '獨立報到區'], 55, 20, 60,
 '[{"name":"劇院型","capacity":60},{"name":"教室型","capacity":40},{"name":"圓桌型","capacity":36}]', '5 樓（有電梯）',
 E'1. 活動音量請控制於 80 分貝以下。\n2. 布置請勿使用釘子、強力膠帶。\n3. 餐飲請於指定區域享用。',
 'strict', 2800, 3, 12, 60, 48, false, 'published', true, 150,
 '城邦講堂｜信義區講座場地租借｜退休城邦空間', '信義區 60 人講座場地，專業音響與直播設備，適合論壇、發表會與企業說明會，線上預約。', now()),
((select id from loc where slug='xinyi'), 'xinyi-gallery', '白盒子展演空間', '品牌活動與快閃展覽',
 '40 人白色展演空間，簡潔牆面與軌道燈，適合品牌發表、快閃店、展覽與媒體聚會。',
 '純白牆面與水泥地坪構成的極簡展演空間，配備可調式軌道燈與展示台，臨街大面玻璃讓活動自然被看見。適合品牌新品發表、快閃活動與小型展覽。',
 array['臨街大面玻璃', '可調式軌道燈', '展示台與層架'], 40, 10, 40,
 '[{"name":"站立型","capacity":40},{"name":"展覽型","capacity":30}]', '1 樓臨街',
 E'1. 牆面張貼請使用無痕膠。\n2. 大型道具進出請事先告知。\n3. 活動結束需恢復原狀。',
 'moderate', 2200, 4, 12, 60, 48, true, 'published', false, 70,
 '白盒子展演空間｜品牌活動場地｜退休城邦空間', '信義區臨街白色展演空間，適合新品發表、快閃店與展覽，軌道燈與展示台齊全，線上預約。', now()),
((select id from loc where slug='daan'), 'daan-reading-nook', '書房讀書會', '溫暖書牆的交流角落',
 '16 人溫暖書房，整面書牆與舒適沙發，適合讀書會、分享會與小型社群聚會。',
 '被整面書牆包圍的溫暖空間，暖色燈光、舒適沙發與長桌兼具，提供咖啡機與茶具。無論是讀書會、心得分享或社群小聚，都能在這裡自在交流。',
 array['整面書牆', '咖啡機與茶具', '沙發＋長桌'], 14, 4, 16,
 '[{"name":"圍坐型","capacity":16},{"name":"長桌型","capacity":12}]', '3 樓（有電梯）',
 E'1. 書牆藏書可現場閱讀，請勿攜出。\n2. 請保持輕聲交談。',
 'flexible', 600, 2, 8, 30, 6, true, 'published', true, 110,
 '書房讀書會｜台北讀書會場地｜退休城邦空間', '大安區 16 人書房空間，整面書牆與咖啡機，適合讀書會、分享會，每小時 NT$600 起。', now()),
((select id from loc where slug='banqiao'), 'banqiao-classroom', '板橋教室 A', '教育訓練與證照課程',
 '36 人標準教室，投影、麥克風與教室型座位，緊鄰板橋車站，適合企業內訓與證照課程。',
 '板橋車站步行 4 分鐘的標準教室，教室型座位、雙白板、投影與麥克風一應俱全，適合企業教育訓練、證照課程及長期班級。提供長期租用優惠。',
 array['板橋站步行 4 分鐘', '教室型 36 人', '長期租用優惠'], 32, 10, 36,
 '[{"name":"教室型","capacity":36},{"name":"分組型","capacity":30}]', '7 樓（有電梯）',
 E'1. 教室內禁止飲食（飲水除外）。\n2. 課程結束請關閉設備電源。',
 'moderate', 1000, 3, 12, 30, 24, true, 'published', false, 80,
 '板橋教室租借｜新北教育訓練場地｜退休城邦空間', '板橋車站 4 分鐘的 36 人教室，投影與麥克風齊全，適合企業內訓與證照課程，線上預約。', now()),
((select id from loc where slug='banqiao'), 'banqiao-studio', '日光攝影棚', '自然光拍攝與 Podcast',
 '20 坪自然光攝影棚，多種質感背景與燈具，附 Podcast 錄音角，適合商品攝影與影音創作。',
 '三面採光的攝影空間，備有白、灰、米三色背景紙與木質、磁磚等質感場景，提供 LED 持續燈、柔光箱與 Podcast 錄音桌，讓創作者一站完成拍攝。',
 array['三面自然採光', '多種質感背景', 'Podcast 錄音角'], 20, 1, 10,
 '[{"name":"拍攝型","capacity":10}]', '9 樓（有電梯）',
 E'1. 燈具使用後請歸位。\n2. 背景紙使用超過 1 公尺需另行計費。',
 'flexible', 900, 2, 10, 30, 6, true, 'published', false, 60,
 '日光攝影棚｜新北攝影棚租借｜退休城邦空間', '板橋三面採光攝影棚，多種背景與燈具，附 Podcast 錄音角，每小時 NT$900 起。', now()),
((select id from loc where slug='xinyi'), 'xinyi-kitchen-lounge', '城邦客廳', '附廚房的私人聚會空間',
 '20 人客廳式空間，開放式廚房、餐桌與沙發區，適合生日派對、家庭聚會與小型慶祝。',
 '如同朋友家客廳般的溫馨空間，開放式中島廚房配有烤箱與電磁爐，大長桌與 L 型沙發區，另提供投影與音響，適合派對、聚餐、求婚與小型慶祝活動。',
 array['開放式中島廚房', '投影＋音響', '客廳式沙發區'], 25, 4, 20,
 '[{"name":"派對型","capacity":20},{"name":"餐敘型","capacity":14}]', '6 樓（有電梯）',
 E'1. 22:00 後請降低音量。\n2. 廚房使用後請清潔器具。\n3. 禁止施放煙火與使用亮片、彩帶噴罐。',
 'moderate', 1500, 3, 8, 60, 24, true, 'published', true, 130,
 '城邦客廳｜台北私人派對場地｜退休城邦空間', '信義區附廚房的 20 人聚會空間，適合生日派對、家庭聚會與求婚，線上即時預約。', now())
on conflict (slug) do nothing;

-- 分類對應
insert into public.space_categories (space_id, category_id)
select s.id, c.id from (values
  ('daan-light-room', 'meeting'), ('daan-light-room', 'book-club'),
  ('daan-atelier', 'workshop'), ('daan-atelier', 'classroom'),
  ('xinyi-forum-hall', 'seminar'), ('xinyi-forum-hall', 'classroom'), ('xinyi-forum-hall', 'brand-event'),
  ('xinyi-gallery', 'brand-event'), ('xinyi-gallery', 'studio'),
  ('daan-reading-nook', 'book-club'), ('daan-reading-nook', 'private-party'), ('daan-reading-nook', 'meeting'),
  ('banqiao-classroom', 'classroom'), ('banqiao-classroom', 'meeting'), ('banqiao-classroom', 'seminar'),
  ('banqiao-studio', 'studio'),
  ('xinyi-kitchen-lounge', 'private-party'), ('xinyi-kitchen-lounge', 'workshop')
) v(space_slug, cat_slug)
join public.spaces s on s.slug = v.space_slug
join public.categories c on c.slug = v.cat_slug
on conflict do nothing;

-- 設備對應
insert into public.space_amenities (space_id, amenity_id)
select s.id, a.id from (values
  ('daan-light-room', array['wifi','aircon','restroom','water','elevator','tv','webcam','whiteboard','coffee','natural-light','mrt']),
  ('daan-atelier', array['wifi','aircon','restroom','water','elevator','projector','whiteboard','movable-tables','fridge','mrt']),
  ('xinyi-forum-hall', array['wifi','aircon','restroom','water','elevator','projector','speaker','mic','webcam','livestream','flipchart','mrt','parking']),
  ('xinyi-gallery', array['wifi','aircon','restroom','speaker','mic','lighting','natural-light','mrt']),
  ('daan-reading-nook', array['wifi','aircon','restroom','water','elevator','tv','coffee','mrt']),
  ('banqiao-classroom', array['wifi','aircon','restroom','water','elevator','projector','mic','whiteboard','movable-tables','mrt','parking']),
  ('banqiao-studio', array['wifi','aircon','restroom','natural-light','lighting','backdrop','mic','mrt']),
  ('xinyi-kitchen-lounge', array['wifi','aircon','restroom','elevator','projector','speaker','kitchen','coffee','fridge','mrt'])
) v(space_slug, amenity_slugs)
join public.spaces s on s.slug = v.space_slug
join public.amenities a on a.slug = any (v.amenity_slugs)
on conflict do nothing;

-- 照片（範例圖片，上線前請替換為實景攝影）
insert into public.space_photos (space_id, url, alt, sort_order, is_cover)
select s.id, 'https://images.unsplash.com/' || v.photo || '?auto=format&fit=crop&w=1600&q=80', s.name || '｜' || v.alt, v.ord, v.ord = 0
from (values
  ('daan-light-room', 'photo-1497366811353-6870744d04b2', '會議桌與落地窗', 0),
  ('daan-light-room', 'photo-1517502884422-41eaead166d4', '會議室全景', 1),
  ('daan-light-room', 'photo-1431540015161-0bf868a2d407', '會議設備', 2),
  ('daan-atelier', 'photo-1515187029135-18ee286d815b', '工作坊進行中', 0),
  ('daan-atelier', 'photo-1522071820081-009f0129c71c', '工作桌', 1),
  ('daan-atelier', 'photo-1524758631624-e2822e304c36', '空間一隅', 2),
  ('xinyi-forum-hall', 'photo-1505373877841-8d25f7d46678', '講堂全景', 0),
  ('xinyi-forum-hall', 'photo-1540575467063-178a50c2df87', '講座進行', 1),
  ('xinyi-forum-hall', 'photo-1524178232363-1fb2b075b655', '座位區', 2),
  ('xinyi-gallery', 'photo-1511578314322-379afb476865', '展演空間', 0),
  ('xinyi-gallery', 'photo-1492684223066-81342ee5ff30', '活動現場', 1),
  ('daan-reading-nook', 'photo-1507842217343-583bb7270b66', '書牆', 0),
  ('daan-reading-nook', 'photo-1481277542470-605612bd2d61', '閱讀區', 1),
  ('banqiao-classroom', 'photo-1577412647305-991150c7d163', '教室', 0),
  ('banqiao-classroom', 'photo-1519389950473-47ba0277781c', '分組討論', 1),
  ('banqiao-studio', 'photo-1554048612-b6a482bc67e5', '攝影棚', 0),
  ('banqiao-studio', 'photo-1598387993441-a364f854c3e1', '錄音角', 1),
  ('xinyi-kitchen-lounge', 'photo-1556911220-bff31c812dba', '中島廚房', 0),
  ('xinyi-kitchen-lounge', 'photo-1586023492125-27b2c045efd7', '客廳沙發區', 1),
  ('xinyi-kitchen-lounge', 'photo-1493809842364-78817add7ffb', '餐敘空間', 2)
) v(space_slug, photo, alt, ord)
join public.spaces s on s.slug = v.space_slug
where not exists (select 1 from public.space_photos p where p.space_id = s.id);

-- 營業時間：每日 08:00–22:00（講堂 09:00–21:00、客廳週末至 24:00）
insert into public.space_opening_hours (space_id, weekday, open_time, close_time)
select s.id, d,
  case when s.slug = 'xinyi-forum-hall' then '09:00'::time else '08:00'::time end,
  case when s.slug = 'xinyi-forum-hall' then '21:00'::time
       when s.slug = 'xinyi-kitchen-lounge' and d in (5, 6) then '23:59:59'::time
       else '22:00'::time end
from public.spaces s cross join generate_series(0, 6) d
on conflict do nothing;

-- 租借方案
insert into public.space_plans (space_id, name, description, plan_type, price_weekday, price_weekend, price_evening, package_start, package_end, sort_order)
select s.id, v.name, v.descr, v.ptype, v.wd, v.we, v.ev, v.ps::time, v.pe::time, v.ord
from (values
  ('daan-light-room', '計時方案', '依實際使用時數計費，最少 2 小時', 'hourly', 800, 1000, 900, null, null, 0),
  ('daan-light-room', '半日方案', '09:00–13:00 四小時，含咖啡茶水', 'package', 2800, 3400, null, '09:00', '13:00', 1),
  ('daan-light-room', '全日方案', '09:00–18:00 九小時，含咖啡茶水', 'package', 5800, 7200, null, '09:00', '18:00', 2),
  ('daan-atelier', '計時方案', '最少 3 小時', 'hourly', 1200, 1500, 1300, null, null, 0),
  ('daan-atelier', '全日方案', '09:00–18:00', 'package', 9000, 11000, null, '09:00', '18:00', 1),
  ('xinyi-forum-hall', '計時方案', '最少 3 小時', 'hourly', 2800, 3500, null, null, null, 0),
  ('xinyi-forum-hall', '半日方案', '09:00–13:00 或 13:00–17:00', 'package', 10000, 12500, null, '09:00', '13:00', 1),
  ('xinyi-forum-hall', '下午半日方案', '13:00–17:00', 'package', 10000, 12500, null, '13:00', '17:00', 2),
  ('xinyi-forum-hall', '全日方案', '09:00–18:00', 'package', 19800, 24800, null, '09:00', '18:00', 3),
  ('xinyi-gallery', '計時方案', '最少 4 小時', 'hourly', 2200, 2800, null, null, null, 0),
  ('xinyi-gallery', '全日方案', '10:00–22:00 十二小時', 'package', 22000, 28000, null, '10:00', '22:00', 1),
  ('daan-reading-nook', '計時方案', '最少 2 小時', 'hourly', 600, 750, 700, null, null, 0),
  ('banqiao-classroom', '計時方案', '最少 3 小時', 'hourly', 1000, 1200, 1100, null, null, 0),
  ('banqiao-classroom', '全日方案', '09:00–17:00', 'package', 6800, 8200, null, '09:00', '17:00', 1),
  ('banqiao-studio', '計時方案', '最少 2 小時', 'hourly', 900, 1100, null, null, null, 0),
  ('xinyi-kitchen-lounge', '計時方案', '最少 3 小時', 'hourly', 1500, 1800, 1700, null, null, 0),
  ('xinyi-kitchen-lounge', '晚間派對方案', '18:00–22:00 四小時', 'package', 6000, 7000, null, '18:00', '22:00', 1)
) v(space_slug, name, descr, ptype, wd, we, ev, ps, pe, ord)
join public.spaces s on s.slug = v.space_slug
where not exists (select 1 from public.space_plans p where p.space_id = s.id);

-- 場地專屬 FAQ
insert into public.faqs (space_id, topic, question, answer, sort_order)
select s.id, 'space', v.q, v.a, v.ord from (values
  ('daan-light-room', '視訊會議設備支援哪些軟體？', '支援 Google Meet、Microsoft Teams、Zoom，以 USB 連接筆電即可使用鏡頭與麥克風。', 1),
  ('daan-light-room', '可以提供飲料嗎？', '提供咖啡機與茶包，半日及全日方案另含瓶裝水。', 2),
  ('xinyi-forum-hall', '直播設備包含哪些？', '包含 2 台 4K 攝影機、導播機與穩定有線網路，可推流至 YouTube、Facebook。需技術人員協助請洽詢。', 1),
  ('xinyi-forum-hall', '為什麼需要審核？', '講堂多為大型活動，場地方需確認活動內容與人數後再開放付款，通常於 1 個工作天內回覆。', 2),
  ('xinyi-kitchen-lounge', '廚房有哪些設備？', '電磁爐、烤箱、微波爐、冰箱、餐具與基本調味料。', 1),
  ('banqiao-studio', '可以帶寵物拍攝嗎？', '可以，請於預約備註註明，並自備清潔用品。', 1)
) v(space_slug, q, a, ord)
join public.spaces s on s.slug = v.space_slug
where not exists (select 1 from public.faqs f where f.space_id = s.id);
