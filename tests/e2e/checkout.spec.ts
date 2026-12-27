import { expect, test } from '@playwright/test'

test.describe('Connexion', () => {
  test('affiche une erreur annoncée avec des identifiants invalides', async ({
    page,
  }) => {
    // Réponse simulée de DummyJSON : le test ne dépend pas du réseau
    await page.route('**/auth/login', (route) =>
      route.fulfill({ status: 400, json: { message: 'Invalid credentials' } }),
    )

    await page.goto('/connexion')
    await page.getByLabel('Identifiant').fill('emilys')
    await page.getByLabel('Mot de passe').fill('mauvais-mot-de-passe')
    await page.getByRole('button', { name: 'Se connecter' }).click()

    await expect(
      page
        .getByRole('alert')
        .filter({ hasText: 'Identifiant ou mot de passe incorrect' }),
    ).toBeVisible()
    await expect(page).toHaveURL(/\/connexion/)
  })
})
