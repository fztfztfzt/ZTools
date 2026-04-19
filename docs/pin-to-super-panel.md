# 固定到超级面板 - 功能改动记录

## 功能概述

在多个场景中添加「固定到超级面板」功能，允许用户将指令/文件快速固定到超级面板的固定区域。

---

## 一、超级面板搜索结果右键菜单

**改动文件：** `src/renderer/src/components/SuperPanel.vue`

### 1. 模板：为搜索结果项添加右键事件

```html
<!-- 搜索结果列表项 -->
<div
  v-for="(result, index) in searchResults"
  ...
  @contextmenu.prevent="handleSearchResultContextMenu(result)"
></div>
```

### 2. 脚本：右键菜单处理函数

```typescript
async function handleSearchResultContextMenu(cmd: CommandItem): Promise<void> {
  // 检查是否已固定（包括文件夹内的子项）
  const isPinned = pinnedCommands.value.some((item) => {
    if (isFolder(item)) {
      return item.items.some(
        (i) => i.path === cmd.path && i.featureCode === cmd.featureCode && i.name === cmd.name
      )
    }
    return item.path === cmd.path && item.featureCode === cmd.featureCode && item.name === cmd.name
  })

  // 根据固定状态显示不同菜单
  const menuItems = isPinned
    ? [{ id: `unpin-super-panel:${JSON.stringify({...})}`, label: '从超级面板取消固定' }]
    : [{ id: `pin-super-panel:${JSON.stringify({...})}`, label: '固定到超级面板' }]
  await window.ztools.showContextMenu(menuItems)
}
```

### 3. 脚本：右键菜单命令处理

在 `context-menu-command` 监听器中添加：

```typescript
} else if (command.startsWith('pin-super-panel:')) {
  const jsonStr = command.replace('pin-super-panel:', '')
  const cmd = JSON.parse(jsonStr)
  await window.ztools.pinToSuperPanel(cmd)
} else if (command.startsWith('unpin-super-panel:')) {
  const jsonStr = command.replace('unpin-super-panel:', '')
  const { path, featureCode } = JSON.parse(jsonStr)
  await window.ztools.unpinSuperPanelCommand(path, featureCode)
}
```

---

## 二、插件 API 暴露

### 1. 插件 Preload（`resources/preload.js`）

在 `window.ztools` 上新增 5 个 API：

```javascript
// 显示原生右键菜单
showContextMenu: (menuItems) => electron.ipcRenderer.invoke('show-context-menu', menuItems),
// 监听右键菜单命令
onContextMenuCommand: (callback) => { ... },
// 固定到超级面板
pinToSuperPanel: async (command) =>
  await electron.ipcRenderer.invoke('super-panel:pin-command', command),
// 从超级面板取消固定
unpinSuperPanelCommand: async (path, featureCode) =>
  await electron.ipcRenderer.invoke('super-panel:unpin-command', path, featureCode),
// 获取超级面板固定列表
getSuperPanelPinned: async () =>
  await electron.ipcRenderer.invoke('super-panel:get-pinned'),
```

### 2. 类型定义（`ztools-api-types/ztools.api.d.ts`）

在 `ZToolsApi` 接口中添加对应的类型声明：

```typescript
showContextMenu(menuItems: Array<{ id?: string; label: string; ... }>): Promise<void>
onContextMenuCommand(callback: (command: string) => void): () => void
pinToSuperPanel(command: { name: string; path?: string; ... }): Promise<{ success: boolean; error?: string }>
unpinSuperPanelCommand(path: string, featureCode?: string): Promise<{ success: boolean; error?: string }>
getSuperPanelPinned(): Promise<Array<{ name: string; path: string; ... }>>
```

---

## 三、Everything 插件集成

**改动文件：** `%AppData%\ztools\plugins\everything\index.js`

在 `sigleFileOptions` 数组中注入菜单项：

```javascript
{
  icon: null,
  text: "固定到超级面板",
  action: e => {
    window.ztools.pinToSuperPanel({
      name: e.filename,
      path: e.path + "\\" + e.filename,
      type: "direct"
    })
  }
}
```

> 注：该插件使用自定义 HTML 右键菜单（非原生 Electron 菜单），因此直接修改了其 `index.js` 源码。

---

## 四、Windows 资源管理器右键菜单

### 1. 新增核心模块（`src/main/core/shellContextMenu.ts`）

通过 Windows 注册表实现资源管理器文件和文件夹右键菜单集成：

```
# 文件右键菜单（* 只匹配文件，不匹配文件夹）
HKCU\Software\Classes\*\shell\ZToolsPinToSuperPanel

# 文件夹右键菜单
HKCU\Software\Classes\Directory\shell\ZToolsPinToSuperPanel
```

> **注意：** Windows 注册表中 `*` 仅匹配文件类型，文件夹需单独在 `Directory\shell\` 下注册。

**类方法：**

| 方法                    | 说明                                                                             |
| ----------------------- | -------------------------------------------------------------------------------- |
| `isRegistered()`        | 从 LMDB 读取是否已注册                                                           |
| `register()`            | 同时写入文件和文件夹两个注册表键（含图标和命令），命令格式区分打包/开发模式      |
| `unregister()`          | 同时删除文件和文件夹两个注册表键                                                 |
| `handlePinArgs(argv)`   | 解析 `--pin-to-super-panel=<filepath>` 或 `--pin-to-super-panel <filepath>` 参数 |
| `pinFilePath(filePath)` | 将文件路径写入 LMDB `super-panel-pinned` 列表                                    |

**注册表命令格式：**

```
# 打包模式
"ZTools.exe" "--pin-to-super-panel=%1"

