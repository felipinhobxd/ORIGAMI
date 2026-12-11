export const pythonFileNamePattern = /^[\p{L}\p{N}_][\p{L}\p{N}\p{M} _.-]{0,59}\.py$/u;

export function pythonFileName(input: string) {
  const name = input.trim().normalize('NFC').replace(/\.py$/i, '').trimEnd() + '.py';
  return pythonFileNamePattern.test(name) ? name : undefined;
}
