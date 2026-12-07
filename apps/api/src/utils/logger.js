const silent = () => process.env.NODE_ENV === 'test';
const write = (level, message, extra) => {
  if (silent()) return;
  const line = `${new Date().toISOString()} ${level.toUpperCase()} ${message}`;
  const out = level === 'error' ? console.error : console.log;
  if (extra) out(line, extra);
  else out(line);
};

export const logger = {
  info: (message, extra) => write('info', message, extra),
  warn: (message, extra) => write('warn', message, extra),
  error: (message, extra) => write('error', message, extra),
};
