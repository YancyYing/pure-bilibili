# 纯净站隐私说明 · Pure Bilibili Privacy Policy

适用版本 v1.0　·　[English](#english)

纯净站在 B 站首页提供简洁搜索和可选的个人列表。扩展没有开发者运营的数据服务器、广告、分析脚本或远程执行代码。开发者不会收到你的账号信息、搜索词、列表、观看记录或登录凭据。扩展使用你已有的 B 站会话，按下面的方式与 B 站通信。

## 使用哪些数据

| 你的操作 | 数据和用途 |
| --- | --- |
| 打开首页 | 打包在扩展内的脚本检查当前路径和页面结构，按偏好调整显示。原站仍可能照常加载内容。 |
| 提交首页搜索 | 关键词作为网址参数提交给 B 站搜索。该网址可能进入浏览器历史和 B 站记录。扩展不会另外保存搜索历史。 |
| 打开动态、收藏、历史记录或稍后再看 | 浏览器向 B 站接口发出带站点会话的 HTTPS 请求。按功能需要处理登录状态、账号标识、作者、标题和正文、收藏夹、内容标识、链接、时间、播放量和观看进度。封面和头像从站点图片服务加载。这里的历史是 B 站账号的观看记录。 |
| 在收藏里搜索 | 按需翻页读取自建收藏夹，关键词在本机匹配标题和 UP 主。扩展不会把这个筛选词作为查询参数发给服务器。 |
| 取消收藏或移出稍后再看 | 点击 × 只展开选项。再次确认才从当前网页可读的 Cookie 中提取防伪令牌 bili_jct，连同相应条目和必要的收藏夹标识发送给 B 站。操作会改变 B 站账号上的数据。 |
| 调整偏好 | 通过 chrome.storage.local 在本机保存布局、四个入口的开关、主题、动态分类及顺序和排序方式。扩展未启用跨设备同步。 |

## 留存和控制

- 只有 storage 扩展权限。内容脚本匹配 www.bilibili.com 首页和首页参数形式。扩展不申请 Chrome 的历史记录、标签页或 Cookie 管理权限。登录按站点流程进行，扩展不要求输入密码。
- 列表和筛选词只在当前面板内使用，收起或切换面板会清空相应列表和筛选词。扩展不会把站点令牌、账号标识、搜索词或列表写入扩展存储。页面界面显示在 B 站网页中，浏览器及网站的缓存和数据留存各自独立。
- 站内搜索、登录、内容跳转和列表操作涉及 B 站及其图片服务，包括 bilibili.com 和 hdslb.com。正常网络请求会携带 IP 地址等连接信息。B 站按其隐私规则处理这些访问。
- 可以关闭各入口、选择「只搜不逛」或「原样」，也可卸载扩展移除其本机设置。站点保存的收藏、稍后再看、历史及账号设置需在 B 站管理，卸载不能撤销已确认的站点操作。
- 数据仅用于上述用户可见功能。扩展不销售或出租数据，不用于广告、画像、信用评估、贷款、训练模型或人工审阅。数据使用遵守 Chrome 应用商店的有限使用要求。

## 联系

可通过项目的 Issues 或商店支持入口询问隐私问题。请勿在公开反馈中附上账号、Cookie、令牌、真实列表或未经遮挡的截图。涉及敏感问题时，请先询问私密联系渠道。隐私处理变化将在此说明中公布。

## English

Pure Bilibili v1.0 simplifies the Bilibili home page. No developer-operated data service, analytics, ads or remote executable code is used. The developer receives no account data, credentials, search terms, lists or viewing records.

- A packaged content script checks the home page path and structure to apply your preferences. The original site can still load resources. The interface appears inside the site.
- Submitting the main search sends the term in a Bilibili search URL. The browser and Bilibili may retain that URL. Searching within favorites matches titles and creators locally, fetching folder pages as needed without sending the filter term as a query.
- Opening a shortcut requests the relevant Bilibili account data over HTTPS using your existing session. This can include sign-in status, account and item identifiers, creators, post text, titles, folders, URLs, dates, views and viewing progress. Images load from the site's image service. The history panel displays Bilibili viewing history.
- After you confirm removal, the extension extracts the bili_jct anti-forgery token from page-accessible cookies and sends it to Bilibili with the item and, where needed, folder identifiers. This changes your account. The extension does not ask for your password.
- The sole extension permission is storage. Only layout, shortcut switches, theme, feed categories, their order and sorting are saved in chrome.storage.local on this device. No extension sync is used. The extension does not persist identifiers, tokens, queries or lists. Closing or switching panels clears their list and filter. Browser and site caches are independent.
- Bilibili and its image services, including bilibili.com and hdslb.com, receive standard connection information such as IP addresses. Site activity is subject to the site's own policies.
- Disable shortcuts or restore the original layout at any time. Uninstalling removes local extension settings. Manage site data on Bilibili. Uninstalling cannot undo confirmed account changes.

Data is used only for the described user-facing features in line with Chrome Web Store Limited Use requirements. No sale, rental, advertising, profiling, credit assessment, lending, model training or human review of user data occurs through this extension.

For questions, use project Issues or the store support channel without including personal details. For sensitive matters, ask for a private channel first. Updates will appear in this policy.
