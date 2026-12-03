import { expect, test } from '@playwright/test';

test('sans session, la racine mène à la page de connexion', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('ion-content')).toContainText('Stockly');
});
