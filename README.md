# Vvako JavaScript / TypeScript SDK

[![Node.js >= 18](https://img.shields.io/badge/node-%3E%3D18-brightgreen)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Official zero-dependency JavaScript & TypeScript SDK for **[vvako.com](https://vvako.com)** — one `vvako_` API key and one USD wallet balance for:

- **Google Play Integrity** (Classic & Standard Express, `/integrity/getToken`)
- **Android Key Attestation** (RKP KeyMint & Legacy Keymaster, `/attestation/getToken`)
- **Cloudflare Turnstile & WAF Clearance** (`/turnstile/getToken`)
- **Mobile reCAPTCHA** (`/RecaptchaMobile/getToken`)
- **FCM / APNs & VoIP Push Tokens** (`/push/getToken`, `/pushVoip/getToken`, `/push/setStatus`)
- **1-Line JSON v2 Drop-In** (`/createTask`, `/getTaskResult`, `/getBalance` — compatible with CapMonster & 2Captcha clients)

---

## Installation

Install directly from GitHub (or clone):

```bash
npm install github:etrnkz/vvako-js
```

Requires **Node.js 18+** (or any runtime with global `fetch`: Deno, Bun, Cloudflare Workers, modern browsers).

---

## Quickstart

```js
import { VvakoClient, VvakoError } from 'vvako';

const vvako = new VvakoClient({
  apiKey: process.env.VVAKO_API_KEY, // e.g. vvako_...
});

// 1. Check account balance
const bal = await vvako.getBalance();
console.log('Balance:', bal.balance, bal.currency);

// 2. Google Play Integrity (Classic or Standard Express)
const integrity = await vvako.solveIntegrity(
  {
    appName: 'org.telegram.messenger',
    nonce: 'dGVzdF9ub25jZV8xMjM0NTY=',
    appVersionCode: 50000,
    type: 'std', // 'classic' | 'std'
  },
  { idempotencyKey: crypto.randomUUID() }
);
console.log('Integrity token:', integrity.token);

// 3. Android Key Attestation (RKP & Legacy)
const attestation = await vvako.solveAttestation({
  authkey: 'your_authkey',
  packageName: 'com.example.app',
  apkVersionCode: '12345',
});
console.log('Attestation:', attestation);

// 4. Cloudflare Turnstile
const turnstile = await vvako.solveTurnstile({
  url: 'https://example.com',
  siteKey: '0x4AAAAAAATest',
});
console.log('Turnstile token:', turnstile.token);
```

---

## 1-Line JSON v2 Drop-In (2Captcha / CapMonster)

Already using `/createTask` + `/getTaskResult`? Point your client to `https://vvako.com` and pass your `vvako_` key as `clientKey`:

```js
const created = await vvako.createTask({
  type: 'TurnstileTaskProxyless',
  websiteURL: 'https://example.com',
  websiteKey: '0x4AAAAAAATest',
});
const result = await vvako.getTaskResult(created.taskId);
```

---

## Idempotency, Webhooks & Error Handling

- **Idempotency:** Pass `{ idempotencyKey: 'uuid' }` to any `create*` or `solve*` method to prevent double-billing on retries.
- **Webhooks:** Pass `webHook: 'https://your.app/hook'` in task params to receive results via HTTP POST instead of polling.
- **Errors:** All API and HTTP failures throw `VvakoError` with `.status`, `.code`, `.message`, and `.raw`.

```js
try {
  await vvako.getBalance();
} catch (err) {
  if (err instanceof VvakoError) {
    console.error(err.code, err.status, err.message);
  }
}
```

---

## API Reference & Support

- **API Docs:** [https://vvako.com/docs](https://vvako.com/docs)
- **Guides:** [https://vvako.com/guides](https://vvako.com/guides)
- **Support & Custom Packages:** [https://vvako.com/support](https://vvako.com/support) (`support@vvako.com`)
