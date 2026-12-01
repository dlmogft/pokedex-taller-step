import { test, expect } from '@playwright/test';
import { mockApi } from './mocks.js';

test('Inicio vuelve a la primera página y restaura la ficha inicial', async ({page}) => {
  const requests = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.hostname === 'pokeapi.co') requests.push(url);
  });
  await mockApi(page, {pokemonCount:57});
  await page.goto('/');

  const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  const detail = page.getByTestId('pokemon-detail');
  const home = page.getByRole('button', {name:'Inicio', exact:true});
  await expect(search).toBeFocused();
  await expect(list.getByRole('list').getByRole('button')).toHaveCount(28);

  const random = page.getByRole('button', {name:'Random', exact:true});
  const randomBox = await random.boundingBox();
  const homeBox = await home.boundingBox();
  expect(homeBox.x).toBeGreaterThan(randomBox.x + randomBox.width);

  await page.getByRole('button', {name:'Página siguiente', exact:true}).click();
  const selectedPokemon = list.getByRole('button', {name:'pokemon-29', exact:true});
  await expect(selectedPokemon).toBeVisible();
  await selectedPokemon.click();
  await expect(detail.getByRole('heading', {name:'pokemon-29', exact:true})).toBeVisible();
  await expect(search).toHaveValue('29');

  const detailsBeforeHome = requests.filter(url =>
    url.pathname.startsWith('/api/v2/pokemon/') && url.pathname !== '/api/v2/pokemon/'
  ).length;
  await home.click();

  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await expect(list.getByRole('list').getByRole('button').first()).toHaveText('bulbasaur');
  await expect(list.getByRole('button', {pressed:true})).toHaveCount(0);
  await expect(page.getByRole('spinbutton', {name:'Número de página', exact:true})).toHaveValue('1');
  await expect(detail.getByRole('heading', {name:'Selecciona un Pokémon', exact:true})).toBeVisible();
  await expect(detail).toContainText('La ficha aparecerá aquí.');
  await expect(page.getByRole('status')).toHaveText(
    'Página 1 de 3. Mostrando 1 a 28. Selecciona un Pokémon de la lista o búscalo por nombre o ID.'
  );
  await expect(page.getByRole('alert')).toBeHidden();
  await expect(page.getByText('Hay 57 Pokémon', {exact:true})).toBeVisible();

  const pageOffsets = requests
    .filter(url => url.pathname === '/api/v2/pokemon/' && url.searchParams.get('limit') === '28')
    .map(url => url.searchParams.get('offset'));
  expect(pageOffsets).toEqual(['0', '28', '0']);
  const detailsAfterHome = requests.filter(url =>
    url.pathname.startsWith('/api/v2/pokemon/') && url.pathname !== '/api/v2/pokemon/'
  );
  expect(detailsAfterHome).toHaveLength(detailsBeforeHome);

  await search.fill('noexiste123');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await home.click();
  await expect(page.getByRole('alert')).toBeHidden();
  await expect(search).toHaveValue('');
  await expect(detail.getByRole('heading', {name:'Selecciona un Pokémon', exact:true})).toBeVisible();
});

test('Inicio impide que un detalle pendiente vuelva a aparecer', async ({page}) => {
  const mocks = await mockApi(page, {holdPokemonName:'bulbasaur'});
  const pendingDetail = page.waitForRequest(request =>
    new URL(request.url()).pathname === '/api/v2/pokemon/bulbasaur'
  );

  try {
    await page.goto('/');
    const list = page.getByRole('region', {name:'Lista de Pokémon'});
    const detail = page.getByTestId('pokemon-detail');
    const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
    await list.getByRole('button', {name:'bulbasaur', exact:true}).click();
    await pendingDetail;

    const delayedResponse = page.waitForResponse(response =>
      new URL(response.url()).pathname === '/api/v2/pokemon/bulbasaur'
    );
    await page.getByRole('button', {name:'Inicio', exact:true}).click();
    await expect(search).toHaveValue('');
    await expect(search).toBeFocused();
    await expect(detail.getByRole('heading', {name:'Selecciona un Pokémon', exact:true})).toBeVisible();
    await expect(list.getByRole('button', {name:'bulbasaur', exact:true})).toHaveAttribute('aria-pressed', 'false');

    mocks.releasePokemon();
    await delayedResponse;
    await expect(detail.getByRole('heading', {name:'Selecciona un Pokémon', exact:true})).toBeVisible();
    await expect(detail.getByRole('heading', {name:'bulbasaur', exact:true})).toHaveCount(0);
  } finally {
    mocks.releasePokemon();
  }
});
