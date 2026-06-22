// ==============================================
// Minimalist Blog - Main JavaScript (Enhanced)
// ==============================================

(function () {
  'use strict';

  // --- Articles data ---
  // Strategy: try fetch first (works with local server), fallback to inline data.js
  var articlesCache = null;

  function getArticles() {
    return articlesCache || (typeof ARTICLES_DATA !== 'undefined' && Array.isArray(ARTICLES_DATA) ? ARTICLES_DATA : []);
  }

  function setArticles(data) {
    articlesCache = data;
  }

  function loadArticles() {
    // If data.js already provides articles, use them
    if (typeof ARTICLES_DATA !== 'undefined' && Array.isArray(ARTICLES_DATA) && ARTICLES_DATA.length > 0) {
      setArticles(ARTICLES_DATA);
      return Promise.resolve(articlesCache);
    }

    // Try fetch from data/articles.json
    return fetch('data/articles.json')
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(function (data) {
        setArticles(data);
        return data;
      })
      .catch(function (err) {
        console.warn('无法加载文章数据（fetch 失败）: ' + err.message);
        // Last-resort fallback
        if (typeof ARTICLES_DATA !== 'undefined' && Array.isArray(ARTICLES_DATA)) {
          setArticles(ARTICLES_DATA);
          return ARTICLES_DATA;
        }
        return [];
      });
  }

  // --- Get URL query param ---
  function getQueryParam(name) {
    var params = new URLSearchParams(window.location.search);
    return params.get(name);
  }

  // --- Format date ---
  function formatDate(dateStr) {
    var date = new Date(dateStr);
    var year = date.getFullYear();
    var month = String(date.getMonth() + 1).padStart(2, '0');
    var day = String(date.getDate()).padStart(2, '0');
    return year + '年' + month + '月' + day + '日';
  }

  // --- Estimate reading time (Chinese: ~300 chars/min, including punctuation) ---
  function calcReadingTime(htmlContent) {
    // Strip HTML tags to get plain text
    var div = document.createElement('div');
    div.innerHTML = htmlContent;
    var text = div.textContent || div.innerText || '';
    // Count CJK characters and words
    var cjkChars = (text.match(/[一-鿿㐀-䶿]/g) || []).length;
    var words = (text.match(/[a-zA-Z0-9]+/g) || []).length;
    // CJK: ~300 chars/min, English: ~200 words/min
    var minutes = Math.max(1, Math.round(cjkChars / 300 + words / 200));
    return minutes;
  }

  // --- Render article list on homepage ---
  function renderArticleList() {
    var articles = getArticles();
    var container = document.getElementById('article-list');

    if (!container) return;

    if (articles.length === 0) {
      container.innerHTML = '<p class="card-summary" style="text-align:center;padding:2rem 0;">还没有文章，敬请期待。</p>';
      return;
    }

    // Sort by date, newest first
    var sorted = articles.slice().sort(function (a, b) {
      return new Date(b.date) - new Date(a.date);
    });

    container.innerHTML = sorted
      .map(function (article) {
        var readingTime = article.content ? calcReadingTime(article.content) : 1;
        return (
          '<a href="article.html?id=' + article.id + '" class="article-card">' +
          '<h2 class="card-title">' + escapeHtml(article.title) + '</h2>' +
          '<div class="card-meta">' +
          formatDate(article.date) +
          '<span class="card-meta-dot"></span>' +
          '约 ' + readingTime + ' 分钟' +
          '</div>' +
          '<p class="card-summary">' + escapeHtml(article.summary) + '</p>' +
          '</a>'
        );
      })
      .join('');
  }

  // --- Render article detail ---
  function renderArticleDetail() {
    var id = getQueryParam('id');
    var container = document.getElementById('article-detail');

    if (!container) return;

    if (!id) {
      showNotFound(container, '未指定文章 ID。');
      return;
    }

    var articles = getArticles();
    var article = articles.filter(function (a) {
      return a.id === id;
    })[0];

    if (!article) {
      showNotFound(container, '未找到文章：「' + escapeHtml(id) + '」。');
      return;
    }

    // Update page title
    document.title = article.title + ' - 我的博客';

    // Reading time
    var readingTime = article.content ? calcReadingTime(article.content) : 1;

    // Build tags HTML
    var tagsHtml = article.tags
      ? article.tags
          .map(function (t) {
            return '<span class="tag">' + escapeHtml(t) + '</span>';
          })
          .join('')
      : '';

    container.innerHTML =
      '<a href="index.html" class="back-link">← 返回首页</a>' +
      '<header class="article-header">' +
      '<h1 class="article-title">' + escapeHtml(article.title) + '</h1>' +
      '<div class="article-meta">' +
      formatDate(article.date) +
      '<span class="article-meta-dot"></span>' +
      '<span class="reading-time">⏱ 约 ' + readingTime + ' 分钟阅读</span>' +
      '</div>' +
      (tagsHtml ? '<div class="article-tags">' + tagsHtml + '</div>' : '') +
      '</header>' +
      '<div class="article-content">' +
      article.content +
      '</div>';
  }

  // --- Show 404 / not found ---
  function showNotFound(container, message) {
    document.title = '未找到 - 我的博客';
    container.innerHTML =
      '<div class="not-found">' +
      '<h2>404</h2>' +
      '<p>' + message + '</p>' +
      '<p style="margin-top:1rem;"><a href="index.html" class="back-link">← 返回首页</a></p>' +
      '</div>';
  }

  // --- Escape HTML to prevent XSS ---
  function escapeHtml(str) {
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  // --- Dark Mode Toggle ---
  function initTheme() {
    var toggle = document.getElementById('theme-toggle');
    if (!toggle) return;

    // Read saved preference
    var saved = localStorage.getItem('blog-theme');
    if (saved === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    }

    toggle.addEventListener('click', function () {
      var current = document.documentElement.getAttribute('data-theme');
      var next = current === 'dark' ? 'light' : 'dark';
      if (next === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('blog-theme', 'dark');
      } else {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('blog-theme', 'light');
      }
    });
  }

  // --- Reading Progress Bar ---
  function initProgressBar() {
    var bar = document.getElementById('reading-progress');
    if (!bar) return;

    var ticking = false;
    window.addEventListener('scroll', function () {
      if (!ticking) {
        requestAnimationFrame(function () {
          var scrollTop = window.scrollY || document.documentElement.scrollTop;
          var docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
          var progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
          document.documentElement.style.setProperty('--scroll-progress', Math.min(100, Math.max(0, progress)) + '%');
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  // --- Back to Top Button ---
  function initBackToTop() {
    var btn = document.getElementById('back-to-top');
    if (!btn) return;

    var ticking = false;
    window.addEventListener('scroll', function () {
      if (!ticking) {
        requestAnimationFrame(function () {
          var scrollTop = window.scrollY || document.documentElement.scrollTop;
          if (scrollTop > 400) {
            btn.classList.add('visible');
          } else {
            btn.classList.remove('visible');
          }
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });

    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // --- Init ---
  function init() {
    var isArticlePage = document.getElementById('article-detail');
    var isHomePage = document.getElementById('article-list');

    initTheme();
    initProgressBar();
    initBackToTop();

    loadArticles().then(function () {
      if (isHomePage) {
        renderArticleList();
      }

      if (isArticlePage) {
        renderArticleDetail();
      }
    });
  }

  // --- Start (compatible with both DOMContentLoaded and script-at-bottom) ---
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
