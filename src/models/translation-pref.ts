import {TRANSLATION, translations} from './constants';

const STORAGE_KEY = 'translation.last';

export const getSavedTranslation = (): string => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved && translations.some(t => t.code === saved) ? saved : TRANSLATION;
};

export const saveTranslation = (code: string): void => {
    if (translations.some(t => t.code === code)) {
        localStorage.setItem(STORAGE_KEY, code);
    }
};
