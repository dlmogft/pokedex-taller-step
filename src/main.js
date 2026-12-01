import './style.css';
import {
  getPokemonDetail,
  getPokemonAbilities,
  getPokemonCount,
  getPokemonList,
  getPokemonNameCatalog,
  getRandomPokemonSelection,
  normalizePokemonQuery,
  PokemonApiError,
} from './api.js';
import {
  clearPokemonDetail,
  renderPokemonDetail,
  renderPokemonDetailPlaceholder,
  renderPokemonList,
  selectPokemonButton,
  setError,
  setStatus,
} from './ui.js';

const searchForm = document.querySelector('#search-form');
const searchInput = document.querySelector('#search');
const status = document.querySelector('#status');
const error = document.querySelector('#error');
const pokemonList = document.querySelector('#pokemon-list');
const pokemonDetail = document.querySelector('[data-testid="pokemon-detail"]');
const pokemonCount = document.querySelector('#pokemon-count');
const randomButton = document.querySelector('#random-button');
const homeButton = document.querySelector('#home-button');
const firstPokemonPageButton = document.querySelector('#first-page');
const previousPokemonPageButton = document.querySelector('#previous-page');
const nextPokemonPageButton = document.querySelector('#next-page');
const lastPokemonPageButton = document.querySelector('#last-page');
const pageJumpForm = document.querySelector('#page-jump-form');
const pageNumberInput = document.querySelector('#page-number');
const pageJumpButton = document.querySelector('#page-jump-button');
const pageJumpError = document.querySelector('#page-jump-error');
const pokemonPageSizeInputs = document.querySelectorAll('input[name="pokemon-page-size"]');
const themeToggle = document.querySelector('#theme-toggle');
const themeIcons = themeToggle.querySelectorAll('[data-theme-icon]');

let pokemonPageSize = 28;
let latestDetailRequest = 0;
let latestPokemonPageRequest = 0;
let currentPokemonPage = 0;
let currentPokemonPageItemCount = 0;
let hasLoadedPokemonPage = false;
let pokemonPageLoading = false;
let pendingPokemonPageIndex = null;
let pendingPokemonPageShouldApply = () => false;
let selectedPokemonName = '';
let pokemonCountValue = null;
let statusContext = 'initial';
let searchInputRevision = 0;
let pokemonNameCatalog = null;
let pokemonNameCatalogError = null;
const pokemonNameCatalogPromise = getPokemonNameCatalog()
  .then(names => {
    pokemonNameCatalog = names;
    return names;
  })
  .catch(cause => {
    pokemonNameCatalogError = cause;
    return null;
  });

searchInput.addEventListener('input', () => {
  searchInputRevision += 1;
});

themeToggle.addEventListener('click', () => {
  const isDark = document.documentElement.dataset.theme !== 'dark';
  const nextTheme = isDark ? 'dark' : 'light';
  document.documentElement.dataset.theme = nextTheme;
  themeToggle.setAttribute('aria-pressed', String(isDark));
  themeToggle.setAttribute('aria-label', isDark ? 'Activar modo claro' : 'Activar modo oscuro');

  for (const icon of themeIcons) {
    icon.classList.toggle('is-hidden', icon.dataset.themeIcon !== (isDark ? 'sun' : 'moon'));
  }
});

function updateSelectedPokemonButton(name) {
  selectedPokemonName = normalizePokemonQuery(name);
  selectPokemonButton(pokemonList, selectedPokemonName);
}

function clearSelectedPokemonButton() {
  selectedPokemonName = '';
  selectPokemonButton(pokemonList, '');
}

function getPokemonPageCount() {
  if (!Number.isSafeInteger(pokemonCountValue) || pokemonCountValue <= 0) return 0;
  return Math.ceil(pokemonCountValue / pokemonPageSize);
}

