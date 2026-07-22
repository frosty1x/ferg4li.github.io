// ======================== Post Storage ========================

const STORAGE_KEY = 'blog_posts';

function getPosts() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (err) {
    return [];
  }
}

function savePosts(posts) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
}

function createPost(title, content, tags) {
  const posts = getPosts();
  const post = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    title: title.trim(),
    content: content.trim(),
    tags: tags
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0),
    date: new Date().toISOString(),
  };
  posts.unshift(post);
  savePosts(posts);
  return post;
}

function deletePost(id) {
  const posts = getPosts().filter(p => p.id !== id);
  savePosts(posts);
}

function getPostById(id) {
  return getPosts().find(p => p.id === id) || null;
}

// ======================== Date Formatting ========================

function formatDate(isoStr) {
  const d = new Date(isoStr);
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

// ======================== Simple Markdown Renderer ========================

function renderMarkdown(text) {
  if (!text) return '';

  let html = text
    // Escape HTML entities
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Code blocks (```) - run before other block-level replacements
  html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');

  // Inline code
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Bold
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

  // Italic
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

  // Headers
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');

  // Blockquotes
  html = html.replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>');

  // Links
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

  // Paragraphs: split by double newlines
  html = html
    .split(/\n\n+/)
    .map(block => {
      block = block.trim();
      if (!block) return '';
      if (
        block.startsWith('<h') ||
        block.startsWith('<pre') ||
        block.startsWith('<blockquote')
      ) {
        return block;
      }
      // Convert single newlines to <br>
      return '<p>' + block.replace(/\n/g, '<br>') + '</p>';
    })
    .join('\n');

  return html;
}

// ======================== Toast Notifications ========================

function showToast(message, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.innerHTML = `
    <span class="toast__icon">${type === 'success' ? '✓' : '✕'}</span>
    <span>${message}</span>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'toast-out 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ======================== Confirm Dialog ========================

function showConfirm(title, text) {
  return new Promise(resolve => {
    const overlay = document.createElement('div');
    overlay.className = 'confirm-overlay';
    overlay.innerHTML = `
      <div class="confirm-dialog">
        <div class="confirm-dialog__title">${title}</div>
        <div class="confirm-dialog__text">${text}</div>
        <div class="confirm-dialog__actions">
          <button class="btn-cancel" data-action="cancel">Cancel</button>
          <button class="btn-danger" data-action="confirm">Delete</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    requestAnimationFrame(() => overlay.classList.add('active'));

    const cleanup = result => {
      overlay.classList.remove('active');
      setTimeout(() => overlay.remove(), 300);
      resolve(result);
    };

    overlay.querySelector('[data-action="cancel"]').onclick = () => cleanup(false);
    overlay.querySelector('[data-action="confirm"]').onclick = () => cleanup(true);
    overlay.addEventListener('click', e => {
      if (e.target === overlay) cleanup(false);
    });
  });
}

// ======================== Homepage: Render Posts ========================

function renderPosts() {
  const container = document.getElementById('postsContainer');
  if (!container) return;

  const posts = getPosts();

  if (posts.length === 0) {
    container.innerHTML = `
      <div>
        <p>No posts yet.</p>
        <a href="post/index.html">Create Post</a>
      </div>
    `;
    return;
  }

  container.innerHTML = '<ul>' + posts
    .map(
      post => `
    <li data-id="${post.id}" style="margin-bottom: 15px;">
      <a href="#" class="post-link" style="font-size: 1.2em; font-weight: bold;">${escapeHtml(post.title)}</a>
      <span style="color: #666; font-size: 0.9em; margin-left: 10px;">${formatDate(post.date)}</span>
      <div style="font-size: 0.95em; color: #333; margin-top: 5px;">${escapeHtml(post.content).substring(0, 100)}...</div>
    </li>
  `
    )
    .join('') + '</ul>';

  // Add click listeners
  container.querySelectorAll('.post-link').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const id = link.closest('li').dataset.id;
      openPostModal(id);
    });
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ======================== Post Detail Modal ========================

function openPostModal(id) {
  const post = getPostById(id);
  if (!post) return;

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.style.cssText = 'position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000;';
  overlay.innerHTML = `
    <div class="modal markdown-body" style="background: white; padding: 30px; border-radius: 5px; width: 80%; max-width: 800px; max-height: 80vh; overflow-y: auto; position: relative;">
      <button class="modal__close" title="Close" style="position: absolute; right: 20px; top: 20px; cursor: pointer;">Close</button>
      <div style="color: #666; font-size: 0.9em; margin-bottom: 10px;">${formatDate(post.date)}</div>
      <h1 style="margin-top: 0;">${escapeHtml(post.title)}</h1>
      <div style="margin-bottom: 20px;">
        ${post.tags.map(t => `<span style="background: #eee; padding: 2px 6px; border-radius: 3px; font-size: 0.85em; margin-right: 5px;">${escapeHtml(t)}</span>`).join('')}
      </div>
      <div>${renderMarkdown(post.content)}</div>
    </div>
  `;
  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';

  requestAnimationFrame(() => overlay.classList.add('active'));

  const close = () => {
    overlay.classList.remove('active');
    document.body.style.overflow = '';
    setTimeout(() => overlay.remove(), 300);
  };

  overlay.querySelector('.modal__close').onclick = close;
  overlay.addEventListener('click', e => {
    if (e.target === overlay) close();
  });
  document.addEventListener('keydown', function handler(e) {
    if (e.key === 'Escape') {
      close();
      document.removeEventListener('keydown', handler);
    }
  });
}

// ======================== Delete Handler ========================

async function handleDelete(event, id) {
  event.stopPropagation();
  const pwd = prompt('Enter password to delete:');
  if (pwd !== 'GJW9') {
    if (pwd !== null) alert('Incorrect password');
    return;
  }
  const confirmed = await showConfirm(
    'Delete Post',
    'This action cannot be undone. Are you sure?'
  );
  if (confirmed) {
    deletePost(id);
    renderPosts();
    showToast('Post deleted');
  }
}

// ======================== Post Form ========================

function initPostForm() {
  const form = document.getElementById('postForm');
  if (!form) return;

  const titleInput = document.getElementById('postTitle');
  const contentInput = document.getElementById('postContent');
  const tagsInput = document.getElementById('postTags');
  const publishBtn = document.getElementById('publishBtn');
  const previewTitle = document.getElementById('previewTitle');
  const previewTags = document.getElementById('previewTags');
  const previewContent = document.getElementById('previewContent');
  const previewPlaceholder = document.getElementById('previewPlaceholder');

  function updatePreview() {
    const title = titleInput.value.trim();
    const content = contentInput.value.trim();
    const tags = tagsInput.value
      .split(',')
      .map(t => t.trim())
      .filter(t => t);

    const hasContent = title || content;
    if (previewPlaceholder) {
      previewPlaceholder.style.display = hasContent ? 'none' : 'block';
    }

    if (previewTitle) {
      previewTitle.textContent = title || '';
      previewTitle.style.display = title ? 'block' : 'none';
    }

    if (previewTags) {
      previewTags.innerHTML = tags
        .map(t => `<span class="post-tag">${escapeHtml(t)}</span>`)
        .join('');
      previewTags.style.display = tags.length ? 'flex' : 'none';
    }

    if (previewContent) {
      previewContent.innerHTML = renderMarkdown(content);
      previewContent.style.display = content ? 'block' : 'none';
    }

    if (publishBtn) {
      publishBtn.disabled = !title || !content;
    }
  }

  titleInput.addEventListener('input', updatePreview);
  contentInput.addEventListener('input', updatePreview);
  tagsInput.addEventListener('input', updatePreview);

  // Tab support in textarea
  contentInput.addEventListener('keydown', e => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = contentInput.selectionStart;
      const end = contentInput.selectionEnd;
      contentInput.value =
        contentInput.value.substring(0, start) +
        '  ' +
        contentInput.value.substring(end);
      contentInput.selectionStart = contentInput.selectionEnd = start + 2;
      updatePreview();
    }
  });

  publishBtn.addEventListener('click', () => {
    const title = titleInput.value.trim();
    const content = contentInput.value.trim();
    const tags = tagsInput.value;

    if (!title || !content) {
      showToast('Please fill in title and content', 'error');
      return;
    }

    createPost(title, content, tags);
    showToast('Post published successfully!');

    setTimeout(() => {
      window.location.href = '../index.html';
    }, 800);
  });

  updatePreview();
}

// ======================== Mobile Sidebar ========================

function initMobileSidebar() {
  const toggle = document.querySelector('.mobile-toggle');
  const sidebar = document.querySelector('.sidebar');
  const overlay = document.querySelector('.sidebar-overlay');

  if (!toggle || !sidebar) return;

  const open = () => {
    sidebar.classList.add('open');
    if (overlay) overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  };

  const close = () => {
    sidebar.classList.remove('open');
    if (overlay) overlay.classList.remove('open');
    document.body.style.overflow = '';
  };

  toggle.addEventListener('click', () => {
    sidebar.classList.contains('open') ? close() : open();
  });

  if (overlay) {
    overlay.addEventListener('click', close);
  }
}

// ======================== Init ========================

document.addEventListener('DOMContentLoaded', () => {
  renderPosts();
  initPostForm();
  initMobileSidebar();
});
