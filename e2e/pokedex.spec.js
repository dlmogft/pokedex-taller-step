import { test, expect } from '@playwright/test';
import { mockApi, fixture, mockPokemonCount } from './mocks.js';
const apiRequestsByPage = new WeakMap();

async function expectCountAlignedWithStatus(page) {
  const status = page.getByRole('status');
  const count = page.locator('#pokemon-count');
  const row = page.locator('.status-row');
  const [statusBox, countBox, rowBox] = await Promise.all([
    status.boundingBox(),
    count.boundingBox(),
    row.boundingBox(),
  ]);
  const [statusFontSize, countFontSize] = await Promise.all([
    status.evaluate(element => getComputedStyle(element).fontSize),
    count.evaluate(element => getComputedStyle(element).fontSize),
  ]);

  expect(countBox.x).toBeGreaterThan(statusBox.x);
  expect(Math.abs(statusBox.y - countBox.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(rowBox.x + rowBox.width - countBox.x - countBox.width)).toBeLessThanOrEqual(1);
  expect(countFontSize).toBe(statusFontSize);
}

test.beforeEach(async ({page}) => {
  const apiRequests = [];
  apiRequestsByPage.set(page, apiRequests);
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.hostname === 'pokeapi.co') apiRequests.push(url);
  });
  await mockApi(page);
  await page.goto('/');
});

test('al arrancar pide el recuento y una página sin detalles', async ({page}) => {
  await expect(page.getByText(`Hay ${mockPokemonCount} Pokémon`, {exact:true})).toBeVisible();
  await expect(page.getByRole('region', {name:'Lista de Pokémon'}).getByRole('list').getByRole('button')).toHaveCount(28);
  await expectCountAlignedWithStatus(page);

  const apiRequests = apiRequestsByPage.get(page);
  expect(apiRequests.filter(url => url.pathname === '/api/v2/pokemon/' && !url.search)).toHaveLength(1);
  expect(apiRequests.filter(url => url.pathname === '/api/v2/pokemon/'
    && url.searchParams.get('limit') === '28'
    && url.searchParams.get('offset') === '0')).toHaveLength(1);
  const nameCatalogRequests = apiRequests.filter(url =>
    url.pathname === '/api/v2/pokemon/' && url.searchParams.get('limit') === '2000'
  );
  expect(nameCatalogRequests).toHaveLength(1);
  expect(nameCatalogRequests[0].searchParams.get('offset')).toBeNull();
  expect(apiRequests.filter(url => url.pathname.startsWith('/api/v2/pokemon/'))
    .filter(url => url.pathname !== '/api/v2/pokemon/')).toHaveLength(0);
  expect(apiRequests.filter(url => url.pathname.startsWith('/api/v2/ability/'))).toHaveLength(0);
});

test('explica los formatos admitidos en el campo de búsqueda', async ({page}) => {
  const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
  const hint = page.locator('#search-hint');

  await expect(search).toHaveAccessibleDescription(
    'Puedes usar * como comodín para cualquier secuencia; por ejemplo, pi*chu.'
  );
  await expect(hint).toBeVisible();
  const searchBox = await search.boundingBox();
  const hintBox = await hint.boundingBox();
  expect(hintBox.y).toBeGreaterThanOrEqual(searchBox.y + searchBox.height);
});

