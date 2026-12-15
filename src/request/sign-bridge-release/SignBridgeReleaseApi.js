/* global Nimiq */
/* global TopLevelApi */
/* global BridgeRequestParserMixin */
/* global BridgeUtils */
/* global SignBridgeRelease */
/* global Errors */
/* global CONFIG */

class SignBridgeReleaseApi extends BridgeRequestParserMixin(TopLevelApi) { // eslint-disable-line no-unused-vars
    /**
     * @param {KeyguardRequest.SignBridgeReleaseRequest} request
     * @returns {Promise<Parsed<KeyguardRequest.SignBridgeReleaseRequest>>}
     */
    async parseRequest(request) {
        if (!request) {
            throw new Errors.InvalidRequestError('request is required');
        }

        /** @type {Parsed<KeyguardRequest.SignBridgeReleaseRequest>} */
        const parsedRequest = {};
        parsedRequest.appName = this.parseAppName(request.appName);
        parsedRequest.keyInfo = await this.parseKeyId(request.keyId);
        parsedRequest.keyLabel = this.parseLabel(request.keyLabel);
        parsedRequest.keyPath = this.parsePath(request.keyPath, 'keyPath');
        parsedRequest.recipientLabel = this.parseLabel(request.recipientLabel);
        parsedRequest.bridge = this.parseBridge(request.bridge);
        parsedRequest.transaction = this._createReleaseTransaction(request, parsedRequest.bridge);

        return parsedRequest;
    }

    /**
     * Checks the burn record like the bridge contract does, apart from the checks that depend on the state of the
     * blockchain: the order of the nonce, and the proof against the state of the oracle.
     *
     * @private
     * @param {KeyguardRequest.SignBridgeReleaseRequest} request
     * @param {BridgeInfo} bridge
     * @returns {Nimiq.Transaction}
     */
    _createReleaseTransaction(request, bridge) {
        const bridgeAddress = Nimiq.Address.fromUserFriendlyAddress(bridge.nimiqBridge);
        const recipient = this.parseAddress(request.recipient, 'recipient', false);

        const burnRecord = this.parseByteArray(request.burnRecord, 'burnRecord');
        const burn = BridgeUtils.decodeBurnRecord(burnRecord);
        if (burn.evmBridge.toLowerCase() !== bridge.evmBridge.toLowerCase()
            || burn.evmChainId !== BigInt(bridge.evmChainId)
            || !burn.nimiqBridge.equals(bridgeAddress)) {
            throw new Errors.InvalidRequestError('burnRecord does not match the bridge');
        }
        if (!burn.target.equals(recipient)) {
            throw new Errors.InvalidRequestError('burnRecord does not match the recipient');
        }
        if (burn.nonce < 1 || burn.nonce > BridgeUtils.MAX_NONCE) {
            throw new Errors.InvalidRequestError('burnRecord contains an invalid nonce');
        }
        if (burn.amount > Number.MAX_SAFE_INTEGER) {
            throw new Errors.InvalidRequestError('burnRecord contains an invalid amount');
        }

        const fee = BigInt(this.parseSafeInteger(request.fee, 'fee'));
        if (fee >= burn.amount) {
            throw new Errors.InvalidRequestError('fee must be smaller than the burned amount');
        }
        const merkleProof = this.parseByteArray(request.merkleProof, 'merkleProof');
        const oracleStateIndex = BigInt(this.parseSafeInteger(request.oracleStateIndex, 'oracleStateIndex'));
        const validityStartHeight = this.parseValidityStartHeight(request.validityStartHeight);

        return this.buildTransaction(() => Nimiq.TransactionBuilder.newBridgeRelease(
            bridgeAddress,
            recipient,
            burnRecord,
            merkleProof,
            oracleStateIndex,
            burn.amount - fee,
            fee,
            validityStartHeight,
            CONFIG.NIMIQ_NETWORK_ID,
        ));
    }

    get Handler() {
        return SignBridgeRelease;
    }
}
