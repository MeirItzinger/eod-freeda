const KEY = 'eod.me.name';

export function getMyName(): string {
  if (typeof localStorage === 'undefined') return '';
  return localStorage.getItem(KEY) ?? '';
}

export function setMyName(name: string): void {
  if (typeof localStorage === 'undefined') return;
  const trimmed = name.trim();
  if (trimmed) {
    localStorage.setItem(KEY, trimmed);
  } else {
    localStorage.removeItem(KEY);
  }
}

export function isMine(reportUserName: string, myName: string): boolean {
  if (!myName) return false;
  return reportUserName.trim().toLowerCase() === myName.trim().toLowerCase();
}
