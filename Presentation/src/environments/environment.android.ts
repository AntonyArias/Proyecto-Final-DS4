declare const ANDROID_API_URL: string;
export const environment = {
  apiUrl: typeof ANDROID_API_URL === 'undefined' ? 'http://10.0.2.2:9091/api' : ANDROID_API_URL,
  requestTimeoutMs: 240000,
  production: false
};
