const dead = x => Math.sign(x) * Math.max(0, (Math.abs(x) - 0.14) / 0.86)

export function createInput(canvas, dialog, bench, handlers) {
  const keys = new Set()
  let hold = false
  let previous = []
  let padIndex = -1
  let usingPad = false

  const setUsingPad = value => {
    if (usingPad === value) return
    usingPad = value
    handlers.onDeviceChange(usingPad)
  }

  addEventListener('keydown', e => {
    setUsingPad(false)
    if (dialog.open || e.target.tagName === 'INPUT' || e.altKey || e.ctrlKey || e.metaKey) return
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
    if (k === 'Enter' && e.target.tagName === 'BUTTON') return
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft'].includes(k)) e.preventDefault()
    if (e.repeat) return
    if (k === 'b' || (k === 'Escape' && handlers.mode() === 'lab')) return handlers.toggleLab()
    if (handlers.mode() === 'lab') return
    keys.add(k)
    if (k === 'Escape') handlers.pause()
    else if (k === ' ' || k === 'Enter') handlers.toggleRide()
    else if ((k === 'w' || k === 'ArrowUp') && handlers.mode() === 'start') handlers.begin()
    else if (k === 'c') handlers.cycleCam(1)
    else if (k === 'l') handlers.cycleLight()
    else if (k === 'h') handlers.bell()
    else if (k === 'm') handlers.toggleMute()
    else if (k === 't') handlers.routes()
    else if (k === 'f') handlers.focus()
    else if (k === 'r') handlers.retry()
    else if (k === 'g') handlers.swapRetry()
    else if (k >= '1' && k <= '4') handlers.setCamIndex(Number(k) - 1)
  })

  addEventListener('keyup', e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key))
  addEventListener('blur', () => { keys.clear(); handlers.pause() })
  document.addEventListener('visibilitychange', () => { if (document.hidden) handlers.pause() })
  addEventListener('pointerdown', () => setUsingPad(false))

  for (const b of document.querySelectorAll('[data-hold]')) {
    b.onpointerdown = e => { b.setPointerCapture(e.pointerId); keys.add(b.dataset.hold) }
    b.onlostpointercapture = () => keys.delete(b.dataset.hold)
  }

  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); hold = [e.clientX, e.clientY] }
  canvas.onlostpointercapture = () => { hold = false }
  canvas.onpointermove = e => {
    if (!hold) return
    handlers.pan((hold[0] - e.clientX) * 0.007, (e.clientY - hold[1]) * 0.005)
    hold = [e.clientX, e.clientY]
  }
  canvas.onwheel = e => {
    if (handlers.mode() !== 'lab') return
    e.preventDefault()
    handlers.zoom(e.deltaY * 0.0008)
  }

  function poll(dt, assist) {
    const input = {
      assist,
      steer: Number(keys.has('d') || keys.has('ArrowRight')) - Number(keys.has('a') || keys.has('ArrowLeft')),
      brake: +(keys.has('s') || keys.has('ArrowDown')),
      pedal: +(keys.has('w') || keys.has('ArrowUp')),
      hop: +(keys.has('Shift') || keys.has('j')),
    }
    let pads
    try { pads = navigator.getGamepads?.() } catch { return input }
    const pad = pads && Array.from(pads).find(p => p?.connected && p.mapping === 'standard')
    if (!pad) {
      if (padIndex >= 0) {
        handlers.pause()
        handlers.notify('Controller disconnected · paused')
        padIndex = -1
        previous = []
        setUsingPad(false)
      }
      return input
    }
    if (padIndex !== pad.index) {
      padIndex = pad.index
      handlers.notify('Controller connected')
    }
    const btn = pad.buttons.map(b => b.pressed)
    const hit = i => btn[i] && !previous[i]
    const x = dead(pad.axes[2] || 0)
    const y = dead(pad.axes[3] || 0)
    const stick = dead(pad.axes[0] || 0)
    input.pedal = Math.max(input.pedal, pad.buttons[7]?.value || 0)
    input.brake = Math.max(input.brake, pad.buttons[6]?.value || 0)
    if (stick) input.steer = stick
    if (btn.some(Boolean) || x || y || stick) setUsingPad(true)

    if (dialog.open || handlers.mode() === 'lab') {
      const menu = dialog.open ? dialog : bench
      const buttons = [...menu.querySelectorAll('button')]
      const dir = hit(12) || hit(14) ? -1 : hit(13) || hit(15) ? 1 : 0
      if (dir) buttons[(Math.max(0, buttons.indexOf(document.activeElement)) + buttons.length + dir) % buttons.length]?.focus()
      if (hit(0) && menu.contains(document.activeElement)) document.activeElement.click()
      if (hit(1) || hit(9)) dialog.open ? dialog.close() : handlers.exitLab()
    } else {
      if (hit(9) || hit(0)) handlers.toggleRide()
      if (hit(4) || hit(5)) handlers.cycleCam(hit(4) ? -1 : 1)
      if (hit(8)) handlers.focus()
      if (hit(2)) handlers.markActive() ? handlers.retry() : handlers.routes()
      if (hit(1)) handlers.swapRetry()
      if (hit(3)) handlers.openLabFromPad()
      if (btn[10]) input.hop = 1
    }
    if (!dialog.open && (x || y)) handlers.pan(-x * dt * 2, y * dt * 1.4)
    previous = btn
    return input
  }

  return {
    poll,
    clear: () => keys.clear(),
    isHolding: () => Boolean(hold),
    isUsingPad: () => usingPad,
  }
}
