/**
 * Small helpers for editing template CSS in the browser.
 *
 * Templates often separate fields with CSS `content` pseudo-elements. When a
 * separator like `","` is written without a trailing space, the rendered page
 * ends up with words glued together ("Role,Company"). This repairs the common
 * comma/semicolon cases without touching already-spaced rules.
 */
export function fixSeparatorSpacing(css: string): { css: string; changes: number } {
  let changes = 0
  const next = css.replace(
    /(content\s*:\s*)(['"])([,;])\2/g,
    (_match, prefix: string, quote: string, separator: string) => {
      changes++
      return `${prefix}${quote}${separator} ${quote}`
    },
  )
  return { css: next, changes }
}
