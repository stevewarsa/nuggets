const MODERN_ENGLISH_MAP: {[archaic: string]: string} = {
    thyself: 'yourself',
    thine: 'yours',
    thy: 'your',
    thou: 'you',
    thee: 'you',
    ye: 'you',
    hast: 'have',
    hath: 'has',
    dost: 'do',
    doth: 'does',
    art: 'are',
    wast: 'were',
    wert: 'were',
    wilt: 'will',
    shalt: 'shall',
    canst: 'can',
    couldst: 'could',
    wouldst: 'would',
    shouldst: 'should',
    didst: 'did',
    spake: 'spoke',
    saith: 'says',
    speaketh: 'speaks',
};

// Replaces archaic English words with their modern equivalents, matching
// whole words only and preserving initial capitalization (Thy -> Your).
export const modernizeEnglish = (text: string): string => {
    return text.replace(/[A-Za-z]+/g, (word) => {
        const replacement = MODERN_ENGLISH_MAP[word.toLowerCase()];
        if (!replacement) return word;
        return word[0] === word[0].toUpperCase()
            ? replacement[0].toUpperCase() + replacement.slice(1)
            : replacement;
    });
};
