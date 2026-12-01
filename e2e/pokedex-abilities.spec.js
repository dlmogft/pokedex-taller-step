import { test, expect } from '@playwright/test';
import { mockApi } from './mocks.js';

async function openPokedex(page, options = {}) {
  const mocks = await mockApi(page, options);
  await page.goto('/');
  await expect(page.getByRole('region', {name:'Lista de Pokémon'}).getByRole('list').getByRole('button')).toHaveCount(28);
  return mocks;
}

async function search(page, query) {
  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill(query);
  await page.getByRole('button', {name:'Buscar', exact:true}).click();
}

test('consulta una habilidad por ID cuando el detalle solo aporta ID', async ({page}) => {
  const abilityRequests = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.pathname.startsWith('/api/v2/ability/')) abilityRequests.push(url.pathname);
  });
  await openPokedex(page);

  await search(page, 'pokemon-habilidad-id');

  const detail = page.getByTestId('pokemon-detail');
  await expect(detail.getByRole('heading', {name:'pokemon-habilidad-id', exact:true})).toBeVisible();
  await expect(detail.getByRole('img', {name:'Imagen frontal de pokemon-habilidad-id', exact:true})).toBeVisible();
  await expect(detail.locator('.pokemon-sprite-variants')).toHaveCount(0);
  await expect(detail).toContainText('Habilidades: static');
  expect(abilityRequests).toEqual(['/api/v2/ability/9/']);
});

test('reutiliza la caché de habilidad entre nombre e ID', async ({page}) => {
  const abilityRequests = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.pathname.startsWith('/api/v2/ability/')) abilityRequests.push(url.pathname);
  });
  await openPokedex(page);

  await search(page, 'Pikachu');
  await expect(page.getByTestId('pokemon-detail').getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
  await search(page, 'pokemon-habilidad-id');
  await expect(page.getByTestId('pokemon-detail').getByRole('heading', {name:'pokemon-habilidad-id', exact:true})).toBeVisible();

  expect(abilityRequests.sort()).toEqual([
    '/api/v2/ability/lightning-rod/',
    '/api/v2/ability/static/',
  ]);
});

test('reutiliza la caché al pasar de ID de habilidad a nombre', async ({page}) => {
  const abilityRequests = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.pathname.startsWith('/api/v2/ability/')) abilityRequests.push(url.pathname);
  });
  await openPokedex(page);

  await search(page, 'pokemon-habilidad-id');
  await expect(page.getByTestId('pokemon-detail')).toContainText('Habilidades: static');
  await search(page, 'Pikachu');
  await expect(page.getByTestId('pokemon-detail')).toContainText('Habilidades: static, lightning-rod');

  expect(abilityRequests.sort()).toEqual([
    '/api/v2/ability/9/',
    '/api/v2/ability/lightning-rod/',
  ]);
});

test('deduplica referencias repetidas a la misma habilidad', async ({page}) => {
  const abilityRequests = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.pathname.startsWith('/api/v2/ability/')) abilityRequests.push(url.pathname);
  });
  await openPokedex(page);

  await search(page, 'pokemon-habilidad-duplicada');

  await expect(page.getByTestId('pokemon-detail').getByText('Habilidades: static', {exact:true})).toHaveCount(1);
  expect(abilityRequests).toEqual(['/api/v2/ability/static/']);
});

test('mantiene el orden original aunque las respuestas lleguen desordenadas', async ({page}) => {
  const mocks = await openPokedex(page, {holdAbilityName:'static'});
  const abilityResponses = [];
  page.on('response', response => {
    const url = new URL(response.url());
    if (url.pathname.startsWith('/api/v2/ability/')) abilityResponses.push(url.pathname);
  });
  const lightningRodResponse = page.waitForResponse(response =>
    new URL(response.url()).pathname === '/api/v2/ability/lightning-rod/'
  );

  try {
    await search(page, 'Pikachu');
    await lightningRodResponse;
    expect(abilityResponses).toEqual(['/api/v2/ability/lightning-rod/']);
    await expect(page.getByRole('status')).toHaveText('Cargando ficha del Pokémon…');
    await expect(page.getByTestId('pokemon-detail').getByRole('heading')).toHaveCount(0);
    mocks.releaseAbility();

    await expect(page.getByTestId('pokemon-detail').locator('p')).toHaveText([
      'Número: 25',
      'Tipos: electric',
      'Habilidades: static, lightning-rod (oculta)',
    ]);
  } finally {
    mocks.releaseAbility();
  }
});

test('una búsqueda nueva prevalece mientras hay habilidades pendientes', async ({page}) => {
  const mocks = await openPokedex(page, {holdAbilityName:'lightning-rod'});
  const heldAbilityRequest = page.waitForRequest(request =>
    new URL(request.url()).pathname === '/api/v2/ability/lightning-rod/'
  );

  try {
    await search(page, 'Pikachu');
    await heldAbilityRequest;
    await search(page, 'mew');

    const detail = page.getByTestId('pokemon-detail');
    await expect(detail.getByRole('heading', {name:'mew', exact:true})).toBeVisible();
    await expect(detail).toContainText('Habilidades: synchronize');

    mocks.releaseAbility();
    await expect(page.getByTestId('pokemon-detail').locator('h2')).toHaveText('mew');
    await expect(detail).toContainText('Habilidades: synchronize');
  } finally {
    mocks.releaseAbility();
  }
});

test('muestra la ficha si fallan todas las consultas de habilidades', async ({page}) => {
  await openPokedex(page, {failAbilities:true});

  await search(page, 'Pikachu');

  const detail = page.getByTestId('pokemon-detail');
  await expect(detail.getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
  await expect(detail).toContainText('Habilidades no disponibles.');
  await expect(page.getByRole('alert')).toBeHidden();
});

test('mantiene la ficha si el endpoint de habilidades devuelve 404', async ({page}) => {
  await openPokedex(page, {abilityFailure:'404'});
  await search(page, 'Pikachu');

  const detail = page.getByTestId('pokemon-detail');
  await expect(detail.getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
  await expect(detail).toContainText('Habilidades no disponibles.');
  await expect(page.getByRole('alert')).toBeHidden();
});

test('mantiene la ficha si falla la red del endpoint de habilidades', async ({page}) => {
  await openPokedex(page, {abilityFailure:'network'});
  await search(page, 'Pikachu');

  const detail = page.getByTestId('pokemon-detail');
  await expect(detail.getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
  await expect(detail).toContainText('Habilidades no disponibles.');
  await expect(page.getByRole('alert')).toBeHidden();
});
