import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import * as DocumentPicker from 'expo-document-picker';

interface OcrNative { recognizeText(uri: string): Promise<string[]> }
const native = Platform.OS === 'android' ? requireOptionalNativeModule<OcrNative>('MlTranslate') : null;

declare global { interface Window { Tesseract?: { recognize(img: string, lang: string): Promise<{ data: { text: string } }> } } }

const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';

function loadTesseract(): Promise<NonNullable<Window['Tesseract']>> {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = TESSERACT_URL;
    s.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error('Text reader failed to load')));
    s.onerror = () => reject(new Error('Text reader needs internet the first time on the website'));
    document.head.appendChild(s);
  });
}

export const canScan = () => Platform.OS === 'web' || !!native?.recognizeText;

/** Lets the player pick screenshots and returns all text lines read from them (on the device). */
export async function scanScreenshots(): Promise<string[] | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: 'image/*', multiple: true, copyToCacheDirectory: true });
  if (res.canceled || !res.assets.length) return null;
  const lines: string[] = [];
  for (const a of res.assets) {
    if (Platform.OS === 'web') {
      const T = await loadTesseract();
      const r = await T.recognize(a.uri, 'eng');
      lines.push(...r.data.text.split('\n'));
    } else if (native) {
      lines.push(...(await native.recognizeText(a.uri)));
    } else {
      throw new Error('Screenshot reading needs the latest app version.');
    }
  }
  return lines;
}
