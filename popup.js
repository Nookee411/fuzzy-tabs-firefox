let allTabs = [];
let filteredTabs = [];
let selectedIndex = 0;


document.addEventListener('DOMContentLoaded', async () => {
  await loadTabs();
  setupSearch();
  setupKeyboardNavigation();
 console.log('DOM LOADED') 
  // Notify background that popup is open
  browser.runtime.sendMessage({ action: 'popup-opened' });
});

document.addEventListener('beforeunload', () => {
  console.log('Before unload');
  // Notify background that popup is closing
  browser.runtime.sendMessage({ action: 'popup-closed' });
});
document.addEventListener('pagehide', () => {
  console.log('Page hiding');
  // Notify background that popup is closing
  browser.runtime.sendMessage({ action: 'popup-closed' });
});

document.addEventListener('visibilitychange', () => {
  console.log('Visibility changed:', document.visibilityState);
  if (document.visibilityState === 'hidden') {
    browser.runtime.sendMessage({ action: 'popup-closed' });
  }
});

// Listen for messages from background script
// browser.runtime.onMessage.addListener((message) => {
//   if (message.action === 'cycle-next') {
//     selectedIndex = Math.min(selectedIndex + 1, filteredTabs.length - 1);
//     renderTabs();
//   } else if (message.action === 'cycle-prev') {
//     selectedIndex = Math.max(selectedIndex - 1, 0);
//     renderTabs();
//   } else if (message.action === 'select-current') {
//     if (filteredTabs[selectedIndex]) {
//       switchToTab(filteredTabs[selectedIndex].tab);
//     }
//   }
// });
//
async function loadTabs() {
  try {
    allTabs = await browser.tabs.query({});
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
  
  const titleScore = titleResult ? titleResult.score * 2 : 0;
  const urlScore = urlResult ? urlResult.score : 0;
  const totalScore = titleScore + urlScore;
  
  return {
    tab,
    score: totalScore,
    titleMatches: titleResult ? titleResult.matches : [],
    urlMatches: urlResult ? urlResult.matches : []
  };
}

function setupSearch() {
  const searchInput = document.getElementById('search');
  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.trim();
    
    if (!query) {
      filteredTabs = allTabs.map(tab => ({ tab, score: 1, titleMatches: [], urlMatches: [] }));
    } else {
      const matches = allTabs
        .map(tab => fuzzyMatch(tab, query))
        .filter(match => match !== null)
        .sort((a, b) => b.score - a.score);
      
      filteredTabs = matches;
    }
   searchInput.addEventListener('keydown', listener) 
    selectedIndex = 0;
    renderTabs();
  });
}

function setupKeyboardNavigation() {
  document.addEventListener('keyup', (e) => {
   console.log(e)
  })
  // document.addEventListener('keydown', (e) => {
  //   console.log('keydown')
  //   if (e.key === 'ArrowDown') {
  //     e.preventDefault();
  //     selectedIndex = Math.min(selectedIndex + 1, filteredTabs.length - 1);
  //     renderTabs();
  //   } else if (e.key === 'ArrowUp') {
  //     e.preventDefault();
  //     selectedIndex = Math.max(selectedIndex - 1, 0);
  //     renderTabs();
  //   } else if (e.key === 'Enter') {
  //     e.preventDefault();
  //     if (filteredTabs[selectedIndex]) {
  //       switchToTab(filteredTabs[selectedIndex].tab);
  //     }
  //   } else if (e.key === 'Escape') {
  //     browser.runtime.sendMessage({ action: 'popup-closed' });
  //     window.close();
  //   }
  // });
}

function highlightMatches(text, matches) {
  if (!matches.length) return escapeHtml(text);
  
  let result = '';
  let lastIndex = 0;
  
  matches.forEach(matchIndex => {
    result += escapeHtml(text.substring(lastIndex, matchIndex));
    result += `<mark>${escapeHtml(text.charAt(matchIndex))}</mark>`;
    lastIndex = matchIndex + 1;
  });
  
  result += escapeHtml(text.substring(lastIndex));
  return result;
}

function renderTabs() {
  const tabsList = document.getElementById('tabs-list');
  tabsList.innerHTML = '';

  filteredTabs.forEach((match, index) => {
    const tab = match.tab;
    const tabItem = document.createElement('div');
    tabItem.className = `tab-item ${index === selectedIndex ? 'selected' : ''}`;
    
    const highlightedTitle = highlightMatches(tab.title || 'Untitled', match.titleMatches);
    const highlightedUrl = highlightMatches(tab.url, match.urlMatches);
    
    tabItem.innerHTML = `
      <img class="tab-favicon" src="${tab.favIconUrl || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIHZpZXdCb3g9IjAgMCAxNiAxNiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjE2IiBoZWlnaHQ9IjE2IiBmaWxsPSIjZjVmNWY1Ii8+CjxwYXRoIGQ9Ik04IDRMMTAgNkg2TDggNFoiIGZpbGw9IiM5OTkiLz4KPC9zdmc+'}" alt="">
      <div class="tab-info">
        <div class="tab-title">${highlightedTitle}</div>
        <div class="tab-url">${highlightedUrl}</div>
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
    browser.runtime.sendMessage({ action: 'popup-closed' });
    await browser.tabs.update(tab.id, { active: true });
    await browser.windows.update(tab.windowId, { focused: true });
    window.close();
  } catch (error) {
    console.error('Error switching to tab:', error);
  }
}
