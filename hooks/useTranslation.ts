import { useCounterStore } from '../store/counterStore';
import { translations } from '../utils/i18n';

export function useTranslation() {
  const language = useCounterStore((s) => s.language);
  const setLanguage = useCounterStore((s) => s.setLanguage);

  const t = (
    key: keyof typeof translations['en'],
    params?: Record<string, string | number>
  ): string => {
    let text = translations[language]?.[key] || translations['en']?.[key] || (key as string);
    
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        text = text.replace(`{${k}}`, String(v));
      });
    }
    
    return text;
  };

  return { t, language, setLanguage };
}
