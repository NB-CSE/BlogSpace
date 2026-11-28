/**
 * BlogSpace – Professional Personal Blogging Application
 * 
 * Clean, modern client-side blogging platform with persistent Local Storage,
 * edit capability, and author-protected access ("bus me hi change kr saku").
 */

(function (global) {
  'use strict';

  // --- Constants & Storage Keys ---
  const STORAGE_KEY = 'blogPosts';
  const SEED_KEY = 'blogspace_has_seeded_v3';
  const AUTHOR_PIN_KEY = 'blogspace_author_pin';
  const AUTHOR_MODE_KEY = 'blogspace_author_unlocked';
  const DEFAULT_PIN = '1234';

  let pendingDeleteId = null;
  let memoryFallbackStorage = null;
  let currentSearchQuery = '';

  // 5 Professional example posts
  const INITIAL_STARTER_POSTS = [
    {
      id: 'post-sample-01',
      title: 'Daily Learning: Why I Started Writing Daily Notes',
      content: 'I used to keep dozens of browser tabs open just to save interesting articles or quick thoughts. Half the time, I would completely forget why I saved them.\n\nA few days ago, I switched to writing short daily summaries here instead. It forces me to distill ideas into my own words and actually remember what I learned. A simple digital notebook makes a surprising difference.',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString()
    },
    {
      id: 'post-sample-02',
      title: 'The Lost Art of Uninterrupted Focus',
      content: 'In a world dominated by constant push notifications and endless browser tabs, sitting down for one uninterrupted hour of deep work feels almost like a superpower.\n\nI tried putting my phone in another room and closing Slack for just 45 minutes this morning. The clarity was incredible. We rarely have a lack of time; we usually have a surplus of distractions.',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString()
    },
    {
      id: 'post-sample-03',
      title: 'Building Without Overthinking: A Minimalist Approach',
      content: 'The hardest part of building any software project is almost always getting started. We spend hours agonizing over tools, bundlers, frameworks, and deployment pipelines before writing a single useful line of code.\n\nBuilding this with pure browser APIs was a breath of fresh air. Fast, zero build steps, and instant feedback. Ship first, refine later.',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString()
    },
    {
      id: 'post-sample-04',
      title: '3 Lessons From "Atomic Habits" That Changed My Workflow',
      content: 'I re-read James Clear\'s Atomic Habits this week. Three practical insights that stuck with me:\n\n1. You do not rise to the level of your goals; you fall to the level of your systems.\n2. Make good habits obvious and frictionless (e.g., keep your notebook open on your desk).\n3. Never miss twice. One missed day is an accident; two is the start of a new habit.',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 54).toISOString()
    },
    {
      id: 'post-sample-05',
      title: 'My 30-Minute Morning Reset Routine',
      content: 'There is something genuinely grounding about early mornings before the neighborhood wakes up. Brew a fresh cup of filter coffee, step outside for a brisk 30-minute walk with no podcasts or screens, and let your thoughts breathe.\n\nIt sets a calm, deliberate tone that carries through the entire workday.',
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
    if (!isLocalStorageAvailable()) return true; // default in non-browser env
    const val = window.localStorage.getItem(AUTHOR_MODE_KEY);
    return val !== 'false'; // default unlocked for owner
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
      showToast('Storage error: Unable to save post locally.', 'danger');
      return false;
    }
  }

  // --- Validation ---

  function validatePost(title, content) {
    const errors = {};
    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    const cleanContent = typeof content === 'string' ? content.trim() : '';

    if (!cleanTitle) {
      errors.title = 'Post title cannot be empty.';
    } else if (cleanTitle.length < 3) {
      errors.title = 'Post title must be at least 3 characters long.';
    } else if (cleanTitle.length > 120) {
      errors.title = 'Post title cannot exceed 120 characters.';
    }

    if (!cleanContent) {
      errors.content = 'Post content cannot be empty.';
    } else if (cleanContent.length < 5) {
      errors.content = 'Post content must be at least 5 characters long.';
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
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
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

  // --- Post Operations (CRUD) ---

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

  /**
   * Updates an existing post by ID ("change kr saku").
   */
  function updatePost(id, rawTitle, rawContent) {
    if (!id) return { success: false, errors: { general: 'Missing post ID.' } };

    const check = validatePost(rawTitle, rawContent);
    if (!check.isValid) {
      return { success: false, errors: check.errors };
    }

    const posts = getPosts();
    const index = posts.findIndex(p => p.id === id);

    if (index === -1) {
      return { success: false, errors: { general: 'Post not found.' } };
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

    return { success: false, errors: { storage: 'Could not update post in Local Storage.' } };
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
    showToast('5 example stories loaded.', 'success');
  }

  // --- Rendering & UI Updates ---

  function updateAuthorModeUI() {
    if (typeof document === 'undefined') return;

    const isUnlocked = isAuthorModeUnlocked();
    const toggleBtn = document.getElementById('author-mode-toggle');
    const label = document.getElementById('author-mode-label');
    const icon = document.getElementById('author-lock-icon');

    if (toggleBtn && label && icon) {
      if (isUnlocked) {
        toggleBtn.className = 'author-toggle-btn active';
        label.textContent = 'Author Mode (Active)';
        icon.innerHTML = '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>';
      } else {
        toggleBtn.className = 'author-toggle-btn locked';
        label.textContent = 'Reader View (Locked)';
        icon.innerHTML = '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>';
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

    // Filter by search
    if (currentSearchQuery) {
      const q = currentSearchQuery.toLowerCase();
      posts = posts.filter(p => p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q));
    }

    // Sort
    const sortMode = sortSelect ? sortSelect.value : 'newest';
    if (sortMode === 'oldest') {
      posts = [...posts].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (sortMode === 'title') {
      posts = [...posts].sort((a, b) => a.title.localeCompare(b.title));
    } else {
      posts = [...posts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    // Update count badge
    if (countBadge) {
      const count = posts.length;
      countBadge.textContent = `${count} ${count === 1 ? 'story' : 'stories'}`;
    }

    // Empty state
    if (posts.length === 0) {
      emptyState.style.display = 'flex';
      container.innerHTML = '';
      return;
    }

    emptyState.style.display = 'none';

    // Render cards
    container.innerHTML = posts.map(post => {
      const dateText = formatDate(post.createdAt);
      const readEstimate = calculateReadingTime(post.content);
      const safeTitle = escapeHTML(post.title);
      const safeContent = escapeHTML(post.content);
      const updatedNotice = post.updatedAt ? `<span class="meta-divider">&bull;</span><span class="updated-tag">Edited</span>` : '';

      // Only show Edit and Delete buttons if Author Mode is unlocked ("bus me hi change kr saku")
      const actionButtons = isUnlocked ? `
        <div class="post-card-actions">
          <button
            type="button"
            class="btn btn-icon-secondary edit-post-btn"
            data-id="${escapeHTML(post.id)}"
            title="Edit story"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            Edit
          </button>
          <button
            type="button"
            class="btn btn-icon-danger delete-post-btn"
            data-id="${escapeHTML(post.id)}"
            data-title="${safeTitle}"
            title="Delete story"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 6h18"/>
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
            </svg>
            Delete
          </button>
        </div>
      ` : `
        <span class="author-badge">Protected by Author</span>
      `;

      return `
        <article class="post-card" data-id="${escapeHTML(post.id)}">
          <header class="post-card-header">
            <div class="post-card-meta">
              <h3 class="post-title">${safeTitle}</h3>
              <div class="post-meta-details">
                <span class="post-date">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10"/>
                    <polyline points="12 6 12 12 16 14"/>
                  </svg>
                  ${dateText}
                </span>
                <span class="meta-divider" aria-hidden="true">&bull;</span>
                <span class="reading-time">${readEstimate}</span>
                ${updatedNotice}
              </div>
            </div>
          </header>

          <div class="post-content">${safeContent}</div>

          <footer class="post-card-footer">
            <span class="author-badge">✍️ Personal Note</span>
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

    let icon = '';
    if (type === 'success') {
      icon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`;
    } else if (type === 'danger') {
      icon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;
    } else {
      icon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
    }

    toast.innerHTML = `${icon}<span>${escapeHTML(message)}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-hiding');
      setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 200);
    }, 3200);
  }

  // --- Modal Helpers ---

  function openDeleteModal(id, title) {
    pendingDeleteId = id;
    const modal = document.getElementById('delete-modal');
    const desc = document.getElementById('delete-modal-desc');

    if (desc) {
      desc.textContent = `Are you sure you want to delete "${title || 'this story'}"?`;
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

  // --- Edit Mode Controller ---

  function startEditingPost(postId) {
    const posts = getPosts();
    const post = posts.find(p => p.id === postId);
    if (!post) return;

    const titleInput = document.getElementById('post-title');
    const contentInput = document.getElementById('post-content');
    const editIdInput = document.getElementById('editing-post-id');
    const formHeading = document.getElementById('create-post-heading');
    const formSubtitle = document.getElementById('create-post-subtitle');
    const badgeIcon = document.getElementById('form-badge-icon');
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

    if (formHeading) formHeading.textContent = 'Edit Story';
    if (formSubtitle) formSubtitle.textContent = 'Modify your story and save changes.';
    if (badgeIcon) badgeIcon.textContent = '✏️';
    if (publishText) publishText.textContent = 'Update Story';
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
    const badgeIcon = document.getElementById('form-badge-icon');
    const publishText = document.getElementById('publish-btn-text');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    const editIndicator = document.getElementById('editing-indicator');
    const promptPills = document.getElementById('prompt-pills-wrapper');
    const form = document.getElementById('post-form');
    const titleCounter = document.getElementById('title-char-count');
    const contentCounter = document.getElementById('content-stats');

    if (editIdInput) editIdInput.value = '';
    if (form) form.reset();
    if (formHeading) formHeading.textContent = 'Write Something New';
    if (formSubtitle) formSubtitle.textContent = 'Draft your thought or pick an inspiration prompt below.';
    if (badgeIcon) badgeIcon.textContent = '✍️';
    if (publishText) publishText.textContent = 'Publish Story';
    if (cancelEditBtn) cancelEditBtn.style.display = 'none';
    if (editIndicator) editIndicator.style.display = 'none';
    if (promptPills) promptPills.style.display = 'flex';
    if (titleCounter) titleCounter.textContent = '0 / 120';
    if (contentCounter) contentCounter.textContent = '0 words · 0 chars';
  }

  // --- App Initialization & Event Wiring ---

  function initializeApp() {
    if (typeof document === 'undefined') return;

    const storageActive = isLocalStorageAvailable();
    const statusDot = document.getElementById('storage-status-dot');
    const statusText = document.getElementById('storage-status-text');
    const warningBanner = document.getElementById('storage-warning-banner');

    if (!storageActive) {
      if (statusDot) statusDot.className = 'status-dot error';
      if (statusText) statusText.textContent = 'Session Only';
      if (warningBanner) warningBanner.style.display = 'flex';
    }

    // Seed 5 starter posts if storage is empty
    if (storageActive) {
      const existing = window.localStorage.getItem(STORAGE_KEY);
      if (!existing || existing === '[]') {
        savePosts(INITIAL_STARTER_POSTS);
        window.localStorage.setItem(SEED_KEY, 'true');
      }
    } else if (!memoryFallbackStorage || memoryFallbackStorage.length === 0) {
      memoryFallbackStorage = [...INITIAL_STARTER_POSTS];
    }

    // Update Author toggle state
    updateAuthorModeUI();

    // DOM Elements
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

    // Author mode toggle & PIN modal elements
    const authorToggleBtn = document.getElementById('author-mode-toggle');
    const pinModal = document.getElementById('pin-modal');
    const pinInput = document.getElementById('author-pin-input');
    const pinError = document.getElementById('pin-error');
    const cancelPinBtn = document.getElementById('cancel-pin-btn');
    const confirmPinBtn = document.getElementById('confirm-pin-btn');

    // Live typing counters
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

    // Author mode toggle click
    if (authorToggleBtn) {
      authorToggleBtn.addEventListener('click', () => {
        const currentlyUnlocked = isAuthorModeUnlocked();
        if (currentlyUnlocked) {
          // Lock to Reader Mode
          setAuthorMode(false);
          updateAuthorModeUI();
          displayPosts();
          showToast('Reader View activated. Editing locked.', 'info');
        } else {
          // Open PIN dialog to unlock Author Mode
          openPinModal();
        }
      });
    }

    // PIN Modal buttons
    if (cancelPinBtn) {
      cancelPinBtn.addEventListener('click', closePinModal);
    }

    if (confirmPinBtn) {
      confirmPinBtn.addEventListener('click', () => {
        const entered = pinInput ? pinInput.value : '';
        if (verifyAuthorPin(entered)) {
          setAuthorMode(true);
          updateAuthorModeUI();
          displayPosts();
          closePinModal();
          showToast('Author Mode unlocked. You have full edit access.', 'success');
        } else {
          if (pinError) pinError.textContent = 'Incorrect passcode. Try again.';
          if (pinInput) pinInput.focus();
        }
      });
    }

    if (pinInput) {
      pinInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          confirmPinBtn?.click();
        }
      });
    }

    // Cancel edit clicks
    if (cancelEditBtn) cancelEditBtn.addEventListener('click', resetEditMode);
    if (cancelEditBadgeBtn) cancelEditBadgeBtn.addEventListener('click', resetEditMode);

    // Prompt pills click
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

    // Empty state prompt cards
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

    // Load 5 samples button
    if (loadSamplesBtn) {
      loadSamplesBtn.addEventListener('click', loadSamplePosts);
    }

    // Search input
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        currentSearchQuery = searchInput.value.trim();
        displayPosts();
      });
    }

    // Clear button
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

    // Form submit (Handles both Create AND Update)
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

        // Check if editing or creating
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
          showToast('Story updated successfully.', 'success');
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
          showToast('Story published successfully.', 'success');
        }
      });
    }

    // Sorting
    if (sortSelect) {
      sortSelect.addEventListener('change', displayPosts);
    }

    // Card Edit & Delete Delegation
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

    // Delete modal buttons
    if (cancelDeleteBtn) cancelDeleteBtn.addEventListener('click', closeDeleteModal);

    if (confirmDeleteBtn) {
      confirmDeleteBtn.addEventListener('click', () => {
        if (pendingDeleteId) {
          const ok = deletePost(pendingDeleteId);
          closeDeleteModal();
          if (ok) {
            showToast('Story deleted.', 'info');
          } else {
            showToast('Could not delete story.', 'danger');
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