test('adapta el fondo del sprite al tema y conserva su texto alternativo', async ({page}) => {
  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('Pikachu');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  const sprite = detail.getByRole('img', {name:'Imagen frontal de pikachu', exact:true});
  await expect(detail.getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
  await expect(sprite).toBeVisible();
  await expect(sprite).toHaveCSS('background-color', 'rgb(230, 244, 255)');
  await expect(sprite).toHaveAccessibleName('Imagen frontal de pikachu');

  await page.locator('#theme-toggle').click();
  await expect(sprite).toHaveCSS('background-color', 'rgb(39, 56, 74)');
  await expect(sprite).toHaveAccessibleName('Imagen frontal de pikachu');
});

test('permite seleccionar solo las variantes de sprite disponibles', async ({page}) => {
  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('Pikachu');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  const sprite = detail.getByRole('img', {name:'Imagen frontal de pikachu', exact:true});
  const variants = detail.getByRole('group', {name:'Vista del sprite', exact:true});
  await expect(sprite).toBeVisible();
  await expect(variants.getByRole('radio')).toHaveCount(4);
  await expect(variants.getByRole('radio', {name:'Frontal', exact:true})).toBeChecked();

  await variants.getByRole('radio', {name:'Frontal variocolor', exact:true}).check();
  const shinySprite = detail.getByRole('img', {name:'Imagen frontal variocolor de pikachu', exact:true});
  await expect(shinySprite).toBeVisible();
  await expect(shinySprite).toHaveAttribute('src', /variant=front-shiny/);
  await expect(variants.getByRole('radio', {name:'Frontal variocolor', exact:true})).toBeChecked();

  await variants.getByRole('radio', {name:'Trasera', exact:true}).check();
  const backSprite = detail.getByRole('img', {name:'Imagen trasera de pikachu', exact:true});
  await expect(backSprite).toBeVisible();
  await expect(backSprite).toHaveAttribute('src', /variant=back/);
});

test('muestra los movimientos en un selector desplegable accesible sin pedirlos por separado', async ({page}) => {
  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('Pikachu');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  const moves = detail.getByRole('combobox', {
    name:`Movimientos disponibles (${fixture.moves.length})`,
    exact:true,
  });
  await expect(moves.locator('option')).toHaveCount(fixture.moves.length + 1);
  await expect(moves.locator('option').first()).toHaveText('Selecciona un movimiento');
  await expect(moves).toHaveValue('');

  await moves.focus();
  await page.keyboard.press('ArrowDown');
  await expect(moves).toHaveValue(fixture.moves[0].move.name);
  await page.keyboard.press('ArrowDown');
  await expect(moves).toHaveValue(fixture.moves[1].move.name);

  const moveRequests = apiRequestsByPage.get(page).filter(url => url.pathname.startsWith('/api/v2/move/'));
  expect(moveRequests).toHaveLength(0);
});

test('muestra los objetos que puede llevar en un selector sin pedirlos por separado', async ({page}) => {
  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('Pikachu');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  const items = detail.getByRole('combobox', {
    name:`Objetos que puede llevar (${fixture.held_items.length})`,
    exact:true,
  });
  await expect(items.locator('option')).toHaveCount(fixture.held_items.length + 1);
  await expect(items.locator('option').first()).toHaveText('Selecciona un objeto');
  await expect(items).toHaveValue('');

  await items.focus();
  await page.keyboard.press('ArrowDown');
  await expect(items).toHaveValue(fixture.held_items[0].item.name);
  await page.keyboard.press('ArrowDown');
  await expect(items).toHaveValue(fixture.held_items[1].item.name);

  const itemRequests = apiRequestsByPage.get(page).filter(url => url.pathname.startsWith('/api/v2/item/'));
  expect(itemRequests).toHaveLength(0);
});

test('coloca las variantes a la derecha en escritorio y debajo en móvil', async ({page}) => {
  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('Pikachu');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  const sprite = detail.locator('.pokemon-sprite');
  const variants = detail.getByRole('group', {name:'Vista del sprite', exact:true});
  await expect(sprite).toBeVisible();
  await expect(variants).toBeVisible();

  await page.setViewportSize({width:1280, height:800});
  const desktopSprite = await sprite.boundingBox();
  const desktopVariants = await variants.boundingBox();
  expect(desktopVariants.x).toBeGreaterThanOrEqual(desktopSprite.x + desktopSprite.width);
  const optionTops = await variants.locator('label').evaluateAll(elements =>
    elements.map(element => element.getBoundingClientRect().top)
  );
  expect(optionTops.every((top, index) => index === 0 || top > optionTops[index - 1])).toBe(true);

  await page.setViewportSize({width:320, height:800});
  const mobileSprite = await sprite.boundingBox();
  const mobileVariants = await variants.boundingBox();
  expect(mobileVariants.y).toBeGreaterThanOrEqual(mobileSprite.y + mobileSprite.height);
  const dimensions = await page.evaluate(() => ({
    scrollWidth:document.documentElement.scrollWidth,
    clientWidth:document.documentElement.clientWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);
});

test('busca Pikachu con el contrato acordado', async ({page}) => {
  await expect(page.getByText(`Hay ${mockPokemonCount} Pokémon`, {exact:true})).toBeVisible();
  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  await expect(list.getByRole('list').getByRole('button')).toHaveCount(28);
  await expect(list.getByRole('button', {name:'sandslash', exact:true})).toBeVisible();
  const columnCount = await page.locator('#pokemon-list').evaluate(element =>
    getComputedStyle(element).gridTemplateColumns.split(' ').length
  );
  expect(columnCount).toBe(4);
  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('Pikachu');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();
  const detail = page.getByTestId('pokemon-detail');
  await expect(detail.getByRole('heading', {name:fixture.name, exact:true})).toBeVisible();
  await expect(detail.locator('.pokemon-detail-group > h3')).toHaveText([
    'Datos físicos', 'Combate', 'Movimientos y objetos',
  ]);
  await expect(page.getByRole('status')).toHaveText('Ficha de pikachu cargada.');
  await expectCountAlignedWithStatus(page);
  await expect(detail.getByRole('img', {name:`Imagen frontal de ${fixture.name}`, exact:true})).toBeVisible();
  await expect(detail.locator('p')).toHaveText([
    `Número: ${fixture.id}`,
    `Tipos: ${fixture.types[0].type.name}`,
    'Habilidades: static, lightning-rod (oculta)',
  ]);
  await expect(detail.locator('.pokemon-facts dt')).toHaveText(['Altura', 'Peso', 'Experiencia base']);
  await expect(detail.locator('.pokemon-facts dd')).toHaveText(['0,4 m', '6 kg', '112 / 255']);
  const experienceBar = detail.locator('.pokemon-fact-progress progress');
  await expect(experienceBar).toHaveAttribute('max', '255');
  await expect(experienceBar).toHaveAttribute('value', '112');
  await expect(experienceBar).toHaveAccessibleName('Experiencia base: 112 de 255');
  const stats = detail.locator('.pokemon-stats');
  await expect(detail.getByRole('heading', {name:'Estadísticas base (escala 0–255)', exact:true})).toBeVisible();
  await expect(stats.locator('dt')).toHaveText([
    'PS', 'Ataque', 'Defensa', 'Ataque especial', 'Defensa especial', 'Velocidad',
  ]);
  await expect(stats.locator('.pokemon-stat-value')).toHaveText(['35', '55', '40', '50', '50', '90']);
  const statBars = stats.getByRole('progressbar');
  await expect(statBars).toHaveCount(6);
  await expect(statBars.nth(0)).toHaveAttribute('max', '255');
  await expect(statBars.nth(0)).toHaveAttribute('value', '35');
  await expect(statBars.nth(0)).toHaveAccessibleName('PS: 35 de 255');
  await expect(page.getByLabel('Buscar Pokémon por nombre o número', {exact:true})).toHaveValue('Pikachu');
  await expect(detail.locator('.pokemon-match-pagination')).toHaveCount(0);
  const abilityRequests = apiRequestsByPage.get(page)
    .filter(url => url.pathname.startsWith('/api/v2/ability/'))
    .map(url => url.pathname)
    .sort();
  expect(abilityRequests).toEqual([
    '/api/v2/ability/lightning-rod/',
    '/api/v2/ability/static/',
  ]);
  const factTerms = detail.locator('.pokemon-facts dt');
  const factValues = detail.locator('.pokemon-facts dd');
  const heightLabelBox = await factTerms.nth(0).boundingBox();
  const heightValueBox = await factValues.nth(0).boundingBox();
  const weightLabelBox = await factTerms.nth(1).boundingBox();
  expect(weightLabelBox.x).toBeGreaterThan(heightValueBox.x + heightValueBox.width);
  expect(Math.abs(weightLabelBox.y - heightLabelBox.y)).toBeLessThanOrEqual(1);

  await page.setViewportSize({width:320, height:800});
  const narrowHeightValueBox = await factValues.nth(0).boundingBox();
  const narrowWeightLabelBox = await factTerms.nth(1).boundingBox();
  expect(narrowWeightLabelBox.y).toBeGreaterThanOrEqual(narrowHeightValueBox.y + narrowHeightValueBox.height);
  const dimensions = await page.evaluate(() => ({
    scrollWidth:document.documentElement.scrollWidth,
    clientWidth:document.documentElement.clientWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);

  const pikachuButton = list.getByRole('button', {name:fixture.name, exact:true});
  await expect(pikachuButton).toHaveAttribute('aria-pressed', 'true');
  await expect(pikachuButton).toHaveClass(/is-selected/);
  const pageRequests = apiRequestsByPage.get(page).filter(url =>
    url.pathname === '/api/v2/pokemon/' && url.searchParams.get('limit') === '28'
  );
  expect(pageRequests.map(url => url.searchParams.get('offset'))).toEqual(['0']);
});

test('satura la barra de experiencia sin truncar el valor real', async ({page}) => {
  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('pokemon-exp-overflow');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  await expect(detail.getByRole('heading', {name:'pokemon-exp-overflow', exact:true})).toBeVisible();
  await expect(detail.locator('.pokemon-fact-progress .pokemon-fact-value')).toHaveText('300 / 255');
  const experienceBar = detail.locator('.pokemon-fact-progress progress');
  await expect(experienceBar).toHaveAttribute('max', '255');
  await expect(experienceBar).toHaveAttribute('value', '255');
  await expect(experienceBar).toHaveAccessibleName('Experiencia base: 300 de 255');
  await expect(experienceBar).toHaveCSS('accent-color', 'rgb(198, 40, 40)');
});

test('colorea las barras de estadísticas y experiencia según sus rangos', async ({page}) => {
  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('pokemon-stat-color-boundaries');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  const statBars = detail.locator('.pokemon-stats progress');
  const experienceBar = detail.locator('.pokemon-fact-progress progress');
  const lightColors = [
    'rgb(46, 125, 50)',
    'rgb(21, 101, 192)',
    'rgb(21, 101, 192)',
    'rgb(180, 83, 9)',
    'rgb(180, 83, 9)',
    'rgb(198, 40, 40)',
  ];
  await expect(statBars).toHaveCount(lightColors.length);
  for (const [index, color] of lightColors.entries()) {
    await expect(statBars.nth(index)).toHaveCSS('accent-color', color);
  }
  await expect(experienceBar).toHaveCSS('accent-color', 'rgb(180, 83, 9)');

  await page.locator('#theme-toggle').click();
  const darkColors = [
    'rgb(102, 187, 106)',
    'rgb(100, 181, 246)',
    'rgb(100, 181, 246)',
    'rgb(255, 183, 77)',
    'rgb(255, 183, 77)',
    'rgb(239, 83, 80)',
  ];
  for (const [index, color] of darkColors.entries()) {
    await expect(statBars.nth(index)).toHaveCSS('accent-color', color);
  }
  await expect(experienceBar).toHaveCSS('accent-color', 'rgb(255, 183, 77)');
});

test('normaliza espacios y mayúsculas y reutiliza caché por ID', async ({page}) => {
  const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
  const submit = page.getByRole('button', {name:'Buscar', exact:true});
  const detail = page.getByTestId('pokemon-detail');

  await search.fill('  PIKACHU  ');
  await submit.click();
  await expect(detail.getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();

  await search.fill('25');
  await submit.click();
  await expect(detail.getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();

  const detailRequests = apiRequestsByPage.get(page).filter(url =>
    url.pathname.startsWith('/api/v2/pokemon/') && url.pathname !== '/api/v2/pokemon/'
  );
  expect(detailRequests.map(url => url.pathname)).toEqual(['/api/v2/pokemon/pikachu']);
  const abilityRequests = apiRequestsByPage.get(page).filter(url => url.pathname.startsWith('/api/v2/ability/'));
  expect(abilityRequests).toHaveLength(2);
});

test('reutiliza la caché de Pokémon al pasar de ID a nombre', async ({page}) => {
  const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
  const submit = page.getByRole('button', {name:'Buscar', exact:true});
  const detail = page.getByTestId('pokemon-detail');

  await search.fill('25');
  await submit.click();
  await expect(detail.getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
  await search.fill('Pikachu');
  await submit.click();
  await expect(detail.getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();

  const detailRequests = apiRequestsByPage.get(page).filter(url =>
    url.pathname.startsWith('/api/v2/pokemon/') && url.pathname !== '/api/v2/pokemon/'
  );
  expect(detailRequests.map(url => url.pathname)).toEqual(['/api/v2/pokemon/25']);
});

test('resalta el botón correcto al buscar por ID con ceros iniciales', async ({page}) => {
  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('025');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  await expect(detail.getByRole('heading', {name:fixture.name, exact:true})).toBeVisible();
  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  await expect(list.getByRole('button', {name:fixture.name, exact:true})).toHaveAttribute('aria-pressed', 'true');
  const detailRequests = apiRequestsByPage.get(page).filter(url =>
    url.pathname.startsWith('/api/v2/pokemon/') && url.pathname !== '/api/v2/pokemon/'
  );
  expect(detailRequests.map(url => url.pathname)).toEqual(['/api/v2/pokemon/25']);
});

test('busca por ID y navega a la página del Pokémon fuera de la primera lista', async ({page}) => {
  const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
  await search.fill('151');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  await expect(detail.getByRole('heading', {name:'mew', exact:true})).toBeVisible();
  await expect(detail).toContainText('Número: 151');
  await expect(search).toHaveValue('151');
  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  await expect(list.getByRole('button', {name:'pokemon-141', exact:true})).toBeVisible();
  await expect(list.getByRole('button', {name:'mew', exact:true})).toHaveAttribute('aria-pressed', 'true');
  const pageRequests = apiRequestsByPage.get(page).filter(url =>
    url.pathname === '/api/v2/pokemon/' && url.searchParams.get('limit') === '28'
  );
  expect(pageRequests.map(url => url.searchParams.get('offset'))).toContain('140');
});

test('resalta el botón al cargar un Pokémon desde la lista', async ({page}) => {
  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
  await search.fill('texto anterior');
  const bulbasaurButton = list.getByRole('button', {name:'bulbasaur', exact:true});
  await bulbasaurButton.click();

  await expect(page.getByTestId('pokemon-detail').getByRole('heading', {name:'bulbasaur', exact:true})).toBeVisible();
  await expect(bulbasaurButton).toHaveAttribute('aria-pressed', 'true');
  await expect(bulbasaurButton).toHaveClass(/is-selected/);
  await expect(bulbasaurButton).toHaveCSS('background-color', 'rgb(179, 38, 30)');
  await expect(search).toHaveValue('1');
  await expect(list.getByRole('button', {name:'ivysaur', exact:true})).toHaveAttribute('aria-pressed', 'false');
});

test('navega y resalta al buscar por nombre un Pokémon de otra página', async ({page}) => {
  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  const bulbasaurButton = list.getByRole('button', {name:'bulbasaur', exact:true});
  await bulbasaurButton.click();
  await expect(bulbasaurButton).toHaveAttribute('aria-pressed', 'true');

  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('mew');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  await expect(detail.getByRole('heading', {name:'mew', exact:true})).toBeVisible();
  await expect(page.getByLabel('Buscar Pokémon por nombre o número', {exact:true})).toHaveValue('mew');
  await expect(list.getByRole('button', {name:'pokemon-141', exact:true})).toBeVisible();
  await expect(list.getByRole('button', {pressed:true})).toHaveCount(1);
  await expect(list.getByRole('button', {name:'mew', exact:true})).toHaveAttribute('aria-pressed', 'true');
});

test('Pi* activa las coincidencias por prefijo', async ({page}) => {
  const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
  await search.fill('Pi*');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  const matchesNavigation = detail.getByRole('navigation', {name:'Coincidencias para pi*', exact:true});
  await expect(detail.getByRole('heading', {name:'pidgey', exact:true})).toBeVisible();
  await expect(matchesNavigation.getByText('Coincidencia 1 de 4', {exact:true})).toBeVisible();
  await matchesNavigation.getByRole('button', {name:'Siguiente coincidencia', exact:true}).click();
  await expect(detail.getByRole('heading', {name:'pidgeotto', exact:true})).toBeVisible();
  await matchesNavigation.getByRole('button', {name:'Siguiente coincidencia', exact:true}).click();
  await expect(detail.getByRole('heading', {name:'pidgeot', exact:true})).toBeVisible();
  await matchesNavigation.getByRole('button', {name:'Siguiente coincidencia', exact:true}).click();
  await expect(detail.getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
  await expect(matchesNavigation.getByText('Coincidencia 4 de 4', {exact:true})).toBeVisible();
  await expect(search).toHaveValue('Pi*');
});

test('el asterisco al inicio o en medio del patrón también coincide', async ({page}) => {
  const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
  const submit = page.getByRole('button', {name:'Buscar', exact:true});
  const detail = page.getByTestId('pokemon-detail');

  await search.fill('*achu');
  await submit.click();
  await expect(detail.getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
  await expect(detail.locator('.pokemon-match-pagination')).toHaveCount(0);
  await expect(search).toHaveValue('*achu');

  await search.fill('Pi*u');
  await submit.click();
  await expect(detail.getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
  await expect(detail.locator('.pokemon-match-pagination')).toHaveCount(0);
  await expect(search).toHaveValue('Pi*u');

  await search.fill('Pi*ka*chu');
  await submit.click();
  await expect(detail.getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
  await expect(detail.locator('.pokemon-match-pagination')).toHaveCount(0);
  await expect(search).toHaveValue('Pi*ka*chu');
});

test('recorre todas las coincidencias de patrones con asterisco inicial y en medio', async ({page}) => {
  const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
  const submit = page.getByRole('button', {name:'Buscar', exact:true});
  const detail = page.getByTestId('pokemon-detail');
  const cases = [
    {pattern:'*saur', names:['bulbasaur', 'ivysaur', 'venusaur']},
    {pattern:'p*ge*', names:['pidgey', 'pidgeotto', 'pidgeot']},
  ];

  for (const {pattern, names} of cases) {
    await search.fill(pattern);
    await submit.click();

    const navigation = detail.getByRole('navigation', {
      name:`Coincidencias para ${pattern}`,
      exact:true,
    });
    await expect(detail.getByRole('heading', {name:names[0], exact:true})).toBeVisible();
    await expect(navigation.getByText(`Coincidencia 1 de ${names.length}`, {exact:true})).toBeVisible();

    for (const [index, name] of names.slice(1).entries()) {
      await navigation.getByRole('button', {name:'Siguiente coincidencia', exact:true}).click();
      await expect(detail.getByRole('heading', {name, exact:true})).toBeVisible();
      await expect(navigation.getByText(`Coincidencia ${index + 2} de ${names.length}`, {exact:true})).toBeVisible();
    }

    await expect(navigation.getByRole('button', {name:'Siguiente coincidencia', exact:true})).toBeDisabled();
    await expect(search).toHaveValue(pattern);
  }
});

test('rechaza patrones cuyos fragmentos aparecen en orden inverso', async ({page}) => {
  const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
  await search.fill('*chu*pi*');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  await expect(page.getByRole('alert')).toHaveText('No se encontró ese Pokémon. Prueba otro nombre o ID.');
  await expect(detail.getByRole('heading')).toHaveCount(0);
  await expect(detail.locator('.pokemon-match-pagination')).toHaveCount(0);

  const detailRequests = apiRequestsByPage.get(page).filter(url =>
    url.pathname.startsWith('/api/v2/pokemon/') && url.pathname !== '/api/v2/pokemon/'
  );
  expect(detailRequests).toHaveLength(0);
});

test('un prefijo terminado en asterisco pagina las coincidencias en la ficha', async ({page}) => {
  const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
  await search.fill('pokemon-habilidad-*');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  const matchesNavigation = detail.getByRole('navigation', {name:'Coincidencias para pokemon-habilidad-*', exact:true});
  await expect(detail.getByRole('heading', {name:'pokemon-habilidad-parcial', exact:true})).toBeVisible();
  await expect(matchesNavigation.getByText('Coincidencia 1 de 3', {exact:true})).toBeVisible();
  await expect(matchesNavigation.getByRole('button', {name:'Coincidencia anterior', exact:true})).toBeDisabled();
  await expect(search).toHaveValue('pokemon-habilidad-*');

  await matchesNavigation.getByRole('button', {name:'Siguiente coincidencia', exact:true}).click();
  await expect(detail.getByRole('heading', {name:'pokemon-habilidad-id', exact:true})).toBeVisible();
  await expect(matchesNavigation.getByText('Coincidencia 2 de 3', {exact:true})).toBeVisible();
  await expect(matchesNavigation.getByRole('button', {name:'Coincidencia anterior', exact:true})).toBeEnabled();
  await expect(matchesNavigation.getByRole('button', {name:'Siguiente coincidencia', exact:true})).toBeEnabled();

  await matchesNavigation.getByRole('button', {name:'Siguiente coincidencia', exact:true}).click();
  await expect(detail.getByRole('heading', {name:'pokemon-habilidad-duplicada', exact:true})).toBeVisible();
  await expect(matchesNavigation.getByText('Coincidencia 3 de 3', {exact:true})).toBeVisible();
  await expect(matchesNavigation.getByRole('button', {name:'Siguiente coincidencia', exact:true})).toBeDisabled();

  await matchesNavigation.getByRole('button', {name:'Coincidencia anterior', exact:true}).click();
  await expect(detail.getByRole('heading', {name:'pokemon-habilidad-id', exact:true})).toBeVisible();
  await expect(matchesNavigation.getByText('Coincidencia 2 de 3', {exact:true})).toBeVisible();
  await expect(search).toHaveValue('pokemon-habilidad-*');
});

test('Pi sin asterisco no activa la búsqueda por prefijo', async ({page}) => {
  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('Pi');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  await expect(page.getByRole('alert')).toHaveText('No se encontró ese Pokémon. Prueba otro nombre o ID.');
  const detail = page.getByTestId('pokemon-detail');
  await expect(detail.getByRole('heading')).toHaveCount(0);
  await expect(detail.locator('.pokemon-match-pagination')).toHaveCount(0);
  const requests = apiRequestsByPage.get(page);
  expect(requests.some(url => url.pathname === '/api/v2/pokemon/pi')).toBe(true);
  expect(requests.some(url => url.pathname === '/api/v2/pokemon/pidgey')).toBe(false);
});

test('rechaza el asterisco sin un prefijo', async ({page}) => {
  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('*');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  await expect(page.getByRole('alert')).toHaveText('Escribe letras o números junto al asterisco.');
  await expect(page.getByTestId('pokemon-detail').getByRole('heading')).toHaveCount(0);
});

test('rechaza varios asteriscos sin texto literal', async ({page}) => {
  const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
  await search.fill('***');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  await expect(page.getByRole('alert')).toHaveText('Escribe letras o números junto al asterisco.');
  await expect(search).toHaveValue('***');
  await expect(detail.getByRole('heading')).toHaveCount(0);
  await expect(detail.locator('.pokemon-match-pagination')).toHaveCount(0);

  const detailRequests = apiRequestsByPage.get(page).filter(url =>
    url.pathname.startsWith('/api/v2/pokemon/') && url.pathname !== '/api/v2/pokemon/'
  );
  expect(detailRequests).toHaveLength(0);
});

test('limpia el resaltado al buscar un Pokémon no encontrado', async ({page}) => {
  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  await list.getByRole('button', {name:'bulbasaur', exact:true}).click();
  await expect(list.getByRole('button', {pressed:true})).toHaveCount(1);

  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('noexiste123');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  await expect(page.getByRole('alert')).toHaveText('No se encontró ese Pokémon. Prueba otro nombre o ID.');
  await expect(list.getByRole('button', {pressed:true})).toHaveCount(0);
  await expect(page.getByTestId('pokemon-detail').getByRole('heading')).toHaveCount(0);
});

test('muestra el 404 para un ID numérico inexistente', async ({page}) => {
  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('999999');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  await expect(page.getByRole('alert')).toHaveText('No se encontró ese Pokémon. Prueba otro nombre o ID.');
  await expect(page.getByTestId('pokemon-detail').getByRole('heading')).toHaveCount(0);
});

test('distingue un fallo de red y despeja la ficha anterior', async ({page}) => {
  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  await list.getByRole('button', {name:'bulbasaur', exact:true}).click();
  await expect(page.getByTestId('pokemon-detail').getByRole('heading', {name:'bulbasaur', exact:true})).toBeVisible();

  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('fallored');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  await expect(page.getByRole('alert')).toHaveText('No se pudo conectar. Comprueba la conexión e inténtalo de nuevo.');
  await expect(page.getByTestId('pokemon-detail').getByRole('heading')).toHaveCount(0);
  await expect(list.getByRole('button', {pressed:true})).toHaveCount(0);
});

test('distingue un error 5xx de un Pokémon no encontrado', async ({page}) => {
  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  await list.getByRole('button', {name:'bulbasaur', exact:true}).click();
  await expect(page.getByTestId('pokemon-detail').getByRole('heading', {name:'bulbasaur', exact:true})).toBeVisible();

  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('server500');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  await expect(page.getByRole('alert')).toHaveText('El servicio de Pokémon tiene un problema. Inténtalo de nuevo más tarde.');
  await expect(page.getByTestId('pokemon-detail').getByRole('heading')).toHaveCount(0);
  await expect(list.getByRole('button', {pressed:true})).toHaveCount(0);

  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('Pikachu');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();
  await expect(page.getByTestId('pokemon-detail').getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
  await expect(page.getByRole('alert')).toBeHidden();
});

test('valida una búsqueda vacía sin seleccionar ningún botón', async ({page}) => {
  const list = page.getByRole('region', {name:'Lista de Pokémon'});
  await list.getByRole('button', {name:'bulbasaur', exact:true}).click();

  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('   ');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  await expect(page.getByRole('alert')).toHaveText('Escribe el nombre o el ID de un Pokémon.');
  await expect(list.getByRole('button', {pressed:true})).toHaveCount(0);
});

test('muestra el detalle aunque el sprite sea nulo', async ({page}) => {
  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('sinimagen');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  await expect(detail.getByRole('heading', {name:'sinimagen', exact:true})).toBeVisible();
  await expect(detail.locator('.pokemon-sprite-variants')).toHaveCount(0);
  await expect(detail).toContainText('Imagen no disponible.');
  await expect(detail).toContainText('Tipos: psychic');
  await expect(detail).toContainText('Número: 151');
  const moves = detail.getByRole('combobox', {name:'Movimientos disponibles (0)', exact:true});
  await expect(moves).toBeDisabled();
  await expect(moves.locator('option')).toHaveText('No hay movimientos disponibles.');
  const items = detail.getByRole('combobox', {name:'Objetos que puede llevar (0)', exact:true});
  await expect(items).toBeDisabled();
  await expect(items.locator('option')).toHaveText('No hay objetos disponibles.');
});

test('conserva la ficha si falla la consulta de una habilidad', async ({page}) => {
  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('pokemon-habilidad-parcial');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();

  const detail = page.getByTestId('pokemon-detail');
  await expect(detail.getByRole('heading', {name:'pokemon-habilidad-parcial', exact:true})).toBeVisible();
  await expect(detail).toContainText('Habilidades: static (algunas no disponibles)');
  await expect(page.getByRole('alert')).toBeHidden();
});

test('recupera la búsqueda tras un error 404', async ({page}) => {
  const search = page.getByLabel('Buscar Pokémon por nombre o número', {exact:true});
  const submit = page.getByRole('button', {name:'Buscar', exact:true});

  await search.fill('noexiste123');
  await submit.click();
  await expect(page.getByRole('alert')).toBeVisible();

  await search.fill('Pikachu');
  await submit.click();

  await expect(page.getByTestId('pokemon-detail').getByRole('heading', {name:'pikachu', exact:true})).toBeVisible();
  await expect(page.getByRole('alert')).toBeHidden();
});
