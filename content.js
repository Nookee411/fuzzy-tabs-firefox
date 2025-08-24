let modalContainer = null;
let allTabs = [];
let filteredTabs = [];
let selectedIndex = 0;
let mouseSelectionDisabled = false;
let autoSelect = false;
let lastMousePosition = { x: 0, y: 0 };
let hasMouseMoved = false;

// Adjustable fuzzy search settings
const FUZZY_SEARCH_CONFIG = {
  minScore: 6,           // Minimum score threshold (higher = fewer results)
  maxResults: 20,        // Maximum number of results to show
  titleWeight: 2,        // Weight multiplier for title matches
  urlWeight: 1           // Weight multiplier for URL matches
};

browser.runtime.onMessage.addListener((message) => {
  console.log('front', message);
  if (message.action === 'toggle-tabs') {
    if (modalContainer) {
      autoSelect = true;
      cycleNext();
    } else {
      openModal();
    }
  }
  if (message.action === 'toggle-tabs-prev') {
    if (modalContainer) {
      cyclePrev();
    } else {
      openModal();
    }
  }
});

function scrollToSelected() {
  const selectedItem = document.querySelector('.fuzzy-tabs-item.selected');
  if (selectedItem) {
    selectedItem.scrollIntoView({ 
      behavior: 'smooth', 
      block: 'nearest' 
    });
  }
}

function cycleNext() {
  selectedIndex = Math.min(selectedIndex + 1, filteredTabs.length - 1);
  renderTabs();
  scrollToSelected();
}
function cyclePrev() {
  selectedIndex = Math.max(selectedIndex - 1, 0);
  renderTabs();
  scrollToSelected();
}

async function openModal() {
  if (modalContainer) return;

  // Disable mouse selection when modal opens and track initial mouse position
  mouseSelectionDisabled = true;
  autoSelect = false;
  hasMouseMoved = false;
  lastMousePosition = { x: 0, y: 0 };

  modalContainer = document.createElement('div');
  modalContainer.id = 'fuzzy-tabs-modal';
  modalContainer.innerHTML = `
    <div class="fuzzy-tabs-overlay">
      <div class="fuzzy-tabs-popup">
        <input type="text" id="fuzzy-tabs-search" placeholder="Search tabs..." autofocus>
        <div id="fuzzy-tabs-list"></div>
      </div>
    </div>
  `;

  document.body.appendChild(modalContainer);

  await loadTabs();
  setupSearch();
  setupKeyboardNavigation();

  const searchInput = document.getElementById('fuzzy-tabs-search');
  searchInput.focus();

  // Capture initial mouse position
  const initialMouseHandler = (e) => {
    lastMousePosition = { x: e.clientX, y: e.clientY };
    document.removeEventListener('mousemove', initialMouseHandler);
  };
  document.addEventListener('mousemove', initialMouseHandler, { once: true });

  // Re-enable mouse selection after a short delay
  setTimeout(() => {
    mouseSelectionDisabled = false;
  }, 500); // 500ms delay to prevent accidental selection
}

function closeModal() {
  if (modalContainer) {
    modalContainer.remove();
    modalContainer = null;
    selectedIndex = 0;
    mouseSelectionDisabled = false;
    hasMouseMoved = false;
    lastMousePosition = { x: 0, y: 0 };
  }
}

async function loadTabs() {
  try {
    const response = await browser.runtime.sendMessage({ action: 'get-tabs' });

    // Sort tabs by lastAccessed time (most recent first)
    allTabs = response.sort((a, b) => {
      const aTime = a.lastAccessed || 0;
      const bTime = b.lastAccessed || 0;
      return bTime - aTime;
    });

    filteredTabs = allTabs.map(tab => ({ tab, score: 1, titleMatches: [], urlMatches: [] }));
    renderTabs();
  } catch (error) {
    console.error('Error loading tabs:', error);
  }
}

