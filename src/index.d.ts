export class VvakoError extends Error {
  status: number;
  code: string;
  raw: unknown;
  constructor(message: string, opts?: { status?: number; code?: string; raw?: unknown });
}

export interface ClientOptions {
  apiKey: string;
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export interface TaskOptions {
  idempotencyKey?: string;
  pollIntervalMs?: number;
  timeoutMs?: number;
}

export interface IntegrityParams {
  appName: string;
  nonce?: string;
  requestHash?: string;
  appVersionCode: number;
  appDevice?: string;
  type?: 'classic' | 'std' | 'standard' | 'express';
  androidSdk?: number;
  ref?: string;
  webHook?: string;
}

export interface ProviderIntegrityParams {
  registrarSessionId: string;
  appName: 'wa' | 'snapchat' | string;
  appVersionCode: number;
  nonce?: string;
  requestHash?: string;
  type?: 'classic' | 'std' | 'standard' | 'express';
  ref?: string;
  webHook?: string;
}

export interface AttestationParams {
  authkey: string;
  packageName?: string;
  apkVersionCode?: string | number;
  apkSignatureSha256?: string;
  verifiedBootKey?: string;
  verifiedBootHash?: string;
  enc?: string;
  ref?: string;
  webHook?: string;
}

export interface TurnstileParams {
  url: string;
  siteKey: string;
  action?: string;
  cData?: string;
  webHook?: string;
}

export class VvakoClient {
  constructor(options: ClientOptions);
  getBalance(): Promise<{ status: string; balance: number; currency: string }>;

  createIntegrityTask(params: IntegrityParams, opts?: TaskOptions): Promise<Record<string, any>>;
  getIntegrityStatus(id: string): Promise<Record<string, any>>;
  solveIntegrity(params: IntegrityParams, opts?: TaskOptions): Promise<Record<string, any>>;

  createAttestationTask(params: AttestationParams, opts?: TaskOptions): Promise<Record<string, any>>;
  getAttestationStatus(id: string): Promise<Record<string, any>>;
  solveAttestation(params: AttestationParams, opts?: TaskOptions): Promise<Record<string, any>>;

  createPushTask(params: Record<string, any>, opts?: TaskOptions): Promise<Record<string, any>>;
  getPushStatus(id: string): Promise<Record<string, any>>;
  getPushPushes(id: string): Promise<Record<string, any>>;
  setPushStatus(params: { id: string; number?: string; status: 'NOSMS' | 'FLOOD' | 'BANNED' | '2FA' }): Promise<Record<string, any>>;

  createPushVoipTask(params: Record<string, any>, opts?: TaskOptions): Promise<Record<string, any>>;
  getPushVoipStatus(id: string): Promise<Record<string, any>>;

  getEmailStock(appName: string, type?: string): Promise<Record<string, any>>;
  getEmailPrice(appName: string, type?: string): Promise<{ status: string; service: string; type: string; appName: string; price: number; currency: string }>;
  createEmailTask(params: { appName: string; appDevice: 'Android' | 'iOS'; phone: string; type?: string; ref?: string; webHook?: string }, opts?: TaskOptions): Promise<Record<string, any>>;
  getEmailStatus(id: string): Promise<Record<string, any>>;

  registrarStart(provider: 'whatsapp' | 'snapchat' | string, params: { registrarSessionId: string; appName: string; appVersionCode: number | string }): Promise<Record<string, any>>;
  registrarGetBinding(provider: 'whatsapp' | 'snapchat' | string, registrarSessionId: string): Promise<Record<string, any>>;
  getAppParams(provider: 'whatsapp' | 'snapchat' | string, app?: string): Promise<Record<string, any>>;
  createProviderIntegrityTask(provider: 'whatsapp' | 'snapchat' | string, params: ProviderIntegrityParams, opts?: TaskOptions): Promise<Record<string, any>>;
  getProviderIntegrityStatus(provider: 'whatsapp' | 'snapchat' | string, id: string, registrarSessionId: string): Promise<Record<string, any>>;
  solveProviderIntegrity(provider: 'whatsapp' | 'snapchat' | string, params: ProviderIntegrityParams, opts?: TaskOptions): Promise<Record<string, any>>;
  getSupportedApps(): Promise<{ status: string; apps: Array<{ code: string; name: string; package_name: string; version_code: number; version_name: string; services: string[] }> }>;

  createTurnstileTask(params: TurnstileParams, opts?: TaskOptions): Promise<Record<string, any>>;
  getTurnstileStatus(id: string): Promise<Record<string, any>>;
  solveTurnstile(params: TurnstileParams, opts?: TaskOptions): Promise<Record<string, any>>;

  createRecaptchaMobileTask(params: Record<string, any>, opts?: TaskOptions): Promise<Record<string, any>>;
  getRecaptchaMobileStatus(id: string): Promise<Record<string, any>>;
  solveRecaptchaMobile(params: Record<string, any>, opts?: TaskOptions): Promise<Record<string, any>>;

  createTask(task: Record<string, any>, opts?: TaskOptions): Promise<Record<string, any>>;
  getTaskResult(taskId: string | number): Promise<Record<string, any>>;
  getBalanceV2(): Promise<Record<string, any>>;
}

export default VvakoClient;
