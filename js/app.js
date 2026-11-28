/**
 * BlogSpace – Personal Notebook & Publishing Application
 * 
 * Clean, lightweight, client-side personal writing space with Local Storage persistence.
 */

(function (global) {
  'use strict';

  // --- Constants & Storage Keys ---
  const STORAGE_KEY = 'blogPosts';
  const SEED_KEY = 'blogspace_has_seeded_v4';
  const AUTHOR_PIN_KEY = 'blogspace_author_pin';
  const AUTHOR_MODE_KEY = 'blogspace_author_unlocked';
  const DEFAULT_PIN = '1234';

  let pendingDeleteId = null;
  let memoryFallbackStorage = null;
  let currentSearchQuery = '';

  // 5 Human-written, authentic starter entries
  const INITIAL_STARTER_POSTS = [
    {
      id: 'entry-note-01',
      title: 'Why I Started Keeping a Daily Notebook',
      content: 'I used to keep dozens of browser tabs open just to save interesting articles or quick thoughts. Half the time, I would completely forget why I saved them.\n\nA few days ago, I switched to writing short daily summaries here instead. It forces me to distill ideas into my own words and actually remember what I learned. A simple digital notebook makes a surprising difference.',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString()
    },
    {
      id: 'entry-note-02',
      title: 'The Quiet Value of Uninterrupted Focus',
      content: 'In a world dominated by constant push notifications and endless browser tabs, sitting down for one uninterrupted hour of deep work feels almost like a superpower.\n\nI tried putting my phone in another room and closing chat apps for just 45 minutes this morning. The clarity was immediate. We rarely have a lack of time; we usually have a surplus of distractions.',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString()
    },
    {
      id: 'entry-note-03',
      title: 'Building Small: Why Minimal Software Lasts',
      content: 'The hardest part of building any software project is almost always getting started. We spend hours agonizing over tools, bundlers, frameworks, and deployment pipelines before writing a single useful line of code.\n\nBuilding this with pure browser APIs was a breath of fresh air. Fast, zero build steps, and instant feedback. Ship first, refine later.',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString()
    },
    {
      id: 'entry-note-04',
      title: 'Three Lessons from Atomic Habits That Actually Stuck',
      content: 'I re-read James Clear\'s Atomic Habits this week. Three practical insights that stuck with me:\n\n1. You do not rise to the level of your goals; you fall to the level of your systems.\n2. Make good habits obvious and frictionless (e.g., keep your notebook open on your desk).\n3. Never miss twice. One missed day is an accident; two is the start of a new habit.',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 54).toISOString()
    },
    {
      id: 'entry-note-05',
      title: 'A Simple Morning Reset: Coffee and 30 Minutes of Silence',
      content: 'There is something genuinely grounding about early mornings before the neighborhood wakes up. Brew a fresh cup of filter coffee, step outside for a brisk walk with no podcasts or screens, and let your thoughts breathe.\n\nIt sets a calm, deliberate tone that carries through the entire workday.',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString()
    }
  ];

  // --- Storage Availability Check ---
  function isLocalStorageAvailable() {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return false;
      }
      const probeKey = '__blogspace_test__';
      window.localStorage.setItem(probeKey, probeKey);
      window.localStorage.removeItem(probeKey);
      return true;
    } catch {
      return false;
    }
  }

  // --- Author Mode & Security Management ---

  function isAuthorModeUnlocked() {
    if (!isLocalStorageAvailable()) return true;
    const val = window.localStorage.getItem(AUTHOR_MODE_KEY);
    return val !== 'false';
  }

  function setAuthorMode(unlocked) {
    if (isLocalStorageAvailable()) {
      window.localStorage.setItem(AUTHOR_MODE_KEY, unlocked ? 'true' : 'false');
    }
  }

  function getStoredPin() {
    if (!isLocalStorageAvailable()) return DEFAULT_PIN;
    return window.localStorage.getItem(AUTHOR_PIN_KEY) || DEFAULT_PIN;
  }

  function verifyAuthorPin(enteredPin) {
    const correctPin = getStoredPin();
    return String(enteredPin).trim() === String(correctPin).trim();
  }

  // --- Core Storage Operations ---

  function getPosts() {
    if (!isLocalStorageAvailable()) {
      return memoryFallbackStorage || [];
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        console.warn('Storage data is not an array, resetting to empty list.');
        return [];
      }

      return parsed.filter(post => post && typeof post === 'object' && post.id && post.title);
    } catch (err) {
      console.error('Failed to parse localStorage data:', err);
      return [];
    }
  }

  function savePosts(posts) {
    if (!Array.isArray(posts)) {
      console.error('savePosts expects an array.');
      return false;
    }

    if (!isLocalStorageAvailable()) {
      memoryFallbackStorage = [...posts];
      return true;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
      return true;
    } catch (err) {
      console.error('Storage quota exceeded or write failed:', err);
      showToast('Storage error: Unable to save entry locally.', 'danger');
      return false;
    }
  }

  // --- Validation ---

  function validatePost(title, content) {
    const errors = {};
    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    const cleanContent = typeof content === 'string' ? content.trim() : '';

    if (!cleanTitle) {
      errors.title = 'Title cannot be empty.';
    } else if (cleanTitle.length < 3) {
      errors.title = 'Title must be at least 3 characters long.';
    } else if (cleanTitle.length > 120) {
      errors.title = 'Title cannot exceed 120 characters.';
    }

    if (!cleanContent) {
      errors.content = 'Body text cannot be empty.';
    } else if (cleanContent.length < 5) {
      errors.content = 'Body text must be at least 5 characters long.';
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  }

  // --- Utility Functions ---

  function generateUniqueId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'post-' + Date.now() + '-' + Math.random().toString(36).substring(2, 8);
  }

  function formatDate(isoString) {
    try {
      const date = new Date(isoString);
      if (isNaN(date.getTime())) return 'Recently';

      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      }).format(date);
    } catch {
      return 'Recently';
    }
  }

  function calculateReadingTime(text) {
    const words = (text || '').trim().split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.ceil(words / 200));
    return `${minutes} min read`;
  }

  function escapeHTML(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // --- Post Operations ---

  function createPost(rawTitle, rawContent) {
    const check = validatePost(rawTitle, rawContent);
    if (!check.isValid) {
      return { success: false, errors: check.errors };
    }

    const posts = getPosts();
    let id = generateUniqueId();

    while (posts.some(p => p.id === id)) {
      id = generateUniqueId();
    }

    const newPost = {
      id,
      title: rawTitle.trim(),
      content: rawContent.trim(),
      createdAt: new Date().toISOString()
    };

    posts.unshift(newPost);

    if (savePosts(posts)) {
      displayPosts();
      return { success: true, post: newPost };
    }

    return { success: false, errors: { storage: 'Could not write to Local Storage.' } };
  }

  function updatePost(id, rawTitle, rawContent) {
    if (!id) return { success: false, errors: { general: 'Missing post ID.' } };

    const check = validatePost(rawTitle, rawContent);
    if (!check.isValid) {
      return { success: false, errors: check.errors };
    }

    const posts = getPosts();
    const index = posts.findIndex(p => p.id === id);

    if (index === -1) {
      return { success: false, errors: { general: 'Entry not found.' } };
    }

    posts[index] = {
      ...posts[index],
      title: rawTitle.trim(),
      content: rawContent.trim(),
      updatedAt: new Date().toISOString()
    };

    if (savePosts(posts)) {
      displayPosts();
      return { success: true, post: posts[index] };
    }

    return { success: false, errors: { storage: 'Could not update entry in Local Storage.' } };
  }

  function deletePost(id) {
    if (!id) return false;

    const currentPosts = getPosts();
    const updatedPosts = currentPosts.filter(post => post.id !== id);

    if (updatedPosts.length === currentPosts.length) {
      console.warn(`Post with ID ${id} not found.`);
      return false;
    }

    if (savePosts(updatedPosts)) {
      displayPosts();
      return true;
    }

    return false;
  }

  function loadSamplePosts() {
    savePosts(INITIAL_STARTER_POSTS);
    if (isLocalStorageAvailable()) {
      window.localStorage.setItem(SEED_KEY, 'true');
    }
    displayPosts();
    showToast('5 starter entries loaded.', 'success');
  }

  // --- Rendering ---

  function updateAuthorModeUI() {
    if (typeof document === 'undefined') return;

    const isUnlocked = isAuthorModeUnlocked();
    const toggleBtn = document.getElementById('author-mode-toggle');
    const label = document.getElementById('author-mode-label');

    if (toggleBtn && label) {
      if (isUnlocked) {
        toggleBtn.className = 'author-toggle-btn active';
        label.textContent = 'Author Mode';
      } else {
        toggleBtn.className = 'author-toggle-btn locked';
        label.textContent = 'Reader View';
      }
    }
  }

  function displayPosts() {
    if (typeof document === 'undefined') return;

    const container = document.getElementById('posts-container');
    const emptyState = document.getElementById('empty-state');
    const countBadge = document.getElementById('post-count-badge');
    const sortSelect = document.getElementById('posts-sort');

    if (!container || !emptyState) return;

    let posts = getPosts();
    const isUnlocked = isAuthorModeUnlocked();

    if (currentSearchQuery) {
      const q = currentSearchQuery.toLowerCase();
      posts = posts.filter(p => p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q));
    }

    const sortMode = sortSelect ? sortSelect.value : 'newest';
    if (sortMode === 'oldest') {
      posts = [...posts].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (sortMode === 'title') {
      posts = [...posts].sort((a, b) => a.title.localeCompare(b.title));
    } else {
      posts = [...posts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    if (countBadge) {
      const count = posts.length;
      countBadge.textContent = `${count} ${count === 1 ? 'entry' : 'entries'}`;
    }

    if (posts.length === 0) {
      emptyState.style.display = 'flex';
      container.innerHTML = '';
      return;
    }

    emptyState.style.display = 'none';

    container.innerHTML = posts.map(post => {
      const dateText = formatDate(post.createdAt);
      const readEstimate = calculateReadingTime(post.content);
      const safeTitle = escapeHTML(post.title);
      const safeContent = escapeHTML(post.content);
      const updatedNotice = post.updatedAt ? `<span class="meta-divider">&bull;</span><span class="updated-tag">Edited</span>` : '';

      const actionButtons = isUnlocked ? `
        <div class="post-card-actions">
          <button
            type="button"
            class="btn btn-icon-secondary edit-post-btn"
            data-id="${escapeHTML(post.id)}"
            title="Edit entry"
          >
            Edit
          </button>
          <button
            type="button"
            class="btn btn-icon-danger delete-post-btn"
            data-id="${escapeHTML(post.id)}"
            data-title="${safeTitle}"
            title="Delete entry"
          >
            Delete
          </button>
        </div>
      ` : `
        <span class="author-badge">Author Verified</span>
      `;

      return `
        <article class="post-card" data-id="${escapeHTML(post.id)}">
          <header class="post-card-header">
            <div class="post-card-meta">
              <h3 class="post-title">${safeTitle}</h3>
              <div class="post-meta-details">
                <span class="post-date">${dateText}</span>
                <span class="meta-divider">&bull;</span>
                <span class="reading-time">${readEstimate}</span>
                ${updatedNotice}
              </div>
            </div>
          </header>

          <div class="post-content">${safeContent}</div>

          <footer class="post-card-footer">
            <span class="author-badge">Personal Note</span>
            ${actionButtons}
          </footer>
        </article>
      `;
    }).join('');
  }

  // --- Toast Notifications ---

  function showToast(message, type = 'info') {
    if (typeof document === 'undefined') return;

    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'status');
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-hiding');
      setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 160);
    }, 3000);
  }

  // --- Modal Helpers ---

  function openDeleteModal(id, title) {
    pendingDeleteId = id;
    const modal = document.getElementById('delete-modal');
    const desc = document.getElementById('delete-modal-desc');

    if (desc) {
      desc.textContent = `Are you sure you want to delete "${title || 'this entry'}"?`;
    }

    if (modal) {
      modal.style.display = 'flex';
      const confirmBtn = document.getElementById('confirm-delete-btn');
      if (confirmBtn) confirmBtn.focus();
    }
  }

  function closeDeleteModal() {
    pendingDeleteId = null;
    const modal = document.getElementById('delete-modal');
    if (modal) modal.style.display = 'none';
  }

  function openPinModal() {
    const modal = document.getElementById('pin-modal');
    const input = document.getElementById('author-pin-input');
    const err = document.getElementById('pin-error');
    if (err) err.textContent = '';
    if (input) input.value = '';
    if (modal) {
      modal.style.display = 'flex';
      if (input) input.focus();
    }
  }

  function closePinModal() {
    const modal = document.getElementById('pin-modal');
    if (modal) modal.style.display = 'none';
  }

  // --- Edit Controller ---

  function startEditingPost(postId) {
    const posts = getPosts();
    const post = posts.find(p => p.id === postId);
    if (!post) return;

    const titleInput = document.getElementById('post-title');
    const contentInput = document.getElementById('post-content');
    const editIdInput = document.getElementById('editing-post-id');
    const formHeading = document.getElementById('create-post-heading');
    const formSubtitle = document.getElementById('create-post-subtitle');
    const publishText = document.getElementById('publish-btn-text');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    const editIndicator = document.getElementById('editing-indicator');
    const promptPills = document.getElementById('prompt-pills-wrapper');
    const form = document.getElementById('post-form');
    const titleCounter = document.getElementById('title-char-count');
    const contentCounter = document.getElementById('content-stats');

    if (editIdInput) editIdInput.value = post.id;
    if (titleInput) {
      titleInput.value = post.title;
      if (titleCounter) titleCounter.textContent = `${post.title.length} / 120`;
    }
    if (contentInput) {
      contentInput.value = post.content;
      const words = post.content.trim().split(/\s+/).length;
      if (contentCounter) contentCounter.textContent = `${words} words · ${post.content.length} chars`;
    }

    if (formHeading) formHeading.textContent = 'Edit Entry';
    if (formSubtitle) formSubtitle.textContent = 'Modify and save your changes.';
    if (publishText) publishText.textContent = 'Save Changes';
    if (cancelEditBtn) cancelEditBtn.style.display = 'inline-flex';
    if (editIndicator) editIndicator.style.display = 'inline-flex';
    if (promptPills) promptPills.style.display = 'none';

    form?.scrollIntoView({ behavior: 'smooth' });
    titleInput?.focus();
  }

  function resetEditMode() {
    const titleInput = document.getElementById('post-title');
    const contentInput = document.getElementById('post-content');
    const editIdInput = document.getElementById('editing-post-id');
    const formHeading = document.getElementById('create-post-heading');
    const formSubtitle = document.getElementById('create-post-subtitle');
    const publishText = document.getElementById('publish-btn-text');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    const editIndicator = document.getElementById('editing-indicator');
    const promptPills = document.getElementById('prompt-pills-wrapper');
    const form = document.getElementById('post-form');
    const titleCounter = document.getElementById('title-char-count');
    const contentCounter = document.getElementById('content-stats');

    if (editIdInput) editIdInput.value = '';
    if (form) form.reset();
    if (formHeading) formHeading.textContent = 'New Entry';
    if (formSubtitle) formSubtitle.textContent = 'Write an essay, thought, or note.';
    if (publishText) publishText.textContent = 'Publish Entry';
    if (cancelEditBtn) cancelEditBtn.style.display = 'none';
    if (editIndicator) editIndicator.style.display = 'none';
    if (promptPills) promptPills.style.display = 'flex';
    if (titleCounter) titleCounter.textContent = '0 / 120';
    if (contentCounter) contentCounter.textContent = '0 words · 0 chars';
  }

  // --- App Initialization ---

  function initializeApp() {
    if (typeof document === 'undefined') return;

    const storageActive = isLocalStorageAvailable();
    const statusDot = document.getElementById('storage-status-dot');
    const statusText = document.getElementById('storage-status-text');
    const warningBanner = document.getElementById('storage-warning-banner');

    if (!storageActive) {
      if (statusDot) statusDot.className = 'status-dot error';
      if (statusText) statusText.textContent = 'Session';
      if (warningBanner) warningBanner.style.display = 'flex';
    }

    if (storageActive) {
      const existing = window.localStorage.getItem(STORAGE_KEY);
      if (!existing || existing === '[]') {
        savePosts(INITIAL_STARTER_POSTS);
        window.localStorage.setItem(SEED_KEY, 'true');
      }
    } else if (!memoryFallbackStorage || memoryFallbackStorage.length === 0) {
      memoryFallbackStorage = [...INITIAL_STARTER_POSTS];
    }

    updateAuthorModeUI();

    const form = document.getElementById('post-form');
    const editIdInput = document.getElementById('editing-post-id');
    const titleInput = document.getElementById('post-title');
    const contentInput = document.getElementById('post-content');
    const titleError = document.getElementById('title-error');
    const contentError = document.getElementById('content-error');
    const titleCounter = document.getElementById('title-char-count');
    const contentCounter = document.getElementById('content-stats');
    const clearBtn = document.getElementById('clear-form-btn');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    const cancelEditBadgeBtn = document.getElementById('cancel-edit-badge-btn');
    const sortSelect = document.getElementById('posts-sort');
    const searchInput = document.getElementById('posts-search');
    const container = document.getElementById('posts-container');
    const loadSamplesBtn = document.getElementById('load-samples-btn');
    const promptPills = document.getElementById('prompt-pills');
    const emptyPrompts = document.querySelector('.empty-prompts-grid');
    const cancelDeleteBtn = document.getElementById('cancel-delete-btn');
    const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
    const deleteModal = document.getElementById('delete-modal');

    const authorToggleBtn = document.getElementById('author-mode-toggle');
    const pinModal = document.getElementById('pin-modal');
    const pinInput = document.getElementById('author-pin-input');
    const pinError = document.getElementById('pin-error');
    const cancelPinBtn = document.getElementById('cancel-pin-btn');
    const confirmPinBtn = document.getElementById('confirm-pin-btn');

    if (titleInput) {
      titleInput.addEventListener('input', () => {
        if (titleCounter) titleCounter.textContent = `${titleInput.value.length} / 120`;
        if (titleError && titleInput.classList.contains('has-error')) {
          titleInput.classList.remove('has-error');
          titleError.textContent = '';
        }
      });
    }

    if (contentInput) {
      contentInput.addEventListener('input', () => {
        const text = contentInput.value;
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        if (contentCounter) contentCounter.textContent = `${words} words · ${text.length} chars`;
        if (contentError && contentInput.classList.contains('has-error')) {
          contentInput.classList.remove('has-error');
          contentError.textContent = '';
        }
      });
    }

    if (authorToggleBtn) {
      authorToggleBtn.addEventListener('click', () => {
        const currentlyUnlocked = isAuthorModeUnlocked();
        if (currentlyUnlocked) {
          setAuthorMode(false);
          updateAuthorModeUI();
          displayPosts();
          showToast('Reader View enabled. Editing locked.');
        } else {
          openPinModal();
        }
      });
    }

    if (cancelPinBtn) cancelPinBtn.addEventListener('click', closePinModal);

    if (confirmPinBtn) {
      confirmPinBtn.addEventListener('click', () => {
        const entered = pinInput ? pinInput.value : '';
        if (verifyAuthorPin(entered)) {
          setAuthorMode(true);
          updateAuthorModeUI();
          displayPosts();
          closePinModal();
          showToast('Author Mode unlocked.', 'success');
        } else {
          if (pinError) pinError.textContent = 'Incorrect passcode.';
          if (pinInput) pinInput.focus();
        }
      });
    }

    if (pinInput) {
      pinInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') confirmPinBtn?.click();
      });
    }

    if (cancelEditBtn) cancelEditBtn.addEventListener('click', resetEditMode);
    if (cancelEditBadgeBtn) cancelEditBadgeBtn.addEventListener('click', resetEditMode);

    if (promptPills) {
      promptPills.addEventListener('click', (e) => {
        const pill = e.target.closest('.prompt-pill');
        if (pill) {
          const title = pill.getAttribute('data-title') || '';
          const content = pill.getAttribute('data-content') || '';
          if (titleInput) {
            titleInput.value = title;
            titleInput.focus();
            if (titleCounter) titleCounter.textContent = `${title.length} / 120`;
          }
          if (contentInput) {
            contentInput.value = content;
            const words = content.trim().split(/\s+/).length;
            if (contentCounter) contentCounter.textContent = `${words} words · ${content.length} chars`;
          }
        }
      });
    }

    if (emptyPrompts) {
      emptyPrompts.addEventListener('click', (e) => {
        const card = e.target.closest('.empty-prompt-card');
        if (card) {
          const id = parseInt(card.getAttribute('data-prompt-id'), 10) - 1;
          if (INITIAL_STARTER_POSTS[id]) {
            const sample = INITIAL_STARTER_POSTS[id];
            if (titleInput) {
              titleInput.value = sample.title;
              if (titleCounter) titleCounter.textContent = `${sample.title.length} / 120`;
            }
            if (contentInput) {
              contentInput.value = sample.content;
              const words = sample.content.trim().split(/\s+/).length;
              if (contentCounter) contentCounter.textContent = `${words} words · ${sample.content.length} chars`;
            }
            form?.scrollIntoView({ behavior: 'smooth' });
            titleInput?.focus();
          }
        }
      });
    }

    if (loadSamplesBtn) loadSamplesBtn.addEventListener('click', loadSamplePosts);

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        currentSearchQuery = searchInput.value.trim();
        displayPosts();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (editIdInput && editIdInput.value) {
          resetEditMode();
        } else {
          if (form) form.reset();
          if (titleError) titleError.textContent = '';
          if (contentError) contentError.textContent = '';
          if (titleInput) {
            titleInput.classList.remove('has-error');
            if (titleCounter) titleCounter.textContent = '0 / 120';
          }
          if (contentInput) {
            contentInput.classList.remove('has-error');
            if (contentCounter) contentCounter.textContent = '0 words · 0 chars';
          }
        }
      });
    }

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();

        const editingId = editIdInput ? editIdInput.value : '';
        const title = titleInput ? titleInput.value : '';
        const content = contentInput ? contentInput.value : '';

        if (titleError) titleError.textContent = '';
        if (contentError) contentError.textContent = '';
        if (titleInput) titleInput.classList.remove('has-error');
        if (contentInput) contentInput.classList.remove('has-error');

        if (editingId) {
          const result = updatePost(editingId, title, content);
          if (!result.success) {
            if (result.errors?.title) {
              if (titleError) titleError.textContent = result.errors.title;
              if (titleInput) titleInput.classList.add('has-error');
            }
            if (result.errors?.content) {
              if (contentError) contentError.textContent = result.errors.content;
              if (contentInput) contentInput.classList.add('has-error');
            }
            return;
          }
          resetEditMode();
          showToast('Entry updated.', 'success');
        } else {
          const result = createPost(title, content);
          if (!result.success) {
            if (result.errors?.title) {
              if (titleError) titleError.textContent = result.errors.title;
              if (titleInput) {
                titleInput.classList.add('has-error');
                titleInput.focus();
              }
            }
            if (result.errors?.content) {
              if (contentError) contentError.textContent = result.errors.content;
              if (contentInput) {
                contentInput.classList.add('has-error');
                if (!result.errors.title && titleInput) contentInput.focus();
              }
            }
            return;
          }
          form.reset();
          if (titleCounter) titleCounter.textContent = '0 / 120';
          if (contentCounter) contentCounter.textContent = '0 words · 0 chars';
          showToast('Entry published.', 'success');
        }
      });
    }

    if (sortSelect) sortSelect.addEventListener('change', displayPosts);

    if (container) {
      container.addEventListener('click', (e) => {
        const editBtn = e.target.closest('.edit-post-btn');
        if (editBtn) {
          if (!isAuthorModeUnlocked()) {
            openPinModal();
            return;
          }
          const id = editBtn.getAttribute('data-id');
          startEditingPost(id);
          return;
        }

        const deleteBtn = e.target.closest('.delete-post-btn');
        if (deleteBtn) {
          if (!isAuthorModeUnlocked()) {
            openPinModal();
            return;
          }
          const id = deleteBtn.getAttribute('data-id');
          const title = deleteBtn.getAttribute('data-title');
          openDeleteModal(id, title);
        }
      });
    }

    if (cancelDeleteBtn) cancelDeleteBtn.addEventListener('click', closeDeleteModal);

    if (confirmDeleteBtn) {
      confirmDeleteBtn.addEventListener('click', () => {
        if (pendingDeleteId) {
          const ok = deletePost(pendingDeleteId);
          closeDeleteModal();
          if (ok) {
            showToast('Entry deleted.');
          } else {
            showToast('Could not delete entry.', 'danger');
          }
        }
      });
    }

    if (deleteModal) {
      deleteModal.addEventListener('click', (e) => {
        if (e.target === deleteModal) closeDeleteModal();
      });
    }

    if (pinModal) {
      pinModal.addEventListener('click', (e) => {
        if (e.target === pinModal) closePinModal();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (deleteModal && deleteModal.style.display !== 'none') closeDeleteModal();
        if (pinModal && pinModal.style.display !== 'none') closePinModal();
      }
    });

    displayPosts();
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initializeApp);
    } else {
      initializeApp();
    }
  }

  // --- Public API Export ---
  const BlogSpace = {
    STORAGE_KEY,
    INITIAL_STARTER_POSTS,
    getPosts,
    savePosts,
    createPost,
    updatePost,
    deletePost,
    displayPosts,
    loadSamplePosts,
    validatePost,
    isAuthorModeUnlocked,
    setAuthorMode,
    verifyAuthorPin,
    isLocalStorageAvailable,
    formatDate,
    calculateReadingTime,
    showToast,
    escapeHTML,
    setMemoryFallback: (data) => { memoryFallbackStorage = data; },
    getMemoryFallback: () => memoryFallbackStorage
  };

  if (typeof window !== 'undefined') {
    window.BlogSpace = BlogSpace;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BlogSpace;
  }

})(typeof window !== 'undefined' ? window : globalThis);
