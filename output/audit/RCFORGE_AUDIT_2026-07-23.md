# RCForge 全站审查报告

审查日期：2026-07-23  
审查范围：25 个 HTML 页面、6 个 JavaScript 文件、3 个 CSS 文件、98 条商品数据、站内静态资源、外部图片、SEO 配置、购物与账户流程、政策声明和基础无障碍实现。

## 结论

当前项目适合作为静态演示，但不应按现状上线收单。最优先的阻断项是域名指向错误站点、结账与订单确认流程断开、隐私请求实际未送达、政策声明与实现不一致，以及全站无障碍基础结构缺失。

## 已确认正常

- 25 个 HTML 页面均存在。
- 98 条商品记录可正常解析；商品 ID 和 SKU 唯一。
- 143 个本地 HTML/CSS/JS/JSON/图片/XML/TXT 资源通过本地 HTTP 服务请求时全部返回 200。
- 6 个 JavaScript 文件均通过 `node --check`。
- `products.json` 是有效 JSON，98 条记录引用的本地图片均存在。
- 7 天退换货窗口在主要页面和政策中保持一致，没有发现 30 天表述。
- CSS 包含 `prefers-reduced-motion: reduce`。
- 页面具备 1440、1199、1023、767、479px 等响应式断点。

## 上线阻断问题

### P0-01：生产域名指向无关网站

从当前环境访问 `https://rcforge.com/` 返回 200，但页面标题是“爱游戏体育官方网站首页-爱游戏(中国)”，不是 RCForge。项目的 sitemap、canonical、Open Graph、Product JSON-LD、Organization JSON-LD 和图片 URL 均写死到该域名。

相关位置：

- `sitemap.xml`
- `assets/js/seo.js:27`
- `assets/js/seo.js:74`
- `assets/js/seo.js:80`
- `assets/js/seo.js:102`

影响：搜索引擎、分享平台和结构化数据会把 RCForge 与错误站点关联。发布前必须确认域名所有权、DNS 和部署目标，或统一替换为真实域名。

### P0-02：结账、税费、运费和订单确认没有真正连通

- `STATE_TAX_RATES` 已定义，但没有任何读取逻辑。
- 购物车与结账都固定使用 7.5% 税率。
- 购物车和结账对所有金额一律显示免费配送。
- 政策写明美国订单满 $50 免费、未满收 $6.99，并支持付费加急和国际配送；结账页没有配送方式或国家字段。
- 本地 `/checkout` 只清空购物车并返回订单号，没有保存订单。
- 提交成功后跳转到 `/account.html?tab=orders`，没有进入现有的 `thank-you.html`。
- 访客结账后进入账户页会被登录守卫重定向到登录页。

相关位置：

- `assets/js/cart.js:5`
- `assets/js/cart.js:72`
- `assets/js/cart.js:139`
- `assets/js/cart.js:204`
- `assets/js/api.js:218`
- `policies/faq.html:36`
- `policies/shipping.html:35`

实际脚本验证：两个不同变体加入购物车后可以存在，但结账会清空购物车，`rcforge_orders` 仍为 `null`。

### P0-03：隐私请求和 GPC 声明没有实际实现

- “Do Not Sell” 表单调用的是本地 `/contact` stub；它直接返回成功，不保存也不发送请求。
- 页面随后向用户显示“请求已提交”，但公司不会收到任何内容。
- 隐私政策和 Do Not Sell 页面声称会自动识别并遵守 GPC；代码中没有 `navigator.globalPrivacyControl` 或等价逻辑。
- 页面声称会设置 cookie 保存退出偏好，实际写入的是 `localStorage`。
- GA 代码一旦填入真实 ID，会在 DOMContentLoaded 时加载，不会检查用户是否接受或拒绝非必要 cookie。

相关位置：

- `policies/do-not-sell.html:113`
- `policies/privacy.html:95`
- `policies/do-not-sell.html:53`
- `assets/js/api.js:269`
- `assets/js/seo.js:7`

影响：这是生产环境的合规阻断项。不要在没有真实后端、可追踪工单和同意门控的情况下显示“已提交”。

### P0-04：无障碍声明与实际页面明显不一致

静态扫描确认：

- 25/25 页面没有 `<main>` landmark。
- 61 个表单控件没有可程序化关联的 label。
- 5 个页面静态 HTML 中没有 H1：账户、Bundles、Contact、Learn、Product。
- 10 个政策页面的账户图标链接没有可访问名称；购物车图标的可访问名称可能只剩计数“0”。
- 55 个静态 `div`/`span` 被直接当作点击控件；另有支付方式、商品变体、图片缩略图等动态非语义控件。
- 没有发现任何实际 `aria-*`、`role` 或 `tabindex` 属性；出现这些词的唯一位置是无障碍政策本身。
- 没有 Escape 关闭、焦点圈定、菜单 `aria-expanded` 或动态消息 `aria-live`。
- `--ash` 在暗色背景上的对比度约 2.43–2.91:1；红色文字在暗色背景上约 3.33–3.99:1，低于普通文本 4.5:1。

