# BlogSpace – Personal Blogging Application

> **Version:** 1.0 &middot; **Status:** Approved for Development & Production &middot; **License:** MIT  
> A lightweight, client-side personal blogging web application built with modern vanilla HTML5, CSS3, and JavaScript, featuring persistent browser Local Storage.

---

## 📖 Overview

**BlogSpace** is an intuitive, responsive blogging platform that enables users to write, publish, read, and delete personal blog posts directly within their web browser.

Unlike traditional blogging platforms that require complex backend servers, databases, and authentication systems, BlogSpace leverages the browser's native **Local Storage API** to persist all blog posts locally on the user's device. This design provides instantaneous performance, privacy, zero operational costs, and complete persistence across browser refreshes.

---

## ✨ Features & PRD Compliance

| Feature ID | PRD Requirement | Implementation Highlights |
|---|---|---|
| **FR-01** | **Create Blog Post** | Title field (max 120 chars), auto-expanding textarea, live character & word counters, automatic ISO 8601 timestamps, and collision-resistant unique IDs (`crypto.randomUUID()` with timestamp fallback). |
| **FR-02** | **Local Storage Integration** | Robust `localStorage` read/write under key `'blogPosts'`, complete JSON serialization/deserialization, try/catch error wrapping, and in-memory fallback for private/restricted browsing modes. |
| **FR-03** | **Display Blog Posts** | Responsive card-based layout, formatted creation dates (e.g. `Nov 28, 2026, 6:15 PM`), reading time estimator (`X min read`), total post counter badge, chronological sorting (Newest, Oldest, Title A-Z), and friendly empty-state screen. |
| **FR-04** | **Delete Blog Post** | Accessible delete button on each card, custom modal confirmation dialog to guard against accidental deletion, real-time DOM removal, and synchronized Local Storage update. |
| **FR-05** | **User Interface & UX** | Modern aesthetic with responsive typography, accessible contrast, smooth transitions, mobile-first breakpoints, and non-blocking floating toast notifications. |
| **FR-06** | **Validation & Error Handling** | Inline validation for empty or whitespace-only inputs, minimum character constraints, safety traps for corrupted JSON in Local Storage, and XSS sanitization using HTML entity encoding. |

---

## 📁 Project Structure

```text
Spro2/
├── index.html            # Main semantic HTML5 interface
├── css/
│   └── styles.css        # Clean, modern, responsive CSS styles
├── js/
│   └── app.js            # Modular application controller & storage engine
├── tests/
│   ├── app.test.js       # Node.js automated test suite (13/13 passing)
│   └── test-cases.md     # Test verification report & scenario matrix
└── README.md             # Project documentation & execution guide
```

---

## 🚀 Getting Started

### 1. Direct Browser Launch (No build steps required!)

BlogSpace uses pure client-side web technologies. You can run it immediately without installing any tools:

- Simply double-click [`index.html`](file:///c:/Users/nares/OneDrive/Desktop/Spro2/index.html) in your file manager to open it in Google Chrome, Microsoft Edge, Mozilla Firefox, or Safari.

### 2. Optional: Run via Local HTTP Server

If you prefer serving the files through a local web server:

**Using Python 3:**
```bash
python -m http.server 8000
```
Then navigate to: `http://localhost:8000`

**Using Node.js (npx serve):**
```bash
npx serve .
```

---

## 💾 Local Storage Data Architecture

Posts are stored as a JSON array under the key:

```text
Storage Key: blogPosts
```

### Post Object Schema

```json
{
  "id": "e4b3c2a1-0000-4000-8000-0123456789ab",
  "title": "Introduction to Modern JavaScript",
  "content": "JavaScript continues to evolve with powerful browser APIs...",
  "createdAt": "2026-11-28T10:00:00.000Z"
}
```

### Core JavaScript Functions (PRD Section 4.3)

| Function | Signature | Responsibility |
|---|---|---|
| `getPosts()` | `() => Array<Post>` | Safely retrieves, parses, and sanitizes posts array from `localStorage`. |
| `savePosts(posts)` | `(posts: Array<Post>) => boolean` | Serializes array into JSON and writes to `localStorage`. |
| `createPost(title, content)` | `(title: string, content: string) => { success: boolean, post?: Post, errors?: Object }` | Validates inputs, generates unique ID and timestamp, stores, and refreshes UI. |
| `displayPosts()` | `() => void` | Dynamically renders post cards or toggles empty state in the DOM. |
| `deletePost(id)` | `(id: string) => boolean` | Filters out post by unique ID, updates `localStorage`, and updates UI. |
| `validatePost(title, content)` | `(title: string, content: string) => { isValid: boolean, errors: Object }` | Validates required fields, trimming, and character constraints. |

---

## 🧪 Testing & Quality Assurance

BlogSpace includes an automated test suite executed with Node.js's built-in test runner (`node:test`).

### Run the Automated Tests:

```bash
node --test tests/app.test.js
```

### Test Coverage Highlights:
- ✅ Validation: Empty title, whitespace-only title, short title (< 3 chars).
- ✅ Validation: Empty content, whitespace-only content, short content (< 5 chars).
- ✅ Post Creation: Generates unique ID, ISO timestamp, and persists to `localStorage`.
- ✅ Multiple Posts: Ensures order (newest first) and collision resistance.
- ✅ Refresh Simulation: Confirms posts persist across sessions.
- ✅ Post Deletion: Single post deletion, multi-post deletion, and empty state transition.
- ✅ Corrupted Storage: Recovers gracefully from invalid JSON or malformed storage entries without crashing.
- ✅ Storage Fallback: Seamless in-memory fallback when Local Storage is blocked or unavailable.
- ✅ Security: HTML sanitization prevents script injection (XSS).

*For the complete test matrix and verification details, see [`tests/test-cases.md`](file:///c:/Users/nares/OneDrive/Desktop/Spro2/tests/test-cases.md).*

---

## 📋 Acceptance Criteria Checklist

- [x] **FR-01**: Users can successfully create blog posts with title and content.
- [x] **FR-02**: Posts are serialized to JSON and stored in browser Local Storage under `blogPosts`.
- [x] **FR-02**: Previously saved posts persist after refreshing the browser.
- [x] **FR-03**: Users can read all saved posts in a clean card layout with date and reading time.
- [x] **FR-04**: Users can delete individual posts with confirmation; remaining posts stay intact.
- [x] **FR-04**: Local Storage updates synchronously on every deletion.
- [x] **FR-06**: Empty or whitespace-only submissions are rejected with inline feedback.
- [x] **FR-06**: Malformed Local Storage data or quota exceptions are handled gracefully.
- [x] **FR-05**: Responsive design verified across desktop, tablet, and mobile viewport sizes.
- [x] **FR-05**: Accessible focus rings, semantic HTML elements, and ARIA attributes included.
- [x] **Testing**: All defined test scenarios pass (13/13).

---

## 🔮 Future Roadmap

- **Version 2.0**: In-place post editing, real-time search & tag filtering, markdown support.
- **Version 3.0**: Cloud sync, backend database integration, and multi-author authentication.