function fuzzyScore(text, query) {
  if (!query) return { score: 1, matches: [] };

  text = text.toLowerCase();
  query = query.toLowerCase();

  let score = 0;
  let matches = [];
  let textIndex = 0;
  let queryIndex = 0;
  let consecutiveMatches = 0;
  let lastMatchIndex = -1;

  while (queryIndex < query.length && textIndex < text.length) {
    if (text[textIndex] === query[queryIndex]) {
      matches.push(textIndex);

      if (textIndex === lastMatchIndex + 1) {
        consecutiveMatches++;
        score += 10 + consecutiveMatches * 5;
      } else {
        consecutiveMatches = 1;
        score += 10;
      }

      if (textIndex === 0) score += 20;
      if (textIndex === queryIndex) score += 15;

      lastMatchIndex = textIndex;
      queryIndex++;
    }
    textIndex++;
  }

  if (queryIndex < query.length) return null;

  const queryRatio = query.length / text.length;
  score = score * queryRatio;

  return { score, matches };
}

function fuzzyMatch(tab, query) {
  if (!query) return { tab, score: 1, titleMatches: [], urlMatches: [] };

  const titleResult = fuzzyScore(tab.title || '', query);
  const urlResult = fuzzyScore(tab.url || '', query);

  if (!titleResult && !urlResult) return null;

  const titleScore = titleResult ? titleResult.score * FUZZY_SEARCH_CONFIG.titleWeight : 0;
  const urlScore = urlResult ? urlResult.score * FUZZY_SEARCH_CONFIG.urlWeight : 0;
  const totalScore = titleScore + urlScore;

  // Filter out results below minimum score threshold
  if (totalScore < FUZZY_SEARCH_CONFIG.minScore) return null;

  return {
    tab,
    score: totalScore,
    titleMatches: titleResult ? titleResult.matches : [],
    urlMatches: urlResult ? urlResult.matches : []
  };
}

function setupSearch() {
  const searchInput = document.getElementById('fuzzy-tabs-search');
  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.trim();

    if (!query) {
      filteredTabs = allTabs.map(tab => ({ tab, score: 1, titleMatches: [], urlMatches: [] }));
    } else {
      const matches = allTabs
        .map(tab => fuzzyMatch(tab, query))
        .filter(match => match !== null)
        .sort((a, b) => b.score - a.score)
        .slice(0, FUZZY_SEARCH_CONFIG.maxResults);

      filteredTabs = matches;
    }

    selectedIndex = 0;
    renderTabs();
  });
}

function checkMouseMovement(e) {
  if (!hasMouseMoved) {
    const threshold = 5; // pixels
    const deltaX = Math.abs(e.clientX - lastMousePosition.x);
    const deltaY = Math.abs(e.clientY - lastMousePosition.y);
    
    if (deltaX > threshold || deltaY > threshold) {
      hasMouseMoved = true;
      mouseSelectionDisabled = false;
    }
  }
}

function setupKeyboardNavigation() {
  const overlay = modalContainer.querySelector('.fuzzy-tabs-overlay');

  const searchInput = document.getElementById('fuzzy-tabs-search');
  searchInput.addEventListener('blur', (e) => {

    closeModal()
  })

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      closeModal();
    }
  });

  // Track mouse movement
  document.addEventListener('mousemove', checkMouseMovement);

  document.addEventListener('keydown', handleKeyDown);
  document.addEventListener('keyup', handelKeyUp);
}

function handelKeyUp(e) {
  if (!modalContainer) return;
  if(e.key.includes('Shift') || e.key === 'Meta') {
  if(!e.ctrlKey && !e.shiftKey && autoSelect)  {
      switchToTab(filteredTabs[selectedIndex].tab);
    }
  }

}
function handleKeyDown(e) {
  if (!modalContainer) return;

  // Enable mouse selection when user starts using keyboard
  if (mouseSelectionDisabled && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
    mouseSelectionDisabled = false;
  }

  if (e.key === 'ArrowDown') {
    e.preventDefault();
    selectedIndex = Math.min(selectedIndex + 1, filteredTabs.length - 1);
    renderTabs();
    scrollToSelected();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    selectedIndex = Math.max(selectedIndex - 1, 0);
    renderTabs();
    scrollToSelected();
  } else if (e.key === 'Enter') {
    e.preventDefault();
    const searchInput = document.getElementById('fuzzy-tabs-search');
    const query = searchInput ? searchInput.value.trim() : '';
    
    if (filteredTabs.length === 0 && query) {
      // No matching tabs, search on Google
      openNewTabWithSearch(query);
    } else if (filteredTabs[selectedIndex]) {
      // Switch to selected tab
      switchToTab(filteredTabs[selectedIndex].tab);
    }
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeModal();
  }
}

