export class VvakoError extends Error {
  constructor(message, { status = 0, code = 'VVAKO_ERROR', raw = null } = {}) {
    super(message);
    this.name = 'VvakoError';
    this.status = status;
    this.code = code;
    this.raw = raw;
  }
}

export class VvakoClient {
  constructor({ apiKey, baseUrl = 'https://vvako.com', timeoutMs = 30000, fetchImpl = globalThis.fetch } = {}) {
    if (!apiKey || typeof apiKey !== 'string') {
      throw new VvakoError('apiKey is required', { code: 'MISSING_API_KEY' });
    }
    if (typeof fetchImpl !== 'function') {
      throw new VvakoError('A Fetch API implementation is required (Node >= 18 or custom fetchImpl)', { code: 'NO_FETCH' });
    }
    this.apiKey = apiKey.trim();
    this.baseUrl = String(baseUrl || 'https://vvako.com').replace(/\/+$/, '');
    this.timeoutMs = timeoutMs;
    this.fetch = fetchImpl;
  }

  async _request(method, path, { query = null, body = null, idempotencyKey = '', skipKeyHeader = false } = {}) {
    let url = `${this.baseUrl}${path}`;
    if (query && typeof query === 'object') {
      const qs = new URLSearchParams();
      for (const [k, v] of Object.entries(query)) {
        if (v !== undefined && v !== null && String(v) !== '') {
          qs.set(k, String(v));
        }
      }
      const s = qs.toString();
      if (s) url += `?${s}`;
    }

    const headers = { Accept: 'application/json' };
    if (!skipKeyHeader) {
      headers['X-API-Key'] = this.apiKey;
    }
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }
    const init = { method, headers };
    if (body !== null && body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }

    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl && this.timeoutMs > 0 ? setTimeout(() => ctrl.abort(), this.timeoutMs) : null;
    if (ctrl) init.signal = ctrl.signal;

    try {
      const res = await this.fetch(url, init);
      const text = await res.text();
      let data = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { message: text };
      }
      if (!res.ok || data?.status === 'error' || (typeof data?.errorId === 'number' && data.errorId > 0)) {
        throw new VvakoError(
          data?.message || data?.errorDescription || `HTTP ${res.status}`,
          {
            status: res.status,
            code: data?.id || data?.errorCode || 'API_ERROR',
            raw: data,
          }
        );
      }
      return data;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async waitForTask(pollFn, { pollIntervalMs = 2000, timeoutMs = 120000 } = {}) {
    const deadline = Date.now() + timeoutMs;
    while (true) {
      const res = await pollFn();
      const st = String(res?.status || '').toLowerCase();
      if (st === 'done' || st === 'ready' || st === 'success') {
        return res;
      }
      if (st === 'error' || st === 'failed') {
        throw new VvakoError(res?.message || 'Task failed', { code: res?.id || 'TASK_FAILED', raw: res });
      }
      if (Date.now() >= deadline) {
        throw new VvakoError('Timed out waiting for task completion', { code: 'TIMEOUT', raw: res });
      }
      await new Promise((r) => setTimeout(r, pollIntervalMs));
    }
  }

  // --- Account ---
  getBalance() {
    return this._request('GET', '/balance');
  }

  // --- Google Play Integrity ---
  createIntegrityTask(params, { idempotencyKey = '' } = {}) {
    return this._request('POST', '/integrity/getToken', { body: params, idempotencyKey });
  }
  getIntegrityStatus(id) {
    return this._request('GET', '/integrity/getStatus', { query: { id } });
  }
  async solveIntegrity(params, opts = {}) {
    const created = await this.createIntegrityTask(params, opts);
    return this.waitForTask(() => this.getIntegrityStatus(created.id), opts);
  }

  // --- Android Key Attestation (RKP & Legacy) ---
  createAttestationTask(params, { idempotencyKey = '' } = {}) {
    return this._request('POST', '/attestation/getToken', { body: params, idempotencyKey });
  }
  getAttestationStatus(id) {
    return this._request('GET', '/attestation/getStatus', { query: { id } });
  }
  async solveAttestation(params, opts = {}) {
    const created = await this.createAttestationTask(params, opts);
    return this.waitForTask(() => this.getAttestationStatus(created.id), opts);
  }

