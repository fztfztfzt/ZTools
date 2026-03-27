import { app } from 'electron'
import { execSync } from 'child_process'
import path from 'path'
import databaseAPI from '../api/shared/database.js'

const DB_KEY = 'settings-shell-context-menu'
// * 匹配所有文件类型，Directory 匹配文件夹
const REG_KEYS = [
  'HKCU\\Software\\Classes\\*\\shell\\ZToolsPinToSuperPanel',
  'HKCU\\Software\\Classes\\Directory\\shell\\ZToolsPinToSuperPanel'
]

class ShellContextMenu {
  public isRegistered(): boolean {
    try {
      const saved = databaseAPI.dbGet(DB_KEY)
      return saved?.enabled === true
    } catch {
      return false
    }
  }

  /**
   * 为指定注册表路径注册右键菜单项
   */
  private registerKey(regKey: string, exePath: string, commandValue: string): void {
    execSync(`reg add "${regKey}" /ve /d "固定到 ZTools 超级面板" /f`, {
      windowsHide: true
    })
    execSync(
      `reg add "${regKey}" /v "Icon" /d "${exePath.replace(/\\/g, '\\\\')}" /f`,
      { windowsHide: true }
    )
    execSync(`reg add "${regKey}\\command" /ve /d "${commandValue}" /f`, {
      windowsHide: true
    })
  }

  /**
   * 注册 Windows 资源管理器右键菜单 "固定到 ZTools 超级面板"
   */
  public register(): { success: boolean; error?: string } {
    if (process.platform !== 'win32') {
      return { success: false, error: '仅支持 Windows 平台' }
    }

    try {
      const exePath = process.execPath

      // 使用 --pin-to-super-panel="%1" 格式，避免文件路径被 Electron 当作入口脚本加载
      let commandValue: string
      if (app.isPackaged) {
        commandValue = `"${exePath}" "--pin-to-super-panel=%1"`
      } else {
        // 开发模式：需要传入应用目录，否则 electron.exe 不知道加载哪个应用
        const appDir = app.getAppPath()
        commandValue = `"${exePath}" "${appDir}" "--pin-to-super-panel=%1"`
      }

      for (const regKey of REG_KEYS) {
        this.registerKey(regKey, exePath, commandValue)
      }

      databaseAPI.dbPut(DB_KEY, { enabled: true })
      console.log('[ShellContextMenu] 已注册资源管理器右键菜单')
      return { success: true }
    } catch (error) {
      console.error('[ShellContextMenu] 注册右键菜单失败:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : '注册失败'
      }
    }
  }

  /**
   * 取消注册 Windows 资源管理器右键菜单
   */
  public unregister(): { success: boolean; error?: string } {
    if (process.platform !== 'win32') {
      return { success: false, error: '仅支持 Windows 平台' }
    }

    try {
      for (const regKey of REG_KEYS) {
        try {
          execSync(`reg delete "${regKey}" /f`, { windowsHide: true })
        } catch {
          // 键不存在时忽略
        }
      }
      databaseAPI.dbPut(DB_KEY, { enabled: false })
      console.log('[ShellContextMenu] 已取消注册资源管理器右键菜单')
      return { success: true }
    } catch (error) {
      // 键不存在时也算成功
      databaseAPI.dbPut(DB_KEY, { enabled: false })
      return { success: true }
    }
  }

  /**
   * 处理从命令行传入的 --pin-to-super-panel 参数
   * 支持两种格式：
   *   --pin-to-super-panel=<filepath>  (注册表使用的格式)
   *   --pin-to-super-panel <filepath>  (兼容旧格式)
   */
  public handlePinArgs(argv: string[]): boolean {
    // 优先匹配 --pin-to-super-panel=<filepath> 格式
    const eqArg = argv.find((arg) => arg.startsWith('--pin-to-super-panel='))
    if (eqArg) {
      const filePath = eqArg.substring('--pin-to-super-panel='.length)
      if (filePath) {
        this.pinFilePath(filePath)
        return true
      }
      return false
    }

    // 兼容 --pin-to-super-panel <filepath> 格式
    const pinIndex = argv.indexOf('--pin-to-super-panel')
    if (pinIndex === -1 || pinIndex + 1 >= argv.length) {
      return false
    }

    const filePath = argv[pinIndex + 1]
    if (!filePath || filePath.startsWith('-')) {
      return false
    }

    this.pinFilePath(filePath)
    return true
  }

  /**
   * 将文件路径固定到超级面板
   */
  public pinFilePath(filePath: string): { success: boolean; error?: string } {
    try {
      const fileName = path.basename(filePath)

      let pinnedCommands = databaseAPI.dbGet('super-panel-pinned')
      if (!Array.isArray(pinnedCommands)) {
        pinnedCommands = []
      }

      // 检查重复
      const exists = pinnedCommands.some(
        (cmd: any) => cmd.path === filePath && cmd.name === fileName
      )

      if (!exists) {
        pinnedCommands.push({
          name: fileName,
          path: filePath,
          icon: '',
          type: 'direct',
          featureCode: '',
          pluginName: '',
          pluginExplain: '',
          cmdType: 'text'
        })
        databaseAPI.dbPut('super-panel-pinned', pinnedCommands)
        console.log('[ShellContextMenu] 已固定到超级面板:', fileName)
      }

      return { success: true }
    } catch (error) {
      console.error('[ShellContextMenu] 固定失败:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : '固定失败'
      }
    }
  }
}

export default new ShellContextMenu()
