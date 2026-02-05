import { jose } from "./jose";

type KeyBundle = {
  privateKey: any;
  publicJwk: any;
  kid: string;
};

let keyPromise: Promise<KeyBundle> | null = null;

export async function ensureKey(): Promise<KeyBundle> {
  if (!keyPromise) {
    keyPromise = (async () => {
      const { generateKeyPair, exportJWK } = await jose();
      const { publicKey, privateKey } = await generateKeyPair("RS256", { extractable: true });
      const jwk: any = await exportJWK(publicKey);
      const kid = Math.random().toString(36).slice(2);
      jwk.kid = kid;
      jwk.alg = "RS256";
      jwk.use = "sig";
      return { privateKey, publicJwk: jwk, kid };
    })();
  }
  return keyPromise;
}