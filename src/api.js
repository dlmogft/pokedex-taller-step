export const API_BASE = 'https://pokeapi.co/api/v2';

const pokemonCache = new Map();
const abilityCache = new Map();

export class PokemonApiError extends Error {
  constructor(kind, status) {
    super(`PokéAPI request failed${status ? ` (${status})` : ''}.`);
    this.name = 'PokemonApiError';
    this.kind = kind;
    this.status = status;
  }
}

export function normalizePokemonQuery(value) {
  const query = String(value ?? '').trim().toLowerCase();

  if (/^\d+$/.test(query)) {
    return query.replace(/^0+(?=\d)/, '');
  }

  return query;
}

async function getJson(path) {
  let response;

  try {
    response = await fetch(`${API_BASE}${path}`);
  } catch {
    throw new PokemonApiError('network');
  }

  if (response.status === 404) {
    throw new PokemonApiError('not-found', response.status);
  }

  if (!response.ok) {
    const kind = response.status >= 500 ? 'server' : 'http';
    throw new PokemonApiError(kind, response.status);
  }

  try {
    return await response.json();
  } catch {
    throw new PokemonApiError('invalid-response', response.status);
  }
}

export async function getPokemonNameCatalog() {
  const pageSize = 2000;
  const names = [];
  let total = null;

  for (let offset = 0; total === null || offset < total; offset += pageSize) {
    const path = `/pokemon/?limit=${pageSize}${offset > 0 ? `&offset=${offset}` : ''}`;
    const data = await getJson(path);
    if (!Number.isSafeInteger(data?.count) || data.count < 0 || !Array.isArray(data?.results)) {
      throw new PokemonApiError('invalid-response');
    }

    if (total === null) total = data.count;
    else if (data.count !== total) throw new PokemonApiError('invalid-response');

    const pageNames = data.results
      .map(entry => entry?.name)
      .filter(name => typeof name === 'string' && name.length > 0)
      .map(normalizePokemonQuery);
    const expectedPageSize = Math.min(pageSize, total - offset);
    if (pageNames.length !== expectedPageSize) throw new PokemonApiError('invalid-response');

    names.push(...pageNames);
    if (names.length >= total) break;
  }

  return names;
}

export async function getPokemonList(offset = 0, limit = 28) {
  if (!Number.isSafeInteger(offset) || offset < 0 || ![28, 56].includes(limit)) {
    throw new PokemonApiError('invalid-query');
  }

  const data = await getJson(`/pokemon/?limit=${limit}&offset=${offset}`);

  if (!Array.isArray(data?.results)) {
    throw new PokemonApiError('invalid-response');
  }

  return data.results.filter(pokemon => typeof pokemon?.name === 'string');
}

export async function getRandomPokemonSelection(count) {
  if (!Number.isSafeInteger(count) || count <= 0) {
    throw new PokemonApiError('invalid-response');
  }

  const offset = Math.min(Math.floor(Math.random() * count), count - 1);
  const data = await getJson(`/pokemon?limit=1&offset=${offset}`);
  const pokemon = data?.results?.[0];

  if (typeof pokemon?.name !== 'string') {
    throw new PokemonApiError('invalid-response');
  }

  return {identifier:normalizePokemonQuery(pokemon.name), offset};
}

export async function getPokemonCount() {
  const data = await getJson('/pokemon/');

  if (!Number.isSafeInteger(data?.count) || data.count < 0) {
    throw new PokemonApiError('invalid-response');
  }

  return data.count;
}

function cachePokemon(pokemon) {
  const name = normalizePokemonQuery(pokemon?.name);
  const id = pokemon?.id;

  if (name) pokemonCache.set(name, pokemon);
  if (Number.isInteger(id) && id > 0) pokemonCache.set(String(id), pokemon);
}

export async function getPokemonDetail(identifier) {
  const query = normalizePokemonQuery(identifier);

  if (!query) {
    throw new PokemonApiError('invalid-query');
  }

  const cachedPokemon = pokemonCache.get(query);
  if (cachedPokemon) return cachedPokemon;

  const pokemon = await getJson(`/pokemon/${encodeURIComponent(query)}`);

  if (!pokemon || typeof pokemon.name !== 'string' || !Number.isInteger(pokemon.id)) {
    throw new PokemonApiError('invalid-response');
  }

  cachePokemon(pokemon);
  return pokemon;
}

async function getAbilityDetail(identifier) {
  const query = normalizePokemonQuery(identifier);
  if (!query) throw new PokemonApiError('invalid-query');

  const cachedAbility = abilityCache.get(query);
  if (cachedAbility) return cachedAbility;

  const ability = await getJson(`/ability/${encodeURIComponent(query)}/`);
  if (!ability || typeof ability.name !== 'string' || !Number.isInteger(ability.id)) {
    throw new PokemonApiError('invalid-response');
  }

  abilityCache.set(normalizePokemonQuery(ability.name), ability);
  abilityCache.set(String(ability.id), ability);
  return ability;
}

export async function getPokemonAbilities(pokemon) {
  const abilityEntries = Array.isArray(pokemon?.abilities) ? pokemon.abilities : [];
  const identifiers = [...new Set(
    abilityEntries
      .map(entry => entry?.ability?.name ?? entry?.ability?.id)
      .map(normalizePokemonQuery)
      .filter(Boolean),
  )];
  const hiddenIdentifiers = new Set(
    abilityEntries
      .filter(entry => entry?.is_hidden)
      .map(entry => normalizePokemonQuery(entry?.ability?.name ?? entry?.ability?.id))
      .filter(Boolean),
  );
  const results = await Promise.allSettled(identifiers.map(getAbilityDetail));
  const names = [];
  const hiddenNames = [];
  let failed = false;

  for (const [index, result] of results.entries()) {
    if (result.status === 'fulfilled') {
      names.push(result.value.name);
      if (hiddenIdentifiers.has(identifiers[index])) hiddenNames.push(result.value.name);
    } else {
      failed = true;
    }
  }

  return {names, hiddenNames, failed};
}
