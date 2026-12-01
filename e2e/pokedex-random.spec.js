import { test, expect } from '@playwright/test';
import { mockApi, mockPokemonCount } from './mocks.js';

async function openWithRandomOffset(page, offset, options = {}) {
  await page.addInitScript(({randomOffset, count}) => {
    Math.random = () => (randomOffset + 0.5) / count;
  }, {randomOffset:offset, count:mockPokemonCount});

  const requests = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.hostname === 'pokeapi.co') requests.push(url);
  });
  await mockApi(page, options);
  await page.goto('/');
  await expect(page.getByRole('button', {name:'Random', exact:true})).toBeEnabled();
  return requests;
}

function expectRandomPageRequest(requests, expectedOffset) {
  const randomRequest = requests.find(url =>
    url.pathname === '/api/v2/pokemon' && url.searchParams.get('limit') === '1'
  );
  expect(randomRequest).toBeDefined();
  const offset = Number(randomRequest.searchParams.get('offset'));
  expect(Number.isInteger(offset)).toBe(true);
  expect(offset).toBeGreaterThanOrEqual(0);
  expect(offset).toBeLessThan(mockPokemonCount);
  expect(offset).toBe(expectedOffset);
}

function expectPokemonListPageRequest(requests, expectedOffset) {
  const pageRequest = requests.find(url =>
    url.pathname === '/api/v2/pokemon/'
      && url.searchParams.get('limit') === '28'
      && url.searchParams.get('offset') === String(expectedOffset)
  );
  expect(pageRequest).toBeDefined();
}

test('Random carga y resalta un Pokémon de la lista inicial', async ({page}) => {
  const requests = await openWithRandomOffset(page, 0);
  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  await expect(list.getByRole('button', {name:'bulbasaur', exact:true})).toBeVisible();
  const searchButtonBox = await page.getByRole('button', {name:'Buscar', exact:true}).boundingBox();
  const randomButton = page.getByRole('button', {name:'Random', exact:true});
  const randomButtonBox = await randomButton.boundingBox();
  expect(randomButtonBox.x).toBeGreaterThan(searchButtonBox.x + searchButtonBox.width);
  await randomButton.click();

  await expect(page.getByTestId('pokemon-detail').getByRole('heading', {name:'bulbasaur', exact:true})).toBeVisible();
  await expect(page.getByLabel('Buscar Pokémon por nombre o número', {exact:true})).toHaveValue('1');
  await expect(list.getByRole('button', {name:'bulbasaur', exact:true})).toHaveAttribute('aria-pressed', 'true');
  expectRandomPageRequest(requests, 0);
  expect(requests.filter(url => url.pathname === '/api/v2/pokemon/'
    && url.searchParams.get('limit') === '28')).toHaveLength(1);
});

