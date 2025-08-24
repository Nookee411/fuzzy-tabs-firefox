# Fuzzy Tabs - Firefox Extension

A powerful tab switcher with fuzzy search functionality for Firefox, inspired by command palette interfaces in modern code editors.

## 🚀 Features

### ⚡ **Quick Tab Switching**
- **Instant access**: `Ctrl+Shift+U` to open tab switcher
- **Alt+Tab style cycling**: Hold modifiers and press hotkey repeatedly to cycle through tabs
- **Most recent first**: Tabs ordered by last accessed time for intuitive navigation

### 🔍 **Intelligent Fuzzy Search**
- **Smart matching**: Find tabs with partial, non-consecutive characters (e.g., "ghb" finds "GitHub")
- **Intelligent scoring**: Prioritizes consecutive matches and word beginnings
- **Dual search**: Searches both tab titles and URLs
- **Visual highlighting**: Shows exactly which characters matched your query
- **Configurable strictness**: Adjustable similarity thresholds

### 🌐 **Google Search Integration**
- **Seamless fallback**: When no tabs match, search Google directly
- **New tab creation**: Automatically opens and switches to search results
- **Quick web search**: Use the tab switcher as a launcher for new searches

### 🖱️ **Smart Interface**
- **Keyboard-first**: Full keyboard navigation with arrow keys
- **Mouse-friendly**: Click or hover to select tabs
- **Accidental selection prevention**: Smart mouse detection prevents unintended selections
- **Fixed search bar**: Search input stays in place while results change
- **Dark theme**: Easy on the eyes with black background

## 📋 Installation

### From Source (Development)
1. Clone or download this repository
2. Open Firefox and navigate to `about:debugging`
3. Click **"This Firefox"**
4. Click **"Load Temporary Add-on"**
5. Select the `manifest.json` file from the extension directory

## 🎮 Usage

### Basic Tab Switching
1. Press `Ctrl+Shift+U` to open the tab switcher
2. Use **arrow keys** or **type** to navigate
3. Press **Enter** to switch to selected tab
4. Press **Escape** to close without switching

### Alt+Tab Style Navigation
1. **Hold** `Ctrl+Shift` and press `U` to open switcher
2. **Keep holding** modifiers and press `U` again to cycle through tabs
3. **Release** modifier keys to switch to selected tab

### Fuzzy Search
- Type partial words or abbreviations
- Search works on both tab titles and URLs
- Characters don't need to be consecutive
- Results are ranked by relevance

### Google Search Fallback
- Type a search query that doesn't match any tabs
- See "Search for..." option appear
- Press **Enter** or **click** to search Google in a new tab

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|---------|
| `Ctrl+Shift+U` | Open/cycle tab switcher |
| `Ctrl+Shift+I` | Cycle backwards through tabs |
| `↑` / `↓` | Navigate through results |
| `Enter` | Switch to selected tab |
| `Escape` | Close tab switcher |

## ⚙️ Configuration

You can customize the search behavior by editing the `FUZZY_SEARCH_CONFIG` in `content.js`:

```javascript
const FUZZY_SEARCH_CONFIG = {
  minScore: 6,           // Minimum match score (higher = fewer results)
  maxResults: 20,        // Maximum number of results to show
  titleWeight: 2,        // Weight for title matches vs URL matches
  urlWeight: 1           // Weight for URL matches
};
```

### Customization Options
- **More strict matching**: Increase `minScore` to 10-15
- **Fewer results**: Decrease `maxResults` to 5-10
- **Title-focused**: Increase `titleWeight` to 3-4
- **Include more URLs**: Increase `urlWeight` to 1.5-2

## 🏗️ Architecture

### Files Structure
```
├── manifest.json          # Extension configuration
├── background.js          # Background script (hotkey handling, tab management)
├── content.js            # Content script (UI, fuzzy search logic)
├── modal.css             # Styling for the tab switcher modal
└── README.md             # This file
```

### How It Works
1. **Background script** listens for keyboard shortcuts
2. **Content script** is injected into all pages
3. **Modal overlay** appears centered on current page
4. **Fuzzy search** filters and ranks tabs in real-time
5. **Browser APIs** handle tab switching and creation

## 🔧 Development

### Local Development
1. Make changes to the source files
2. Reload the extension in `about:debugging`
3. Test on various websites and tab configurations

### Key Components
- **Fuzzy search algorithm**: Implements character-by-character matching with intelligent scoring
- **Modal positioning**: Uses absolute positioning for consistent layout
- **Mouse interaction**: Prevents accidental selections with movement detection
- **Keyboard navigation**: Full accessibility with proper focus management

## 📝 License

This project is open source. Feel free to modify and distribute according to your needs.

## 🤝 Contributing

Contributions are welcome! Some areas for improvement:
- Additional search algorithms
- Custom keyboard shortcuts
- Theme customization
- Performance optimizations
- Accessibility enhancements

## 🐛 Known Issues

- Extension requires reload after Firefox restart
- Some special pages (about:, moz-extension:) may not support content scripts
- Large numbers of tabs (100+) may impact performance

## 📈 Changelog

### Current Version
- ✅ Alt+Tab style cycling
- ✅ Intelligent fuzzy search with highlighting  
- ✅ Google search integration
- ✅ Smart mouse interaction prevention
- ✅ Fixed search bar positioning
- ✅ Configurable search parameters
- ✅ Dark theme UI
- ✅ Most recent tabs first ordering