但 `policies/accessibility.html:30-83` 声称所有交互可键盘访问、所有表单有标签、错误通过 aria-live 宣告、使用 ARIA landmarks、所有焦点可见并满足 4.5:1。这些声明目前不成立。

## 高优先级问题

### P1-01：订单确认页可自行制造假订单

直接访问 `thank-you.html` 会保存 `RCF-UNKNOWN / $0.00` 订单；刷新会重复插入。任何人也可以通过 `?order=...&total=...` 在本地账户历史中制造任意订单。

相关位置：`thank-you.html:105-121`

### P1-02：购物车不能正确区分同一商品的不同变体

加入 Red 和 Blue 两个变体后，两个条目都用 `productId` 作为更新/删除键。点击任意条目的数量按钮都会命中第一个相同 productId 的条目。

相关位置：

- `assets/js/api.js:192`
- `assets/js/cart.js:55`
- `assets/js/app.js:206`

应为每个购物车条目生成稳定的 `itemId`，或使用 `productId + variant` 组合键。

### P1-03：评价区数据互相矛盾，并存在 HTML 注入风险

- 商品标题区显示商品数据中的评分和评价数量。
- 评价摘要固定显示“— / 0 reviews”，下方却固定展示 3 条评价和固定百分比分布。
- 用户提交评价只插入当前 DOM，不持久化、不调用 reviews API。
- 作者和评价正文未经转义直接写入 `innerHTML`。

相关位置：

- `product.html:104`
- `product.html:119`
- `product.html:253`
- `product.html:341`

如果以后把 API 内容直接接入同样的模板，未转义的远端数据会升级为持久型 XSS 风险。

### P1-04：SEO 和社交分享实现不能可靠工作

- Open Graph、Twitter Card 和 canonical 全由客户端 JavaScript 注入；大多数分享抓取器不会执行 JavaScript。
- 默认 OG 图片 `assets/images/og-default.jpg` 不存在。
- Organization logo `assets/images/logo.png` 不存在。
- Product 页面先由 `seo.js` 写入通用 “Product” 元信息，之后才更新 `document.title`。
- Product schema wrapper 在注册原始 `loadProduct` 监听器之后才替换函数，因此实际 DOMContentLoaded 仍调用旧函数，商品 JSON-LD 不会被注入。
- sitemap 没有任何 98 个商品详情 URL。
- 10 个政策页面缺少静态 meta description。
- 登录和注册页没有 noindex。

相关位置：

- `assets/js/seo.js:24`
- `assets/js/seo.js:133`
- `product.html:365`
- `sitemap.xml`

### P1-05：Learn/Article 有失效图片和重复正文

以下两个 Unsplash photo ID 在 600px 和 800px URL 上均返回 404：

- `photo-1572981779307-38b8cabad240`
- `photo-1609592424823-1a1ddb5d7c5e`

它们影响 Beginner Tools 和 Battery Safety 的列表卡片与文章页。文章渲染还会先输出第一段，再遍历全部 sections，因此第一节正文重复一次。

相关位置：

- `learn.html:85`
- `learn.html:103`
- `article.html:173`
- `article.html:200`
- `article.html:222`

### P1-06：商品图片并非 98 个唯一内容

98 个引用路径只有 96 个唯一内容哈希。以下三张文件内容完全相同：

- `rcf_rcf_025.jpg`
- `rcf_rcf_089.jpg`
- `rcf_bundle_001.jpg`

它们分别被用于 Ultimate Maintenance Kit、RC Boat Maintenance Tool Kit 和 Bundle。另有两个商品共用名称“RC Ultimate Maintenance Kit”。

此外，图片来自 Amazon/Bing/Walmart，部分图片含第三方品牌或营销文案。上线前需要逐张确认版权许可、商品对应关系和品牌使用权；“抓取到的真实图片”不等于“可商用图片”。

### P1-07：政策、文案和实际能力不一致

- “满 $50 免费配送”与代码中“全部免费”冲突。
- 国际配送政策与只支持美国州/ZIP 的结账页冲突。
- FAQ 宣称账户支持保存地址和积分；地址按钮只跳到结账页，积分系统不存在。
- 无障碍、GPC、隐私请求等政策存在具体但未实现的承诺。
- 联系电话 `(720) 555-0142` 明显是占位号码；地址、邮箱、社交账号和“Denver warehouse”等信息也需要由企业确认。
- 首页显示 4.9 平均评分，数据简单平均约为 4.61、按评价数加权约为 4.66。
- 首页显示 “Starting Kits $99”，Bundle 最低价格实际为 $59.99。

### P1-08：账户页的地址、密码和删除功能未完成

- “Add Address” 只是跳转到 checkout；空购物车时又会被重定向到 cart。
- 修改密码字段没有提交逻辑。
- 删除账户按钮只显示“Contact support”提示。
- API 声明了 addresses、password update、verify email 端点，但本地处理器没有实现。

### P1-09：移动端存在明确的重排风险

根据 CSS 可确认：

- `.wishlist-grid` 始终为 4 列，没有任何移动断点覆盖。
- 搜索结果固定宽 360px，展开输入框固定宽 200px；320–375px 视口容易溢出或被 `body { overflow-x: hidden }` 裁切。
- 政策表格没有横向滚动容器，在窄屏会被裁切。
- Review summary 没有移动端纵向重排。

