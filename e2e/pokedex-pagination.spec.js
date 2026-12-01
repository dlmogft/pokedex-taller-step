import { test, expect } from '@playwright/test';
import { mockApi } from './mocks.js';

test('pagina los nombres con offsets de 28 y oculta el control del límite', async ({page}) => {
  const requests = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.hostname === 'pokeapi.co') requests.push(url);
  });
  await mockApi(page, {pokemonCount:57});
  await page.goto('/');

  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  const pokemonButtons = list.getByRole('list').getByRole('button');
  const previous = page.getByRole('button', {name:'Página anterior', exact:true});
  const next = page.getByRole('button', {name:'Página siguiente', exact:true});
  await expect(pokemonButtons).toHaveCount(28);
  await expect(previous).toBeHidden();
  await expect(next).toBeVisible();
  await expect(page.getByRole('status')).toHaveText(
    'Página 1 de 3. Mostrando 1 a 28. Selecciona un Pokémon de la lista o búscalo por nombre o ID.'
  );

  await next.click();
  await expect(pokemonButtons.first()).toHaveText('pokemon-29');
  await expect(pokemonButtons).toHaveCount(28);
  await expect(previous).toBeVisible();
  await expect(next).toBeVisible();
  await expect(page.getByRole('status')).toHaveText(
    'Página 2 de 3. Mostrando 29 a 56. Selecciona un Pokémon de la lista o búscalo por nombre o ID.'
  );

  await next.click();
  await expect(pokemonButtons).toHaveCount(1);
  await expect(list.getByRole('button', {name:'pokemon-57', exact:true})).toBeVisible();
  await expect(previous).toBeVisible();
  await expect(next).toBeHidden();
  await expect(page.getByRole('status')).toHaveText(
    'Página 3 de 3. Mostrando 57 a 57. Selecciona un Pokémon de la lista o búscalo por nombre o ID.'
  );

  const pageRequests = requests.filter(url =>
    url.pathname === '/api/v2/pokemon/' && url.searchParams.get('limit') === '28'
  );
  expect(pageRequests.map(url => url.searchParams.get('offset'))).toEqual(['0', '28', '56']);
  expect(requests.filter(url => url.pathname.startsWith('/api/v2/pokemon/')
    && url.pathname !== '/api/v2/pokemon/')).toHaveLength(0);
  expect(requests.filter(url => url.pathname.startsWith('/api/v2/ability/'))).toHaveLength(0);
});

test('cambia entre 28 y 56 Pokémon por página y conserva paginación y resaltado', async ({page}) => {
  const requests = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.hostname === 'pokeapi.co') requests.push(url);
  });
  await mockApi(page, {pokemonCount:84});
  await page.goto('/');

  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  const pokemonButtons = list.getByRole('list').getByRole('button');
  const size28 = page.getByRole('radio', {name:'28 Pokémon', exact:true});
  const size56 = page.getByRole('radio', {name:'56 Pokémon', exact:true});
  const pageNumber = page.getByRole('spinbutton', {name:'Número de página', exact:true});
  const previous = page.getByRole('button', {name:'Página anterior', exact:true});
  const next = page.getByRole('button', {name:'Página siguiente', exact:true});

  await expect(size28).toBeChecked();
  await expect(size56).toBeEnabled();
  await expect(pokemonButtons).toHaveCount(28);
  await expect(page.getByRole('status')).toHaveText(
    'Página 1 de 3. Mostrando 1 a 28. Selecciona un Pokémon de la lista o búscalo por nombre o ID.'
  );
  await expect(pageNumber).toHaveAttribute('max', '3');
  await expect(pageNumber).toHaveValue('1');

  const pikachu = list.getByRole('button', {name:'pikachu', exact:true});
  await pikachu.click();
  await expect(pikachu).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('pokemon-detail').getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();

  await size56.check();
  await expect(pokemonButtons).toHaveCount(56);
  await expect(page.getByRole('status')).toHaveText(
    'Página 1 de 2. Mostrando 1 a 56. Selecciona un Pokémon de la lista o búscalo por nombre o ID.'
  );
  await expect(pageNumber).toHaveAttribute('max', '2');
  await expect(pageNumber).toHaveValue('1');
  await expect(pikachu).toHaveAttribute('aria-pressed', 'true');
  await expect(next).toBeVisible();

  await next.click();
  await expect(pokemonButtons).toHaveCount(28);
  await expect(pokemonButtons.first()).toHaveText('pokemon-57');
  await expect(page.getByRole('status')).toHaveText(
    'Página 2 de 2. Mostrando 57 a 84. Selecciona un Pokémon de la lista o búscalo por nombre o ID.'
  );
  await expect(pageNumber).toHaveValue('2');
  await expect(next).toBeHidden();
  await expect(previous).toBeVisible();

  await previous.click();
  await expect(pikachu).toHaveAttribute('aria-pressed', 'true');
  await size28.check();
  await expect(size28).toBeChecked();
  await expect(pokemonButtons).toHaveCount(28);
  await expect(page.getByRole('status')).toHaveText(
    'Página 1 de 3. Mostrando 1 a 28. Selecciona un Pokémon de la lista o búscalo por nombre o ID.'
  );
  await expect(pageNumber).toHaveAttribute('max', '3');
  await expect(pageNumber).toHaveValue('1');
  await expect(pikachu).toHaveAttribute('aria-pressed', 'true');

  const pageRequests = requests.filter(url =>
    url.pathname === '/api/v2/pokemon/' && ['28', '56'].includes(url.searchParams.get('limit'))
  );
  expect(pageRequests.map(url => `${url.searchParams.get('limit')}:${url.searchParams.get('offset')}`))
    .toEqual(['28:0', '56:0', '56:56', '56:0', '28:0']);
});

