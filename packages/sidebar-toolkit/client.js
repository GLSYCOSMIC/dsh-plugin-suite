window.__ModuleLoader__.load({
  id: 'dsh-plugin-sidebar-toolkit',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } = React

    const PACKAGE = 'dsh-plugin-sidebar-toolkit'
    const NS = 'sidebar.toolkit'
    const CHANNEL = '/dsh-plugin-sidebar-toolkit'

    const DICTIONARIES = {
      zh: {
        'shot.cancelled': '已取消截图',
        'shot.hint': '拖动选择区域 · 回车确认 · Esc 取消',
        'shot.failure': '{stage}失败（{code}）',
        'shot.failureDetail': '{stage}失败（{code}）：{detail}',
        'shot.stageCapture': '截屏',
        'shot.stageCrop': '裁切',
        'shot.stageCopy': '复制',
        'shot.copied': '已复制到剪贴板，按 Ctrl+V 粘贴',
        'shot.savedTo': '已保存到 {path}',
        'tools.label': '工具',
        'tools.screenshot': '截图',
        'tools.restart': '重启 DSH',
        'tools.restartConfirm': '重启 DeepSeek Harness？当前正在运行的任务会被中断。',
        'tools.restarting': '正在重启…',
        'tools.restartCancelled': '已取消重启',
        'tools.restartFailed': '重启失败（{code}）',
        'tools.restarted': '已重启成功',
        'tools.diskCheck': '磁盘体检',
        'tools.expand': '展开工具条',
        'tools.collapse': '折叠工具条',
        'tools.hide': '隐藏工具条',
        'tools.dismiss': '关闭提示',
        'tools.showTitle': '侧栏工具条',
        'tools.show': '显示侧栏工具条',
        'tools.savedHome': '已保存到 DSH 目录：{file}',
        'tools.failed': '工具执行失败',
      },
      en: {
        'shot.cancelled': 'Screenshot cancelled',
        'shot.hint': 'Drag to select · Enter to confirm · Esc to cancel',
        'shot.failure': '{stage} failed ({code})',
        'shot.failureDetail': '{stage} failed ({code}): {detail}',
        'shot.stageCapture': 'Screen capture',
        'shot.stageCrop': 'Crop',
        'shot.stageCopy': 'Copy',
        'shot.copied': 'Copied to clipboard. Press Ctrl+V to paste.',
        'shot.savedTo': 'Saved to {path}',
        'tools.label': 'Tools',
        'tools.screenshot': 'Screenshot',
        'tools.restart': 'Restart DSH',
        'tools.restartConfirm': 'Restart DeepSeek Harness? Running tasks will be interrupted.',
        'tools.restarting': 'Restarting…',
        'tools.restartCancelled': 'Restart cancelled',
        'tools.restartFailed': 'Restart failed ({code})',
        'tools.restarted': 'Restarted successfully',
        'tools.diskCheck': 'Disk check',
        'tools.expand': 'Expand tools',
        'tools.collapse': 'Collapse tools',
        'tools.hide': 'Hide toolbar',
        'tools.dismiss': 'Dismiss',
        'tools.showTitle': 'Sidebar toolbar',
        'tools.show': 'Show the sidebar toolbar',
        'tools.savedHome': 'Saved in the DSH directory: {file}',
        'tools.failed': 'The tool failed',
      },
    }

    const CSS = `
.du-toolbar-anchor { display: block; visibility: hidden; pointer-events: none; }
.du-toolbar { position: fixed; z-index: 64; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 2px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-secondary); box-shadow: 0 8px 22px rgba(0,0,0,.18); }
.du-toolbar-collapsed { width: 20px; height: 20px; padding: 0; gap: 0; }
.du-tool-btn { width: 24px; height: 24px; padding: 0; border: 0; border-radius: 6px; display: flex; align-items: center; justify-content: center; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; }
.du-tool-btn:hover, .du-tool-btn:focus-visible { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-brand-primary); outline: none; }
.du-tool-btn:disabled { opacity: .5; cursor: default; }
.du-tool-spinner { width: 12px; height: 12px; border-radius: 50%; border: 2px solid var(--dsw-alias-border-l2); border-top-color: var(--dsw-alias-brand-primary); animation: du-tool-spin .8s linear infinite; }
@keyframes du-tool-spin { to { transform: rotate(360deg); } }
.du-toolbar-handle { width: 20px; height: 20px; padding: 0; border: 0; border-radius: 5px; display: flex; align-items: center; justify-content: center; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; }
.du-toolbar-handle:hover, .du-toolbar-handle:focus-visible { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); outline: none; }
.du-toolbar-hide { width: 14px; height: 14px; padding: 0; border: 0; border-radius: 4px; display: flex; align-items: center; justify-content: center; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; font-size: 12px; line-height: 1; }
.du-toolbar-hide:hover, .du-toolbar-hide:focus-visible { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-state-error-primary); outline: none; }
.du-toolbar-dot { width: 12px; height: 12px; padding: 0; border: 0; border-radius: 50%; background: var(--dsw-alias-label-secondary); opacity: .45; cursor: pointer; }
.du-toolbar-dot:hover, .du-toolbar-dot:focus-visible { opacity: .9; background: var(--dsw-alias-brand-primary); outline: none; }
.du-toolbar-toast { position: fixed; z-index: 65; display: flex; align-items: flex-start; gap: 6px; max-width: 250px; box-sizing: border-box; padding: 6px 9px; border-radius: 7px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); font-size: 11px; line-height: 1.4; white-space: pre-line; word-break: break-all; box-shadow: 0 6px 20px rgba(0,0,0,.18); pointer-events: auto; }
.du-toolbar-toast-text { flex: 1 1 auto; min-width: 0; }
.du-toolbar-toast-close { flex: none; width: 15px; height: 15px; padding: 0; border: 0; border-radius: 4px; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1; cursor: pointer; }
.du-toolbar-toast-close:hover, .du-toolbar-toast-close:focus-visible { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); outline: none; }
.du-toolbar-toast-error { color: var(--dsw-alias-state-error-primary); }
.du-shot-overlay { position: fixed; inset: 0; z-index: 2147483647; overflow: hidden; background: #000; cursor: crosshair; user-select: none; touch-action: none; }
.du-shot-image { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; object-position: center; pointer-events: none; user-select: none; }
.du-shot-dim { position: absolute; inset: 0; background: rgba(0,0,0,.55); pointer-events: none; }
.du-shot-selection { position: absolute; box-sizing: border-box; border: 1px solid #fff; box-shadow: 0 0 0 100vmax rgba(0,0,0,.55); pointer-events: none; }
.du-shot-size { position: absolute; z-index: 3; padding: 2px 6px; border-radius: 4px; background: rgba(0,0,0,.72); color: #fff; font-size: 11px; font-variant-numeric: tabular-nums; pointer-events: none; white-space: nowrap; }
.du-shot-hint { position: absolute; z-index: 3; top: 16px; left: 50%; transform: translateX(-50%); padding: 6px 12px; border-radius: 6px; background: rgba(0,0,0,.72); color: #fff; font-size: 12px; white-space: nowrap; pointer-events: none; }
    `

    const TOOLBAR_COLLAPSED_KEY = 'sidebar-toolkit:toolbar:collapsed'
    const TOOLBAR_HIDDEN_KEY = 'sidebar-toolkit:toolbar:hidden'
    const toolbarPrefs = (() => {
      const read = () => {
        try {
          return {
            collapsed: localStorage.getItem(TOOLBAR_COLLAPSED_KEY) === '1',
            hidden: localStorage.getItem(TOOLBAR_HIDDEN_KEY) === '1',
          }
        } catch {
          return { collapsed: false, hidden: false }
        }
      }
      let value = read()
      const listeners = new Set()
      return {
        subscribe(listener) {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        getSnapshot() {
          return value
        },
        set(patch) {
          value = { ...value, ...patch }
          try {
            localStorage.setItem(TOOLBAR_COLLAPSED_KEY, value.collapsed ? '1' : '0')
            localStorage.setItem(TOOLBAR_HIDDEN_KEY, value.hidden ? '1' : '0')
          } catch {
            // The in-memory state still works when storage is unavailable.
          }
          for (const listener of [...listeners]) listener()
        },
      }
    })()


    function toolbarChevron(direction) {
      const path = direction === 'up'
        ? 'M6 14l6-6 6 6'
        : direction === 'down'
          ? 'M6 10l6 6 6-6'
          : 'M10 6l6 6-6 6'
      return h('svg', {
        width: 12,
        height: 12,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': 'true',
        focusable: 'false',
      }, h('path', {
        d: path,
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }))
    }

    function shotFailureText(t, stageKey, code, detail) {
      const stage = t(stageKey === 'capture'
        ? 'shot.stageCapture'
        : stageKey === 'copy'
          ? 'shot.stageCopy'
          : 'shot.stageCrop')
      const normalizedCode = typeof code === 'string' && code !== '' ? code : 'unknown'
      const normalizedDetail = typeof detail === 'string' ? detail.trim() : ''
      return normalizedDetail
        ? t('shot.failureDetail', { stage, code: normalizedCode, detail: normalizedDetail })
        : t('shot.failure', { stage, code: normalizedCode })
    }

    function logShotFailure(stageKey, code, detail) {
      const label = stageKey === 'capture' ? 'capture' : stageKey === 'copy' ? 'copy' : 'crop'
      const normalizedDetail = typeof detail === 'string' ? detail.trim() : ''
      console.error(`[sidebar-toolkit] ${label} failed: ${code ?? 'unknown'}${normalizedDetail ? ` ${normalizedDetail}` : ''}`)
    }

    function previewRectToFull(fullWidth, fullHeight, previewWidth, previewHeight, viewWidth, viewHeight, selection) {
      if (!(fullWidth > 0 && fullHeight > 0 && previewWidth > 0 && previewHeight > 0 && viewWidth > 0 && viewHeight > 0)) return null
      if (selection === null || selection === undefined) return null
      const displayScale = Math.min(viewWidth / previewWidth, viewHeight / previewHeight)
      if (!(displayScale > 0)) return null
      const offsetX = (viewWidth - previewWidth * displayScale) / 2
      const offsetY = (viewHeight - previewHeight * displayScale) / 2
      const fullScaleX = fullWidth / previewWidth
      const fullScaleY = fullHeight / previewHeight
      const left = Math.max(0, Math.min(fullWidth, ((selection.x - offsetX) / displayScale) * fullScaleX))
      const top = Math.max(0, Math.min(fullHeight, ((selection.y - offsetY) / displayScale) * fullScaleY))
      const right = Math.max(0, Math.min(fullWidth, ((selection.x + selection.w - offsetX) / displayScale) * fullScaleX))
      const bottom = Math.max(0, Math.min(fullHeight, ((selection.y + selection.h - offsetY) / displayScale) * fullScaleY))
      const w = Math.round(right - left)
      const h = Math.round(bottom - top)
      if (!(w > 0 && h > 0)) return null
      return { x: Math.round(left), y: Math.round(top), w, h }
    }

    function RegionSelector({ previewDataUrl, width, height, previewWidth, previewHeight, t, onConfirm, onCancel, onError }) {
      const overlayRef = useRef(null)
      const startRef = useRef(null)
      const beforeRef = useRef(null)
      const [selection, setSelection] = useState(null)
      const [dragging, setDragging] = useState(false)
      const valid = selection !== null && selection.w >= 8 && selection.h >= 8
      const viewportRect = () => {
        const node = overlayRef.current
        return node === null ? { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight } : node.getBoundingClientRect()
      }
      const point = (event) => {
        const rect = viewportRect()
        return {
          x: Math.max(0, Math.min(rect.width, event.clientX - rect.left)),
          y: Math.max(0, Math.min(rect.height, event.clientY - rect.top)),
        }
      }
      const confirmSelection = () => {
        if (!valid) return
        const rect = viewportRect()
        const fullRect = previewRectToFull(width, height, previewWidth, previewHeight, rect.width, rect.height, selection)
        if (fullRect === null) {
          onError?.()
          return
        }
        onConfirm(fullRect)
      }
      useEffect(() => {
        const onKey = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            onCancel()
          } else if (event.key === 'Enter') {
            event.preventDefault()
            if (valid) confirmSelection()
          }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [valid, selection, width, height, previewWidth, previewHeight, onCancel, onConfirm, onError])
      const pointerDown = (event) => {
        if (event.button !== 0) return
        event.preventDefault()
        const position = point(event)
        startRef.current = position
        beforeRef.current = selection
        setDragging(true)
        setSelection({ x: position.x, y: position.y, w: 0, h: 0 })
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch {
          // Pointer capture is optional.
        }
      }
      const pointerMove = (event) => {
        if (!dragging || startRef.current === null) return
        const position = point(event)
        const start = startRef.current
        setSelection({
          x: Math.min(start.x, position.x),
          y: Math.min(start.y, position.y),
          w: Math.abs(position.x - start.x),
          h: Math.abs(position.y - start.y),
        })
      }
      const pointerUp = (event) => {
        if (!dragging) return
        setDragging(false)
        try {
          event.currentTarget.releasePointerCapture(event.pointerId)
        } catch {
          // Pointer capture is optional.
        }
        const position = point(event)
        const start = startRef.current
        if (start === null) return
        const final = {
          x: Math.min(start.x, position.x),
          y: Math.min(start.y, position.y),
          w: Math.abs(position.x - start.x),
          h: Math.abs(position.y - start.y),
        }
        if (final.w < 8 || final.h < 8) {
          setSelection(beforeRef.current)
        } else {
          setSelection(final)
        }
      }
      const labelTop = selection === null ? 0 : selection.y > 24 ? selection.y - 24 : selection.y + 2
      return h('div', {
        ref: overlayRef,
        className: 'du-shot-overlay',
        onPointerDown: pointerDown,
        onPointerMove: pointerMove,
        onPointerUp: pointerUp,
        onDoubleClick: () => { if (valid) confirmSelection() },
        onContextMenu: (event) => { event.preventDefault(); onCancel() },
      },
      h('img', { className: 'du-shot-image', src: previewDataUrl, draggable: false, alt: '' }),
      selection === null ? h('div', { className: 'du-shot-dim' }) : null,
      selection === null ? null : h('div', {
        className: 'du-shot-selection',
        style: { left: `${selection.x}px`, top: `${selection.y}px`, width: `${selection.w}px`, height: `${selection.h}px` },
      }),
      selection === null ? null : h('div', {
        className: 'du-shot-size',
        style: { left: `${Math.max(4, selection.x)}px`, top: `${Math.max(4, labelTop)}px` },
      }, `${Math.round(selection.w)} × ${Math.round(selection.h)}`),
      h('div', { className: 'du-shot-hint' }, t('shot.hint')),
      )
    }

    function Toolbar({ tools, prefs, t, useDocumentPortal, cropToClipboard, disposeShot, restartStatus }) {
      const Portal = useDocumentPortal()
      const state = useSyncExternalStore(prefs.subscribe, prefs.getSnapshot)
      const anchorRef = useRef(null)
      const [position, setPosition] = useState(null)
      const [busy, setBusy] = useState(null)
      const [notice, setNotice] = useState(null)
      const [capture, setCapture] = useState(null)
      const noticeTimer = useRef(0)
      const collapsed = state.collapsed
      const hidden = state.hidden
      const count = tools.length
      const width = collapsed ? 20 : 28
      const height = collapsed
        ? 20
        : 2 * 2 + 20 + 6 + count * 24 + Math.max(0, count - 1) * 6 + 6 + 14
      const update = useCallback(() => {
        const anchor = anchorRef.current
        if (anchor === null) return
        const rect = anchor.getBoundingClientRect()
        setPosition({ left: rect.left, top: rect.top })
      }, [])
      useEffect(() => {
        if (hidden) {
          setPosition(null)
          return undefined
        }
        update()
        const anchor = anchorRef.current
        const containers = anchor === null
          ? []
          : [anchor, anchor.parentElement, anchor.parentElement?.parentElement].filter(element => element !== null && element !== undefined)
        const observer = containers.length > 0 && typeof ResizeObserver !== 'undefined'
          ? new ResizeObserver(update)
          : undefined
        if (observer !== undefined) {
          for (const element of containers) observer.observe(element)
        }
        window.addEventListener('resize', update)
        window.addEventListener('scroll', update, true)
        return () => {
          if (observer !== undefined) observer.disconnect()
          window.removeEventListener('resize', update)
          window.removeEventListener('scroll', update, true)
        }
      }, [hidden, collapsed, count, update])
      useEffect(() => () => {
        if (noticeTimer.current !== 0) window.clearTimeout(noticeTimer.current)
      }, [])
      useEffect(() => {
        if (!hidden) return
        if (noticeTimer.current !== 0) {
          window.clearTimeout(noticeTimer.current)
          noticeTimer.current = 0
        }
        setNotice(null)
      }, [hidden])
      const showNotice = (tone, text) => {
        setNotice({ tone, text })
        if (noticeTimer.current !== 0) window.clearTimeout(noticeTimer.current)
        noticeTimer.current = window.setTimeout(() => {
          noticeTimer.current = 0
          setNotice(null)
        }, 4000)
      }
      const dismissNotice = () => {
        if (noticeTimer.current !== 0) {
          window.clearTimeout(noticeTimer.current)
          noticeTimer.current = 0
        }
        setNotice(null)
      }
      const restartChecked = useRef(false)
      useEffect(() => {
        if (restartChecked.current) return undefined
        restartChecked.current = true
        let alive = true
        Promise.resolve(typeof restartStatus === 'function' ? restartStatus() : null)
          .then((result) => {
            if (alive && result?.restarted === true) showNotice('success', t('tools.restarted'))
          })
          .catch(() => {})
        return () => {
          alive = false
        }
      }, [])
      const run = async (tool) => {
        if (busy !== null) return
        setBusy(tool.id)
        try {
          const result = await tool.onClick()
          if (result?.capture?.previewDataUrl) {
            setCapture(result.capture)
          } else if (result?.text) {
            showNotice(result.tone ?? 'info', result.text)
          }
        } catch {
          showNotice('error', t('tools.failed'))
        } finally {
          setBusy(null)
        }
      }
      const closeCapture = () => {
        const current = capture
        setCapture(null)
        if (current?.shotId) {
          void disposeShot(current.shotId).catch(() => {})
        }
      }
      const confirmCapture = async (rect) => {
        const current = capture
        if (current === null) return
        let result
        try {
          result = await cropToClipboard({
            shotId: current.shotId,
            x: rect.x,
            y: rect.y,
            w: rect.w,
            h: rect.h,
          })
        } catch (error) {
          const code = error?.code ?? 'copy-failed'
          const detail = error?.message ?? String(error)
          logShotFailure('copy', code, detail)
          showNotice('error', shotFailureText(t, 'copy', code, detail))
          return
        } finally {
          closeCapture()
        }
        if (result?.status === 'ok') {
          showNotice('success', t('shot.copied'))
        } else {
          const code = result?.code ?? 'copy-failed'
          const detail = result?.detail ?? ''
          logShotFailure('copy', code, detail)
          showNotice('error', shotFailureText(t, 'copy', code, detail))
        }
      }
      const cancelCapture = () => {
        closeCapture()
        showNotice('warn', t('shot.cancelled'))
      }
      const failCapture = () => {
        closeCapture()
        logShotFailure('crop', 'crop-failed', '')
        showNotice('error', shotFailureText(t, 'crop', 'crop-failed', ''))
      }
      if (hidden) {
        return h('button', {
          type: 'button',
          className: 'du-toolbar-dot',
          title: t('tools.show'),
          'aria-label': t('tools.show'),
          onClick: () => prefs.set({ hidden: false }),
        })
      }
      return h('span', {
        ref: anchorRef,
        className: 'du-toolbar-anchor',
        style: { width: `${width}px`, height: `${height}px` },
      }, position === null ? null : h(Portal, null,
        h('div', {
          className: 'du-toolbar' + (collapsed ? ' du-toolbar-collapsed' : ''),
          style: { left: `${position.left}px`, top: `${position.top}px`, width: `${width}px` },
          role: 'toolbar',
          'aria-label': t('tools.label'),
        },
        collapsed
          ? h('button', {
              type: 'button',
              className: 'du-toolbar-handle',
              title: t('tools.expand'),
              'aria-label': t('tools.expand'),
              onClick: () => prefs.set({ collapsed: false }),
              onContextMenu: (event) => {
                event.preventDefault()
                prefs.set({ hidden: true })
              },
            }, toolbarChevron('right'))
          : [
              h('button', {
                key: 'collapse',
                type: 'button',
                className: 'du-toolbar-handle',
                title: t('tools.collapse'),
                'aria-label': t('tools.collapse'),
                onClick: () => prefs.set({ collapsed: true }),
              }, toolbarChevron('up')),
              ...tools.map(tool => h('button', {
                key: tool.id,
                type: 'button',
                className: 'du-tool-btn',
                title: tool.title,
                'aria-label': tool.title,
                disabled: busy !== null,
                onClick: () => run(tool),
              }, busy === tool.id ? h('span', { className: 'du-tool-spinner' }) : tool.icon)),
              h('button', {
                key: 'hide',
                type: 'button',
                className: 'du-toolbar-hide',
                title: t('tools.hide'),
                'aria-label': t('tools.hide'),
                onClick: () => prefs.set({ hidden: true }),
              }, '×'),
            ],
        ),
        notice === null ? null : h('div', {
          className: 'du-toolbar-toast' + (notice.tone === 'error' ? ' du-toolbar-toast-error' : ''),
          style: {
            left: `${Math.max(8, Math.min(window.innerWidth - 258, position.left + 34))}px`,
            top: `${Math.max(8, position.top - 12)}px`,
          },
          role: 'status',
        },
        h('span', { className: 'du-toolbar-toast-text' }, notice.text),
        h('button', {
          type: 'button',
          className: 'du-toolbar-toast-close',
          title: t('tools.dismiss'),
          'aria-label': t('tools.dismiss'),
          onClick: (event) => {
            event.stopPropagation()
            dismissNotice()
          },
        }, '×'),
        ),
        capture === null ? null : h(RegionSelector, {
          previewDataUrl: capture.previewDataUrl,
          width: capture.width,
          height: capture.height,
          previewWidth: capture.previewWidth,
          previewHeight: capture.previewHeight,
          t,
          onConfirm: confirmCapture,
          onCancel: cancelCapture,
          onError: failCapture,
        }),
      ))
    }


    return {
      inject: ['slots', 'locale', 'connection'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh: DICTIONARIES.zh, en: DICTIONARIES.en }), 'sidebar-toolkit: dictionaries')
        ctx.effect(() => {
          const style = document.createElement('style')
          style.setAttribute('data-plugin', PACKAGE)
          style.textContent = CSS
          document.head.appendChild(style)
          return () => style.remove()
        }, 'sidebar-toolkit: styles')
        const t = ctx.locale.bind(NS)
        const lifetime = new AbortController()
        ctx.effect(() => () => lifetime.abort(), 'sidebar-toolkit: requests')

        const call = async (method, payload) => {
          const result = await ctx.connection.rpc.call(CHANNEL, method, payload, lifetime.signal)
          if (result === null || typeof result !== 'object' || result.ok !== true) {
            const error = new Error(result?.error?.message ?? 'RPC request failed')
            error.code = result?.error?.code
            throw error
          }
          return result.value
        }
        const captureScreenRequest = (payload) => call('capture-screen', payload)
        const captureStartRequest = (payload) => call('capture-start', payload)
        const captureStatusRequest = (payload) => call('capture-status', payload)
        const cropToClipboardRequest = (payload) => call('crop-to-clipboard', payload)
        const screenshotDisposeRequest = (payload) => call('screenshot-dispose', payload)
        const restartStatusRequest = () => call('restart-status', {})

        const cameraIcon = h('svg', {
          width: 16,
          height: 16,
          viewBox: '0 0 24 24',
          fill: 'none',
          'aria-hidden': 'true',
          focusable: 'false',
        },
        h('path', {
          d: 'M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1-1.5h6.6l1 1.5h1.2A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-8Z',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinejoin: 'round',
        }),
        h('circle', { cx: 12, cy: 12.5, r: 3.2, stroke: 'currentColor', strokeWidth: 1.6 }),
        )
        const captureInApp = async () => {
          let captured
          try {
            captured = await captureScreenRequest({})
          } catch (error) {
            const code = error?.code ?? 'rpc-failed'
            const detail = error?.message ?? String(error)
            logShotFailure('capture', code, detail)
            return { tone: 'error', text: shotFailureText(t, 'capture', code, detail) }
          }
          if (captured?.status !== 'ok' || typeof captured.shotId !== 'string'
            || typeof captured.previewDataUrl !== 'string'
            || !(captured.width > 0) || !(captured.height > 0)
            || !(captured.previewWidth > 0) || !(captured.previewHeight > 0)) {
            const code = captured?.code ?? 'capture-failed'
            const detail = captured?.detail ?? 'invalid capture response'
            if (typeof captured?.shotId === 'string') {
              await screenshotDisposeRequest({ shotId: captured.shotId }).catch(() => {})
            }
            logShotFailure('capture', code, detail)
            return { tone: 'error', text: shotFailureText(t, 'capture', code, detail) }
          }
          return {
            capture: {
              shotId: captured.shotId,
              previewDataUrl: captured.previewDataUrl,
              width: captured.width,
              height: captured.height,
              previewWidth: captured.previewWidth,
              previewHeight: captured.previewHeight,
              source: captured.source,
            },
          }
        }

        const pollNativeCapture = async (captureId) => {
          for (;;) {
            let status
            try {
              status = await captureStatusRequest({ captureId })
            } catch (error) {
              return {
                status: 'error',
                code: error?.code ?? 'capture-status-failed',
                detail: error?.message ?? String(error),
              }
            }
            if (status?.status === 'running') {
              await new Promise(resolve => setTimeout(resolve, 500))
              continue
            }
            return status
          }
        }

        const logNativeUnavailable = (code, detail) => {
          const normalizedDetail = typeof detail === 'string' ? detail.trim() : ''
          console.error(`[sidebar-toolkit] native capture unavailable: ${code}${normalizedDetail ? ` ${normalizedDetail}` : ''}`)
        }

        const screenshotTool = async () => {
          let started
          try {
            started = await captureStartRequest({})
          } catch (error) {
            const code = error?.code ?? 'native-start-failed'
            const detail = error?.message ?? String(error)
            logNativeUnavailable(code, detail)
            return captureInApp()
          }
          if (started?.status === 'ok' && typeof started.captureId === 'string') {
            const result = await pollNativeCapture(started.captureId)
            if (result?.status === 'done') {
              if (result.action === 'copy') return { tone: 'success', text: t('shot.copied') }
              if (result.action === 'save') {
                return { tone: 'success', text: t('shot.savedTo', { path: typeof result.path === 'string' ? result.path : '' }) }
              }
              if (result.action === 'cancel') return { tone: 'warn', text: t('shot.cancelled') }
              logShotFailure('capture', 'native-failed', 'invalid native action')
              return { tone: 'error', text: shotFailureText(t, 'capture', 'native-failed', 'invalid native action') }
            }
            if (result?.status === 'error' && result.code === 'native-unavailable') {
              logNativeUnavailable(result.code, result.detail ?? '')
              return captureInApp()
            }
            const code = result?.code ?? 'native-failed'
            const detail = result?.detail ?? ''
            logShotFailure('capture', code, detail)
            return { tone: 'error', text: shotFailureText(t, 'capture', code, detail) }
          }
          if (started?.status === 'error' && started.code === 'native-unavailable') {
            logNativeUnavailable(started.code, started.detail ?? '')
            return captureInApp()
          }
          if (started?.status === 'error') {
            const code = started.code ?? 'native-start-failed'
            const detail = started.detail ?? ''
            logShotFailure('capture', code, detail)
            return { tone: 'error', text: shotFailureText(t, 'capture', code, detail) }
          }
          logNativeUnavailable('native-failed', 'invalid capture-start response')
          return captureInApp()
        }
        const restartTool = async () => {
          let proceed = true
          try {
            if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
              proceed = window.confirm(t('tools.restartConfirm'))
            }
          } catch {
            proceed = true
          }
          if (!proceed) return { tone: 'warn', text: t('tools.restartCancelled') }
          try {
            const result = await call('restart-app', {})
            if (result?.status === 'ok') return { tone: 'success', text: t('tools.restarting') }
            const code = result?.code ?? 'restart-failed'
            return { tone: 'error', text: t('tools.restartFailed', { code }) }
          } catch (error) {
            const code = error?.code ?? error?.message ?? 'rpc-failed'
            return { tone: 'error', text: t('tools.restartFailed', { code: String(code) }) }
          }
        }
        // Tool registry: add one object here for a new tool; the toolbar maps it.
        const tools = [
          { id: 'screenshot', icon: cameraIcon, title: t('tools.screenshot'), onClick: screenshotTool },
          { id: 'restart', icon: h('svg', {
            width: 16,
            height: 16,
            viewBox: '0 0 24 24',
            fill: 'none',
            'aria-hidden': 'true',
            focusable: 'false',
          },
          h('path', { d: 'M12 3v8', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }),
          h('path', { d: 'M6.5 6.8a8 8 0 1 0 11 0', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }),
          ), title: t('tools.restart'), onClick: restartTool },
          // Future example:
          // { id: 'diskCheck', icon: diskIcon, title: t('tools.diskCheck'), onClick: runDiskCheck },
        ]

        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'sidebar-toolkit',
          order: 20,
          locale: NS,
        }, (props) => h(Toolbar, {
          ...props,
          tools,
          prefs: toolbarPrefs,
          t,
          cropToClipboard: cropToClipboardRequest,
          disposeShot: (shotId) => screenshotDisposeRequest({ shotId }),
          restartStatus: restartStatusRequest,
        })))
      },
    }
  },
})
