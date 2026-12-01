import { test, expect } from '@playwright/test';
import { mockApi } from './mocks.js';

test('la respuesta tardía de un detalle no reemplaza una búsqueda más reciente', async ({page}) => {
  const mocks = await mockApi(page, {holdPokemonName:'bulbasaur'});
  const bulbasaurRequest = page.waitForRequest(request =>
    new URL(request.url()).pathname === '/api/v2/pokemon/bulbasaur'
  );

  try {
    await page.goto('/');
    await expect(page.getByRole('region', {name:'Lista de Pokémon'}).getByRole('list').getByRole('button')).toHaveCount(28);

    await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('bulbasaur');
    await page.getByRole('button', {name:'Buscar', exact:true}).click();
    await bulbasaurRequest;

    await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('Pikachu');
    await page.getByRole('button', {name:'Buscar', exact:true}).click();
    const detail = page.getByTestId('pokemon-detail');
    await expect(detail.getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();

    const delayedBulbasaurResponse = page.waitForResponse(response =>
      new URL(response.url()).pathname === '/api/v2/pokemon/bulbasaur'
    );
    mocks.releasePokemon();
    await delayedBulbasaurResponse;

    await expect(detail.getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
    await expect(page.getByRole('region', {name:'Lista de Pokémon'}).getByRole('button', {name:'pikachu', exact:true}))
      .toHaveAttribute('aria-pressed', 'true');
  } finally {
    mocks.releasePokemon();
  }
});

test('una selección tardía no sobrescribe una búsqueda escrita después', async ({page}) => {
  const mocks = await mockApi(page, {holdPokemonName:'bulbasaur'});
  const bulbasaurRequest = page.waitForRequest(request =>
    new URL(request.url()).pathname === '/api/v2/pokemon/bulbasaur'
  );

  try {
    await page.goto('/');
    const list = page.getByRole('region', {name:'Lista de Pokémon'});
    const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
    const submit = page.getByRole('button', {name:'Buscar', exact:true});
    await list.getByRole('button', {name:'bulbasaur', exact:true}).click();
    await bulbasaurRequest;

    await search.fill('Pikachu');
    await submit.click();
    await expect(page.getByTestId('pokemon-detail')
      .getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
    await expect(search).toHaveValue('Pikachu');

    const delayedBulbasaurResponse = page.waitForResponse(response =>
      new URL(response.url()).pathname === '/api/v2/pokemon/bulbasaur'
    );
    mocks.releasePokemon();
    await delayedBulbasaurResponse;

    await expect(search).toHaveValue('Pikachu');
    await expect(page.getByTestId('pokemon-detail')
      .getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
  } finally {
    mocks.releasePokemon();
  }
});

test('una selección conserva un borrador de búsqueda escrito sin enviarlo', async ({page}) => {
  const mocks = await mockApi(page, {holdPokemonName:'bulbasaur'});
  const bulbasaurRequest = page.waitForRequest(request =>
    new URL(request.url()).pathname === '/api/v2/pokemon/bulbasaur'
  );

  try {
    await page.goto('/');
    const list = page.getByRole('region', {name:'Lista de Pokémon'});
    const bulbasaurButton = list.getByRole('button', {name:'bulbasaur', exact:true});
    const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
    await bulbasaurButton.click();
    await bulbasaurRequest;

    await search.fill('Pikachu');
    await page.keyboard.press('Tab');
    mocks.releasePokemon();

    await expect(page.getByTestId('pokemon-detail')
      .getByRole('heading', {name:'bulbasaur', exact:true})).toBeVisible();
    await expect(search).toHaveValue('Pikachu');
    await expect(bulbasaurButton).toHaveAttribute('aria-pressed', 'true');
  } finally {
    mocks.releasePokemon();
  }
});

test('una búsqueda más reciente impide que la página de otra búsqueda reemplace la lista', async ({page}) => {
  const mocks = await mockApi(page, {holdListOffset:140});
  const mewPageRequest = page.waitForRequest(request => {
    const url = new URL(request.url());
    return url.pathname === '/api/v2/pokemon/'
      && url.searchParams.get('limit') === '28'
      && url.searchParams.get('offset') === '140';
  });

  try {
    await page.goto('/');
    const list = page.getByRole('region', {name:'Lista de Pokémon'});
    await expect(list.getByRole('button', {name:'bulbasaur', exact:true})).toBeVisible();

    const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
    const submit = page.getByRole('button', {name:'Buscar', exact:true});
    await search.fill('mew');
    await submit.click();
    await mewPageRequest;

    await search.fill('Pikachu');
    await submit.click();
    const detail = page.getByTestId('pokemon-detail');
    await expect(detail.getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
    await expect(list.getByRole('button', {name:'pikachu', exact:true})).toHaveAttribute('aria-pressed', 'true');

    const delayedPageResponse = page.waitForResponse(response => {
      const url = new URL(response.url());
      return url.pathname === '/api/v2/pokemon/'
        && url.searchParams.get('limit') === '28'
        && url.searchParams.get('offset') === '140';
    });
    mocks.releaseList();
    await delayedPageResponse;
    await page.waitForLoadState('networkidle');

    await expect(list.getByRole('list').getByRole('button').first()).toHaveText('bulbasaur');
    await expect(list.getByRole('button', {name:'pikachu', exact:true})).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('status')).toHaveText('Ficha de pikachu cargada.');
  } finally {
    mocks.releaseList();
  }
});