function getPokemonPageStatusMessage() {
  const pageNumber = currentPokemonPage + 1;
  const pageCount = getPokemonPageCount();
  const pageLabel = pageCount > 0 ? `Página ${pageNumber} de ${pageCount}.` : `Página ${pageNumber}.`;
  const rangeStart = currentPokemonPage * pokemonPageSize + 1;
  const rangeEnd = rangeStart + currentPokemonPageItemCount - 1;
  const rangeLabel = currentPokemonPageItemCount > 0
    ? `Mostrando ${rangeStart} a ${rangeEnd}.`
    : 'Mostrando 0 Pokémon.';

  return `${pageLabel} ${rangeLabel} Selecciona un Pokémon de la lista o búscalo por nombre o ID.`;
}

function updatePokemonPaginationButtons() {
  const pageCount = getPokemonPageCount();
  firstPokemonPageButton.hidden = currentPokemonPage === 0;
  previousPokemonPageButton.hidden = currentPokemonPage === 0;
  nextPokemonPageButton.hidden = pageCount === 0 || currentPokemonPage >= pageCount - 1;
  lastPokemonPageButton.hidden = pageCount === 0 || currentPokemonPage >= pageCount - 1;
  firstPokemonPageButton.disabled = pokemonPageLoading || currentPokemonPage === 0;
  previousPokemonPageButton.disabled = pokemonPageLoading || currentPokemonPage === 0;
  nextPokemonPageButton.disabled = pokemonPageLoading || pageCount === 0 || currentPokemonPage >= pageCount - 1;
  lastPokemonPageButton.disabled = pokemonPageLoading || pageCount === 0 || currentPokemonPage >= pageCount - 1;
  pageNumberInput.max = pageCount > 0 ? String(pageCount) : '';
  pageNumberInput.disabled = pokemonPageLoading || pageCount === 0;
  pageJumpButton.disabled = pageNumberInput.disabled;
  for (const input of pokemonPageSizeInputs) {
    input.disabled = pokemonPageLoading;
  }
}

function clearPageJumpError() {
  pageNumberInput.removeAttribute('aria-invalid');
  setError(pageJumpError, '');
}

function getUserErrorMessage(cause) {
  if (cause instanceof PokemonApiError) {
    if (cause.kind === 'not-found') {
      return 'No se encontró ese Pokémon. Prueba otro nombre o ID.';
    }
    if (cause.kind === 'network') {
      return 'No se pudo conectar. Comprueba la conexión e inténtalo de nuevo.';
    }
    if (cause.kind === 'server') {
      return 'El servicio de Pokémon tiene un problema. Inténtalo de nuevo más tarde.';
    }
  }

  return 'No se pudo cargar la información de Pokémon. Inténtalo de nuevo.';
}

function showPrefixMatch(matches, index, query) {
  if (index < 0 || index >= matches.length) return;

  void showPokemon(matches[index], {
    prefixMatches:matches,
    prefixIndex:index,
    prefixQuery:query,
  });
}

function matchesPokemonNamePattern(name, pattern) {
  const segments = pattern.split('*').filter(Boolean);
  if (segments.length === 0) return false;

  let nameIndex = 0;
  let firstSegment = 0;
  if (!pattern.startsWith('*')) {
    if (!name.startsWith(segments[0])) return false;
    nameIndex = segments[0].length;
    firstSegment = 1;
  }

  const lastSegment = pattern.endsWith('*') ? segments.length : segments.length - 1;
  for (let segmentIndex = firstSegment; segmentIndex < lastSegment; segmentIndex += 1) {
    const foundAt = name.indexOf(segments[segmentIndex], nameIndex);
    if (foundAt < 0) return false;
    nameIndex = foundAt + segments[segmentIndex].length;
  }

  if (!pattern.endsWith('*')) {
    const suffix = segments.at(-1);
    const suffixStart = name.length - suffix.length;
    return name.endsWith(suffix) && suffixStart >= nameIndex;
  }

  return true;
}

