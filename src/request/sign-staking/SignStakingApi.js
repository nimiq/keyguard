/* global TopLevelApi */
/* global SignStaking */
/* global Errors */
/* global Nimiq */

/** @extends {TopLevelApi<KeyguardRequest.SignStakingRequest>} */
class SignStakingApi extends TopLevelApi { // eslint-disable-line no-unused-vars
    /**
     * @param {KeyguardRequest.SignStakingRequest} request
     * @returns {Promise<Parsed<KeyguardRequest.SignStakingRequest>>}
     */
    async parseRequest(request) {
        if (!request) {
            throw new Errors.InvalidRequestError('request is required');
        }

        /** @type {Parsed<KeyguardRequest.SignStakingRequest>} */
        const parsedRequest = {};
        parsedRequest.appName = this.parseAppName(request.appName);
        parsedRequest.keyInfo = await this.parseKeyId(request.keyId);
        parsedRequest.keyLabel = this.parseLabel(request.keyLabel);
        parsedRequest.keyPath = this.parsePath(request.keyPath, 'keyPath');
        parsedRequest.senderLabel = this.parseLabel(request.senderLabel);
        parsedRequest.recipientLabel = this.parseLabel(request.recipientLabel);

        parsedRequest.transactions = this.parseStakingTransaction(request.transaction);
        parsedRequest.plain = parsedRequest.transactions.map(tx => tx.toPlain());

        if (parsedRequest.plain.length > 2) {
            throw new Errors.InvalidRequestError('Only a maximum of two transactions are allowed in a single request');
        }

        if (parsedRequest.plain.length === 2) {
            const firstType = parsedRequest.plain[0].data && parsedRequest.plain[0].data.type;
            const secondSenderType = parsedRequest.plain[1].senderData && parsedRequest.plain[1].senderData.type;

            const isUnstakeFlow = firstType === 'retire-stake'
                && (!secondSenderType || secondSenderType === 'remove-stake');

            if (!isUnstakeFlow) {
                throw new Errors.InvalidRequestError(
                    'Two-transaction requests must be retire-stake + remove-stake',
                );
            }
        }

        if (request.validatorAddress) {
            parsedRequest.validatorAddress = this.parseAddress(request.validatorAddress, 'validatorAddress', false);
        }

        if (request.validatorImageUrl) {
            parsedRequest.validatorImageUrl = this._parseUrl(request.validatorImageUrl, 'validatorImageUrl');
        }

        if (request.fromValidatorAddress) {
            parsedRequest.fromValidatorAddress = this.parseAddress(
                request.fromValidatorAddress,
                'fromValidatorAddress',
                false,
            );
        }

        if (request.fromValidatorImageUrl) {
            parsedRequest.fromValidatorImageUrl = this._parseUrl(
                request.fromValidatorImageUrl,
                'fromValidatorImageUrl',
            );
        }

        if (request.amount) {
            parsedRequest.amount = this.parseNonNegativeFiniteNumber(request.amount, true, 'amount');
        }

        return parsedRequest;
    }

    /**
     * Checks that the given layout is valid
     * @param {unknown} transactions
     * @returns {Nimiq.Transaction[]}
     */
    parseStakingTransaction(transactions) {
        if (!transactions) {
            throw new Errors.InvalidRequestError('transaction is required');
        }

        if (!Array.isArray(transactions)) {
            transactions = [transactions];
        }

        if (/** @type {any[]} */ (transactions).length === 0) {
            throw new Errors.InvalidRequestError('transaction must not be empty');
        }

        const txs = /** @type {any[]} */ (transactions).map(transaction => {
            if (!(transaction instanceof Uint8Array)) {
                throw new Errors.InvalidRequestError('transaction must be a Uint8Array');
            }
            const tx = Nimiq.Transaction.fromAny(Nimiq.BufferUtils.toHex(transaction));

            if (tx.senderType !== Nimiq.AccountType.Staking && tx.recipientType !== Nimiq.AccountType.Staking) {
                throw new Errors.InvalidRequestError('transaction must be a staking transaction');
            }
            this.checkAccountTypes(tx);

            // Parsing the transaction does not validate any of it's fields.
            // TODO: Validate all fields like tx.verify() would?

            return tx;
        });

        return txs;
    }

    get Handler() {
        return SignStaking;
    }
}
