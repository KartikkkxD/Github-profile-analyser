// Rough char÷4 heuristic. Good enough for budget planning; we never enforce
// exact token limits, we just keep contexts well under Claude's window.
export function estimateTokens(text) {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}
