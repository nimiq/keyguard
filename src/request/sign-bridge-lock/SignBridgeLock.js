/* global Nimiq */
/* global BridgeTransactionConfirmation */
/* global EvmAddressInfo */
/* global NumberFormatting */
/* global I18n */
/* global lunasToCoins */

class SignBridgeLock extends BridgeTransactionConfirmation { // eslint-disable-line no-unused-vars
    /**
     * @param {Parsed<KeyguardRequest.SignBridgeLockRequest>} request
     * @param {BridgeTransactionConfirmation.resolve} resolve
     * @param {reject} reject
     */
    constructor(request, resolve, reject) {
        const { transaction, bridge } = request;
        // The owner of a vesting contract is not known to the Keyguard. If the signer is not the owner, the network
        // rejects the transaction.
        const expectedSigner = transaction.senderType === Nimiq.AccountType.Basic ? transaction.sender : null;
        super(request, expectedSigner, resolve, reject);

        const $headline = /** @type {HTMLElement} */ (this.$el.querySelector('#headline'));
        $headline.textContent = I18n.translatePhrase('sign-bridge-lock-heading', { chain: bridge.evmChainName });

        this._renderNimiqAddress('.accounts .sender', transaction.sender, request.senderLabel);
        const $recipient = /** @type {HTMLElement} */ (this.$el.querySelector('.accounts .recipient'));
        new EvmAddressInfo(request.evmRecipient, bridge.evmChainName).renderTo($recipient);

        const $value = /** @type {HTMLElement} */ (this.$el.querySelector('#value'));
        $value.textContent = NumberFormatting.formatNumber(lunasToCoins(Number(transaction.value)));
        if (transaction.fee > 0) {
            const $fee = /** @type {HTMLElement} */ (this.$el.querySelector('#fee'));
            $fee.textContent = NumberFormatting.formatNumber(lunasToCoins(Number(transaction.fee)));
            const $feeSection = /** @type {HTMLElement} */ (this.$el.querySelector('.fee-section'));
            $feeSection.classList.remove('display-none');
        }
    }
}
