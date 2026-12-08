const header = document.querySelector('.store-header');

if (header) {
  const menus = [...header.querySelectorAll('details')];

  header.addEventListener('click', event => {
    if (event.target.closest('a')) menus.forEach(menu => { menu.open = false; });
  });

  document.addEventListener('click', event => {
    menus.forEach(menu => {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    });
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const openMenus = menus.filter(menu => menu.open);
    const activeMenu = openMenus.find(menu => menu.contains(event.target)) ?? openMenus[0];
    if (!activeMenu) return;
    const target = event.target.closest('.store-dropdown[open]') ?? activeMenu;
    event.preventDefault();
    target.open = false;
    target.querySelector('summary').focus();
  });

  matchMedia('(max-width: 880px)').addEventListener('change', () => {
    menus.forEach(menu => { menu.open = false; });
  });
}

if (document.querySelector('#sequence')) {
  const formerSections = {
    '#samples': 'samples.html',
    '#business': 'business.html',
    '#inspiration': 'inspiration.html',
    '#popular': 'catalogue.html#popular',
    '#paper-title': 'paper.html',
    '#newsletter-title': 'inspiration.html#newsletter-title',
  };
  if (Object.hasOwn(formerSections, location.hash)) location.replace(formerSections[location.hash]);
}

const tools = document.querySelector('.catalogue-tools');
if (tools) {
  const input = document.querySelector('#product-search');
  const status = document.querySelector('#product-count');
  const empty = document.querySelector('#empty-products');
  const featured = document.querySelector('#popular');
  const buttons = [...tools.querySelectorAll('[data-filter]')];
  const groups = [...document.querySelectorAll('[data-group]')].map(section => ({
    section,
    products: [...section.querySelectorAll('.product-tile')].map(tile => ({
      tile, words: tile.textContent.toLowerCase(),
    })),
  }));
  let filter = 'all';

  function updateProducts() {
    const query = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let count = 0;
    for (const { section, products } of groups) {
      const inGroup = filter === 'all' || section.dataset.group === filter;
      let groupCount = 0;
      for (const { tile, words } of products) {
        const matches = inGroup && query.every(word => words.includes(word));
        tile.hidden = !matches;
        if (matches) groupCount++;
      }
      section.hidden = groupCount === 0;
      count += groupCount;
    }
    empty.hidden = count !== 0;
    if (featured) featured.hidden = filter !== 'all' || query.length > 0;
    status.textContent = count === 1 ? '1 product' : `${count} products`;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
  }

  tools.hidden = false;
  tools.querySelector('.filters').addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    filter = button.dataset.filter;
    updateProducts();
  });
  function revealLinkedGroup() {
    const linkedGroup = groups.find(({ section }) => section.id && `#${section.id}` === location.hash);
    if (!linkedGroup) return;
    input.value = '';
    filter = linkedGroup.section.dataset.group;
    updateProducts();
    linkedGroup.section.scrollIntoView();
  }

  input.addEventListener('input', updateProducts);
  addEventListener('hashchange', revealLinkedGroup);
  updateProducts();
  revealLinkedGroup();
}

const canTilt = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
document.querySelectorAll('[data-tilt]').forEach(tile => {
  tile.addEventListener('pointermove', event => {
    if (!canTilt.matches || event.pointerType !== 'mouse') return;
    const bounds = tile.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    tile.dataset.tilting = '';
    tile.style.setProperty('--tile-x', `${y * -13}deg`);
    tile.style.setProperty('--tile-y', `${x * 15}deg`);
  });
  tile.addEventListener('pointerleave', () => { delete tile.dataset.tilting; });
});
