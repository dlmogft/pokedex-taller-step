import { readFile } from 'node:fs/promises';
const fixture = JSON.parse(await readFile(new URL('../fixtures/pikachu.json', import.meta.url), 'utf8'));
const svg = await readFile(new URL('../fixtures/tarjeta-didactica.svg', import.meta.url), 'utf8');
export const mockPokemonCount = 1234;
const names = ['bulbasaur', 'ivysaur', 'venusaur', 'charmander', 'charmeleon', 'charizard', 'squirtle', 'wartortle', 'blastoise', 'caterpie', 'metapod', 'butterfree', 'weedle', 'kakuna', 'beedrill', 'pidgey', 'pidgeotto', 'pidgeot', 'rattata', 'raticate', 'spearow', 'fearow', 'ekans', 'arbok', 'pikachu', 'raichu', 'sandshrew', 'sandslash'];
const mockNamesById = {
  151:'mew',
  900:'pokemon-habilidad-parcial',
  901:'pokemon-habilidad-id',
  902:'pokemon-habilidad-duplicada',
  903:'pokemon-exp-overflow',
};
const getMockPokemonName = index => names[index] ?? mockNamesById[index + 1] ?? `pokemon-${index + 1}`;
const defaultMockStats = [
  {base_stat:50, stat:{name:'hp'}},
  {base_stat:50, stat:{name:'attack'}},
  {base_stat:50, stat:{name:'defense'}},
  {base_stat:50, stat:{name:'special-attack'}},
  {base_stat:50, stat:{name:'special-defense'}},
  {base_stat:50, stat:{name:'speed'}},
];
const statColorBoundaryStats = [
  {base_stat:63, stat:{name:'hp'}},
  {base_stat:64, stat:{name:'attack'}},
  {base_stat:127, stat:{name:'defense'}},
  {base_stat:128, stat:{name:'special-attack'}},
  {base_stat:191, stat:{name:'special-defense'}},
  {base_stat:192, stat:{name:'speed'}},
];
const defaultMockMoves = [
  {move:{name:'tackle'}},
  {move:{name:'quick-attack'}},
];
const defaultMockHeldItems = [
  {item:{name:'oran-berry'}},
  {item:{name:'potion'}},
];
const withMockCharacteristics = pokemon => ({
  height:10,
  weight:100,
  base_experience:50,
  stats:defaultMockStats,
  moves:defaultMockMoves,
  held_items:defaultMockHeldItems,
  ...pokemon,
});
export { fixture };
export async function mockApi(page, {
  failCount = false,
  holdCount = false,
  pokemonCount = mockPokemonCount,
  holdInitialList = false,
  holdListOffset = null,
  failAbilities = false,
  holdAbilityName = '',
  abilityFailure = '',
  holdPokemonName = '',
  holdRandomOffset = null,
  randomFailure = '',
  nameCatalogFailure = '',
} = {}) {
  let releaseHeldCount;
  const heldCountGate = holdCount
    ? new Promise(resolve => { releaseHeldCount = resolve; })
    : null;
  let releaseInitialList;
  const initialListGate = holdInitialList
    ? new Promise(resolve => { releaseInitialList = resolve; })
    : null;
  let releaseHeldList;
  const heldListGate = Number.isSafeInteger(holdListOffset)
    ? new Promise(resolve => { releaseHeldList = resolve; })
    : null;
  let releaseHeldAbility;
  const heldAbilityGate = holdAbilityName
    ? new Promise(resolve => { releaseHeldAbility = resolve; })
    : null;
  let releaseHeldPokemon;
  const heldPokemonGate = holdPokemonName
    ? new Promise(resolve => { releaseHeldPokemon = resolve; })
    : null;
  let releaseHeldRandom;
  const heldRandomGate = Number.isSafeInteger(holdRandomOffset)
    ? new Promise(resolve => { releaseHeldRandom = resolve; })
    : null;

  // Todo tráfico externo se intercepta: no se necesita PokéAPI ni un sprite remoto.
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'pokeapi.co') {
      const key = decodeURIComponent(url.pathname.split('/').filter(Boolean).at(-1));
      if (url.pathname.split('/').filter(Boolean).at(-2) === 'ability') {
        if (failAbilities || key === 'fallo-habilidad') return route.fulfill({status:503, body:'Service Unavailable'});
        if (abilityFailure === '404') return route.fulfill({status:404, body:'Not Found'});
        if (abilityFailure === 'network') return route.abort('failed');
        if (key === holdAbilityName && heldAbilityGate) await heldAbilityGate;

        const idsByName = {static:9, 'lightning-rod':31, overgrow:65, synchronize:28};
        const namesById = {9:'static', 31:'lightning-rod', 65:'overgrow', 28:'synchronize'};
        const id = /^\d+$/.test(key) ? Number(key) : (idsByName[key] ?? 900);
        const name = /^\d+$/.test(key) ? (namesById[id] ?? `ability-${key}`) : key;
        return route.fulfill({json: {id, name, names: []}});
      }
      if (key === 'pokemon' && url.searchParams.get('limit') === '2000') {
        if (nameCatalogFailure === 'network') return route.abort('failed');
        if (nameCatalogFailure === 'server') return route.fulfill({status:503, body:'Service Unavailable'});

        const offset = Number(url.searchParams.get('offset') ?? 0);
        const resultCount = Math.max(0, Math.min(2000, pokemonCount - offset));
        const results = Array.from({length:resultCount}, (_, index) => {
          const pokemonIndex = offset + index;
          return {
            name:getMockPokemonName(pokemonIndex),
            url:`https://pokeapi.co/api/v2/pokemon/${pokemonIndex + 1}/`,
          };
        });
        return route.fulfill({json:{count:pokemonCount, results}});
      }
      const requestedPageSize = Number(url.searchParams.get('limit'));
      if (key === 'pokemon' && [28, 56].includes(requestedPageSize)) {
        const offset = Number(url.searchParams.get('offset'));
        if (offset === 0 && initialListGate) await initialListGate;
        if (offset === holdListOffset && heldListGate) await heldListGate;
        const resultCount = Math.max(0, Math.min(requestedPageSize, pokemonCount - offset));
        const results = Array.from({length:resultCount}, (_, index) => {
          const pokemonIndex = offset + index;
          return {
            name:getMockPokemonName(pokemonIndex),
            url:`https://pokeapi.co/api/v2/pokemon/${pokemonIndex + 1}/`,
          };
        });
        return route.fulfill({json:{results}});
      }
      if (key === 'pokemon' && url.searchParams.get('limit') === '1') {
        if (randomFailure === 'network') return route.abort('failed');
        if (randomFailure === 'server') return route.fulfill({status:503, body:'Service Unavailable'});

        const offset = Number(url.searchParams.get('offset'));
        if (offset === holdRandomOffset && heldRandomGate) await heldRandomGate;
        const pokemon = {name:getMockPokemonName(offset), id:offset + 1};
        return route.fulfill({json: {count:pokemonCount, results:[{name:pokemon.name, url:`https://pokeapi.co/api/v2/pokemon/${pokemon.id}/`}]}});
      }
      if (key === 'pokemon' && !url.searchParams.has('limit')) {
        if (heldCountGate) await heldCountGate;
        if (failCount) return route.fulfill({status:503, body:'Service Unavailable'});
        return route.fulfill({json: {count:pokemonCount, results: names.slice(0, 20).map((name, i) => ({name, url:`https://pokeapi.co/api/v2/pokemon/${i + 1}/`}))}});
      }
      if (key === holdPokemonName && heldPokemonGate) await heldPokemonGate;
      if (key === 'noexiste123') return route.fulfill({status: 404, body: 'Not Found'});
      if (key === 'fallored') return route.abort('failed');
      if (key === 'server500') return route.fulfill({status:503, body:'Service Unavailable'});
      if (key === 'sinimagen') return route.fulfill({json: withMockCharacteristics({id:151, name:'sinimagen', sprites:{front_default:null}, types:[{slot:1,type:{name:'psychic'}}], abilities:[{ability:{name:'static'}}], moves:[], held_items:[]})});
      if (key === 'pokemon-habilidad-parcial') return route.fulfill({json: withMockCharacteristics({id:900, name:'pokemon-habilidad-parcial', sprites:{front_default:'/fixtures/tarjeta-didactica.svg'}, types:[{slot:1,type:{name:'didactic'}}], abilities:[{ability:{name:'static'}},{ability:{name:'fallo-habilidad'}}]})});
      if (key === 'pokemon-habilidad-id') return route.fulfill({json: withMockCharacteristics({id:901, name:'pokemon-habilidad-id', sprites:{front_default:'/fixtures/tarjeta-didactica.svg'}, types:[{slot:1,type:{name:'didactic'}}], abilities:[{ability:{id:9}}]})});
      if (key === 'pokemon-habilidad-duplicada') return route.fulfill({json: withMockCharacteristics({id:902, name:'pokemon-habilidad-duplicada', sprites:{front_default:'/fixtures/tarjeta-didactica.svg'}, types:[{slot:1,type:{name:'didactic'}}], abilities:[{ability:{name:'static'}},{ability:{name:'static'}}]})});
      if (key === 'pikachu' || key === '25') return route.fulfill({json: fixture});
      if (key === 'mew' || key === '151') return route.fulfill({json: withMockCharacteristics({id:151, name:'mew', sprites:{front_default:'/fixtures/tarjeta-didactica.svg'}, types:[{slot:1,type:{name:'psychic'}}], abilities:[{ability:{name:'synchronize'}}]})});
       if (key === 'pokemon-exp-overflow') return route.fulfill({json: withMockCharacteristics({id:903, name:key, base_experience:300, sprites:{front_default:'/fixtures/tarjeta-didactica.svg'}, types:[{slot:1,type:{name:'didactic'}}], abilities:[{ability:{name:'overgrow'}}]})});
       if (key === 'pokemon-stat-color-boundaries') return route.fulfill({json: withMockCharacteristics({id:904, name:key, base_experience:128, stats:statColorBoundaryStats, sprites:{front_default:'/fixtures/tarjeta-didactica.svg'}, types:[{slot:1,type:{name:'didactic'}}], abilities:[{ability:{name:'overgrow'}}]})});
       const generatedPokemon = /^pokemon-(\d+)$/.exec(key);
      if (generatedPokemon) {
        const id = Number(generatedPokemon[1]);
        return route.fulfill({json: withMockCharacteristics({id, name:key, sprites:{front_default:'/fixtures/tarjeta-didactica.svg'}, types:[{slot:1,type:{name:'didactic'}}], abilities:[{ability:{name:'overgrow'}}]})});
      }
      const index = names.indexOf(key);
      const numericIndex = /^\d+$/.test(key) ? Number(key) - 1 : -1;
      const id = index >= 0 ? index + 1 : numericIndex >= 0 && numericIndex < 28 ? numericIndex + 1 : 0;
      if (id) return route.fulfill({json: withMockCharacteristics({id, name: names[id - 1], sprites: {front_default:'/fixtures/tarjeta-didactica.svg'}, types:[{slot:1,type:{name:'didactic'}}], abilities:[{ability:{name:'overgrow'}}]})});
      return route.fulfill({status: 404, body:'Not Found'});
    }
    if (url.origin === 'http://127.0.0.1:5173') {
      if (url.pathname === '/fixtures/tarjeta-didactica.svg') return route.fulfill({contentType:'image/svg+xml', body:svg});
      return route.continue();
    }
    return route.abort('blockedbyclient');
  });

  return {
    releaseCount() {
      releaseHeldCount?.();
    },
    releaseInitialList() {
      releaseInitialList?.();
    },
    releaseList() {
      releaseHeldList?.();
    },
    releaseAbility() {
      releaseHeldAbility?.();
    },
    releasePokemon() {
      releaseHeldPokemon?.();
    },
    releaseRandom() {
      releaseHeldRandom?.();
    },
  };
}
