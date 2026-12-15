/* global Nimiq */
/* global Key */
/* global KeyStore */
/* global PasswordBox */
/* global Errors */
/* global Utf8Tools */
/* global TopLevelApi */
/* global AddressInfo */

/**
 * @callback BridgeTransactionConfirmation.resolve
 * @param {KeyguardRequest.SignTransactionResult} result
 */

/**
 * The parts shared by the confirmation pages of the bridge requests, which each render their own transaction details.
 */
class BridgeTransactionConfirmation { // eslint-disable-line no-unused-vars
    /**
     * @param {Parsed<KeyguardRequest.SignBridgeLockRequest> | Parsed<KeyguardRequest.SignBridgeReleaseRequest>} request
     * @param {Nimiq.Address | null} expectedSigner - The address the signing key must belong to, if it's known
     * @param {BridgeTransactionConfirmation.resolve} resolve
     * @param {reject} reject
     */
    constructor(request, expectedSigner, resolve, reject) {
        this._transaction = request.transaction;
        this._expectedSigner = expectedSigner;
        this.$el = /** @type {HTMLElement} */ (
            document.getElementById(BridgeTransactionConfirmation.Pages.CONFIRM_TRANSACTION));

        this.$accountDetails = /** @type {HTMLElement} */ (this.$el.querySelector('#account-details'));
        const $closeDetails = /** @type {HTMLButtonElement} */ (this.$accountDetails.querySelector('#close-details'));
        $closeDetails.addEventListener('click', () => this.$el.classList.remove('account-details-open'));

        // Set up password box.
        const $passwordBox = /** @type {HTMLFormElement} */ (this.$el.querySelector('#password-box'));
        this._passwordBox = new PasswordBox($passwordBox, {
            hideInput: !request.keyInfo.encrypted,
            buttonI18nTag: 'passwordbox-confirm-tx',
            minLength: request.keyInfo.hasPin ? Key.PIN_LENGTH : undefined,
        });
        this._passwordBox.on(
            PasswordBox.Events.SUBMIT,
            /** @param {string} [password] */ password => {
                this._onConfirm(request, resolve, reject, password);
            },
        );
    }

    /**
     * @protected
     * @param {string} selector
     * @param {Nimiq.Address} address
     * @param {string} [label]
     * @param {URL} [imageUrl] - Shown instead of the identicon
     */
    _renderNimiqAddress(selector, address, label, imageUrl) {
        const $address = /** @type {HTMLElement} */ (this.$el.querySelector(selector));
        const addressInfo = new AddressInfo({ userFriendlyAddress: address.toUserFriendlyAddress(), label, imageUrl });
        addressInfo.renderTo($address);
        $address.addEventListener('click', () => {
            addressInfo.renderTo(
                /** @type {HTMLElement} */ (this.$accountDetails.querySelector('#details')),
                'detailed',
            );
            this.$el.classList.add('account-details-open');
        });
    }

    /**
     * @private
     * @param {{ keyInfo: KeyInfo, keyPath: string }} request
     * @param {BridgeTransactionConfirmation.resolve} resolve
     * @param {reject} reject
     * @param {string} [password]
     * @returns {Promise<void>}
     */
    async _onConfirm(request, resolve, reject, password) {
        TopLevelApi.setLoading(true);
        const passwordBuf = password ? Utf8Tools.stringToUtf8ByteArray(password) : undefined;
        /** @type {Key?} */
        let key = null;
        try {
            key = await KeyStore.instance.get(request.keyInfo.id, passwordBuf);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            if (errorMessage === 'Invalid key') {
                TopLevelApi.setLoading(false);
                this._passwordBox.onPasswordIncorrect();
                return;
            }
            reject(new Errors.CoreError(error instanceof Error ? error : errorMessage));
            return;
        }
        if (!key) {
            reject(new Errors.KeyNotFoundError());
            return;
        }

        const keyPair = Nimiq.KeyPair.derive(key.derivePrivateKey(request.keyPath));
        try {
            resolve(BridgeTransactionConfirmation.signTransaction(this._transaction, keyPair, this._expectedSigner));
        } catch (error) {
            reject(error instanceof Errors.InvalidRequestError
                ? error
                : new Errors.CoreError(error instanceof Error ? error : String(error)));
        }
    }

    /**
     * @param {Nimiq.Transaction} transaction
     * @param {Nimiq.KeyPair} keyPair
     * @param {Nimiq.Address | null} expectedSigner - The address the signing key must belong to, if it's known
     * @returns {KeyguardRequest.SignTransactionResult}
     */
    static signTransaction(transaction, keyPair, expectedSigner) {
        if (expectedSigner && !keyPair.toAddress().equals(expectedSigner)) {
            throw new Errors.InvalidRequestError('Signer does not match the address in the request');
        }
        transaction.sign(keyPair);
        // A release is signed in its sender data, and its proof is empty. Both end with the signature.
        const signatureProof = transaction.senderType === Nimiq.AccountType.Bridge
            ? transaction.senderData
            : transaction.proof;
        return {
            publicKey: keyPair.publicKey.serialize(),
            signature: signatureProof.slice(-64),
            serializedTx: transaction.serialize(),
        };
    }

    run() {
        // Go to start page
        window.location.hash = BridgeTransactionConfirmation.Pages.CONFIRM_TRANSACTION;
    }
}

BridgeTransactionConfirmation.Pages = {
    CONFIRM_TRANSACTION: 'confirm-bridge-transaction',
};
