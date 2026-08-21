/**
 * RCForge article detail loader.
 */
(function initArticlePage() {
  const DEFAULT_ARTICLE_ID = 'rc-maintenance-guide';

  function appendArticleImage(body, article) {
    const image = document.createElement('img');
    image.src = article.img;
    image.alt = article.title;
    image.loading = 'lazy';
    body.appendChild(image);
  }

  function appendArticleSections(body, sections) {
    sections.forEach(section => {
      const heading = document.createElement('h2');
      heading.textContent = section.h;
      body.appendChild(heading);

      const paragraph = document.createElement('p');
      paragraph.textContent = section.p;
      body.appendChild(paragraph);
    });
  }

  function renderArticle(article) {
    document.title = article.title + ' | RCForge';
    document.querySelector('.article-cat').textContent = article.cat;
    document.querySelector('h1').textContent = article.title;

    const meta = document.querySelectorAll('.article-meta span');
    meta[0].textContent = 'By ' + article.author;
    meta[1].textContent = article.date;
    meta[2].textContent = article.readTime;

    const body = document.querySelector('.article-body');
    body.replaceChildren();
    appendArticleImage(body, article);
    appendArticleSections(body, article.sections);
  }

  function renderArticleError() {
    const body = document.querySelector('.article-body');
    body.replaceChildren();

    const heading = document.createElement('h2');
    heading.textContent = 'Article unavailable';
    body.appendChild(heading);

    const paragraph = document.createElement('p');
    paragraph.textContent = 'The guide could not be loaded. Please return to the Learn page and try again.';
    body.appendChild(paragraph);

    const link = document.createElement('a');
    link.href = '/learn.html';
    link.className = 'btn btn-primary';
    link.textContent = 'Back to Learn';
    body.appendChild(link);
  }

  async function loadArticle() {
    try {
      const response = await fetch('/data/articles.json');
      if (!response.ok) throw new Error('Article data request failed');

      const articles = await response.json();
      const requestedId = getQueryParam('id') || DEFAULT_ARTICLE_ID;
      const article = articles[requestedId] || articles[DEFAULT_ARTICLE_ID];
      if (!article) throw new Error('Default article is missing');
      renderArticle(article);
    } catch (error) {
      console.error('Failed to load article:', error);
      renderArticleError();
    }
  }

  document.addEventListener('DOMContentLoaded', loadArticle);
})();
