/**
 * Automated Test Suite for BlogSpace (PRD Section 7)
 * Tests run with Node.js built-in test runner: node --test tests/app.test.js
 */

const { test, describe, beforeEach } = require('node:test');
const assert = require('node:assert');

// Mock localStorage implementation
class MockLocalStorage {
  constructor() {
    this.store = {};
  }
  getItem(key) {
    return Object.prototype.hasOwnProperty.call(this.store, key) ? this.store[key] : null;
  }
  setItem(key, value) {
    this.store[key] = String(value);
  }
  removeItem(key) {
    delete this.store[key];
  }
  clear() {
    this.store = {};
  }
}

// Setup browser globals before requiring app.js
const mockStorage = new MockLocalStorage();
global.window = {
  localStorage: mockStorage
};

// Load app module
const BlogSpace = require('../js/app.js');

describe('BlogSpace – PRD Verification Test Suite', () => {

  beforeEach(() => {
    mockStorage.clear();
    BlogSpace.setMemoryFallback(null);
  });

  // -------------------------------------------------------------------------
  // Test Case 1: Input Validation - Empty or Invalid Inputs (FR-06)
  // -------------------------------------------------------------------------
  test('Test Case: Empty or whitespace title returns validation error', () => {
    const resEmpty = BlogSpace.validatePost('', 'Valid blog content here');
    assert.strictEqual(resEmpty.isValid, false);
    assert.match(resEmpty.errors.title, /empty/i);

    const resWhitespace = BlogSpace.validatePost('    ', 'Valid blog content here');
    assert.strictEqual(resWhitespace.isValid, false);
    assert.match(resWhitespace.errors.title, /empty/i);

    const resTooShort = BlogSpace.validatePost('AB', 'Valid blog content here');
    assert.strictEqual(resTooShort.isValid, false);
    assert.match(resTooShort.errors.title, /at least 3 characters/i);
  });

  test('Test Case: Empty or whitespace content returns validation error', () => {
    const resEmpty = BlogSpace.validatePost('Valid Title', '');
    assert.strictEqual(resEmpty.isValid, false);
    assert.match(resEmpty.errors.content, /empty/i);

    const resWhitespace = BlogSpace.validatePost('Valid Title', '   \n  \t ');
    assert.strictEqual(resWhitespace.isValid, false);
    assert.match(resWhitespace.errors.content, /empty/i);

    const resTooShort = BlogSpace.validatePost('Valid Title', 'Hey');
    assert.strictEqual(resTooShort.isValid, false);
    assert.match(resTooShort.errors.content, /at least 5 characters/i);
  });

  test('Test Case: Valid title and content passes validation', () => {
    const result = BlogSpace.validatePost('Introduction to JavaScript', 'JavaScript is a programming language...');
    assert.strictEqual(result.isValid, true);
    assert.deepStrictEqual(result.errors, {});
  });

  // -------------------------------------------------------------------------
  // Test Case 2: Create Valid Post (FR-01, FR-02)
  // -------------------------------------------------------------------------
  test('Test Case: Create valid post saves to Local Storage with correct schema', () => {
    const title = 'Modern Web Development in 2026';
    const content = 'Building fast, accessible, and reactive web applications without bloat.';

    const result = BlogSpace.createPost(title, content);

    assert.strictEqual(result.success, true);
    assert.ok(result.post);
    assert.ok(result.post.id, 'Post must have a unique ID');
    assert.strictEqual(result.post.title, title);
    assert.strictEqual(result.post.content, content);
    assert.ok(result.post.createdAt, 'Post must have a createdAt timestamp');

    // Verify persistence in LocalStorage
    const storedRaw = mockStorage.getItem(BlogSpace.STORAGE_KEY);
    assert.ok(storedRaw, 'Storage key "blogPosts" must exist in localStorage');

    const storedPosts = JSON.parse(storedRaw);
    assert.strictEqual(Array.isArray(storedPosts), true);
    assert.strictEqual(storedPosts.length, 1);
    assert.strictEqual(storedPosts[0].id, result.post.id);
    assert.strictEqual(storedPosts[0].title, title);
  });

  // -------------------------------------------------------------------------
  // Test Case 3: Create Multiple Posts (FR-01, FR-03)
  // -------------------------------------------------------------------------
  test('Test Case: Create multiple posts saves all and maintains order', () => {
    const post1 = BlogSpace.createPost('First Post', 'Content of the very first post.');
    const post2 = BlogSpace.createPost('Second Post', 'Content of the second post.');
    const post3 = BlogSpace.createPost('Third Post', 'Content of the third post.');

    assert.strictEqual(post1.success, true);
    assert.strictEqual(post2.success, true);
    assert.strictEqual(post3.success, true);

    const posts = BlogSpace.getPosts();
    assert.strictEqual(posts.length, 3);
    // Newest post is at index 0 (unshifted)
    assert.strictEqual(posts[0].title, 'Third Post');
    assert.strictEqual(posts[1].title, 'Second Post');
    assert.strictEqual(posts[2].title, 'First Post');

    // Verify all IDs are unique
    const idSet = new Set(posts.map(p => p.id));
    assert.strictEqual(idSet.size, 3);
  });

  // -------------------------------------------------------------------------
  // Test Case 4: Browser Refresh Persistence (FR-02)
  // -------------------------------------------------------------------------
  test('Test Case: Refresh browser simulation retains all saved posts', () => {
    BlogSpace.createPost('Persistent Article', 'This post must survive a page refresh.');
    const storedBefore = mockStorage.getItem(BlogSpace.STORAGE_KEY);
    assert.ok(storedBefore);

    // Simulate page reload by reading fresh via getPosts
    const retrievedPosts = BlogSpace.getPosts();
    assert.strictEqual(retrievedPosts.length, 1);
    assert.strictEqual(retrievedPosts[0].title, 'Persistent Article');
  });

  // -------------------------------------------------------------------------
  // Test Case 5: Delete a Post (FR-04)
  // -------------------------------------------------------------------------
  test('Test Case: Delete a post removes it from Local Storage', () => {
    const res = BlogSpace.createPost('Post to be Deleted', 'This will be deleted shortly.');
    assert.strictEqual(BlogSpace.getPosts().length, 1);

    const deleted = BlogSpace.deletePost(res.post.id);
    assert.strictEqual(deleted, true);

    const remainingPosts = BlogSpace.getPosts();
    assert.strictEqual(remainingPosts.length, 0);

    const storedRaw = mockStorage.getItem(BlogSpace.STORAGE_KEY);
    assert.strictEqual(storedRaw, '[]');
  });

  // -------------------------------------------------------------------------
  // Test Case 6: Delete One of Several Posts (FR-04)
  // -------------------------------------------------------------------------
  test('Test Case: Delete one of several posts keeps remaining posts unaffected', () => {
    const p1 = BlogSpace.createPost('Post One', 'Content 1');
    const p2 = BlogSpace.createPost('Post Two', 'Content 2');
    const p3 = BlogSpace.createPost('Post Three', 'Content 3');

    assert.strictEqual(BlogSpace.getPosts().length, 3);

    // Delete Post Two
    const deleted = BlogSpace.deletePost(p2.post.id);
    assert.strictEqual(deleted, true);

    const remaining = BlogSpace.getPosts();
    assert.strictEqual(remaining.length, 2);

    const remainingTitles = remaining.map(p => p.title);
    assert.ok(remainingTitles.includes('Post Three'));
    assert.ok(remainingTitles.includes('Post One'));
    assert.ok(!remainingTitles.includes('Post Two'));
  });

  // -------------------------------------------------------------------------
  // Test Case 7: Delete Non-Existent Post ID
  // -------------------------------------------------------------------------
  test('Test Case: Deleting non-existent ID fails safely without throwing', () => {
    BlogSpace.createPost('Post One', 'Content 1');
    const deleted = BlogSpace.deletePost('invalid-non-existent-id-999');
    assert.strictEqual(deleted, false);
    assert.strictEqual(BlogSpace.getPosts().length, 1);
  });

  // -------------------------------------------------------------------------
  // Test Case 8: Invalid Stored JSON Handling (FR-06)
  // -------------------------------------------------------------------------
  test('Test Case: Invalid/corrupted stored JSON is handled safely without crashing', () => {
    // Inject corrupted JSON string into localStorage
    mockStorage.setItem(BlogSpace.STORAGE_KEY, '{ invalid_corrupted_json: 123,, ');

    const posts = BlogSpace.getPosts();
    assert.strictEqual(Array.isArray(posts), true);
    assert.strictEqual(posts.length, 0, 'Should fall back to empty array on corrupted JSON');

    // Inject non-array JSON (e.g. integer or object)
    mockStorage.setItem(BlogSpace.STORAGE_KEY, JSON.stringify({ not: 'an array' }));
    const postsNonArray = BlogSpace.getPosts();
    assert.strictEqual(Array.isArray(postsNonArray), true);
    assert.strictEqual(postsNonArray.length, 0);
  });

  // -------------------------------------------------------------------------
  // Test Case 9: Local Storage Unavailable Fallback (FR-06)
  // -------------------------------------------------------------------------
  test('Test Case: When localStorage is unavailable, fallback gracefully works', () => {
    // Simulate disabled localStorage by removing it from window
    const originalStorage = global.window.localStorage;
    delete global.window.localStorage;

    assert.strictEqual(BlogSpace.isLocalStorageAvailable(), false);

    const result = BlogSpace.createPost('Fallback Post', 'Operates in memory when localStorage blocked');
    assert.strictEqual(result.success, true);

    const posts = BlogSpace.getPosts();
    assert.strictEqual(posts.length, 1);
    assert.strictEqual(posts[0].title, 'Fallback Post');

    // Restore localStorage
    global.window.localStorage = originalStorage;
  });

  // -------------------------------------------------------------------------
  // Test Case 10: XSS Sanitization & Utility Functions
  // -------------------------------------------------------------------------
  test('Test Case: HTML escaping prevents script injection', () => {
    const dirty = '<script>alert("xss")</script>&"\'';
    const clean = BlogSpace.escapeHTML(dirty);
    assert.strictEqual(clean.includes('<script>'), false);
    assert.strictEqual(clean.includes('&lt;script&gt;'), true);
  });

  test('Test Case: Date formatting and reading time calculation', () => {
    const isoDate = '2026-11-28T10:00:00.000Z';
    const formatted = BlogSpace.formatDate(isoDate);
    assert.ok(formatted.includes('2026'));

    const shortText = 'Hello world this is a test.';
    assert.strictEqual(BlogSpace.calculateReadingTime(shortText), '1 min read');

    const longText = 'word '.repeat(450);
    assert.strictEqual(BlogSpace.calculateReadingTime(longText), '3 min read');
  });

  // -------------------------------------------------------------------------
  // Test Case 11: Edit / Update Post Functionality ("change kr saku")
  // -------------------------------------------------------------------------
  test('Test Case: Update existing post modifies title, content and sets updatedAt', () => {
    const created = BlogSpace.createPost('Original Title', 'Original content before updating.');
    assert.strictEqual(created.success, true);
    const postId = created.post.id;

    const updated = BlogSpace.updatePost(postId, 'Revised Professional Title', 'Updated post body with new insights.');
    assert.strictEqual(updated.success, true);
    assert.strictEqual(updated.post.title, 'Revised Professional Title');
    assert.strictEqual(updated.post.content, 'Updated post body with new insights.');
    assert.ok(updated.post.updatedAt, 'Must set updatedAt timestamp');

    // Verify localStorage reflects the update
    const posts = BlogSpace.getPosts();
    assert.strictEqual(posts.length, 1);
    assert.strictEqual(posts[0].title, 'Revised Professional Title');
  });

  test('Test Case: Author PIN verification protects modification access', () => {
    // Default PIN is 1234
    assert.strictEqual(BlogSpace.verifyAuthorPin('1234'), true);
    assert.strictEqual(BlogSpace.verifyAuthorPin('wrong'), false);
    assert.strictEqual(BlogSpace.verifyAuthorPin('0000'), false);
  });
});
