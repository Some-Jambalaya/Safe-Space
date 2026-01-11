let currentLanguage = 'en';
let selectedCategories = {};
let customWords = [];

// Встроенные переводы
const translations = {
  en: {
    language_selector: { title: "Choose Language", description: "Please select your preferred language to continue." },
    title: "Safe Space",
    categories: {
      title: "Content Categories",
      politics: "Politics",
      violence: "Violence",
      swearing: "Swearing",
      spoilers: "Spoilers",
      negative_emotions: "Negative Emotions",
      religion: "Religion",
      health_negative: "Health (Negative)"
    },
    stats: { active_filters: "Active Filters", blocked_words: "Blocked Words" },
    custom_words: {
      title: "Custom Word List",
      add_button: "Add Words",
      placeholder: "e.g. word1, word2, word3",
      empty: "No custom words added yet",
      save: "Save",
      cancel: "Cancel"
    },
    buttons: { save_settings: "Save Settings" }
  },
  ru: {
    language_selector: { title: "Выберите язык", description: "Пожалуйста, выберите предпочитаемый язык для продолжения." },
    title: "Безопасное пространство",
    categories: {
      title: "Категории контента",
      politics: "Политика",
      violence: "Насилие",
      swearing: "Ненормативная лексика",
      spoilers: "Спойлеры",
      negative_emotions: "Негативные эмоции",
      religion: "Религия",
      health_negative: "Здоровье (негатив)"
    },
    stats: { active_filters: "Активные фильтры", blocked_words: "Заблокированные слова" },
    custom_words: {
      title: "Пользовательский список слов",
      add_button: "Добавить слова",
      placeholder: "например, слово1, слово2, слово3",
      empty: "Пользовательских слов пока нет",
      save: "Сохранить",
      cancel: "Отмена"
    },
    buttons: { save_settings: "Сохранить настройки" }
  }
};

// Функция для получения переводов
function getTranslation(path) {
  try {
    const parts = path.split('.');
    let current = translations[currentLanguage];

    for (const part of parts) {
      if (!current[part]) {
        console.warn(`Translation not found for path: ${path}`);
        return path.split('.').pop();
      }
      current = current[part];
    }

    return current;
  } catch (error) {
    console.error(`Error getting translation for ${path}:`, error);
    return path.split('.').pop();
  }
}

// Функция для безопасного обновления текста
function safeSetText(elementId, text) {
  const element = document.getElementById(elementId);
  if (element) element.textContent = text;
}

// Функция для обновления всех текстов
function updateAllTexts() {
  safeSetText('languageModalTitle', getTranslation('language_selector.title'));
  safeSetText('languageModalDescription', getTranslation('language_selector.description'));
  safeSetText('title', getTranslation('title'));
  safeSetText('categoriesTitle', getTranslation('categories.title'));
  safeSetText('customWordsTitle', getTranslation('custom_words.title'));
  safeSetText('addWordsButtonText', getTranslation('custom_words.add_button'));
  safeSetText('saveSettingsText', getTranslation('buttons.save_settings'));
  safeSetText('customListModalTitle', getTranslation('custom_words.title'));
  safeSetText('customListModalDescription', getTranslation('custom_words.placeholder'));

  const activeFiltersLabel = document.getElementById('activeFiltersLabel');
  const blockedWordsLabel = document.getElementById('blockedWordsLabel');
  if (activeFiltersLabel) activeFiltersLabel.textContent = getTranslation('stats.active_filters');
  if (blockedWordsLabel) blockedWordsLabel.textContent = getTranslation('stats.blocked_words');

  document.querySelectorAll('.no-words').forEach(el => {
    el.textContent = getTranslation('custom_words.empty');
  });
}

// Иконки для категорий
function getCategoryIcon(category) {
  const icons = {
    politics: 'fa-landmark',
    violence: 'fa-fist-raised',
    swearing: 'fa-comment-slash',
    spoilers: 'fa-eye-slash',
    negative_emotions: 'fa-sad-tear',
    religion: 'fa-pray',
    health_negative: 'fa-hospital'
  };
  return icons[category] || 'fa-tag';
}

// Обновление статистики
function updateStats() {
  const activeFilters = Object.values(selectedCategories).filter(val => val).length;
  const activeFiltersElement = document.getElementById('activeFilters');
  if (activeFiltersElement) activeFiltersElement.textContent = activeFilters;

  const blockedWordsCount = customWords.length +
    Object.entries(selectedCategories).filter(([_, isSelected]) => isSelected).length * 100;

  const blockedWordsElement = document.getElementById('blockedWords');
  if (blockedWordsElement) blockedWordsElement.textContent = blockedWordsCount;
}

