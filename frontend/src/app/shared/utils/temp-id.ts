let lastTempId = 0;

export function nextTempId(): number {
  lastTempId -= 1;
  return lastTempId;
}
