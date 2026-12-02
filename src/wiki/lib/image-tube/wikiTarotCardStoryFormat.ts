// @ts-nocheck
const escapeHtml = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const rewriteWikiAssetUrlsInHtml = html => html;

const HTML_TAG_RE = /<[a-z][\s\S]*?>/i

/**
 * 天文台背面剧情 → 可滚动 HTML。
 * - 纯文本：按空行分段为 &lt;p&gt;，自动转义
 * - 含 HTML（如 &lt;img src="./assets/img/..."&gt;）：走 rewriteWikiAssetUrlsInHtml 解析 Takara 根
 *
 * @param {string | null | undefined} story
 * @param {string | null | undefined} [assetBaseUrl] PolisWikiApp `asset-base-url`，与词条一致
 */
export function formatTarotStoryForDisplay(story, assetBaseUrl) {
  if (story == null || typeof story !== 'string') return ''
  const raw = story.trim()
  if (!raw) return ''

  if (HTML_TAG_RE.test(raw)) {
    if (!/\n\n/.test(raw)) {
      return rewriteWikiAssetUrlsInHtml(raw, assetBaseUrl)
    }
    return raw
      .split(/\n\n+/)
      .filter((block) => block.trim())
      .map((block) => {
        const t = block.trim()
        if (HTML_TAG_RE.test(t)) {
          return rewriteWikiAssetUrlsInHtml(t, assetBaseUrl)
        }
        return formatTarotStoryTextBlock(t)
      })
      .join('')
  }

  return raw
    .split(/\n\n+/)
    .filter((block) => block.trim())
    .map((block) => formatTarotStoryTextBlock(block))
    .join('')
}

/** @param {string} block */
function formatTarotStoryTextBlock(block) {
  const trimmed = block.trim()
  if (/^[-—]{3,}$/.test(trimmed)) {
    return '<hr class="wiki-tarot-story-divider" aria-hidden="true" />'
  }

  const auMatch = trimmed.match(/^\*\s*(.+)$/)
  if (auMatch && !trimmed.includes('\n')) {
    const label = escapeHtml(auMatch[1].trim())
    return `<p class="wiki-tarot-story-au" role="note"><span class="wiki-tarot-story-au__inner">${label}</span></p>`
  }

  const lines = trimmed.split('\n')
  const lastLine = lines[lines.length - 1]?.trim() ?? ''
  const trailingAu = lastLine.match(/^\*\s*(.+)$/)
  if (trailingAu && lines.length > 1) {
    const body = lines.slice(0, -1).join('\n').trim()
    const bodyHtml = body
      ? `<p>${escapeHtml(body).replace(/\n/g, '<br />')}</p>`
      : ''
    const label = escapeHtml(trailingAu[1].trim())
    const auHtml = `<p class="wiki-tarot-story-au" role="note"><span class="wiki-tarot-story-au__inner">${label}</span></p>`
    return bodyHtml + auHtml
  }

  const inner = escapeHtml(trimmed).replace(/\n/g, '<br />')
  return `<p>${inner}</p>`
}
