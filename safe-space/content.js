// Функция для загрузки списка слов
async function loadWordList(filePath) {
  try {
    const response = await fetch(chrome.runtime.getURL(filePath));
    if (!response.ok) throw new Error(`Failed to load wordlist: ${filePath}`);
    const words = await response.text();
    return new Set(words.split('\n')
                  .filter(word => word.trim().length > 0)
                  .map(word => word.trim().toLowerCase()));
  } catch (error) {
    console.error(`Error loading wordlist: ${filePath}`, error);
    return new Set();
  }
}

// Основная функция фильтрации
async function initContentFilter() {
  const result = await chrome.storage.sync.get(['selectedCategories', 'customWords', 'language']);
  const selectedCategories = result.selectedCategories || {};
  const customWords = result.customWords || [];
  const currentLanguage = result.language || 'en';

  // Загружаем все необходимые списки слов
  let blockedWords = new Set(customWords.map(word => word.trim().toLowerCase()));

  const categories = {
    politics: `wordlists/politics_${currentLanguage}.txt`,
    violence: `wordlists/violence_${currentLanguage}.txt`,
    swearing: `wordlists/swearing_${currentLanguage}.txt`,
    spoilers: `wordlists/spoilers_${currentLanguage}.txt`,
    negative_emotions: `wordlists/negative_emotions_${currentLanguage}.txt`,
    religion: `wordlists/religion_${currentLanguage}.txt`,
    health_negative: `wordlists/health_negative_${currentLanguage}.txt`,
  };

  for (const [key, filePath] of Object.entries(categories)) {
    if (selectedCategories[key]) {
      const wordList = await loadWordList(filePath);
      wordList.forEach(word => blockedWords.add(word));
    }
  }

  if (blockedWords.size === 0) {
    console.log("No blocked words found.");
    return;
  }

  console.log(`Blocked words loaded: ${blockedWords.size} words`);

  // Функция для проверки текста
  function containsBlockedWords(text) {
    if (!text) return false;
    const lowerText = text.toLowerCase();
    for (const word of blockedWords) {
      if (lowerText.includes(word)) {
        return true;
      }
    }
    return false;
  }

  // Функция для скрытия элемента
  function hideElement(element) {
    if (!element) return;

    try {
      // Пробуем несколько способов скрыть элемент
      element.style.display = 'none';
      element.style.visibility = 'hidden';
      element.style.height = '0';
      element.style.opacity = '0';
      element.style.position = 'absolute';
      element.style.overflow = 'hidden';

      // Скрываем родительские элементы, если они являются контейнерами
      let parent = element.parentElement;
      while (parent && parent !== document.body) {
        if (parent.classList.contains('scrollerItem') ||
            parent.classList.contains('Post') ||
            parent.classList.contains('Comment') ||
            parent.classList.contains('thing') ||
            parent.getAttribute('role') === 'article') {
          try {
            parent.style.display = 'none';
          } catch (e) {
            console.warn('Could not hide parent element', e);
          }
          break;
        }
        parent = parent.parentElement;
      }
    } catch (e) {
      console.warn('Could not hide element', e);
    }
  }

  // Функция для обработки элементов
  function processElements() {
    // Обрабатываем посты
    document.querySelectorAll('[data-testid="post-container"], [id^="t3_"], .Post, [data-click-id="body"], [data-adclicklocation="post"]').forEach(post => {
      const title = post.querySelector('[data-testid="post-title"]') ||
                    post.querySelector('h1, h2, h3') ||
                    post.querySelector('[data-test-id="post-title"]');
      const body = post.querySelector('[data-testid="post-content"]') ||
                   post.querySelector('.usertext-body') ||
                   post.querySelector('[slot="text-body"]') ||
                   post.querySelector('p, div[role="article"]');

      if ((title && containsBlockedWords(title.textContent)) ||
          (body && containsBlockedWords(body.textContent))) {
        hideElement(post);
        console.log('Hidden post:', title?.textContent?.substring(0, 50));
      }
    });

    // Обрабатываем комментарии
    document.querySelectorAll('[data-testid="comment"], [id^="t1_"], .Comment, [data-test-id="comment"]').forEach(comment => {
      const textElement = comment.querySelector('[data-testid="comment-content"]') ||
                          comment.querySelector('.usertext-body') ||
                          comment.querySelector('[slot="comment"]') ||
                          comment.querySelector('p, div[role="comment"]');

      if (textElement && containsBlockedWords(textElement.textContent)) {
        hideElement(comment);
        console.log('Hidden comment:', textElement.textContent?.substring(0, 50));
      }
    });
  }

  // Функция для обработки Shadow DOM
  function processShadowDOM() {
    // Ищем все элементы с Shadow DOM
    document.querySelectorAll('*').forEach(element => {
      if (element.shadowRoot) {
        try {
          // Обрабатываем содержимое Shadow DOM
          element.shadowRoot.querySelectorAll('[data-testid="post-container"], [id^="t3_"], .Post, [data-testid="comment"], [id^="t1_"], .Comment').forEach(el => {
            const textElement = el.querySelector('[data-testid="post-title"], [data-testid="comment-content"], .usertext-body, p, div[role="article"], div[role="comment"]');
            if (textElement && containsBlockedWords(textElement.textContent)) {
              hideElement(el);
              console.log('Hidden shadow element:', textElement.textContent?.substring(0, 50));
            }
          });
        } catch (e) {
          console.warn('Error processing shadow DOM', e);
        }
      }
    });
  }

  // Инициализация
  function init() {
    // Обрабатываем основной DOM
    processElements();

    // Обрабатываем Shadow DOM
    processShadowDOM();

    // Настраиваем MutationObserver для динамического контента
    const observer = new MutationObserver(mutations => {
      mutations.forEach(mutation => {
        if (mutation.addedNodes.length > 0) {
          processElements();
          processShadowDOM();
        }
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    console.log('Content filter initialized');
  }

  // Запускаем с задержкой для полной загрузки страницы
  setTimeout(init, 3000);

  // Также запускаем при событии загрузки
  window.addEventListener('load', init);
}

// Запускаем основную функцию
initContentFilter();