test('salta a la primera y última página conservando el resaltado', async ({page}) => {
  const requests = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.hostname === 'pokeapi.co') requests.push(url);
  });
  await mockApi(page, {pokemonCount:84});
  await page.goto('/');

  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  const pokemonButtons = list.getByRole('list').getByRole('button');
  const first = page.getByRole('button', {name:'Primera página', exact:true});
  const previous = page.getByRole('button', {name:'Página anterior', exact:true});
  const next = page.getByRole('button', {name:'Página siguiente', exact:true});
  const last = page.getByRole('button', {name:'Última página', exact:true});

  await expect(pokemonButtons).toHaveCount(28);
  await expect(first).toBeHidden();
  await expect(previous).toBeHidden();
  await expect(next).toBeVisible();
  await expect(last).toBeVisible();

  await next.click();
  await expect(pokemonButtons.first()).toHaveText('pokemon-29');
  const selectedPokemon = list.getByRole('button', {name:'pokemon-29', exact:true});
  await selectedPokemon.click();
  await expect(selectedPokemon).toHaveAttribute('aria-pressed', 'true');
  await expect(first).toBeVisible();
  await expect(last).toBeVisible();

  await last.click();
  await expect(pokemonButtons.first()).toHaveText('pokemon-57');
  await expect(first).toBeVisible();
  await expect(previous).toBeVisible();
  await expect(next).toBeHidden();
  await expect(last).toBeHidden();
  await expect(list.getByRole('button', {pressed:true})).toHaveCount(0);

  await first.click();
  await expect(pokemonButtons.first()).toHaveText('bulbasaur');
  await expect(first).toBeHidden();
  await expect(previous).toBeHidden();
  await expect(next).toBeVisible();
  await expect(last).toBeVisible();
  await expect(list.getByRole('button', {pressed:true})).toHaveCount(0);

  await next.click();
  await expect(selectedPokemon).toHaveAttribute('aria-pressed', 'true');
  const pageRequests = requests.filter(url =>
    url.pathname === '/api/v2/pokemon/' && url.searchParams.get('limit') === '28'
  );
  expect(pageRequests.map(url => url.searchParams.get('offset'))).toEqual(['0', '28', '56', '0', '28']);
});

test('el formulario Ir carga la página indicada por botón o teclado', async ({page}) => {
  const requests = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.hostname === 'pokeapi.co') requests.push(url);
  });
  await mockApi(page, {pokemonCount:84});
  await page.goto('/');

  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  const pokemonButtons = list.getByRole('list').getByRole('button');
  const pageNumber = page.getByRole('spinbutton', {name:'Número de página', exact:true});
  const jumpButton = page.getByRole('button', {name:'Ir', exact:true});
  await expect(pokemonButtons).toHaveCount(28);
  await expect(pageNumber).toHaveAttribute('max', '3');
  await expect(pageNumber).toHaveValue('1');
  await expect(jumpButton).toBeEnabled();
  await expect(page.locator('.page-jump-row')).toHaveCSS('justify-content', 'flex-start');
  await expect(page.locator('#page-jump-form')).toHaveCSS('justify-content', 'flex-start');
  await expect(page.locator('#page-jump-form')).toHaveCSS('flex-wrap', 'nowrap');
  expect((await pageNumber.boundingBox()).width).toBeGreaterThanOrEqual(64);
  expect((await pageNumber.boundingBox()).width).toBeLessThanOrEqual(80);
  const pageSizeBox = await page.locator('.page-size-options').boundingBox();
  const pageJumpBox = await page.locator('#page-jump-form').boundingBox();
  expect(pageSizeBox.y).toBeLessThan(pageJumpBox.y + pageJumpBox.height);
  expect(pageJumpBox.y).toBeLessThan(pageSizeBox.y + pageSizeBox.height);

  await pageNumber.fill('2');
  await jumpButton.click();
  await expect(pokemonButtons.first()).toHaveText('pokemon-29');
  await expect(pageNumber).toHaveValue('2');
  const selectedPokemon = list.getByRole('button', {name:'pokemon-29', exact:true});
  await selectedPokemon.click();
  await expect(selectedPokemon).toHaveAttribute('aria-pressed', 'true');

  await pageNumber.fill('3');
  await jumpButton.click();
  await expect(pokemonButtons.first()).toHaveText('pokemon-57');
  await expect(pageNumber).toHaveValue('3');
  await expect(list.getByRole('button', {pressed:true})).toHaveCount(0);

  await pageNumber.fill('2');
  await pageNumber.press('Enter');
  await expect(pokemonButtons.first()).toHaveText('pokemon-29');
  await expect(pageNumber).toHaveValue('2');
  await expect(selectedPokemon).toHaveAttribute('aria-pressed', 'true');

  const pageRequests = requests.filter(url =>
    url.pathname === '/api/v2/pokemon/' && url.searchParams.get('limit') === '28'
  );
  expect(pageRequests.map(url => url.searchParams.get('offset'))).toEqual(['0', '28', '56', '28']);
});

