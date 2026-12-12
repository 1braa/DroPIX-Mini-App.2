/**
 * Проверка честности на клиенте по алгоритму из ТЗ бэкенда:
 *   h = HMAC-SHA256(server_seed, client_seed + ":" + nonce)
 *   r = первые 6 байт h как число (порядок байт: big-endian, уточнить у Dev A)
 *   roll = r mod Σweight; предметы версии идут по возрастанию id, выигрывает тот, в чей отрезок попал roll.
 */
const enc = new TextEncoder();
const toHex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

export async function sha256Hex(text: string): Promise<string> {
  return toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text))));
}

async function hmacSha256(key: string, msg: string): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}

export async function computeRoll(serverSeed: string, clientSeed: string, nonce: number, totalWeight: number): Promise<number> {
  const h = await hmacSha256(serverSeed, `${clientSeed}:${nonce}`);
  let r = 0;
  for (let i = 0; i < 6; i++) r = r * 256 + h[i]; // до 2^48, безопасно для Number
  return r % totalWeight;
}

export function pickByRoll<T extends { id: number; weight: number }>(items: T[], roll: number): T | undefined {
  let acc = 0;
  for (const it of [...items].sort((a, b) => a.id - b.id)) {
    acc += it.weight;
    if (roll < acc) return it;
  }
  return undefined;
}

export const randomHex = (bytes = 32): string => toHex(crypto.getRandomValues(new Uint8Array(bytes)));
