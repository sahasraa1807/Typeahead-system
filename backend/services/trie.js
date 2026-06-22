class TrieNode {
  constructor() {
    this.children = {};
    this.isEnd = false;
    this.count = 0;
    this.recentCount = 0;
    this.query = null;
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode();
  }

  insert(query, count, recentCount = 0) {
    let node = this.root;

    for (const ch of query.toLowerCase()) {
      if (!node.children[ch]) {
        node.children[ch] = new TrieNode();
      }

      node = node.children[ch];
    }

    node.isEnd = true;
    node.count = count;
    node.recentCount = recentCount;
    node.query = query;
  }

  searchPrefix(prefix) {
    let node = this.root;

    for (const ch of prefix.toLowerCase()) {
      if (!node.children[ch]) return [];
      node = node.children[ch];
    }

    const results = [];

    const dfs = (curr) => {
      if (curr.isEnd) {
        results.push({
          query: curr.query,
          count: curr.count,
          recentCount: curr.recentCount
        });
      }

      for (const child in curr.children) {
        dfs(curr.children[child]);
      }
    };

    dfs(node);

    return results;
  }
}

module.exports = Trie;