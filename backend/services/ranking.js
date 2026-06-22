function calculateScore(query) {
  return (
    query.count * 0.7 +
    query.recentCount * 0.3
  );
}

module.exports = {
  calculateScore
};