import { test, expect } from '@playwright/test';
import { mockApi } from './mocks.js';

test('mantiene la lista disponible si falla la carga del recuento', async ({page}) => {
  await mockApi(page, {failCount:true});
  await page.goto('/');

  await expect(page.getByText('Total no disponible', {exact:true})).toBeVisible();
  await expect(page.getByRole('region', {name:'Lista de Pokémon'}).getByRole('list').getByRole('button')).toHaveCount(28);
  await expect(page.getByRole('status')).toHaveText(
    'Página 1. Mostrando 1 a 28. Selecciona un Pokémon de la lista o búscalo por nombre o ID.'
  );
  await expect(page.getByRole('button', {name:'Random', exact:true})).toBeDisabled();
});

test('desactiva Random cuando el recuento es cero', async ({page}) => {
  await mockApi(page, {pokemonCount:0});
  await page.goto('/');

  await expect(page.getByText('Hay 0 Pokémon', {exact:true})).toBeVisible();
  await expect(page.getByRole('region', {name:'Lista de Pokémon'}).getByRole('list').getByRole('button')).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText(
    'Página 1. Mostrando 0 Pokémon. Selecciona un Pokémon de la lista o búscalo por nombre o ID.'
  );
  await expect(page.getByRole('button', {name:'Random', exact:true})).toBeDisabled();
});

test('restaura el resaltado cuando la lista llega después de la búsqueda', async ({page}) => {
  const mocks = await mockApi(page, {holdInitialList:true});
  const listRequest = page.waitForRequest(request => {
    const url = new URL(request.url());
    return url.pathname === '/api/v2/pokemon/' && url.searchParams.get('limit') === '28';
  });

  try {
    await page.goto('/');
    await listRequest;

    await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('Pikachu');
    await page.getByRole('button', {name:'Buscar', exact:true}).click();
    await expect(page.getByTestId('pokemon-detail').getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();

    mocks.releaseInitialList();
    const pikachuButton = page.getByRole('region', {name:'Lista de Pokémon'}).getByRole('button', {name:'pikachu', exact:true});
    await expect(pikachuButton).toHaveAttribute('aria-pressed', 'true');
  } finally {
    mocks.releaseInitialList();
  }
});
