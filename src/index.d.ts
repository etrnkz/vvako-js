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
  nonce: string;
  appVersionCode: number;
  appDevice?: string;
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
  setPushStatus(params: { id: string; number?: string; status: 'NOSMS' | 'FLOOD' | 'BANNED' | '2FA' }): Promise<Record<string, any>>;

  createPushVoipTask(params: Record<string, any>, opts?: TaskOptions): Promise<Record<string, any>>;
  getPushVoipStatus(id: string): Promise<Record<string, any>>;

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
