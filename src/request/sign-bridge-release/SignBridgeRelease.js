/* global BridgeTransactionConfirmation */
/* global NumberFormatting */
/* global I18n */
/* global lunasToCoins */

class SignBridgeRelease extends BridgeTransactionConfirmation { // eslint-disable-line no-unused-vars
    /**
     * @param {Parsed<KeyguardRequest.SignBridgeReleaseRequest>} request
     * @param {BridgeTransactionConfirmation.resolve} resolve
     * @param {reject} reject
     */
    constructor(request, resolve, reject) {
        const { transaction, bridge } = request;
        super(request, /* expectedSigner */ transaction.recipient, resolve, reject);

        const $headline = /** @type {HTMLElement} */ (this.$el.querySelector('#headline'));
        $headline.textContent = I18n.translatePhrase('sign-bridge-release-heading', { chain: bridge.evmChainName });

        this._renderNimiqAddress(
            '.accounts .sender',
            transaction.sender,
            I18n.translatePhrase('sign-bridge-release-sender'),
            new URL('../../assets/icons/bridge.svg', window.location.href),
        );
        this._renderNimiqAddress('.accounts .recipient', transaction.recipient, request.recipientLabel);

        const $value = /** @type {HTMLElement} */ (this.$el.querySelector('#value'));
        $value.textContent = NumberFormatting.formatNumber(lunasToCoins(Number(transaction.value)));
        if (transaction.fee > 0) {
            const $feeSection = /** @type {HTMLElement} */ (this.$el.querySelector('.fee-section'));
            $feeSection.textContent = I18n.translatePhrase('sign-bridge-release-fee', {
                fee: NumberFormatting.formatNumber(lunasToCoins(Number(transaction.fee))),
                amount: NumberFormatting.formatNumber(lunasToCoins(Number(transaction.value + transaction.fee))),
            });
            $feeSection.classList.remove('display-none');
        }
    }
}