function highlightMatches(text, matches) {
  if (!matches.length) return escapeHtml(text);
  
  // Group consecutive match indices into ranges
  const ranges = [];
  let rangeStart = matches[0];
  let rangeEnd = matches[0];
  
  for (let i = 1; i < matches.length; i++) {
    if (matches[i] === rangeEnd + 1) {
      // Consecutive match, extend current range
      rangeEnd = matches[i];
    } else {
      // Non-consecutive match, close current range and start new one
      ranges.push({ start: rangeStart, end: rangeEnd });
      rangeStart = matches[i];
      rangeEnd = matches[i];
    }
  }
  
  // Add the final range
  ranges.push({ start: rangeStart, end: rangeEnd });
  
  // Build the highlighted string using ranges
  let result = '';
  let lastIndex = 0;
  
  ranges.forEach(range => {
    // Add text before this range
    result += escapeHtml(text.substring(lastIndex, range.start));
    // Add highlighted text for this range
    result += `<mark>${escapeHtml(text.substring(range.start, range.end + 1))}</mark>`;
    lastIndex = range.end + 1;
  });
  
  // Add remaining text
  result += escapeHtml(text.substring(lastIndex));
  return result;
}

function renderTabs() {
  const tabsList = document.getElementById('fuzzy-tabs-list');
  if (!tabsList) return;

  tabsList.innerHTML = '';
  
  const searchInput = document.getElementById('fuzzy-tabs-search');
  const query = searchInput ? searchInput.value.trim() : '';

  if (filteredTabs.length === 0 && query) {
    // Show "Search for..." option when no tabs match
    const searchItem = document.createElement('div');
    searchItem.className = 'fuzzy-tabs-item selected';
    searchItem.innerHTML = `
      <div style="margin-right: 12px; width: 16px; height: 16px; display: flex; align-items: center; justify-content: center;">🔍</div>
      <div class="fuzzy-tabs-info">
        <div class="fuzzy-tabs-title">Search for "${escapeHtml(query)}"</div>
        <div class="fuzzy-tabs-url">Open new tab and search on Google</div>
      </div>
    `;
    
    searchItem.addEventListener('click', () => openNewTabWithSearch(query));
    tabsList.appendChild(searchItem);
    return;
  }

  filteredTabs.forEach((match, index) => {
    const tab = match.tab;
    const tabItem = document.createElement('div');
    tabItem.className = `fuzzy-tabs-item ${index === selectedIndex ? 'selected' : ''}`;

    const highlightedTitle = highlightMatches(tab.title || 'Untitled', match.titleMatches);
    const highlightedUrl = highlightMatches(tab.url, match.urlMatches);

    tabItem.innerHTML = `
      <img class="fuzzy-tabs-favicon" src="${tab.favIconUrl || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIHZpZXdCb3g9IjAgMCAxNiAxNiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjE2IiBoZWlnaHQ9IjE2IiBmaWxsPSIjZjVmNWY1Ii8+CjxwYXRoIGQ9Ik04IDRMMTAgNkg2TDggNFoiIGZpbGw9IiM5OTkiLz4KPC9zdmc+'}" alt="">
      <div class="fuzzy-tabs-info">
        <div class="fuzzy-tabs-title">${highlightedTitle}</div>
        <div class="fuzzy-tabs-url">${highlightedUrl}</div>
      </div>
    `;

    tabItem.addEventListener('click', () => switchToTab(tab));
    tabItem.addEventListener('mouseenter', () => {
      if (!mouseSelectionDisabled && hasMouseMoved) {
        selectedIndex = index;
        renderTabs();
      }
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
    await browser.runtime.sendMessage({ action: 'switch-tab', tabId: tab.id, windowId: tab.windowId });
    closeModal();
  } catch (error) {
    console.error('Error switching to tab:', error);
  }
}

async function openNewTabWithSearch(query) {
  try {
    await browser.runtime.sendMessage({ action: 'search-new-tab', query: query });
    closeModal();
  } catch (error) {
    console.error('Error opening new tab with search:', error);
  }
}