# 开发模式（需要传入应用目录）
"electron.exe" "E:\ZTools" "--pin-to-super-panel=%1"
```

> 使用 `--flag=value` 格式而非 `--flag value`，避免文件路径被 Electron 当作入口脚本加载（会导致 `ERR_UNKNOWN_FILE_EXTENSION` 错误）。

### 2. 应用入口处理（`src/main/index.ts`）

```typescript
import shellContextMenu from './core/shellContextMenu'

// 第二实例处理
app.on('second-instance', (_event, argv) => {
  if (shellContextMenu.handlePinArgs(argv)) {
    console.log('[Main] 第二实例处理固定到超级面板')
    return
  }
  // ...原有逻辑
})

// 首次启动处理
if (shellContextMenu.handlePinArgs(process.argv)) {
  console.log('[Main] 启动时处理固定到超级面板')
}
```

### 3. HTTP API（`src/main/core/httpServer.ts`）

新增路由 `POST /api/super-panel/pin`：

```typescript
case '/api/super-panel/pin':
  return this.handlePinToSuperPanel(body)

private handlePinToSuperPanel(body): ApiResponse {
  const filePath = typeof body.path === 'string' ? body.path : undefined
  if (!filePath) return { code: 400, message: '缺少 path 参数' }
  const result = shellContextMenu.pinFilePath(filePath)
  // ...
}
```

### 4. 内置插件 IPC（`src/main/api/plugin/internal.ts`）

新增 3 个 IPC handler，供设置界面调用：

```typescript
import shellContextMenu from '../../core/shellContextMenu.js'

ipcMain.handle('internal:get-shell-context-menu-status', async (event) => {
  // ...权限检查
  return { enabled: shellContextMenu.isRegistered() }
})

ipcMain.handle('internal:register-shell-context-menu', async (event) => {
  // ...权限检查
  return shellContextMenu.register()
})

ipcMain.handle('internal:unregister-shell-context-menu', async (event) => {
  // ...权限检查
  return shellContextMenu.unregister()
})
```

### 5. 插件 Preload 内置 API（`resources/preload.js`）

在 `window.ztools.internal` 中添加：

```javascript
// 资源管理器右键菜单
getShellContextMenuStatus: async () =>
  await electron.ipcRenderer.invoke('internal:get-shell-context-menu-status'),
registerShellContextMenu: async () =>
  await electron.ipcRenderer.invoke('internal:register-shell-context-menu'),
unregisterShellContextMenu: async () =>
  await electron.ipcRenderer.invoke('internal:unregister-shell-context-menu'),
```

### 6. 设置界面（`internal-plugins/setting/src/views/GeneralSetting/GeneralSetting.vue`）

在「超级面板」设置组中，新增「资源管理器右键菜单」开关（仅 Windows 显示）：

```typescript
// 状态
const shellContextMenuEnabled = ref(false)

// 加载状态
async function loadShellContextMenuStatus(): Promise<void> {
  const result = await window.ztools.internal.getShellContextMenuStatus()
  shellContextMenuEnabled.value = result.enabled
}

// 切换处理
async function handleShellContextMenuChange(): Promise<void> {
  if (shellContextMenuEnabled.value) {
    const result = await window.ztools.internal.registerShellContextMenu()
    if (!result.success) {
      shellContextMenuEnabled.value = false
      error(result.error || '注册失败')
    }
  } else {
    await window.ztools.internal.unregisterShellContextMenu()
  }
}
```

```html
<div v-if="superPanelEnabled && platform === 'win32'" class="setting-item">
  <div class="setting-label">
    <span>资源管理器右键菜单</span>
    <span class="setting-desc">在 Windows 资源管理器右键菜单中添加「固定到超级面板」选项</span>
  </div>
  <div class="setting-control">
    <label class="toggle">
      <input
        v-model="shellContextMenuEnabled"
        type="checkbox"
        @change="handleShellContextMenuChange"
      />
      <span class="toggle-slider"></span>
    </label>
  </div>
</div>
```

---

## 改动文件汇总

| 文件                                              | 类型      | 说明                                               |
| ------------------------------------------------- | --------- | -------------------------------------------------- |
| `src/main/core/shellContextMenu.ts`               | 新增/修改 | 注册表右键菜单核心模块（同时注册文件和文件夹菜单） |
| `src/main/index.ts`                               | 修改      | 处理 `--pin-to-super-panel` 启动参数               |
| `src/main/core/httpServer.ts`                     | 修改      | 新增 `/api/super-panel/pin` 路由                   |
| `src/main/api/plugin/internal.ts`                 | 修改      | 新增 3 个 shell context menu IPC handler           |
| `resources/preload.js`                            | 修改      | 暴露 8 个新 API（5 个插件 + 3 个内置）             |
| `ztools-api-types/ztools.api.d.ts`                | 修改      | 新增插件 API 类型声明                              |
| `src/renderer/src/components/SuperPanel.vue`      | 修改      | 搜索结果右键菜单支持固定/取消固定                  |
| `internal-plugins/setting/.../GeneralSetting.vue` | 修改      | 新增「资源管理器右键菜单」开关                     |
| `%AppData%\ztools\plugins\everything\index.js`    | 修改      | 注入「固定到超级面板」菜单项                       |
