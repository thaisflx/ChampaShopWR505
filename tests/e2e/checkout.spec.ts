import { expect, test } from '@playwright/test'

const PRODUCT_A = 'Essence Mascara Lash Princess' // id 1
const PRODUCT_B = 'Eyeshadow Palette with Mirror' // id 2
const PRODUCT_C = 'Powder Canister' // id 3

test.describe('Tunnel de commande', () => {
  test('invité → connexion → fusion du panier → commande', async ({ page }) => {
    // Panier du compte simulé : A × 3 et C × 1 (test déterministe)
    await page.route('**/carts/user/*', (route) =>
      route.fulfill({
        json: {
          carts: [
            {
              id: 1,
              products: [
                { id: 1, quantity: 3 },
                { id: 3, quantity: 1 },
              ],
            },
          ],
        },
      }),
    )
    // Enregistrement de la commande simulé : numéro connu à l'avance
    await page.route('**/carts/add', (route) =>
      route.fulfill({ status: 201, json: { id: 42 } }),
    )

    // 1. En invité, A × 2 et B × 1 depuis le catalogue
    const addToCart = page.getByRole('button', {
      name: /^(Ajouter au panier|Ajouté)/,
    })
    await page.goto('/produits')
    await page.getByRole('link', { name: new RegExp(PRODUCT_A) }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(PRODUCT_A)
    await addToCart.click()
    await addToCart.click()

    await page.goto('/produits')
    await page.getByRole('link', { name: new RegExp(PRODUCT_B) }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(PRODUCT_B)
    await addToCart.click()

    // 2. /commande redirige vers la connexion
    await page.goto('/commande')
    await expect(page).toHaveURL(/\/connexion\?redirect=(%2F|\/)commande/)

    // 3. Connexion
    await page.getByLabel('Identifiant').fill('emilys')
    await page.getByLabel('Mot de passe').fill('emilyspass')
    await page.getByRole('button', { name: 'Se connecter' }).click()

    // 4. Panier fusionné : A × 3, B × 1, C × 1
    await expect(page).toHaveURL(/\/commande/)
    await expect(page.getByRole('status')).toContainText(
      '2 articles de votre compte ont été ajoutés à votre panier',
    )
    await expect(page.getByLabel(`Quantité de ${PRODUCT_A}`)).toHaveValue('3')
    await expect(page.getByLabel(`Quantité de ${PRODUCT_B}`)).toHaveValue('1')
    await expect(page.getByLabel(`Quantité de ${PRODUCT_C}`)).toHaveValue('1')

    // 5. Coordonnées au clavier uniquement
    await page.getByRole('button', { name: 'Continuer' }).focus()
    await page.keyboard.press('Enter')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Coordonnées' }),
    ).toBeFocused()

    for (const value of [
      'Emily Johnson',
      '12 rue de la Paix',
      '10000',
      'Troyes',
      '0612345678',
    ]) {
      await page.keyboard.press('Tab')
      await page.keyboard.type(value)
    }
    await page.keyboard.press('Enter')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Livraison et paiement' }),
    ).toBeFocused()

    // 6. Paiement, confirmation, numéro de commande et panier vide
    await page.getByLabel('Carte').check()
    await page.getByRole('button', { name: 'Confirmer la commande' }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Confirmation' }),
    ).toBeFocused()
    await expect(page.getByText('CMD-42')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Panier' })).toHaveText(
      /^\s*Panier\s*$/,
    )
  })
})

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