async function showPrefixSearch(pattern) {
  const requestNumber = ++latestDetailRequest;
  statusContext = 'detail';
  clearPageJumpError();
  clearSelectedPokemonButton();
  setError(error, '');
  clearPokemonDetail(pokemonDetail);
  setStatus(status, 'Buscando coincidencias…');

  await pokemonNameCatalogPromise;
  if (requestNumber !== latestDetailRequest) return;

  if (!pokemonNameCatalog) {
    statusContext = 'error';
    setStatus(status, '');
    setError(error, getUserErrorMessage(pokemonNameCatalogError ?? new PokemonApiError('invalid-response')));
    return;
  }

  const matches = pokemonNameCatalog.filter(name => matchesPokemonNamePattern(name, pattern));
  if (matches.length === 0) {
    statusContext = 'error';
    setStatus(status, '');
    setError(error, 'No se encontró ese Pokémon. Prueba otro nombre o ID.');
    return;
  }

  showPrefixMatch(matches, 0, pattern);
}

async function showPokemon(identifier, {
  syncSearchInputRevision = null,
  prefixMatches = null,
  prefixIndex = 0,
  prefixQuery = '',
} = {}) {
  const requestNumber = ++latestDetailRequest;
  statusContext = 'detail';
  clearPageJumpError();
  setError(error, '');
  clearPokemonDetail(pokemonDetail);
  setStatus(status, 'Cargando ficha del Pokémon…');

  try {
    const pokemon = await getPokemonDetail(identifier);
    if (requestNumber !== latestDetailRequest) return;

    updateSelectedPokemonButton(pokemon.name);
    if (Number.isSafeInteger(pokemon.id) && pokemon.id > 0) {
      const targetPage = Math.floor((pokemon.id - 1) / pokemonPageSize);
      const targetPageIsPending = pokemonPageLoading
        && pendingPokemonPageIndex === targetPage
        && pendingPokemonPageShouldApply();
      const targetPageIsLoaded = hasLoadedPokemonPage && currentPokemonPage === targetPage;

      if (targetPageIsLoaded) {
        if (pokemonPageLoading && !targetPageIsPending) invalidatePendingPokemonPageLoad();
      } else if (!targetPageIsPending) {
        await loadPokemonPage(targetPage, {
          manageStatus:false,
          shouldApply:() => requestNumber === latestDetailRequest,
        });
        if (requestNumber !== latestDetailRequest) return;
      }
    }

    const abilityResult = await getPokemonAbilities(pokemon);
    if (requestNumber !== latestDetailRequest) return;

    updateSelectedPokemonButton(pokemon.name);
    if (syncSearchInputRevision === searchInputRevision
      && document.activeElement !== searchInput
      && Number.isSafeInteger(pokemon.id)
      && pokemon.id > 0) {
      searchInput.value = String(pokemon.id);
    }
    const prefixPagination = prefixMatches?.length > 1 ? {
      query:prefixQuery,
      currentIndex:prefixIndex,
      total:prefixMatches.length,
      onPrevious:() => showPrefixMatch(prefixMatches, prefixIndex - 1, prefixQuery),
      onNext:() => showPrefixMatch(prefixMatches, prefixIndex + 1, prefixQuery),
    } : null;
    renderPokemonDetail(pokemonDetail, pokemon, abilityResult, prefixPagination);
    setStatus(status, `Ficha de ${pokemon.name} cargada.`);
  } catch (cause) {
    if (requestNumber !== latestDetailRequest) return;

    statusContext = 'error';
    setStatus(status, '');
    setError(error, getUserErrorMessage(cause));
  }
}