// Загрузка категорий
function loadCategories() {
  const defaultCategoriesList = document.getElementById('defaultCategories');
  if (!defaultCategoriesList) return;

  defaultCategoriesList.innerHTML = '';

  const categories = {
    politics: { name: getTranslation('categories.politics'), icon: getCategoryIcon('politics') },
    violence: { name: getTranslation('categories.violence'), icon: getCategoryIcon('violence') },
    swearing: { name: getTranslation('categories.swearing'), icon: getCategoryIcon('swearing') },
    spoilers: { name: getTranslation('categories.spoilers'), icon: getCategoryIcon('spoilers') },
    negative_emotions: { name: getTranslation('categories.negative_emotions'), icon: getCategoryIcon('negative_emotions') },
    religion: { name: getTranslation('categories.religion'), icon: getCategoryIcon('religion') },
    health_negative: { name: getTranslation('categories.health_negative'), icon: getCategoryIcon('health_negative') },
  };

  chrome.storage.sync.get(['selectedCategories'], (result) => {
    if (result.selectedCategories) {
      selectedCategories = result.selectedCategories;
    }

    for (const [key, category] of Object.entries(categories)) {
      const categoryElement = document.createElement('div');
      categoryElement.className = 'category-item';

      const isChecked = selectedCategories[key] || false;

      categoryElement.innerHTML = `
        <input type="checkbox" id="${key}" ${isChecked ? 'checked' : ''}>
        <label for="${key}">
          <i class="fas ${category.icon}"></i>
          <span>${category.name}</span>
        </label>
      `;

      const checkbox = categoryElement.querySelector('input[type="checkbox"]');
      if (checkbox) {
        checkbox.addEventListener('change', (event) => {
          selectedCategories[key] = event.target.checked;
          chrome.storage.sync.set({ selectedCategories });
          updateStats();
        });
      }

      defaultCategoriesList.appendChild(categoryElement);
    }

    const categorySearch = document.getElementById('categorySearch');
    if (categorySearch) {
      categorySearch.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        document.querySelectorAll('.category-item').forEach(item => {
          const text = item.querySelector('label span')?.textContent?.toLowerCase() || '';
          item.style.display = text.includes(searchTerm) ? '' : 'none';
        });
      });
    }
  });
}

// Загрузка пользовательских слов
function loadCustomWords() {
  chrome.storage.sync.get(['customWords'], (result) => {
    if (result.customWords) {
      customWords = result.customWords;
      const customWordsDisplay = document.getElementById('customWordsDisplay');
      if (customWordsDisplay) {
        customWordsDisplay.innerHTML = '';

        if (customWords.length > 0) {
          customWords.forEach(word => {
            const wordTag = document.createElement('div');
            wordTag.className = 'word-tag';
            wordTag.textContent = word;
            customWordsDisplay.appendChild(wordTag);
          });
        } else {
          customWordsDisplay.innerHTML = '<p class="no-words">' + getTranslation('custom_words.empty') + '</p>';
        }
        updateStats();
      }
    }
  });
}

// Инициализация обработчиков событий
function initEventListeners() {
  // Обработка выбора языка
  document.querySelectorAll('.language-option').forEach(button => {
    button.addEventListener('click', () => {
      currentLanguage = button.dataset.lang;
      chrome.storage.sync.set({ language: currentLanguage }, () => {
        document.getElementById('languageModal').style.display = 'none';
        document.getElementById('mainContainer').classList.remove('hidden');
        updateAllTexts();
        loadCategories();
        loadCustomWords();
      });
    });
  });

  // Сохранение пользовательских слов
  document.getElementById('saveCustomWords')?.addEventListener('click', () => {
    const wordsInput = document.getElementById('customWords');
    if (wordsInput) {
      const newWords = wordsInput.value.split(',')
        .map(word => word.trim())
        .filter(word => word.length > 0);

      customWords = [...new Set([...customWords, ...newWords])];
      chrome.storage.sync.set({ customWords }, () => {
        loadCustomWords();
        document.getElementById('customListModal').style.display = 'none';
        wordsInput.value = '';
      });
    }
  });

  // Открытие модального окна для пользовательских слов
  document.getElementById('openCustomListModal')?.addEventListener('click', () => {
    const customListModal = document.getElementById('customListModal');
    const customWordsInput = document.getElementById('customWords');
    if (customListModal && customWordsInput) {
      customListModal.style.display = 'flex';
      customWordsInput.value = customWords.join(', ');
      updateAllTexts();
    }
  });

  // Закрытие модального окна для пользовательских слов
  document.getElementById('closeCustomListModal')?.addEventListener('click', () => {
    document.getElementById('customListModal').style.display = 'none';
  });

  // Сохранение настроек
  document.getElementById('saveSettings')?.addEventListener('click', () => {
    const mainContainer = document.getElementById('mainContainer');
    if (mainContainer) {
      mainContainer.classList.add('saved-animation');
      setTimeout(() => {
        mainContainer.classList.remove('saved-animation');
      }, 1000);
    }
  });
}

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
  // Добавляем анимацию для сохранения
  const style = document.createElement('style');
  style.textContent = `
    @keyframes savedPulse {
      0% { box-shadow: 0 0 0 0 rgba(255, 107, 107, 0.7); }
      70% { box-shadow: 0 0 0 10px rgba(255, 107, 107, 0); }
      100% { box-shadow: 0 0 0 0 rgba(255, 107, 107, 0); }
    }
    .saved-animation {
      animation: savedPulse 1s;
    }
  `;
  document.head.appendChild(style);

  chrome.storage.sync.get(['language', 'selectedCategories', 'customWords'], (result) => {
    if (result.language) {
      currentLanguage = result.language;
      document.getElementById('languageModal').style.display = 'none';
      document.getElementById('mainContainer').classList.remove('hidden');
    } else {
      document.getElementById('languageModal').style.display = 'flex';
    }

    if (result.selectedCategories) {
      selectedCategories = result.selectedCategories;
    }

    if (result.customWords) {
      customWords = result.customWords;
    }

    updateAllTexts();
    loadCategories();
    loadCustomWords();
  });

  // Инициализируем обработчики событий
  initEventListeners();
});
