const MAX_BASE_STAT = 255;
const MAX_BASE_EXPERIENCE = 255;

function getProgressRangeClass(value) {
  if (value <= 63) return 'pokemon-progress--green';
  if (value <= 127) return 'pokemon-progress--blue';
  if (value <= 191) return 'pokemon-progress--orange';
  return 'pokemon-progress--red';
}

export function setStatus(element, message) {
  element.textContent = message;
}

export function setError(element, message) {
  element.textContent = message;
  element.hidden = !message;
}

export function clearPokemonDetail(element) {
  element.replaceChildren();
}

export function renderPokemonDetailPlaceholder(element) {
  const heading = document.createElement('h2');
  heading.textContent = 'Selecciona un Pokémon';
  const message = document.createElement('p');
  message.textContent = 'La ficha aparecerá aquí.';
  element.replaceChildren(heading, message);
}

export function selectPokemonButton(listElement, name) {
  const selectedName = String(name ?? '').trim().toLowerCase();
  let matched = false;

  for (const button of listElement.querySelectorAll('button[data-pokemon-name]')) {
    const selected = Boolean(selectedName) && button.dataset.pokemonName === selectedName;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
    matched ||= selected;
  }

  return matched;
}

export function renderPokemonList(element, pokemon, onSelect) {
  const items = pokemon.map(entry => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = entry.name;
    button.dataset.pokemonName = String(entry.name).trim().toLowerCase();
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      selectPokemonButton(element, entry.name);
      onSelect(entry.name);
    });
    item.append(button);
    return item;
  });

  element.replaceChildren(...items);
}

function appendDefinitionList(element, className, entries) {
  const list = document.createElement('dl');
  list.className = className;

  for (const [label, value, progressValue = null] of entries) {
    const term = document.createElement('dt');
    term.textContent = label;
    const description = document.createElement('dd');
    if (progressValue !== null) {
      term.className = 'pokemon-fact-experience-label';
      description.className = 'pokemon-fact-progress';
      const valueText = document.createElement('span');
      valueText.className = 'pokemon-fact-value';
      valueText.textContent = `${progressValue} / ${MAX_BASE_EXPERIENCE}`;
      const progress = document.createElement('progress');
      progress.max = MAX_BASE_EXPERIENCE;
      progress.value = Math.min(progressValue, MAX_BASE_EXPERIENCE);
      progress.classList.add(getProgressRangeClass(progressValue));
      progress.setAttribute('aria-label', `${label}: ${progressValue} de ${MAX_BASE_EXPERIENCE}`);
      description.append(valueText, progress);
    } else {
      description.textContent = value;
    }
    list.append(term, description);
  }

  element.append(list);
}

function formatMeasure(value, divisor, unit) {
  if (!Number.isFinite(value) || value < 0) return 'No disponible';
  const formattedValue = (value / divisor).toLocaleString('es-ES', {maximumFractionDigits:1});
  return `${formattedValue} ${unit}`;
}

function appendStatList(element, stats) {
  const list = document.createElement('dl');
  list.className = 'pokemon-stats';

  for (const stat of stats) {
    const term = document.createElement('dt');
    term.textContent = stat.label;
    const description = document.createElement('dd');
    const value = document.createElement('span');
    value.className = 'pokemon-stat-value';
    value.textContent = String(stat.value);
    const progress = document.createElement('progress');
    progress.max = MAX_BASE_STAT;
    progress.value = Math.min(stat.value, MAX_BASE_STAT);
    progress.classList.add(getProgressRangeClass(stat.value));
    progress.setAttribute('aria-label', `${stat.label}: ${stat.value} de ${MAX_BASE_STAT}`);
    description.append(value, progress);
    list.append(term, description);
  }

  element.append(list);
}

function getUniqueResourceNames(entries, getName) {
  if (!Array.isArray(entries)) return null;

  return [...new Set(entries
    .map(getName)
    .filter(name => typeof name === 'string' && name.trim().length > 0))];
}

function appendResourceSelect(element, {
  id,
  name,
  labelText,
  placeholderText,
  emptyText,
  unavailableText,
  values,
}) {
  const hasData = Array.isArray(values);
  const field = document.createElement('div');
  field.className = 'pokemon-resource-field';

  const label = document.createElement('label');
  label.htmlFor = id;
  label.textContent = labelText;

  const select = document.createElement('select');
  select.id = id;
  select.name = name;
  select.className = 'pokemon-resource-select';
  select.disabled = !hasData || values.length === 0;

  if (values?.length > 0) {
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = placeholderText;
    select.append(placeholder);

    for (const value of values) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value.replaceAll('-', ' ');
      select.append(option);
    }
  } else {
    const option = document.createElement('option');
    option.value = '';
    option.textContent = hasData ? emptyText : unavailableText;
    select.append(option);
  }

  field.append(label, select);
  element.append(field);
}