  // --- Push & VoIP Tokens ---
  createPushTask(params, { idempotencyKey = '' } = {}) {
    return this._request('POST', '/push/getToken', { body: params, idempotencyKey });
  }
  getPushStatus(id) {
    return this._request('GET', '/push/getStatus', { query: { id } });
  }
  getPushPushes(id) {
    return this._request('GET', '/push/getPushes', { query: { id } });
  }
  setPushStatus(params) {
    return this._request('POST', '/push/setStatus', { body: params });
  }
  createPushVoipTask(params, { idempotencyKey = '' } = {}) {
    return this._request('POST', '/pushVoip/getToken', { body: params, idempotencyKey });
  }
  getPushVoipStatus(id) {
    return this._request('GET', '/pushVoip/getStatus', { query: { id } });
  }

  // --- Temporary Email Verification ---
  getEmailStock(appName, type = 'icloud') {
    return this._request('GET', '/email/getStock', { query: { appName, type } });
  }
  getEmailPrice(appName, type = 'icloud') {
    return this._request('GET', '/email/getPrice', { query: { appName, type } });
  }
  createEmailTask(params, { idempotencyKey = '' } = {}) {
    return this._request('POST', '/email/getEmail', { body: params, idempotencyKey });
  }
  getEmailStatus(id) {
    return this._request('GET', '/email/getStatus', { query: { id } });
  }

  // --- Registrar Sessions & App Catalog (whatsapp | snapchat) ---
  registrarStart(provider, { registrarSessionId, appName, appVersionCode }) {
    return this._request('GET', `/${encodeURIComponent(provider)}/registrar/start`, {
      query: { registrarSessionId, appName, appVersionCode },
    });
  }
  registrarGetBinding(provider, registrarSessionId) {
    return this._request('GET', `/${encodeURIComponent(provider)}/registrar/getBinding`, {
      query: { registrarSessionId },
    });
  }
  getAppParams(provider, app = '') {
    return this._request('GET', `/${encodeURIComponent(provider)}/appParams`, { query: { app } });
  }
  createProviderIntegrityTask(provider, params, { idempotencyKey = '' } = {}) {
    return this._request('POST', `/${encodeURIComponent(provider)}/integrity/getToken`, {
      body: params,
      idempotencyKey,
    });
  }
  getProviderIntegrityStatus(provider, id, registrarSessionId) {
    return this._request('GET', `/${encodeURIComponent(provider)}/integrity/getStatus`, {
      query: { id, registrarSessionId },
    });
  }
  async solveProviderIntegrity(provider, params, opts = {}) {
    const created = await this.createProviderIntegrityTask(provider, params, opts);
    return this.waitForTask(
      () => this.getProviderIntegrityStatus(provider, created.id, params.registrarSessionId),
      opts
    );
  }
  getSupportedApps() {
    return this._request('GET', '/api/catalog/apps', { skipKeyHeader: true });
  }

  // --- Cloudflare Turnstile & Mobile reCAPTCHA ---
  createTurnstileTask(params, { idempotencyKey = '' } = {}) {
    return this._request('POST', '/turnstile/getToken', { body: params, idempotencyKey });
  }
  getTurnstileStatus(id) {
    return this._request('GET', '/turnstile/getStatus', { query: { id } });
  }
  async solveTurnstile(params, opts = {}) {
    const created = await this.createTurnstileTask(params, opts);
    return this.waitForTask(() => this.getTurnstileStatus(created.id), opts);
  }

  createRecaptchaMobileTask(params, { idempotencyKey = '' } = {}) {
    return this._request('POST', '/RecaptchaMobile/getToken', { body: params, idempotencyKey });
  }
  getRecaptchaMobileStatus(id) {
    return this._request('GET', '/RecaptchaMobile/getStatus', { query: { id } });
  }
  async solveRecaptchaMobile(params, opts = {}) {
    const created = await this.createRecaptchaMobileTask(params, opts);
    return this.waitForTask(() => this.getRecaptchaMobileStatus(created.id), opts);
  }

  // --- JSON v2 Drop-In (2Captcha / CapMonster compatible) ---
  createTask(task, { idempotencyKey = '' } = {}) {
    return this._request('POST', '/createTask', {
      body: { clientKey: this.apiKey, task },
      idempotencyKey,
      skipKeyHeader: true,
    });
  }
  getTaskResult(taskId) {
    return this._request('POST', '/getTaskResult', {
      body: { clientKey: this.apiKey, taskId },
      skipKeyHeader: true,
    });
  }
  getBalanceV2() {
    return this._request('POST', '/getBalance', {
      body: { clientKey: this.apiKey },
      skipKeyHeader: true,
    });
  }
}

export default VvakoClient;