这些属于代码可推断问题；由于浏览器连接被阻断，本轮没有取得视觉截图，仍需真实视口复核。

## 中优先级问题

### P2-01：图片体积和文件类型需要清理

- 商品媒体目录共有 106 个文件，约 25.85 MB。
- 最大单图 3.51 MB；另有 3.06 MB、1.78 MB、1.38 MB 文件。
- 36 个 `.jpg` 文件的真实编码是 WebP 或 PNG，扩展名与内容不一致。
- 7 个被引用的商品图短边低于 400px；`rcf_rcf_019.jpg` 为 1400×301，使用正方形 `object-fit: cover` 时会严重裁切。
- 8 个额外 PNG/WebP 文件没有被商品数据引用。

建议统一输出真实 WebP/AVIF/JPEG 扩展名，生成列表缩略图和详情图两个尺寸，并保留原图作为离线源文件。

### P2-02：桌面端心愿单入口缺失

所有 `/wishlist.html` 链接都只在移动菜单中。桌面顶部导航和 footer 没有直接入口；桌面用户收藏后不容易找到心愿单。

### P2-03：键盘与兼容性问题

- `toggleWishlist()` 和 `switchTab()` 依赖未作为参数传入的全局 `event`；这不是跨浏览器可靠写法。
- Shop 下拉菜单只使用 `:hover` 展开，没有 `:focus-within`。
- 搜索结果没有键盘上下选择、listbox 语义或结果数量播报。
- Cart drawer 和移动菜单不会把焦点移入、圈定或恢复。

### P2-04：错误和加载状态不完整

- 无效商品 ID 会抛错并让骨架屏长期停留。
- Contact、Newsletter、Do Not Sell、Search 等流程缺少 `.catch` 和恢复按钮逻辑。
- Product 无 ID 时直接跳转；无效 ID 没有友好 404 状态。
- 远端图片失败没有本地 fallback。

### P2-05：Apple 社交登录按钮缺少文字

登录和注册页的 Apple 按钮只有图标，按钮本身没有可访问名称；Google 按钮有文字。两种社交登录当前都只显示 “coming soon”。

## 流程健康度

1. 首页与全局导航：需改进。基础内容完整，但域名、统计文案、桌面心愿单入口和可访问导航存在问题。
2. Shop、搜索与筛选：需改进。基础逻辑存在，但错误状态、键盘支持和筛选 URL 状态不完整。
3. 商品详情与评价：高风险。评分展示矛盾、评价不持久化、HTML 注入、schema 未执行。
4. 购物车与抽屉：高风险。基础增删可用，但不同变体会更新错误条目。
5. Checkout：阻断。税费、运费、国际配送、支付校验、订单保存和成功跳转均未完成。
6. Thank-you 与订单历史：阻断。结账不会进入该页，直接访问却会制造假订单。
7. 登录、注册与账户：演示级。认证和社交登录是 stub，地址、密码、删除功能未完成。
8. Wishlist：需改进。可保存本地商品，但桌面入口缺失，移动网格没有响应式覆盖。
9. Learn 与文章：高风险。两组图片 404，首段内容重复，动态社交元信息不正确。
10. 政策与合规：阻断。7 天窗口一致，但无障碍、GPC、隐私请求和配送承诺与实现不一致。
11. SEO 与域名：阻断。域名当前属于错误内容，分享资源缺失，商品 sitemap 与 schema 不完整。
12. 本地资源完整性：基本正常。143 个本地资源均返回 200，但图片质量、编码和唯一性需要清理。

## 建议修复顺序

1. 确认真实域名、企业联系方式、仓库地址、邮箱和社交账号。
2. 把 checkout → order persistence → thank-you → account orders 串成一个真实流程，并统一税费、运费和国际配送规则。
3. 为 Contact、Newsletter、Do Not Sell、Password Reset 等表单接入真实后端；在此之前不要显示虚假成功。
4. 修复 GPC、cookie consent 门控及所有政策与实现不一致项，并请合规律师复核政策文本。
5. 完成全站语义 HTML、labels、键盘交互、焦点管理、ARIA 动态提示和颜色对比。
6. 修复购物车变体键、评价数据模型、文章重复内容和失败状态。
7. 重做静态可抓取 SEO 元信息、商品 sitemap、真实 OG/logo 资源和 Product JSON-LD。
8. 替换 404、重复、错配或未授权图片，并完成图片压缩与格式清理。
9. 用真实浏览器补跑桌面 1440px、平板 768px、移动 375px/320px 的视觉与键盘审查。

## 证据限制

Opera Browser Connector 未连接，提示需要在 Opera 中开启 “Allow AI connection” 并登录。因此本轮无法保存真实桌面/移动流程截图，也没有声称完成像素级视觉审查。以上结果来自当前代码、数据、HTTP 请求、资源哈希、图片尺寸/编码和可重复的本地流程脚本。真实浏览器的布局、控制台、网络 waterfall、Tab 顺序和读屏行为仍需补测。
