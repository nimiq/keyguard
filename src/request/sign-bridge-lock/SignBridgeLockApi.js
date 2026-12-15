/* global Nimiq */
/* global TopLevelApi */
/* global PolygonRequestParserMixin */
/* global BridgeRequestParserMixin */
/* global BridgeUtils */
/* global SignBridgeLock */
/* global Errors */
/* global CONFIG */

// eslint-disable-next-line no-unused-vars
class SignBridgeLockApi extends BridgeRequestParserMixin(PolygonRequestParserMixin(TopLevelApi)) {
    /**
     * @param {KeyguardRequest.SignBridgeLockRequest} request
     * @returns {Promise<Parsed<KeyguardRequest.SignBridgeLockRequest>>}
     */
    async parseRequest(request) {
        if (!request) {
            throw new Errors.InvalidRequestError('request is required');
        }

        /** @type {Parsed<KeyguardRequest.SignBridgeLockRequest>} */
        const parsedRequest = {};
        parsedRequest.appName = this.parseAppName(request.appName);
        parsedRequest.keyInfo = await this.parseKeyId(request.keyId);
        parsedRequest.keyLabel = this.parseLabel(request.keyLabel);
        parsedRequest.keyPath = this.parsePath(request.keyPath, 'keyPath');
        parsedRequest.senderLabel = this.parseLabel(request.senderLabel);

        const bridge = this.parseBridge(request.bridge);
        parsedRequest.bridge = bridge;
        if (request.evmChainId !== bridge.evmChainId) {
            throw new Errors.InvalidRequestError('evmChainId does not match the bridge');
        }
        const evmBridge = this.parseChecksummedPolygonAddress(request.evmBridge, 'evmBridge');
        if (evmBridge.toLowerCase() !== bridge.evmBridge.toLowerCase()) {
            throw new Errors.InvalidRequestError('evmBridge does not match the bridge');
        }

        parsedRequest.evmRecipient = this.parseChecksummedPolygonAddress(request.evmRecipient, 'evmRecipient');
        if (/^0x0+$/.test(parsedRequest.evmRecipient) || parsedRequest.evmRecipient === evmBridge) {
            // No one could ever mint for these addresses.
            throw new Errors.InvalidRequestError('evmRecipient must not be the zero address or the evmBridge');
        }

        parsedRequest.transaction = this._createLockTransaction(request, bridge, parsedRequest.evmRecipient);

        return parsedRequest;
    }

    /**
     * @private
     * @param {KeyguardRequest.SignBridgeLockRequest} request
     * @param {BridgeInfo} bridge
     * @param {string} evmRecipient
     * @returns {Nimiq.Transaction}
     */
    _createLockTransaction(request, bridge, evmRecipient) {
        const sender = this.parseAddress(request.sender, 'sender', false);
        const senderType = request.senderType === undefined ? Nimiq.AccountType.Basic : request.senderType;
        if (senderType !== Nimiq.AccountType.Basic && senderType !== Nimiq.AccountType.Vesting) {
            throw new Errors.InvalidRequestError('Invalid sender type');
        }
        const bridgeAddress = Nimiq.Address.fromUserFriendlyAddress(bridge.nimiqBridge);
        if (sender.equals(bridgeAddress)) {
            throw new Errors.InvalidRequestError('Sender and recipient must not match');
        }

        const data = BridgeUtils.encodeLockData({
            nonce: this.parseSafeInteger(request.nonce, 'nonce', /* allowZero */ false),
            evmRecipient,
            evmChainId: bridge.evmChainId,
            evmBridge: bridge.evmBridge,
        });
        const value = BigInt(this.parseSafeInteger(request.value, 'value', /* allowZero */ false));
        const fee = BigInt(this.parseSafeInteger(request.fee, 'fee'));
        const validityStartHeight = this.parseValidityStartHeight(request.validityStartHeight);

        return this.buildTransaction(() => (senderType === Nimiq.AccountType.Basic
            ? Nimiq.TransactionBuilder.newBridgeDeposit(
                sender,
                bridgeAddress,
                data,
                value,
                fee,
                validityStartHeight,
                CONFIG.NIMIQ_NETWORK_ID,
            )
            // The TransactionBuilder only supports deposits from basic accounts.
            : new Nimiq.Transaction(
                sender,
                senderType,
                new Uint8Array(0),
                bridgeAddress,
                Nimiq.AccountType.Bridge,
                data,
                value,
                fee,
                Nimiq.TransactionFlag.None,
                validityStartHeight,
                CONFIG.NIMIQ_NETWORK_ID,
            )));
    }

    get Handler() {
        return SignBridgeLock;
    }
}
