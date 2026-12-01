---
name: yeelabs-html-slides
description: Create or revise standalone HTML slides for readable phone and desktop viewing, including sharing on slides.yeelabs.ai. Use when the user asks for an HTML slide deck or presentation; uploading an existing file alone uses the upload workflow.
---

# HTML slides：手机可读，电脑可演示

将用户的方案组织成独立 HTML slides。优先保证手机阅读与内容完整，再兼顾电脑演示。保留已有品牌风格、业务结论和版本规则；不要为了塞满一屏删掉重要限定条件。

## 制作与布局

- 可从 [assets/starter.html](assets/starter.html) 开始，也可沿用现有文档。模板提供动态可视高度、单页滚动、翻页、目录、键盘导航和不新增历史的页码链接；它不是必须复制的视觉风格。
- 每页围绕一个主要结论展开。手机需要反复滚动的高密度内容优先拆页；长表格、依据和补充说明可放附录或详情。不要机械限制总页数。
- 正文以 16–18 CSS px 为起点，注释也保持可读；不要靠全页缩小或缩成极小字号来通过适配检查。图表与流程图在手机上必要时换为纵向排列，保留标签。
- 页面外壳使用 `auto minmax(0,1fr) auto` 的网格，顶部和底部控制区按内容占高，中间为唯一主要滚动区。滚动区设置 `min-height:0; overflow-y:auto`，每页允许自然增长；避免固定高度叠加 `overflow:hidden` 裁掉文字。
- 使用 `.slide` 或 `[data-slide]` 标记页面。可以给主阅读区域增加 `data-slides-viewport`，给导航增加 `data-slides-nav`。隐藏页不应占高度；翻页后重置主阅读区的滚动位置。
- 采用 `100dvh` 并跟随 `visualViewport` 的高度变化；正文、控制按钮不延伸到浏览器遮挡区域。保留捏合缩放能力，竖向滑动用于阅读长页，不能被翻页手势拦截。
- 翻页使用 `location.replace('#页码')` 或不修改 URL，不用 `location.hash = ...` 或 `history.pushState` 新增逐页浏览历史。全屏仅在浏览器支持时提供。
- 单文件内联样式、脚本、图片、SVG；不依赖网络字体、外部脚本或同目录附件。YeeLabs Slides 单文件上限为 10 MB。

## 完成检查

检查 390×640 的短手机视口、常见竖屏及电脑视图。确认首尾页面、最长内容页和图表页都能读到末尾，导航可以点击；字号保持可读，翻页不生成逐页回退记录。横屏和浏览器工具栏导致高度变化后也应能继续阅读。

有浏览器工具时实际预览、翻页并滚动最长页；仅检查 HTML 源码不能证明没有遮挡。不能完成视觉检查时说明限制，不宣称已通过所有设备验证。

按项目的文档版本规则保存。用户仅要求生成时交付 HTML；明确要求上传 / 分享时，再使用现有 `yeelabs-slides-upload` Skill 或对应上传脚本，不因生成而自动发布。
