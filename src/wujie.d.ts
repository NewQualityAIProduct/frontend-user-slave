export {}

export interface HostRouting {
  getPath: () => string
  createHref: (path: string) => string
  subscribe: (listener: () => void) => () => void
  navigate: (path: string | number, replace?: boolean, state?: unknown) => void
}

export interface WujieAuthProps {
  token?: string
  accessToken?: string
  /** 宿主提供的 SPA 跳转（如 /login） */
  jump?: (target: string) => void
  redirect?: string
  routing?: HostRouting
}

declare global {
  interface Window {
    /** 是否运行在无界沙箱中 */
    __POWERED_BY_WUJIE__?: boolean
    /** 子应用 mount 生命周期（由无界在激活时调用） */
    __WUJIE_MOUNT: () => void
    /** 子应用 unmount 生命周期（保活模式下不会调用） */
    __WUJIE_UNMOUNT: () => void | Promise<void>
    /** 无界实例；Vite 异步加载后需主动调用 mount */
    __WUJIE: { mount: () => void; props?: WujieAuthProps }
    /** 无界运行时：宿主 props 与事件总线 */
    $wujie?: {
      props?: WujieAuthProps
      bus?: {
        $on: (event: string, fn: (...args: unknown[]) => void) => void
        $off: (event: string, fn: (...args: unknown[]) => void) => void
        $emit: (event: string, ...args: unknown[]) => void
      }
    }
  }
}