async function showRandomPokemon() {
  const requestNumber = ++latestDetailRequest;
  const searchInputRevisionAtStart = searchInputRevision;
  statusContext = 'detail';
  clearPageJumpError();
  clearSelectedPokemonButton();
  setError(error, '');
  clearPokemonDetail(pokemonDetail);
  setStatus(status, 'Buscando un Pokémon aleatorio…');

  try {
    const {identifier, offset} = await getRandomPokemonSelection(pokemonCountValue);
    if (requestNumber !== latestDetailRequest) return;

    invalidatePendingPokemonPageLoad();
    const targetPage = Math.floor(offset / pokemonPageSize);
    if (!hasLoadedPokemonPage || targetPage !== currentPokemonPage) {
      const pageLoaded = await loadPokemonPage(targetPage, {
        shouldApply:() => requestNumber === latestDetailRequest,
      });
      if (!pageLoaded || requestNumber !== latestDetailRequest) return;
    }

    await showPokemon(identifier, {syncSearchInputRevision:searchInputRevisionAtStart});
  } catch (cause) {
    if (requestNumber !== latestDetailRequest) return;

    statusContext = 'error';
    setStatus(status, '');
    setError(error, getUserErrorMessage(cause));
  }
}

searchForm.addEventListener('submit', event => {
  event.preventDefault();
  clearSelectedPokemonButton();
  clearPageJumpError();
  const query = normalizePokemonQuery(searchInput.value);

  if (!query) {
    latestDetailRequest += 1;
    statusContext = 'error';
    clearPokemonDetail(pokemonDetail);
    setStatus(status, '');
    setError(error, 'Escribe el nombre o el ID de un Pokémon.');
    return;
  }

  if (query.includes('*')) {
    if (!query.split('*').some(segment => segment.length > 0)) {
      latestDetailRequest += 1;
      statusContext = 'error';
      clearPokemonDetail(pokemonDetail);
      setStatus(status, '');
      setError(error, 'Escribe letras o números junto al asterisco.');
      return;
    }

    void showPrefixSearch(query);
    return;
  }

  void showPokemon(query);
});

pageJumpForm.addEventListener('submit', event => {
  event.preventDefault();
  const pageNumber = pageNumberInput.valueAsNumber;
  const pageCount = getPokemonPageCount();

  if (!Number.isSafeInteger(pageNumber) || pageNumber < 1 || pageNumber > pageCount) {
    pageNumberInput.setAttribute('aria-invalid', 'true');
    setError(pageJumpError, pageCount > 0
      ? `Escribe un número de página entre 1 y ${pageCount}.`
      : 'El total de páginas no está disponible.');
    return;
  }

  clearPageJumpError();
  const targetPage = pageNumber - 1;
  if (hasLoadedPokemonPage && targetPage === currentPokemonPage && !pokemonPageLoading) return;
  void loadPokemonPage(targetPage);
});

for (const input of pokemonPageSizeInputs) {
  input.addEventListener('change', () => {
    if (!input.checked) return;

    const nextPageSize = Number(input.value);
    if (![28, 56].includes(nextPageSize) || nextPageSize === pokemonPageSize) return;

    const currentOffset = currentPokemonPage * pokemonPageSize;
    pokemonPageSize = nextPageSize;
    const pageCount = getPokemonPageCount();
    const targetPage = Math.floor(currentOffset / pokemonPageSize);
    void loadPokemonPage(pageCount > 0 ? Math.min(targetPage, pageCount - 1) : targetPage);
  });
}

randomButton.addEventListener('click', () => void showRandomPokemon());
homeButton.addEventListener('click', resetToInitialState);
firstPokemonPageButton.addEventListener('click', () => {
  if (!pokemonPageLoading && currentPokemonPage > 0) {
    void loadPokemonPage(0);
  }
});
previousPokemonPageButton.addEventListener('click', () => {
  if (!pokemonPageLoading && currentPokemonPage > 0) {
    void loadPokemonPage(currentPokemonPage - 1);
  }
});
nextPokemonPageButton.addEventListener('click', () => {
  if (!pokemonPageLoading && currentPokemonPage < getPokemonPageCount() - 1) {
    void loadPokemonPage(currentPokemonPage + 1);
  }
});
lastPokemonPageButton.addEventListener('click', () => {
  const pageCount = getPokemonPageCount();
  if (!pokemonPageLoading && pageCount > 0 && currentPokemonPage < pageCount - 1) {
    void loadPokemonPage(pageCount - 1);
  }
});