function appendPokemonMoves(element, moves) {
  const moveNames = getUniqueResourceNames(moves, entry => entry?.move?.name);
  const labelText = moveNames === null
    ? 'Movimientos disponibles'
    : `${moveNames.length === 1 ? 'Movimiento disponible' : 'Movimientos disponibles'} (${moveNames.length})`;

  appendResourceSelect(element, {
    id:'pokemon-move-select',
    name:'pokemon-move',
    labelText,
    placeholderText:'Selecciona un movimiento',
    emptyText:'No hay movimientos disponibles.',
    unavailableText:'Movimientos no disponibles.',
    values:moveNames,
  });
}

function appendPokemonHeldItems(element, heldItems) {
  const itemNames = getUniqueResourceNames(heldItems, entry => entry?.item?.name);
  const labelText = itemNames === null
    ? 'Objetos que puede llevar'
    : `Objetos que puede llevar (${itemNames.length})`;

  appendResourceSelect(element, {
    id:'pokemon-held-item-select',
    name:'pokemon-held-item',
    labelText,
    placeholderText:'Selecciona un objeto',
    emptyText:'No hay objetos disponibles.',
    unavailableText:'Objetos no disponibles.',
    values:itemNames,
  });
}

function createDetailGroup(title) {
  const group = document.createElement('div');
  group.className = 'pokemon-detail-group';

  const heading = document.createElement('h3');
  heading.className = 'pokemon-detail-group-heading';
  heading.textContent = title;
  group.append(heading);

  return group;
}

function renderPokemonSprites(element, pokemon, name) {
  const variants = [
    {property:'front_default', label:'Frontal', alt:'frontal'},
    {property:'front_shiny', label:'Frontal variocolor', alt:'frontal variocolor'},
    {property:'back_default', label:'Trasera', alt:'trasera'},
    {property:'back_shiny', label:'Trasera variocolor', alt:'trasera variocolor'},
  ].map(variant => ({...variant, source:pokemon.sprites?.[variant.property]}))
    .filter(variant => typeof variant.source === 'string' && variant.source.trim());

  if (variants.length === 0) {
    const imageMessage = document.createElement('p');
    imageMessage.textContent = 'Imagen no disponible.';
    element.append(imageMessage);
    return;
  }

  const initialVariant = variants.find(variant => variant.property === 'front_default') ?? variants[0];
  const display = document.createElement('div');
  display.className = 'pokemon-sprite-display';
  const image = document.createElement('img');
  image.className = 'pokemon-sprite';
  image.width = 192;
  image.height = 192;
  const showVariant = variant => {
    image.src = variant.source;
    image.alt = `Imagen ${variant.alt} de ${name}`;
  };
  showVariant(initialVariant);
  display.append(image);

  if (variants.length > 1) {
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'pokemon-sprite-variants';
    const legend = document.createElement('legend');
    legend.textContent = 'Vista del sprite';
    fieldset.append(legend);

    for (const variant of variants) {
      const label = document.createElement('label');
      label.className = 'pokemon-sprite-option';
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'pokemon-sprite-variant';
      radio.value = variant.property;
      radio.checked = variant === initialVariant;
      radio.addEventListener('change', () => {
        if (radio.checked) showVariant(variant);
      });
      label.append(radio, document.createTextNode(variant.label));
      fieldset.append(label);
    }

    display.append(fieldset);
  }

  element.append(display);
}

