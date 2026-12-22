import { CryptoDigestAlgorithm, digest } from 'expo-crypto';

export async function sha256(bytes: ArrayBuffer) {
  const hash = await digest(CryptoDigestAlgorithm.SHA256, bytes);
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
}
