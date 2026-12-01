import { test, expect } from '@playwright/test';
import { mockApi } from './mocks.js';

async function searchPatternWithCatalogFailure(page, failure) {
  await mockApi(page, {nameCatalogFailure:failure});
  await page.goto('/');
  await expect(page.getByRole('region', {name:'Lista de Pokémon'})
    .getByRole('list').getByRole('button')).toHaveCount(28);

  await page.getByLabel('Buscar Pokémon por nombre o número', {exact:true}).fill('Pi*');
  await page.getByRole('button', {name:'Buscar', exact:true}).click();
}

test('muestra el fallo de red si no se puede cargar el catálogo para un patrón', async ({page}) => {
  await searchPatternWithCatalogFailure(page, 'network');

  await expect(page.getByRole('alert')).toHaveText(
    'No se pudo conectar. Comprueba la conexión e inténtalo de nuevo.'
  );
  await expect(page.getByTestId('pokemon-detail').getByRole('heading')).toHaveCount(0);
});

test('distingue un 5xx al cargar el catálogo para un patrón', async ({page}) => {
  await searchPatternWithCatalogFailure(page, 'server');

  await expect(page.getByRole('alert')).toHaveText(
    'El servicio de Pokémon tiene un problema. Inténtalo de nuevo más tarde.'
  );
  await expect(page.getByTestId('pokemon-detail').getByRole('heading')).toHaveCount(0);
});