function invalidatePendingPokemonPageLoad() {
  latestPokemonPageRequest += 1;
  pokemonPageLoading = false;
  pendingPokemonPageIndex = null;
  pendingPokemonPageShouldApply = () => false;
  updatePokemonPaginationButtons();
}

function resetToInitialState() {
  latestDetailRequest += 1;
  searchInputRevision += 1;
  searchInput.value = '';
  clearPageJumpError();
  setError(error, '');
  clearSelectedPokemonButton();
  renderPokemonDetailPlaceholder(pokemonDetail);
  searchInput.focus();

  if (pokemonPageLoading) invalidatePendingPokemonPageLoad();

  if (hasLoadedPokemonPage && currentPokemonPage === 0) {
    pageNumberInput.value = '1';
    statusContext = 'page-ready';
    setStatus(status, getPokemonPageStatusMessage());
    return;
  }

  void loadPokemonPage(0);
}

async function loadPokemonPage(pageIndex, {
  initial = false,
  manageStatus = true,
  shouldApply = () => true,
} = {}) {
  const requestNumber = ++latestPokemonPageRequest;
  const detailRequestAtStart = latestDetailRequest;
  pendingPokemonPageIndex = pageIndex;
  pendingPokemonPageShouldApply = shouldApply;
  clearPageJumpError();
  if (manageStatus) statusContext = 'page-loading';
  pokemonPageLoading = true;
  updatePokemonPaginationButtons();
  if (manageStatus) {
    setStatus(status, initial ? 'Cargando lista de Pokémon…' : `Cargando página ${pageIndex + 1}…`);
  }

  try {
    const pokemon = await getPokemonList(pageIndex * pokemonPageSize, pokemonPageSize);
    if (requestNumber !== latestPokemonPageRequest || !shouldApply()) return false;

    currentPokemonPage = pageIndex;
    currentPokemonPageItemCount = pokemon.length;
    hasLoadedPokemonPage = true;
    pageNumberInput.value = String(pageIndex + 1);
    renderPokemonList(pokemonList, pokemon, name => {
      updateSelectedPokemonButton(name);
      void showPokemon(name, {syncSearchInputRevision:searchInputRevision});
    });
    if (selectedPokemonName) updateSelectedPokemonButton(selectedPokemonName);

    if (manageStatus && detailRequestAtStart === latestDetailRequest) {
      statusContext = 'page-ready';
      setStatus(status, getPokemonPageStatusMessage());
    }
    return true;
  } catch (cause) {
    if (requestNumber !== latestPokemonPageRequest || !shouldApply()) return false;

    if (detailRequestAtStart === latestDetailRequest) {
      if (manageStatus) {
        statusContext = 'error';
        setStatus(status, '');
      }
      setError(error, getUserErrorMessage(cause));
    }
    return false;
  } finally {
    if (requestNumber === latestPokemonPageRequest) {
      pokemonPageLoading = false;
      pendingPokemonPageIndex = null;
      pendingPokemonPageShouldApply = () => false;
      updatePokemonPaginationButtons();
    }
  }
}

async function loadPokemonCount() {
  try {
    const count = await getPokemonCount();
    pokemonCountValue = count;
    pokemonCount.textContent = `Hay ${count} Pokémon`;
    randomButton.disabled = count === 0;
    updatePokemonPaginationButtons();
    if (hasLoadedPokemonPage && statusContext === 'page-ready') {
      setStatus(status, getPokemonPageStatusMessage());
    }
  } catch {
    pokemonCountValue = null;
    randomButton.disabled = true;
    pokemonCount.textContent = 'Total no disponible';
    updatePokemonPaginationButtons();
    if (hasLoadedPokemonPage && statusContext === 'page-ready') {
      setStatus(status, getPokemonPageStatusMessage());
    }
  }
}

void loadPokemonCount();
void loadPokemonPage(0, {initial:true});
