const ts = () => new Date().toISOString().slice(11, 23);
const fmt = (lvl, color) => (...a) =>
  console.log(`\x1b[${color}m${ts()} ${lvl}\x1b[0m`, ...a);

export const log = {
  info: fmt("INFO ", "36"),
  warn: fmt("WARN ", "33"),
  error: fmt("ERROR", "31"),
  ok: fmt("OK   ", "32"),
};
