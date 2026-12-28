import { expect, test } from '@playwright/test'

// La fiche produit est rendue côté serveur à partir de DummyJSON :
// ces tests vérifient le HTML et le comportement réels de la section Avis.

test.describe('Avis clients', () => {
  test("n'envoie aucune adresse e-mail dans le HTML", async ({ request }) => {
    const response = await request.get('/produits/1')
    expect(response.ok()).toBe(true)

    // Le HTML contient aussi le payload SSR (données de useAsyncData).
    const html = await response.text()
    expect(html).toContain('Avis clients')
    expect(html).not.toContain('reviewerEmail')
    expect(html).not.toMatch(/@x\.dummyjson\.com/)
  })

  test("trie et filtre via l'URL, sans appel réseau ni retour en haut", async ({
    page,
  }) => {
    await page.goto('/produits/1')
    await page.waitForLoadState('networkidle')

    // À partir d'ici, aucune requête vers l'API ne doit partir.
    const apiCalls: string[] = []
    page.on('request', (request) => {
      if (new URL(request.url()).hostname === 'dummyjson.com') {
        apiCalls.push(request.url())
      }
    })

    const sort = page.getByLabel('Trier les avis')
    await sort.scrollIntoViewIfNeeded()

    await sort.selectOption('note_desc')
    await expect(page).toHaveURL(/avis_tri=note_desc/)

    const fiveStars = page.getByRole('button', { name: /^5 étoiles/ })
    await fiveStars.click()
    await expect(page).toHaveURL(/avis_notes=5/)
    await expect(fiveStars).toHaveAttribute('aria-pressed', 'true')

    await page.getByRole('button', { name: 'Réinitialiser' }).click()
    await expect(page).not.toHaveURL(/avis_/)
    await expect(fiveStars).toHaveAttribute('aria-pressed', 'false')

    expect(apiCalls).toEqual([])
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  })
})
