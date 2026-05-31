// ============================================================
//  global.js — Physics Arcade (Dark Theme, Netflix-style)
//  Utility: a11y live region, focus trap, keyboard helpers,
//  state management, micro-interactions, preferences,
//  error boundary, dan animasi performant.
// ============================================================

;(function () {
  'use strict'

  // ──────────────────────────────────────────────
  // 1. SCREEN READER LIVE REGION
  // ──────────────────────────────────────────────
  let liveRegion = null

  function getLiveRegion () {
    if (liveRegion) return liveRegion
    liveRegion = document.getElementById('sr-live')
    if (!liveRegion) {
      liveRegion = document.createElement('div')
      liveRegion.id = 'sr-live'
      liveRegion.setAttribute('aria-live', 'polite')
      liveRegion.setAttribute('aria-atomic', 'true')
      liveRegion.classList.add('sr-only')
      document.body.appendChild(liveRegion)
    }
    return liveRegion
  }

  /**
   * Announce a message to screen readers.
   * @param {string} message
   * @param {'polite'|'assertive'} priority
   */
  function announce (message, priority = 'polite') {
    const region = getLiveRegion()
    region.setAttribute('aria-live', priority)
    region.textContent = ''
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        region.textContent = message
      })
    })
  }

  // ──────────────────────────────────────────────
  // 2. FOCUS TRAPPING (modal / dialog)
  // ──────────────────────────────────────────────
  function trapFocus (element) {
    const focusableSelectors = [
      'a[href]',
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])'
    ]

    function handleKeyDown (e) {
      if (e.key !== 'Tab') return
      const focusable = element.querySelectorAll(focusableSelectors.join(','))
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault()
          last.focus()
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    element.addEventListener('keydown', handleKeyDown)
    const first = element.querySelector(focusableSelectors.join(','))
    if (first) first.focus()

    return () => {
      element.removeEventListener('keydown', handleKeyDown)
    }
  }

  // ──────────────────────────────────────────────
  // 3. GLOBAL ESCAPE KEY (close modals)
  // ──────────────────────────────────────────────
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const dialogs = document.querySelectorAll('[role="dialog"][open], dialog[open]')
      if (dialogs.length > 0) {
        const topDialog = dialogs[dialogs.length - 1]
        if (typeof topDialog.close === 'function') {
          topDialog.close()
        } else {
          topDialog.removeAttribute('open')
        }
        announce('Dialog closed')
      }
      // Also close search bar if open
      const searchBar = document.getElementById('searchBar')
      if (searchBar && searchBar.classList.contains('open')) {
        searchBar.classList.remove('open')
        document.getElementById('searchToggle')?.focus()
      }
    }
  })

  // ──────────────────────────────────────────────
  // 4. DEBOUNCE & THROTTLE
  // ──────────────────────────────────────────────
  function debounce (fn, delay = 150) {
    let timer
    return function (...args) {
      clearTimeout(timer)
      timer = setTimeout(() => fn.apply(this, args), delay)
    }
  }

  function throttle (fn, limit = 100) {
    let inThrottle = false
    return function (...args) {
      if (!inThrottle) {
        fn.apply(this, args)
        inThrottle = true
        setTimeout(() => (inThrottle = false), limit)
      }
    }
  }

  // ──────────────────────────────────────────────
  // 5. DOM HELPERS
  // ──────────────────────────────────────────────
  function $ (selector, context = document) {
    return context.querySelector(selector)
  }

  function $$ (selector, context = document) {
    return Array.from(context.querySelectorAll(selector))
  }

  // ──────────────────────────────────────────────
  // 6. LOADING STATE MANAGEMENT
  // ──────────────────────────────────────────────
  function setLoading (isLoading, message = '') {
    const existingSpinner = document.getElementById('global-spinner')
    if (isLoading) {
      if (!existingSpinner) {
        const spinner = document.createElement('div')
        spinner.id = 'global-spinner'
        spinner.setAttribute('role', 'status')
        spinner.setAttribute('aria-live', 'polite')
        spinner.innerHTML = `
          <div class="spinner-container">
            <div class="spinner"></div>
            <p>${message || 'Loading...'}</p>
          </div>`
        spinner.style.cssText = `
          position: fixed;
          inset: 0;
          background: rgba(10,12,20,0.85);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 9999;
          font-family: var(--font-body);
          font-size: 0.875rem;
          color: var(--muted);
        `
        if (!document.getElementById('spinner-styles')) {
          const style = document.createElement('style')
          style.id = 'spinner-styles'
          style.textContent = `
            .spinner-container { text-align: center; }
            .spinner {
              width: 40px; height: 40px;
              border: 4px solid var(--border);
              border-top-color: var(--primary);
              border-radius: 50%;
              animation: spin 0.8s linear infinite;
              margin: 0 auto 12px;
            }
            @keyframes spin { to { transform: rotate(360deg); } }
            @media (prefers-reduced-motion: reduce) {
              .spinner { animation: none; }
            }
          `
          document.head.appendChild(style)
        }
        document.body.appendChild(spinner)
      }
      announce(message || 'Loading')
    } else {
      if (existingSpinner) existingSpinner.remove()
      announce(message || 'Loading complete')
    }
  }

  // ──────────────────────────────────────────────
  // 7. MICRO-INTERACTION HELPERS
  // ──────────────────────────────────────────────
  function createRipple (element, event) {
    const rect = element.getBoundingClientRect()
    const size = Math.max(rect.width, rect.height)
    const x = event.clientX - rect.left - size / 2
    const y = event.clientY - rect.top - size / 2

    const ripple = document.createElement('span')
    ripple.style.cssText = `
      position: absolute;
      width: ${size}px;
      height: ${size}px;
      left: ${x}px;
      top: ${y}px;
      background: rgba(255,255,255,0.15);
      border-radius: 50%;
      pointer-events: none;
      animation: ripple-effect 0.6s var(--ease-out) forwards;
    `
    element.style.position = element.style.position || 'relative'
    element.style.overflow = 'hidden'
    element.appendChild(ripple)
    ripple.addEventListener('animationend', () => ripple.remove())

    if (!document.getElementById('ripple-styles')) {
      const style = document.createElement('style')
      style.id = 'ripple-styles'
      style.textContent = `
        @keyframes ripple-effect {
          from { transform: scale(0); opacity: 0.5; }
          to { transform: scale(4); opacity: 0; }
        }
      `
      document.head.appendChild(style)
    }
  }

  function animateNumber (element, from, to, duration = 400) {
    const start = performance.now()
    function update (now) {
      const elapsed = now - start
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = Math.round(from + (to - from) * eased)
      element.textContent = current.toLocaleString()
      if (progress < 1) {
        requestAnimationFrame(update)
      }
    }
    requestAnimationFrame(update)
  }

  // ──────────────────────────────────────────────
  // 8. PREFERENCE DETECTION
  // ──────────────────────────────────────────────
  const prefs = {
    reducedMotion: false,
    darkMode: true, // default dark
    highContrast: false
  }

  function detectPreferences () {
    prefs.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    prefs.darkMode = window.matchMedia('(prefers-color-scheme: dark)').matches
    prefs.highContrast = window.matchMedia('(prefers-contrast: high)').matches
  }
  detectPreferences()

  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
    prefs.reducedMotion = e.matches
  })
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    prefs.darkMode = e.matches
  })

  // ──────────────────────────────────────────────
  // 9. SIMPLE STATE PERSISTENCE (localStorage)
  // ──────────────────────────────────────────────
  function saveState (key, data) {
    try {
      localStorage.setItem(`physics-arcade:${key}`, JSON.stringify(data))
    } catch (e) {
      console.warn('Could not save state:', e)
    }
  }

  function loadState (key, fallback = null) {
    try {
      const raw = localStorage.getItem(`physics-arcade:${key}`)
      return raw ? JSON.parse(raw) : fallback
    } catch (e) {
      return fallback
    }
  }

  function clearState (key) {
    localStorage.removeItem(`physics-arcade:${key}`)
  }

  // ──────────────────────────────────────────────
  // 10. ERROR BOUNDARY (global)
  // ──────────────────────────────────────────────
  window.addEventListener('error', (event) => {
    console.error('Global error:', event.error)
    if (!document.getElementById('error-toast')) {
      const toast = document.createElement('div')
      toast.id = 'error-toast'
      toast.setAttribute('role', 'alert')
      toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: var(--danger);
        color: white;
        padding: 12px 20px;
        border-radius: var(--radius-sm);
        font-size: 0.875rem;
        z-index: 10001;
        box-shadow: var(--shadow-lg);
        animation: slideInUp 0.3s var(--ease-out);
      `
      toast.textContent = 'An unexpected error occurred. Please reload the page.'
      document.body.appendChild(toast)
      setTimeout(() => {
        toast.style.opacity = '0'
        toast.style.transition = 'opacity 0.3s ease'
        setTimeout(() => toast.remove(), 300)
      }, 5000)

      if (!document.getElementById('toast-styles')) {
        const style = document.createElement('style')
        style.id = 'toast-styles'
        style.textContent = `
          @keyframes slideInUp {
            from { transform: translateY(20px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
        `
        document.head.appendChild(style)
      }
    }
  })

  // ──────────────────────────────────────────────
  // 11. EXPORT TO GLOBAL SCOPE
  // ──────────────────────────────────────────────
  Object.assign(window, {
    announce,
    trapFocus,
    debounce,
    throttle,
    $,
    $$,
    setLoading,
    createRipple,
    animateNumber,
    prefs,
    saveState,
    loadState,
    clearState
  })
})()