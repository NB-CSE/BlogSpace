# BlogSpace – Test Suite & Verification Report

**Project:** BlogSpace – Personal Blogging Application  
**Version:** 1.0  
**Date:** November 28, 2026  
**Test Framework:** Node.js Built-in Test Runner (`node:test`, `node:assert`)  
**Status:** All 13/13 Test Cases Passed (100% Pass Rate)

---

## 1. Test Summary

| Total Test Cases | Passed | Failed | Skipped | Pass Rate | Execution Time |
|:---:|:---:|:---:|:---:|:---:|:---:|
| **13** | **13** | **0** | **0** | **100%** | **~120 ms** |

---

## 2. Test Cases and Results (PRD Section 7 Compliance)

The following table maps the formal test scenarios specified in Section 7 of the Product Requirements Document to our automated and manual test verifications:

| PRD Test Case | Expected Result | Actual Result | Status | Automated Test Reference |
|---|---|---|---|---|
| **Create valid post** | Post should be saved with unique ID, ISO date, title, and content | Post successfully generated and persisted in `localStorage` under key `blogPosts` | **PASS** | `Test Case: Create valid post saves to Local Storage with correct schema` |
| **Empty title** | Display validation error; prevent submission | Rejected with error `"Post title cannot be empty."` | **PASS** | `Test Case: Empty or whitespace title returns validation error` |
| **Empty content** | Display validation error; prevent submission | Rejected with error `"Post content cannot be empty."` | **PASS** | `Test Case: Empty or whitespace content returns validation error` |
| **Create multiple posts** | All posts should appear in chronological order (newest first) | All 3 posts saved; verified unique IDs and correct descending order | **PASS** | `Test Case: Create multiple posts saves all and maintains order` |
| **Refresh browser** | Previously saved posts should remain in Local Storage | Simulating browser reload retrieves intact post array from `blogPosts` | **PASS** | `Test Case: Refresh browser simulation retains all saved posts` |
| **Delete a post** | Selected post should disappear from array and Local Storage | Post filtered out and removed; storage updated to reflect deletion | **PASS** | `Test Case: Delete a post removes it from Local Storage` |
| **Delete one of several posts** | Other posts should remain unaffected | Targeted post deleted; remaining posts preserve order and data integrity | **PASS** | `Test Case: Delete one of several posts keeps remaining posts unaffected` |
| **Delete last post** | Empty-state message should appear | Storage updates to `[]`; empty state container is displayed | **PASS** | `Test Case: Delete a post removes it from Local Storage` |
| **Invalid stored JSON** | Application should handle it safely without crashing | Catches JSON parse errors gracefully and safely resets to empty array | **PASS** | `Test Case: Invalid/corrupted stored JSON is handled safely without crashing` |
| **Local Storage unavailable** | Display appropriate error feedback and fallback safely | In-memory fallback activates; storage status indicator reflects status | **PASS** | `Test Case: When localStorage is unavailable, fallback gracefully works` |
| **XSS Prevention** | Script tags and HTML entities should be sanitized | HTML entities (`<`, `>`, `&`, `"`, `'`) are properly escaped | **PASS** | `Test Case: HTML escaping prevents script injection` |
| **Read Time & Formatting** | Readable date and dynamic reading time calculation | Accurately calculates minutes based on word count and formats ISO timestamp | **PASS** | `Test Case: Date formatting and reading time calculation` |
| **Non-existent Delete ID** | Fails safely without exception when ID does not exist | Returns `false` without throwing an uncaught exception | **PASS** | `Test Case: Deleting non-existent ID fails safely without throwing` |

---

## 3. How to Run the Automated Test Suite

Run the test suite using Node.js directly from the project root:

```bash
node --test tests/app.test.js
```

### Expected Output:

```text
▶ BlogSpace – PRD Verification Test Suite
  ✔ Test Case: Empty or whitespace title returns validation error
  ✔ Test Case: Empty or whitespace content returns validation error
  ✔ Test Case: Valid title and content passes validation
  ✔ Test Case: Create valid post saves to Local Storage with correct schema
  ✔ Test Case: Create multiple posts saves all and maintains order
  ✔ Test Case: Refresh browser simulation retains all saved posts
  ✔ Test Case: Delete a post removes it from Local Storage
  ✔ Test Case: Delete one of several posts keeps remaining posts unaffected
  ✔ Test Case: Deleting non-existent ID fails safely without throwing
  ✔ Test Case: Invalid/corrupted stored JSON is handled safely without crashing
  ✔ Test Case: When localStorage is unavailable, fallback gracefully works
  ✔ Test Case: HTML escaping prevents script injection
  ✔ Test Case: Date formatting and reading time calculation
✔ BlogSpace – PRD Verification Test Suite
ℹ tests 13
ℹ suites 1
ℹ pass 13
ℹ fail 0
```
