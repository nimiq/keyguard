/* global Observable */
/* global Key */
/* global Nimiq */
/* global PasswordBox */
/* global ProgressIndicator */
/* global KeyStore */
/* global DownloadLoginFile */
/* global Errors */
/* global Utf8Tools */
/* global TopLevelApi */

/**
 * @callback ExportFile.resolve
 * @param {KeyguardRequest.SimpleResult} result
 */

class ExportFile extends Observable {
    /**
     * @param {Parsed<KeyguardRequest.ExportRequest>} request
     * @param {ExportFile.resolve} resolve
     * @param {reject} reject
     */
    constructor(request, resolve, reject) {
        super();

        this._request = request;
        this._resolve = resolve;
        this._reject = reject;

        this.$exportFileIntroPage = /** @type {HTMLElement} */ (
            document.getElementById(ExportFile.Pages.LOGIN_FILE_INTRO));
        const $unlockFilePage = /** @type {HTMLElement} */ (
            document.getElementById(ExportFile.Pages.LOGIN_FILE_UNLOCK));
        this.$downloadFilePage = /** @type {HTMLElement} */ (
            document.getElementById(ExportFile.Pages.LOGIN_FILE_DOWNLOAD));

        const $fileButton = /** @type {HTMLButtonElement} */ (
            this.$exportFileIntroPage.querySelector('.login-file'));
        const $passwordBox = /** @type {HTMLFormElement} */ (
            $unlockFilePage.querySelector('.password-box'));
        const $downloadLoginFile = /** @type {HTMLDivElement} */ (
            this.$downloadFilePage.querySelector('.download-loginfile'));

        this._passwordBox = new PasswordBox(
            $passwordBox, {
                buttonI18nTag: 'passwordbox-log-in',
                minLength: this._request.keyInfo.hasPin ? Key.PIN_LENGTH : undefined,
            },
        );
        this._downloadLoginFile = new DownloadLoginFile($downloadLoginFile);
        this._downloadLoginFile.createDummyFile(this._request.keyInfo.defaultAddress);

        /* eslint-disable no-new */
        new ProgressIndicator(this.$exportFileIntroPage.querySelector('.progress-indicator'), 3, 1);
        new ProgressIndicator($unlockFilePage.querySelector('.progress-indicator'), 3, 2);
        new ProgressIndicator(this.$downloadFilePage.querySelector('.progress-indicator'), 3, 3);

        /* eslint-enable no-new */

        $fileButton.addEventListener('click', async () => {
            if (this._password) {
                await this._passwordSubmitted(this._password);
            } else {
                this._passwordBox.reset();
                window.location.hash = ExportFile.Pages.LOGIN_FILE_UNLOCK;

                TopLevelApi.focusPasswordBox();
            }
        });

        this._passwordBox.on(PasswordBox.Events.SUBMIT, async password => {
            await this._passwordSubmitted(password);
        });

        this._downloadLoginFile.on(DownloadLoginFile.Events.INITIATED, () => {
            this.$downloadFilePage.classList.add(DownloadLoginFile.Events.INITIATED);
        });

        this._downloadLoginFile.on(DownloadLoginFile.Events.RESET, () => {
            this.$downloadFilePage.classList.remove(DownloadLoginFile.Events.INITIATED);
        });

        this._downloadLoginFile.on(DownloadLoginFile.Events.DOWNLOADED, () => {
            this._resolve({ success: true });
        });
    }

    run() {
        window.location.hash = ExportFile.Pages.LOGIN_FILE_INTRO;
    }

    /**
     * @param {string} password
     */
    async _passwordSubmitted(password) {
        TopLevelApi.setLoading(true);

        const passwordBuffer = Utf8Tools.stringToUtf8ByteArray(password);

        /** @type {Key?} */
        let key = null;
        try {
            key = await KeyStore.instance.get(this._request.keyInfo.id, passwordBuffer);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            if (errorMessage === 'Invalid key') {
                TopLevelApi.setLoading(false);
                this._passwordBox.onPasswordIncorrect();
                return;
            }
            this._reject(new Errors.CoreError(error instanceof Error ? error : errorMessage));
            return;
        }
        if (!key) {
            this._reject(new Errors.KeyNotFoundError());
            return;
        }

        this.fire(ExportFile.Events.KEY_CHANGED, key, password);
        await this._goToLoginFileDownload(key, password);

        TopLevelApi.setLoading(false);
    }

    /**
     * @param {Key} key
     * @param {string} password
     */
    async _goToLoginFileDownload(key, password) {
        if (!password) {
            this._reject(new Errors.KeyguardError('Empty password'));
            return;
        }
        if (key.secret instanceof Nimiq.Entropy) {
            const passwordBuffer = Utf8Tools.stringToUtf8ByteArray(password);
            const encryptedSecret = await key.secret.exportEncrypted(passwordBuffer);

            this._downloadLoginFile.setEncryptedEntropy(encryptedSecret, key.defaultAddress, this._request.keyLabel);

            // Reset to initial state
            this.$downloadFilePage.classList.remove(DownloadLoginFile.Events.INITIATED);

            window.location.hash = ExportFile.Pages.LOGIN_FILE_DOWNLOAD;
        } else {
            this._reject(new Errors.KeyguardError('Key must be of type Nimiq.Entropy'));
        }
    }

    /**
     * Used to set the password if the key was already decrypted elsewhere.
     * It will disable the login-file-unlock page entirely and update the progress-indicator.
     * @param {string} password
     */
    setPassword(password) {
        if (!password) throw new Errors.KeyguardError('Empty password');
        this._password = password;
        /* eslint-disable no-new */
        new ProgressIndicator(this.$exportFileIntroPage.querySelector('.progress-indicator'), 2, 1);
        new ProgressIndicator(this.$downloadFilePage.querySelector('.progress-indicator'), 2, 2);
        /* eslint-enable no-new */
    }
}

ExportFile.Pages = {
    LOGIN_FILE_INTRO: 'login-file-intro',
    LOGIN_FILE_UNLOCK: 'login-file-unlock',
    LOGIN_FILE_DOWNLOAD: 'login-file-download',
};

ExportFile.Events = {
    KEY_CHANGED: 'key-changed',
};
