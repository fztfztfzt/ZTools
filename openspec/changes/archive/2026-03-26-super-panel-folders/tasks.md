## 1. 移除自动溶解逻辑

- [x] 1.1 在 `SuperPanel.vue` 中移除拖出后自动溶解仅含 0-1 项文件夹的逻辑，保留空文件夹和单项文件夹
- [x] 1.2 在 `superPanelManager.ts` 中移除 `ensureFolderIds` 或数据加载时的自动溶解逻辑（如有）

## 2. 新建文件夹

- [x] 2.1 在 `SuperPanel.vue` 的右键菜单（空白区域 + 已有项目）中增加「新建文件夹」选项
- [x] 2.2 实现 `createNewFolder()` 方法：生成唯一 ID、默认名"新建文件夹"、空 items 数组，追加到 pinnedCommands 末尾并持久化
- [x] 2.3 新建后自动进入该文件夹的内联重命名模式

## 3. 文件夹重命名（根级视图）

- [x] 3.1 在根级网格中支持文件夹的内联重命名 — 调整现有 `isRenamingFolder` / `folderNameInput` 状态使其可在根级视图中使用（不仅在 folder popup 中）
- [x] 3.2 右键文件夹菜单增加「重命名」选项，触发根级内联编辑
- [x] 3.3 实现根级视图的 rename input：替换文件夹的 `<span class="grid-name">` 为 `<input>`，Enter/blur 确认，空值回退

## 4. 导航式文件夹视图

- [x] 4.1 新增 `navigationStack` 响应式状态（`ref<FolderItem | null>`），记录当前打开的文件夹（null = 根级，非 null = 文件夹内部）
- [x] 4.2 修改 `openFolderPopup` 为 `navigateToFolder`：设置 `navigationStack` 而非 `showFolderPopup`，切换网格内容为文件夹 items
- [x] 4.3 在 pinned 模式顶部根据 `navigationStack` 显示返回按钮（← 箭头）+ 当前文件夹名称，替代默认 header
- [x] 4.4 实现 `navigateBack()` 方法：清空 `navigationStack`，回到根级列表
- [x] 4.5 文件夹视图为空时显示空状态提示（如"拖拽项目到此文件夹"）
- [x] 4.6 移除或弃用旧的 folder popup overlay 相关代码（`showFolderPopup`、`folder-popup-overlay` 模板等）

## 5. 键盘导航适配

- [x] 5.1 在文件夹视图中按 Escape 触发 `navigateBack()`（而非直接关闭面板）
- [x] 5.2 在根级视图中按 Enter 选中文件夹时触发 `navigateToFolder()`
- [x] 5.3 超级面板重新显示时重置 `navigationStack` 为 null

## 6. 拖拽进文件夹

- [x] 6.1 调整 `onDragMove` 逻辑：当拖拽非文件夹项悬停到文件夹上时，为文件夹元素添加高亮样式（CSS class `folder-drop-target`）
- [x] 6.2 在 `onDragEnd` 中检测拖拽目标是否为文件夹，若是则将项加入文件夹 `items` 并从根列表移除
- [x] 6.3 禁止文件夹拖入文件夹（`onDragMove` 中当源和目标均为 folder 时返回 false）
- [x] 6.4 添加 `.folder-drop-target` CSS 样式（放大 + 边框高亮）

## 7. 文件夹内操作

- [x] 7.1 文件夹视图中的右键菜单增加「移出文件夹」选项，将项从 folder.items 移至根级 pinnedCommands 末尾
- [x] 7.2 文件夹视图内支持 vuedraggable 拖拽排序
- [x] 7.3 文件夹视图中右键增加「取消固定」选项（从 folder.items 中删除）

## 8. 文件夹删除与解散

- [x] 8.1 根级视图右键文件夹菜单增加「解散文件夹」选项：将 folder.items 展开到根级列表的文件夹位置处，删除文件夹
- [x] 8.2 根级视图右键空文件夹菜单增加「删除文件夹」选项：直接移除
- [x] 8.3 持久化所有变更后的 pinnedCommands