test('Random abre otra página y resalta el Pokémon cargado', async ({page}) => {
  const requests = await openWithRandomOffset(page, 150);
  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  await list.getByRole('button', {name:'bulbasaur', exact:true}).click();
  await page.getByRole('button', {name:'Random', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  await expect(detail.getByRole('heading', {name:'mew', exact:true})).toBeVisible();
  await expect(page.getByLabel('Buscar Pokémon por nombre o número', {exact:true})).toHaveValue('151');
  await expect(detail).toContainText('Número: 151');
  await expect(list.getByRole('button', {name:'pokemon-141', exact:true})).toBeVisible();
  await expect(list.getByRole('button', {name:'mew', exact:true})).toHaveAttribute('aria-pressed', 'true');
  expectRandomPageRequest(requests, 150);
  expectPokemonListPageRequest(requests, 140);
});

test('Random abre la última página y resalta su última entrada', async ({page}) => {
  const offset = mockPokemonCount - 1;
  const requests = await openWithRandomOffset(page, offset);
  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  await expect(list.getByRole('button', {name:'bulbasaur', exact:true})).toBeVisible();

  await page.getByRole('button', {name:'Random', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  await expect(detail.getByRole('heading', {name:`pokemon-${mockPokemonCount}`, exact:true})).toBeVisible();
  await expect(page.getByLabel('Buscar Pokémon por nombre o número', {exact:true})).toHaveValue(String(mockPokemonCount));
  await expect(list.getByRole('button', {name:`pokemon-${mockPokemonCount - 1}`, exact:true})).toBeVisible();
  await expect(list.getByRole('button', {name:`pokemon-${mockPokemonCount}`, exact:true}))
    .toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', {name:'Página anterior', exact:true})).toBeVisible();
  await expect(page.getByRole('button', {name:'Página siguiente', exact:true})).toBeHidden();
  await expect(page.getByRole('button', {name:'Última página', exact:true})).toBeHidden();
  expectRandomPageRequest(requests, offset);
  expectPokemonListPageRequest(requests, Math.floor(offset / 28) * 28);
});

test('una búsqueda posterior prevalece sobre una página aleatoria tardía', async ({page}) => {
  const randomOffset = 150;
  await page.addInitScript(({offset, count}) => {
    Math.random = () => (offset + 0.5) / count;
  }, {offset:randomOffset, count:mockPokemonCount});

  const requests = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.hostname === 'pokeapi.co') requests.push(url);
  });
  const mocks = await mockApi(page, {holdRandomOffset:randomOffset});
  const randomRequest = page.waitForRequest(request => {
    const url = new URL(request.url());
    return url.pathname === '/api/v2/pokemon' && url.searchParams.get('limit') === '1';
  });

  try {
    await page.goto('/');
    const list = page.getByRole('region', {name:'Lista de Pokémon'});
    await expect(list.getByRole('button', {name:'bulbasaur', exact:true})).toBeVisible();
    await page.getByRole('button', {name:'Random', exact:true}).click();
    await randomRequest;

    await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('Pikachu');
    await page.getByRole('button', {name:'Buscar', exact:true}).click();
    await expect(page.getByTestId('pokemon-detail').getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
    await expect(page.getByLabel('Buscar Pokémon por nombre o número', {exact:true})).toHaveValue('Pikachu');

    mocks.releaseRandom();
    await expect(page.getByRole('status')).toHaveText('Ficha de pikachu cargada.');
    await expect(list.getByRole('button', {name:'bulbasaur', exact:true})).toBeVisible();
    expect(requests.filter(url => url.pathname === '/api/v2/pokemon/'
      && url.searchParams.get('limit') === '28'
      && url.searchParams.get('offset') === '140')).toHaveLength(0);
  } finally {
    mocks.releaseRandom();
  }
});

test('Random conserva un borrador de búsqueda escrito mientras carga', async ({page}) => {
  const randomOffset = 150;
  await page.addInitScript(({offset, count}) => {
    Math.random = () => (offset + 0.5) / count;
  }, {offset:randomOffset, count:mockPokemonCount});

  const mocks = await mockApi(page, {holdRandomOffset:randomOffset});
  const randomRequest = page.waitForRequest(request => {
    const url = new URL(request.url());
    return url.pathname === '/api/v2/pokemon'
      && url.searchParams.get('limit') === '1'
      && url.searchParams.get('offset') === String(randomOffset);
  });

  try {
    await page.goto('/');
    const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
    const list = page.getByRole('region', {name:'Lista de Pokémon'});
    await expect(list.getByRole('button', {name:'bulbasaur', exact:true})).toBeVisible();
    await page.getByRole('button', {name:'Random', exact:true}).click();
    await randomRequest;

    await search.fill('Gardevoir');
    await page.keyboard.press('Tab');
    mocks.releaseRandom();

    await expect(page.getByTestId('pokemon-detail')
      .getByRole('heading', {name:'mew', exact:true})).toBeVisible();
    await expect(search).toHaveValue('Gardevoir');
    await expect(list.getByRole('button', {name:'mew', exact:true}))
      .toHaveAttribute('aria-pressed', 'true');
  } finally {
    mocks.releaseRandom();
  }
});

test('Random informa de un fallo de red y limpia la ficha anterior', async ({page}) => {
  await openWithRandomOffset(page, 0, {randomFailure:'network'});
  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  await list.getByRole('button', {name:'bulbasaur', exact:true}).click();
  await expect(page.getByTestId('pokemon-detail').getByRole('heading', {name:'bulbasaur', exact:true})).toBeVisible();

  await page.getByRole('button', {name:'Random', exact:true}).click();

  await expect(page.getByRole('alert')).toHaveText('No se pudo conectar. Comprueba la conexión e inténtalo de nuevo.');
  await expect(page.getByTestId('pokemon-detail').getByRole('heading')).toHaveCount(0);
  await expect(list.getByRole('button', {pressed:true})).toHaveCount(0);
});

test('Random distingue un error del servicio', async ({page}) => {
  await openWithRandomOffset(page, 0, {randomFailure:'server'});
  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  await list.getByRole('button', {name:'bulbasaur', exact:true}).click();
  await expect(page.getByTestId('pokemon-detail').getByRole('heading', {name:'bulbasaur', exact:true})).toBeVisible();

  await page.getByRole('button', {name:'Random', exact:true}).click();

  await expect(page.getByRole('alert')).toHaveText('El servicio de Pokémon tiene un problema. Inténtalo de nuevo más tarde.');
  await expect(page.getByTestId('pokemon-detail').getByRole('heading')).toHaveCount(0);
  await expect(list.getByRole('button', {pressed:true})).toHaveCount(0);
});

test('desactiva Random si el recuento es cero', async ({page}) => {
  await mockApi(page, {pokemonCount:0});
  await page.goto('/');

  await expect(page.getByText('Hay 0 Pokémon', {exact:true})).toBeVisible();
  await expect(page.getByRole('button', {name:'Random', exact:true})).toBeDisabled();
});

test('muestra el fallo de red al pedir una entrada aleatoria', async ({page}) => {
  await openWithRandomOffset(page, 0, {randomFailure:'network'});
  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  await list.getByRole('button', {name:'bulbasaur', exact:true}).click();

  await page.getByRole('button', {name:'Random', exact:true}).click();

  await expect(page.getByRole('alert')).toHaveText('No se pudo conectar. Comprueba la conexión e inténtalo de nuevo.');
  await expect(page.getByTestId('pokemon-detail').getByRole('heading')).toHaveCount(0);
  await expect(list.getByRole('button', {pressed:true})).toHaveCount(0);
});

test('muestra el fallo 5xx al pedir una entrada aleatoria', async ({page}) => {
  await openWithRandomOffset(page, 0, {randomFailure:'server'});
  await page.getByRole('button', {name:'Random', exact:true}).click();

  await expect(page.getByRole('alert')).toHaveText('El servicio de Pokémon tiene un problema. Inténtalo de nuevo más tarde.');
});
