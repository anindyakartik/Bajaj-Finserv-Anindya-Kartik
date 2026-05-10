# BFHL Tree Analyzer

[![Python Version](https://img.shields.io/badge/python-3.8+-blue.svg)](https://www.python.org/downloads/release/python-380/)

A production-grade REST API and Single Page Frontend for processing hierarchical node relationships. Accepts tree/graph edge definitions, performs cycle detection, duplicate handling, validation, and returns structured JSON insights with beautiful visual tree rendering.

---

## Live Demo

- **Frontend**: `https://your-frontend-url.netlify.app`
- **API Endpoint**: `https://your-api-url.onrender.com/bfhl`

---

## Tech Stack

| Layer    | Technology                  |
|----------|-----------------------------|
| Backend  | Node.js, Express.js         |
| Frontend | HTML5, CSS3, Vanilla JS     |
| Fonts    | Inter, JetBrains Mono       |
| Hosting  | Render (API), Netlify (SPA) |

---

## Project Structure

```
/project-root
  /backend
    server.js          # Express API with all processing logic
    package.json       # Dependencies & scripts
    .env               # Environment variables
  /frontend
    index.html         # Full SPA with dark-mode glassmorphism UI
  README.md            # This file
```

---

## API Documentation

### `POST /bfhl`

Accepts an array of node edge strings and returns hierarchical analysis.

**Request:**
```json
{
  "data": ["A->B", "A->C", "B->D", "C->E", "E->F"]
}
```

**Response:**
```json
{
  "user_id": "anindya_24042026",
  "email_id": "anindya@college.edu",
  "college_roll_number": "XXCS0000",
  "hierarchies": [
    {
      "root": "A",
      "tree": {
        "A": {
          "B": { "D": {} },
          "C": { "E": { "F": {} } }
        }
      },
      "depth": 4
    }
  ],
  "invalid_entries": [],
  "duplicate_edges": [],
  "summary": {
    "total_trees": 1,
    "total_cycles": 0,
    "largest_tree_root": "A"
  }
}
```

### `GET /bfhl`

Health check endpoint.

**Response:**
```json
{ "operation_code": 1 }
```

---

## Processing Rules

### Validation Rules
- Entry must match regex: `/^[A-Z]->[A-Z]$/`
- Must be exactly one uppercase letter on each side of `->`
- Self-loops (e.g. `A->A`) are invalid
- Empty strings, non-strings, and malformed entries are invalid
- Leading/trailing whitespace is trimmed before validation

### Duplicate Detection
- First occurrence is kept; subsequent duplicates are recorded
- `duplicate_edges` contains unique duplicate edge strings (not repeated)

### Graph Building (Diamond/Multi-parent)
- First-encountered parent wins for each child node
- Subsequent parent edges for the same child are silently discarded

### Cycle Detection
- Uses DFS 3-color algorithm (WHITE → GRAY → BLACK)
- Cyclic groups return `has_cycle: true`, `tree: {}`, and **no depth field**
- Non-cyclic trees **omit** `has_cycle` entirely (field absent, not `false`)

### Component Finding
- Uses BFS on undirected adjacency to find connected components
- Each component is processed independently

### Root Selection
- Root = node that never appears as a child within its component
- If no root exists (pure cycle), use lexicographically smallest node
- If multiple roots, use lexicographically smallest

### Largest Tree
- Determined by depth among non-cyclic trees
- Ties broken by lexicographically smaller root

---

## Local Setup

```bash
# Clone the repository
git clone https://github.com/yourusername/bfhl-tree-analyzer.git
cd bfhl-tree-analyzer

# Install dependencies
cd backend
npm install

# Start the server
npm start
# → Server runs on http://localhost:3000

# Frontend is served automatically at http://localhost:3000
```

### Environment Variables

| Variable | Default | Description     |
|----------|---------|-----------------|
| `PORT`   | `3000`  | Server port     |

---

## Test Cases

### Test 1: Standard Tree
```json
{ "data": ["A->B", "A->C", "B->D"] }
```
**Expected:** 1 tree, root A, depth 3

### Test 2: Cycle Detection
```json
{ "data": ["X->Y", "Y->Z", "Z->X"] }
```
**Expected:** 1 cycle, root X, `tree: {}`, `has_cycle: true`

### Test 3: Invalid Entries
```json
{ "data": ["hello", "1->2", "A->", "AB->C", "A-B", "", "A->A"] }
```
**Expected:** All go to `invalid_entries`

### Test 4: Duplicate Edges
```json
{ "data": ["A->B", "A->B", "A->B"] }
```
**Expected:** `duplicate_edges: ["A->B"]` (listed once)

### Test 5: Full Mixed Input
```json
{
  "data": [
    "A->B", "A->C", "B->D", "C->E", "E->F",
    "X->Y", "Y->Z", "Z->X",
    "P->Q", "Q->R",
    "G->H", "G->H", "G->I",
    "hello", "1->2", "A->"
  ]
}
```
**Expected:**
- 3 trees (A-rooted depth 4, P-rooted depth 3, G-rooted depth 2)
- 1 cycle (X-rooted)
- `invalid_entries: ["hello", "1->2", "A->"]`
- `duplicate_edges: ["G->H"]`
- `largest_tree_root: "A"`

### Test 6: Whitespace Handling
```json
{ "data": [" A->B ", "  C->D  "] }
```
**Expected:** Both trimmed and valid

### Test 7: Empty Array
```json
{ "data": [] }
```
**Expected:** Empty hierarchies, no errors

---

## Deployment

### Backend → Render.com
1. Push `/backend` to GitHub
2. Create Web Service on Render
3. Set Build Command: `npm install`
4. Set Start Command: `node server.js`
5. Add env var: `PORT=3000`

### Frontend → Netlify
1. Push `/frontend` to GitHub
2. Import to Netlify
3. Update `API_URL` in `index.html` to point to live backend

---

## License

MIT