test('el formulario Ir rechaza una página vacía o fuera del rango sin cambiar la lista', async ({page}) => {
  const requests = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.hostname === 'pokeapi.co') requests.push(url);
  });
  await mockApi(page, {pokemonCount:57});
  await page.goto('/');

  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  const pokemonButtons = list.getByRole('list').getByRole('button');
  const pageNumber = page.getByRole('spinbutton', {name:'Número de página', exact:true});
  const jumpButton = page.getByRole('button', {name:'Ir', exact:true});
  const pageJumpError = page.locator('#page-jump-error');
  await expect(pokemonButtons.first()).toHaveText('bulbasaur');
  await expect(jumpButton).toBeEnabled();

  await pageNumber.fill('4');
  await jumpButton.click();
  await expect(pageJumpError).toHaveText('Escribe un número de página entre 1 y 3.');
  await expect(pokemonButtons.first()).toHaveText('bulbasaur');

  await pageNumber.fill('');
  await jumpButton.click();
  await expect(pageJumpError).toHaveText('Escribe un número de página entre 1 y 3.');
  await expect(pokemonButtons.first()).toHaveText('bulbasaur');

  const pageRequests = requests.filter(url =>
    url.pathname === '/api/v2/pokemon/' && url.searchParams.get('limit') === '28'
  );
  expect(pageRequests.map(url => url.searchParams.get('offset'))).toEqual(['0']);
});

test('actualiza el resumen si el recuento llega después de la primera página', async ({page}) => {
  const mocks = await mockApi(page, {holdCount:true});

  try {
    await page.goto('/');

    const pokemonButtons = page.getByRole('region', {name:'Lista de Pokémon'})
      .getByRole('list')
      .getByRole('button');
    const status = page.getByRole('status');
    await expect(pokemonButtons).toHaveCount(28);
    await expect(status).toHaveText(
      'Página 1. Mostrando 1 a 28. Selecciona un Pokémon de la lista o búscalo por nombre o ID.'
    );

    mocks.releaseCount();
    await expect(status).toHaveText(
      'Página 1 de 45. Mostrando 1 a 28. Selecciona un Pokémon de la lista o búscalo por nombre o ID.'
    );
  } finally {
    mocks.releaseCount();
  }
});

test('un recuento tardío no sobrescribe la carga ni el resultado de una ficha', async ({page}) => {
  const mocks = await mockApi(page, {holdCount:true, holdPokemonName:'pikachu'});
  const pokemonRequest = page.waitForRequest(request =>
    new URL(request.url()).pathname === '/api/v2/pokemon/pikachu'
  );

  try {
    await page.goto('/');
    await expect(page.getByRole('region', {name:'Lista de Pokémon'})
      .getByRole('list').getByRole('button')).toHaveCount(28);

    await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('Pikachu');
    await page.getByRole('button', {name:'Buscar', exact:true}).click();
    await pokemonRequest;
    const status = page.getByRole('status');
    await expect(status).toHaveText('Cargando ficha del Pokémon…');

    mocks.releaseCount();
    await expect(page.getByText('Hay 1234 Pokémon', {exact:true})).toBeVisible();
    await expect(status).toHaveText('Cargando ficha del Pokémon…');

    mocks.releasePokemon();
    await expect(page.getByTestId('pokemon-detail')
      .getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
    await expect(status).toHaveText('Ficha de pikachu cargada.');
  } finally {
    mocks.releaseCount();
    mocks.releasePokemon();
  }
});

test('restaura el resaltado del Pokémon seleccionado al volver a su página', async ({page}) => {
  await mockApi(page);
  await page.goto('/');

  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  const pokemonButtons = list.getByRole('list').getByRole('button');
  const pikachu = list.getByRole('button', {name:'pikachu', exact:true});
  const previous = page.getByRole('button', {name:'Página anterior', exact:true});
  const next = page.getByRole('button', {name:'Página siguiente', exact:true});
  await expect(next).toBeVisible();
  await pikachu.click();
  await expect(pikachu).toHaveAttribute('aria-pressed', 'true');

  await next.click();
  await expect(pokemonButtons.first()).toHaveText('pokemon-29');
  await expect(list.getByRole('button', {pressed:true})).toHaveCount(0);
  await expect(previous).toBeVisible();

  await previous.click();
  await expect(pikachu).toHaveAttribute('aria-pressed', 'true');
  await expect(pikachu).toHaveClass(/is-selected/);
  await expect(pikachu).toHaveCSS('background-color', 'rgb(179, 38, 30)');
});
