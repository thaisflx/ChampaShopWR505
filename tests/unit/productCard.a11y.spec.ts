import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'

const source: string = readFileSync(
  new URL('../../components/ProductCard.vue', import.meta.url),
  'utf-8',
)

function extractImgTag(content: string): string {
  const match = content.match(/<img\b[^>]*>/)
  if (!match) {
    throw new Error('Aucune balise <img> trouvée dans ProductCard.vue')
  }
  return match[0]
}

describe('ProductCard — accessibilité de l’image (issue #64)', () => {
  const imgTag = extractImgTag(source)

  it('déclare une image décorative avec alt=""', () => {
    expect(imgTag).toMatch(/(^|\s)alt=""/)
  })

  it('ne lie pas alt dynamiquement (:alt ou v-bind:alt)', () => {
    expect(imgTag).not.toMatch(/(:|v-bind:)alt\s*=/)
  })

  it("n'a pas de alt non vide", () => {
    expect(imgTag).not.toMatch(/(^|\s)alt\s*=\s*"[^"]+"/)
    expect(imgTag).not.toMatch(/(^|\s)alt\s*=\s*'[^']+'/)
  })
})
