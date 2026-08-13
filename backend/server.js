const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

const USER_ID = "AnindyaKartik_17032004";
const EMAIL_ID = "ak0939@srmist.edu.in";
const COLLEGE_ROLL_NUMBER = "RA2311029010040";


function validateEntry(entry) {
  if (typeof entry !== 'string') return { valid: false, trimmed: String(entry) };

  const trimmed = entry.trim();
  if (!trimmed.length) return { valid: false, trimmed };

  if (!/^[A-Z]->[A-Z]$/.test(trimmed)) return { valid: false, trimmed };

  const [parent, child] = trimmed.split('->');
  if (parent === child) return { valid: false, trimmed };

  return { valid: true, trimmed, parent, child };
}


function extractDuplicates(edges) {
  const seen = new Set();
  const unique = [];
  const dupes = [];

  for (const e of edges) {
    const key = e.parent + '->' + e.child;
    if (seen.has(key)) {
      if (dupes.indexOf(key) === -1) dupes.push(key);
    } else {
      seen.add(key);
      unique.push(e);
    }
  }

  return { unique, dupes };
}


function constructGraph(edges) {
  const childMap = {};
  const parentMap = {};
  const nodeSet = new Set();

  for (const { parent, child } of edges) {
    nodeSet.add(parent);
    nodeSet.add(child);
    if (!childMap[parent]) childMap[parent] = [];

    if (parentMap[child] === undefined) {
      parentMap[child] = parent;
      childMap[parent].push(child);
    }
  }

  return { childMap, parentMap, nodeSet };
}


function discoverComponents(nodeSet, childMap) {
  const visited = new Set();
  const components = [];

  const undirected = {};
  for (const n of nodeSet) undirected[n] = new Set();
  for (const [p, kids] of Object.entries(childMap)) {
    for (const c of kids) {
      undirected[p].add(c);
      undirected[c].add(p);
    }
  }

  for (const n of nodeSet) {
    if (visited.has(n)) continue;
    const comp = new Set();
    const queue = [n];
    while (queue.length) {
      const cur = queue.shift();
      if (visited.has(cur)) continue;
      visited.add(cur);
      comp.add(cur);
      for (const nb of undirected[cur]) {
        if (!visited.has(nb)) queue.push(nb);
      }
    }
    components.push(comp);
  }

  return components;
}


function detectCycle(nodes, childMap) {
  const W = 0, G = 1, B = 2;
  const color = {};
  for (const n of nodes) color[n] = W;

  function walk(n) {
    color[n] = G;
    for (const c of (childMap[n] || [])) {
      if (color[c] === G) return true;
      if (color[c] === W && walk(c)) return true;
    }
    color[n] = B;
    return false;
  }

  for (const n of nodes) {
    if (color[n] === W && walk(n)) return true;
  }
  return false;
}


function assembleTree(node, childMap, trail) {
  if (!trail) trail = new Set();
  if (trail.has(node)) return {};
  trail.add(node);

  const branch = {};
  for (const c of (childMap[node] || [])) {
    branch[c] = assembleTree(c, childMap, new Set(trail));
  }
  return branch;
}


function measureDepth(node, childMap) {
  const kids = childMap[node] || [];
  if (!kids.length) return 1;
  return 1 + Math.max.apply(null, kids.map(function (c) {
    return measureDepth(c, childMap);
  }));
}


function resolveComponent(comp, childMap, parentMap) {
  const nodes = Array.from(comp);
  const roots = nodes.filter(function (n) {
    return !parentMap[n] || !comp.has(parentMap[n]);
  });

  var root;
  if (!roots.length) {
    root = nodes.sort()[0];
  } else {
    root = roots.sort()[0];
  }

  if (detectCycle(nodes, childMap)) {
    return { root: root, tree: {}, has_cycle: true };
  }

  var nested = {};
  nested[root] = assembleTree(root, childMap);
  return { root: root, tree: nested, depth: measureDepth(root, childMap) };
}


app.get('/health', function (req, res) {
  res.status(200).json({ status: 'ok' });
});

app.post('/bfhl', function (req, res) {
  try {
    var data = req.body.data;

    if (!Array.isArray(data)) {
      return res.status(400).json({ error: 'data must be an array' });
    }

    var invalidEntries = [];
    var validEdges = [];

    for (var i = 0; i < data.length; i++) {
      var result = validateEntry(data[i]);
      if (!result.valid) {
        invalidEntries.push(result.trimmed);
      } else {
        validEdges.push({ parent: result.parent, child: result.child });
      }
    }

    var dedup = extractDuplicates(validEdges);
    var graph = constructGraph(dedup.unique);
    var comps = discoverComponents(graph.nodeSet, graph.childMap);

    var hierarchies = comps.map(function (comp) {
      return resolveComponent(comp, graph.childMap, graph.parentMap);
    });

    var trees = hierarchies.filter(function (h) { return !h.has_cycle; });
    var cycles = hierarchies.filter(function (h) { return h.has_cycle; });

    var largestRoot = '';
    if (trees.length) {
      trees.sort(function (a, b) {
        if (b.depth !== a.depth) return b.depth - a.depth;
        return a.root < b.root ? -1 : a.root > b.root ? 1 : 0;
      });
      largestRoot = trees[0].root;
    }

    return res.status(200).json({
      user_id: USER_ID,
      email_id: EMAIL_ID,
      college_roll_number: COLLEGE_ROLL_NUMBER,
      hierarchies: hierarchies,
      invalid_entries: invalidEntries,
      duplicate_edges: dedup.dupes,
      summary: {
        total_trees: trees.length,
        total_cycles: cycles.length,
        largest_tree_root: largestRoot
      }
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/bfhl', function (req, res) {
  res.status(200).json({ operation_code: 1 });
});

app.get('*', function (req, res) {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

app.listen(PORT, function () {
  console.log('Server listening on port ' + PORT);
});
