import { test, expect } from '@playwright/test';
import { mockApi, mockPokemonCount } from './mocks.js';

test('permite navegar por teclado y muestra foco visible en la lista', async ({page}) => {
  await page.addInitScript(count => {
    Math.random = () => 0.5 / count;
  }, mockPokemonCount);
  await mockApi(page);
  await page.goto('/');

  const themeToggle = page.locator('#theme-toggle');
  const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
  const submit = page.getByRole('button', {name:'Buscar', exact:true});
  const random = page.getByRole('button', {name:'Random', exact:true});
  const home = page.getByRole('button', {name:'Inicio', exact:true});
  const firstPokemon = page.getByRole('region', {name:'Lista de Pokémon'})
    .getByRole('button', {name:'bulbasaur', exact:true});
  await expect(random).toBeEnabled();
  await expect(firstPokemon).toBeVisible();

  await expect(search).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(themeToggle).toBeFocused();
  await expect(themeToggle).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.keyboard.press('Tab');
  await expect(search).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(submit).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(random).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByTestId('pokemon-detail').getByRole('heading', {name:'bulbasaur', exact:true})).toBeVisible();
  await expect(firstPokemon).toHaveAttribute('aria-pressed', 'true');

  await page.keyboard.press('Tab');
  await expect(home).toBeFocused();
  await expect(home).toHaveCSS('outline-style', 'solid');

  await page.keyboard.press('Tab');
  const nextPage = page.getByRole('button', {name:'Página siguiente', exact:true});
  await expect(nextPage).toBeFocused();
  await expect(nextPage).toHaveCSS('outline-style', 'solid');

  await page.keyboard.press('Tab');
  const lastPage = page.getByRole('button', {name:'Última página', exact:true});
  await expect(lastPage).toBeFocused();
  await expect(lastPage).toHaveCSS('outline-style', 'solid');

  await page.keyboard.press('Tab');
  const pageNumber = page.getByRole('spinbutton', {name:'Número de página', exact:true});
  await expect(pageNumber).toBeFocused();
  await expect(pageNumber).toHaveCSS('outline-style', 'solid');

  await page.keyboard.press('Tab');
  const pageJump = page.getByRole('button', {name:'Ir', exact:true});
  await expect(pageJump).toBeFocused();
  await expect(pageJump).toHaveCSS('outline-style', 'solid');

  await page.keyboard.press('Tab');
  await expect(firstPokemon).toBeFocused();
  await expect(firstPokemon).toHaveCSS('outline-style', 'solid');

  await page.keyboard.press('Space');
  await expect(firstPokemon).toHaveAttribute('aria-pressed', 'true');
});

test('adapta la lista a pantallas estrechas sin desbordamiento horizontal', async ({page}) => {
  await mockApi(page);
  await page.goto('/');

  const list = page.locator('#pokemon-list');
  for (const [width, expectedColumns] of [[900, 3], [640, 2], [320, 1]]) {
    await page.setViewportSize({width, height:800});
    const columns = await list.evaluate(element =>
      getComputedStyle(element).gridTemplateColumns.split(' ').length
    );
    expect(columns).toBe(expectedColumns);

    const dimensions = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);
  }
});


test('alterna entre tema claro y oscuro con un botón de icono accesible', async ({page}) => {
  await mockApi(page);
  await page.goto('/');

  const themeToggle = page.locator('#theme-toggle');
  const label = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
  const count = page.locator('#pokemon-count');
  const labelBox = await label.boundingBox();
  const toggleBox = await themeToggle.boundingBox();
  const countBox = await count.boundingBox();

  expect(toggleBox.x).toBeGreaterThan(labelBox.x);
  expect(toggleBox.y + toggleBox.height).toBeLessThan(countBox.y);
  await expect(themeToggle).toHaveText('');
  await expect(themeToggle).toHaveAccessibleName('Activar modo oscuro');
  await expect(themeToggle).toHaveAttribute('aria-pressed', 'false');
  await expect(themeToggle.locator('[data-theme-icon="moon"]')).toBeVisible();
  await expect(themeToggle.locator('[data-theme-icon="sun"]')).toBeHidden();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(243, 246, 251)');

  await themeToggle.click();
  await expect(themeToggle).toHaveAccessibleName('Activar modo claro');
  await expect(themeToggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(18, 26, 36)');
  await expect(themeToggle.locator('[data-theme-icon="moon"]')).toBeHidden();
  await expect(themeToggle.locator('[data-theme-icon="sun"]')).toBeVisible();

  await themeToggle.click();
  await expect(themeToggle).toHaveAccessibleName('Activar modo oscuro');
  await expect(themeToggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(243, 246, 251)');
  await expect(themeToggle.locator('[data-theme-icon="sun"]')).toBeHidden();
  await expect(themeToggle.locator('[data-theme-icon="moon"]')).toBeVisible();
});
