/* global I18n */

describe('I18n', () => {
    beforeAll(() => {
        I18n.initialize(window.TRANSLATIONS, 'en');
    });

    it('dictionary has languages', () => {
        const languages = I18n.availableLanguages();
        expect(languages).not.toBeNull();
        expect(languages.length).toBeGreaterThan(0);
        expect(languages).not.toContain('');
    });

    it('dictionary languages have labels', () => {
        for (const language of I18n.availableLanguages()) {
            expect(I18n.dictionary[language]).toBeDefined();
            expect(I18n.dictionary[language]._language).toBeDefined();
        }
    });

    it('dictionary entries are complete', () => { // Checked by tools/translationValidator
        const BASELINE = 'en';
        const english = I18n.dictionary[BASELINE];
        const languages = I18n.availableLanguages();
        for (const id of Object.keys(english)) {
            for (const language of languages) {
                expect(I18n.dictionary[language][id]).toBeDefined(`${language.toUpperCase()}: ${id} is not defined`);
            }
        }
    });
});