export function renderPokemonDetail(
  element,
  pokemon,
  abilityResult = {names: [], failed: false},
  pagination = null,
) {
  const name = pokemon.name.toLowerCase();
  const fragment = document.createDocumentFragment();
  const heading = document.createElement('h2');
  heading.textContent = name;
  const headingRow = document.createElement('div');
  headingRow.className = 'pokemon-detail-heading';
  headingRow.append(heading);

  if (pagination && pagination.total > 1) {
    const navigation = document.createElement('nav');
    navigation.className = 'pokemon-match-pagination';
    navigation.setAttribute('aria-label', `Coincidencias para ${pagination.query}`);

    const previous = document.createElement('button');
    previous.type = 'button';
    previous.textContent = '‹';
    previous.setAttribute('aria-label', 'Coincidencia anterior');
    previous.disabled = pagination.currentIndex === 0;
    previous.addEventListener('click', pagination.onPrevious);

    const position = document.createElement('span');
    position.className = 'pokemon-match-position';
    position.setAttribute('aria-live', 'polite');
    position.textContent = `Coincidencia ${pagination.currentIndex + 1} de ${pagination.total}`;

    const next = document.createElement('button');
    next.type = 'button';
    next.textContent = '›';
    next.setAttribute('aria-label', 'Siguiente coincidencia');
    next.disabled = pagination.currentIndex >= pagination.total - 1;
    next.addEventListener('click', pagination.onNext);

    navigation.append(previous, position, next);
    headingRow.append(navigation);
  }

  fragment.append(headingRow);

  const numberMessage = document.createElement('p');
  numberMessage.textContent = Number.isInteger(pokemon.id)
    ? `Número: ${pokemon.id}`
    : 'Número no disponible.';

  const types = (Array.isArray(pokemon.types) ? pokemon.types : [])
    .map(entry => entry?.type?.name)
    .filter(type => typeof type === 'string' && type.length > 0);
  const typesMessage = document.createElement('p');
  typesMessage.textContent = types.length
    ? `Tipos: ${types.join(', ')}`
    : 'Tipos no disponibles.';
  const identity = document.createElement('div');
  identity.className = 'pokemon-identity';
  identity.append(numberMessage, typesMessage);
  fragment.append(identity);

  renderPokemonSprites(fragment, pokemon, name);

  const physicalGroup = createDetailGroup('Datos físicos');
  appendDefinitionList(physicalGroup, 'pokemon-facts pokemon-physical-facts', [
    ['Altura', formatMeasure(pokemon.height, 10, 'm')],
    ['Peso', formatMeasure(pokemon.weight, 10, 'kg')],
  ]);
  fragment.append(physicalGroup);

  const combatGroup = createDetailGroup('Combate');

  const abilities = Array.isArray(abilityResult?.names) ? abilityResult.names : [];
  const hiddenAbilities = new Set(
    (Array.isArray(abilityResult?.hiddenNames) ? abilityResult.hiddenNames : [])
      .map(ability => String(ability).trim().toLowerCase()),
  );
  const abilityLabels = abilities.map(ability =>
    hiddenAbilities.has(String(ability).trim().toLowerCase()) ? `${ability} (oculta)` : ability
  );
  const abilityMessage = document.createElement('p');
  abilityMessage.textContent = abilityLabels.length
    ? `Habilidades: ${abilityLabels.join(', ')}${abilityResult.failed ? ' (algunas no disponibles)' : ''}`
    : 'Habilidades no disponibles.';
  combatGroup.append(abilityMessage);

  const baseExperience = Number.isSafeInteger(pokemon.base_experience) && pokemon.base_experience >= 0
    ? pokemon.base_experience
    : null;
  appendDefinitionList(combatGroup, 'pokemon-facts pokemon-combat-facts', [
    ['Experiencia base', baseExperience === null ? 'No disponible' : `${baseExperience} / ${MAX_BASE_EXPERIENCE}`, baseExperience],
  ]);

  const statLabels = {
    hp:'PS',
    attack:'Ataque',
    defense:'Defensa',
    'special-attack':'Ataque especial',
    'special-defense':'Defensa especial',
    speed:'Velocidad',
  };
  const stats = (Array.isArray(pokemon.stats) ? pokemon.stats : [])
    .map(entry => ({label:statLabels[entry?.stat?.name], value:entry?.base_stat}))
    .filter(entry => entry.label && Number.isSafeInteger(entry.value) && entry.value >= 0);
  if (stats.length > 0) {
    const statsHeading = document.createElement('h4');
    statsHeading.className = 'pokemon-stats-heading';
    statsHeading.textContent = 'Estadísticas base (escala 0–255)';
    combatGroup.append(statsHeading);
    appendStatList(combatGroup, stats);
  } else {
    const statsMessage = document.createElement('p');
    statsMessage.textContent = 'Estadísticas base no disponibles.';
    combatGroup.append(statsMessage);
  }
  fragment.append(combatGroup);

  const resourcesGroup = createDetailGroup('Movimientos y objetos');
  appendPokemonMoves(resourcesGroup, pokemon.moves);
  appendPokemonHeldItems(resourcesGroup, pokemon.held_items);
  fragment.append(resourcesGroup);

  element.replaceChildren(fragment);
}
