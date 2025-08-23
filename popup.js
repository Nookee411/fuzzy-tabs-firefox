let allTabs = [];
let filteredTabs = [];
let selectedIndex = 0;

document.addEventListener('DOMContentLoaded', async () => {
  await loadTabs();
  setupSearch();
  setupKeyboardNavigation();
});

async function loadTabs() {
  try {
    allTabs = await browser.tabs.query({});
    filteredTabs = [...allTabs];
    renderTabs();
  } catch (error) {
    console.error('Error loading tabs:', error);
  }
}

function setupSearch() {
  const searchInput = document.getElementById('search');
  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    filteredTabs = allTabs.filter(tab => 
      tab.title.toLowerCase().includes(query) || 
      tab.url.toLowerCase().includes(query)
    );
    selectedIndex = 0;
    renderTabs();
  });
}

function setupKeyboardNavigation() {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIndex = Math.min(selectedIndex + 1, filteredTabs.length - 1);
      renderTabs();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIndex = Math.max(selectedIndex - 1, 0);
      renderTabs();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredTabs[selectedIndex]) {
        switchToTab(filteredTabs[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      window.close();
    }
  });
}

function renderTabs() {
  const tabsList = document.getElementById('tabs-list');
  tabsList.innerHTML = '';

  filteredTabs.forEach((tab, index) => {
    const tabItem = document.createElement('div');
    tabItem.className = `tab-item ${index === selectedIndex ? 'selected' : ''}`;
    
    tabItem.innerHTML = `
      <img class="tab-favicon" src="${tab.favIconUrl || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIHZpZXdCb3g9IjAgMCAxNiAxNiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjE2IiBoZWlnaHQ9IjE2IiBmaWxsPSIjZjVmNWY1Ii8+CjxwYXRoIGQ9Ik04IDRMMTAgNkg2TDggNFoiIGZpbGw9IiM5OTkiLz4KPC9zdmc+'}" alt="">
      <div class="tab-info">
        <div class="tab-title">${escapeHtml(tab.title || 'Untitled')}</div>
        <div class="tab-url">${escapeHtml(tab.url)}</div>
      </div>
    `;

    tabItem.addEventListener('click', () => switchToTab(tab));
    tabItem.addEventListener('mouseenter', () => {
      selectedIndex = index;
      renderTabs();
    });

    tabsList.appendChild(tabItem);
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

async function switchToTab(tab) {
  try {
    await browser.tabs.update(tab.id, { active: true });
    await browser.windows.update(tab.windowId, { focused: true });
    window.close();
  } catch (error) {
    console.error('Error switching to tab:', error);
  }
}