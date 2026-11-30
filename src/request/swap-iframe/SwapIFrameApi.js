/* global BitcoinRequestParserMixin */
/* global RequestParser */
/* global Nimiq */
/* global loadNimiq */
/* global BitcoinJS */
/* global BitcoinUtils */
/* global HtlcUtils */
/* global Errors */
/* global Constants */
/* global Key */
/* global OasisSettlementInstructionUtils */
/* global NonPartitionedSessionStorage */
/* global Utf8Tools */
/* global CONFIG */

class SwapIFrameApi extends BitcoinRequestParserMixin(RequestParser) { // eslint-disable-line no-unused-vars
    /**
     * @param {RpcState?} state
     * @param {KeyguardRequest.SignSwapTransactionsRequest} request
     * @returns {Promise<KeyguardRequest.SignSwapTransactionsResult>}
     */
    async signSwapTransactions(state, request) {
        const storageKey = Constants.SWAP_IFRAME_SESSION_STORAGE_KEY_PREFIX + request.swapId;

        const storedData = await NonPartitionedSessionStorage.get(
            storageKey,
            // Received via postMessage, i.e. as structured clone, which is backed by a regular ArrayBuffer.
            /** @type {Uint8Array<ArrayBuffer> | undefined} */ (request.tmpCookieEncryptionKey),
        );
        NonPartitionedSessionStorage.delete(storageKey);

        if (!storedData) throw new Error('No swap stored in SessionStorage');
        if ('newEncryptionKey' in storedData) {
            // Top-level sessionStorage shouldn't ever have to be migrated over to CookieStorage in iframes, see
            // NonPartitionedSessionStorage.get, therefore we don't handle this case here.
            throw new Error('Unexpected: top-level sessionStorage got migrated in iframe.');
        }

        const storedDataJson = Utf8Tools.utf8ByteArrayToString(storedData);
        /** @type {{keys: {
         *     nim: string,
         *     btc: string[],
         *     usdc: string,
         *     usdt: string,
         *     eur: string,
         *     btc_refund?: string,
         * }, request: any}} */
        const { keys: privateKeys, request: storedRawRequest } = (JSON.parse(storedDataJson));

        if (request.fund.type === 'NIM' || request.redeem.type === 'NIM') {
            if (!privateKeys.nim) throw new Error('No NIM key stored in SessionStorage');
            if (privateKeys.nim.length !== 64) throw new Error('Invalid NIM key stored in SessionStorage');
        }

        if (request.fund.type === 'BTC' || request.redeem.type === 'BTC') {
            if (!privateKeys.btc) throw new Error('No BTC key list stored in SessionStorage');
            if (!privateKeys.btc.length) throw new Error('No BTC keys stored in SessionStorage');
            if (privateKeys.btc.some(key => !key)) throw new Error('Empty BTC key stored in SessionStorage');
            if (privateKeys.btc.some(key => key.length !== 64)) {
                throw new Error('Invalid BTC key stored in SessionStorage');
            }
        }

        if (request.fund.type === 'USDC_MATIC' || request.redeem.type === 'USDC_MATIC') {
            if (!privateKeys.usdc) throw new Error('No USDC key stored in SessionStorage');
            if (privateKeys.usdc.length !== 66) throw new Error('Invalid USDC key stored in SessionStorage');
        }

        if (request.fund.type === 'USDT_MATIC' || request.redeem.type === 'USDT_MATIC') {
            if (!privateKeys.usdt) throw new Error('No USDT key stored in SessionStorage');
            if (privateKeys.usdt.length !== 66) throw new Error('Invalid USDT key stored in SessionStorage');
        }

        if (request.redeem.type === 'EUR') {
            if (!privateKeys.eur) throw new Error('No EUR key stored in SessionStorage');
            if (privateKeys.eur.length !== 64) throw new Error('Invalid EUR key stored in SessionStorage');
        }

        // Deserialize stored request
        if (storedRawRequest.fund.type === 'NIM') {
            storedRawRequest.fund.transaction = Nimiq.Transaction.fromPlain(storedRawRequest.fund.transaction);
        }
        if (storedRawRequest.fund.type === 'BTC') {
            // Plainify BTC input script buffers
            for (let i = 0; i < storedRawRequest.fund.inputs.length; i++) {
                const script = storedRawRequest.fund.inputs[i].witnessUtxo.script;
                if (typeof script === 'string') {
                    storedRawRequest.fund.inputs[i].witnessUtxo.script = Nimiq.BufferUtils.fromHex(script);
                } else if (script && script.type === 'Buffer' && Array.isArray(script.data)) {
                    // Swaps stored by Keyguard versions with bitcoinjs-lib 5, where the script was a Buffer, which
                    // JSON.stringify serializes via Buffer#toJSON before the replacer in SignSwap runs. Only needed
                    // for swaps confirmed before and signed after the upgrade was deployed, so can be removed later.
                    storedRawRequest.fund.inputs[i].witnessUtxo.script = new Uint8Array(script.data);
                } else {
                    throw new Error('Invalid BTC input script stored in SessionStorage');
                }
            }
        }
        if (storedRawRequest.redeem.type === 'NIM') {
            storedRawRequest.redeem.transaction = Nimiq.Transaction.fromPlain(storedRawRequest.redeem.transaction);
        }
        /** @type {Parsed<KeyguardRequest.SignSwapRequest>} */
        const storedRequest = storedRawRequest;

        /** @type {Parsed<KeyguardRequest.SignSwapTransactionsRequest>["fund"] | undefined} */
        let fund;

        /** @type {Parsed<KeyguardRequest.SignSwapTransactionsRequest>["redeem"] | undefined} */
        let redeem;

        // Parse request
        if (storedRequest.fund.type !== request.fund.type || storedRequest.redeem.type !== request.redeem.type) {
            throw new Errors.InvalidRequestError('Different swap assets in iframe request than in top-level request');
        }

        if (request.fund.type === 'NIM' && storedRequest.fund.type === 'NIM') {
            const htlcDetails = HtlcUtils.decodeNimHtlcData(request.fund.htlcData);

            if (htlcDetails.refundAddress !== storedRequest.fund.transaction.sender.toUserFriendlyAddress()) {
                throw new Errors.InvalidRequestError('NIM HTLC refund address must be same as sender');
            }

            fund = {
                type: 'NIM',
                htlcDetails,
                htlcData: request.fund.htlcData,
            };
        }

        if (request.redeem.type === 'NIM' && storedRequest.redeem.type === 'NIM') {
            const htlcDetails = HtlcUtils.decodeNimHtlcData(request.redeem.htlcData);

            if (htlcDetails.redeemAddress !== storedRequest.redeem.transaction.recipient.toUserFriendlyAddress()) {
                throw new Errors.InvalidRequestError('NIM HTLC redeem address must be same as recipient');
            }

            redeem = {
                type: 'NIM',
                htlcDetails,
                htlcData: request.redeem.htlcData,
                htlcAddress: this.parseAddress(request.redeem.htlcAddress, 'redeem.htlcAddress', false)
                    .toUserFriendlyAddress(),
            };
        }

        if (request.fund.type === 'BTC' && storedRequest.fund.type === 'BTC') {
            const htlcDetails = HtlcUtils.decodeBtcHtlcScript(request.fund.htlcScript);

            if (htlcDetails.refundAddress !== storedRequest.fund.refundAddress) {
                throw new Errors.InvalidRequestError(
                    'BTC HTLC refund address must be same as given in top-level request',
                );
            }

            const htlcAddress = BitcoinJS.payments.p2wsh({
                witness: [request.fund.htlcScript],
                network: BitcoinUtils.Network,
            }).address;

            if (!htlcAddress) {
                throw new Errors.InvalidRequestError('Cannot derive HTLC address from BTC HTLC script');
            }

            fund = {
                type: 'BTC',
                htlcDetails,
                htlcScript: request.fund.htlcScript,
                htlcAddress,
            };
        }

        if (request.redeem.type === 'BTC' && storedRequest.redeem.type === 'BTC') {
            const htlcDetails = HtlcUtils.decodeBtcHtlcScript(request.redeem.htlcScript);

            if (htlcDetails.redeemAddress !== storedRequest.redeem.output.address) {
                throw new Errors.InvalidRequestError('BTC HTLC redeem address must be same as recipient');
            }

            const outputScript = BitcoinJS.payments.p2wsh({
                witness: [request.redeem.htlcScript],
                network: BitcoinUtils.Network,
            }).output;

            if (!outputScript) {
                throw new Errors.InvalidRequestError('Cannot derive HTLC output script from BTC HTLC script');
            }

            redeem = {
                type: 'BTC',
                htlcDetails,
                htlcScript: request.redeem.htlcScript,
                transactionHash: Nimiq.BufferUtils.toHex(Nimiq.BufferUtils.fromAny(request.redeem.transactionHash)),
                outputIndex: this.parsePositiveInteger(request.redeem.outputIndex),
                outputScript,
            };
        }

        if (request.fund.type === 'EUR' && storedRequest.fund.type === 'EUR') {
            fund = {
                type: 'EUR',
                htlcDetails: {
                    hash: Nimiq.BufferUtils.toHex(Nimiq.BufferUtils.fromAny(request.fund.hash)),
                    timeoutTimestamp: this.parsePositiveInteger(request.fund.timeout, false, 'fund.timeout'),
                },
                htlcId: /** @type {string} */ (this.parseLabel(request.fund.htlcId, false, 'fund.htlcId')),
            };
        }

        if (request.redeem.type === 'EUR' && storedRequest.redeem.type === 'EUR') {
            redeem = {
                type: 'EUR',
                htlcDetails: {
                    hash: Nimiq.BufferUtils.toHex(Nimiq.BufferUtils.fromAny(request.redeem.hash)),
                    timeoutTimestamp: this.parsePositiveInteger(request.redeem.timeout, false, 'redeem.timeout'),
                },
                htlcId: /** @type {string} */ (this.parseLabel(request.redeem.htlcId, false, 'redeem.htlcId')),
            };
        }

        if (!fund || !redeem) {
            throw new Errors.InvalidRequestError('No funding or redeeming data');
        }

        // Verify hash is the same across HTLCs
        const fundingHash = fund.htlcDetails.hash;
        const redeemingHash = redeem.htlcDetails.hash;
        if (fundingHash !== redeemingHash) {
            throw new Errors.InvalidRequestError('HTLC hashes do not match');
        }

        // Validate timeouts of the two contracts
        // The redeem HTLC must have a later timeout than the funding HTLC.
        const fundingTimeout = fund.htlcDetails.timeoutTimestamp;
        const redeemingTimeout = redeem.htlcDetails.timeoutTimestamp;
        const diff = redeemingTimeout - fundingTimeout;

        // Validate that the difference is at least 15 minutes
        if (diff < 15 * 60) {
            throw new Errors.InvalidRequestError(
                'HTLC redeem timeout must be 15 min or more after the funding timeout',
            );
        }

        /** @type {Parsed<KeyguardRequest.SignSwapTransactionsRequest>} */
        const parsedRequest = {
            swapId: request.swapId,
            fund,
            redeem,
        };

        /** @type {KeyguardRequest.SignSwapTransactionsResult} */
        const result = {};

        if (parsedRequest.fund.type === 'NIM' && storedRequest.fund.type === 'NIM') {
            await loadNimiq();

            const privateKey = new Nimiq.PrivateKey(Nimiq.BufferUtils.fromHex(privateKeys.nim));
            const publicKey = Nimiq.PublicKey.derive(privateKey);

            let transaction = storedRequest.fund.transaction;
            transaction = new Nimiq.Transaction(
                transaction.sender, transaction.senderType, transaction.senderData,
                new Nimiq.Address(new Uint8Array(20)), transaction.recipientType, parsedRequest.fund.htlcData,
                transaction.value, transaction.fee,
                transaction.flags, transaction.validityStartHeight, transaction.networkId,
            );

            const signature = Nimiq.Signature.create(privateKey, publicKey, transaction.serializeContent());

            /** @type {KeyguardRequest.SignatureResult} */
            result.nim = {
                publicKey: publicKey.serialize(),
                signature: signature.serialize(),
            };

            if (transaction.senderType === Nimiq.AccountType.Basic) {
                const feePerUnit = Number(transaction.fee) / transaction.serializedSize;
                const fee = BigInt(Math.ceil(feePerUnit * 167)); // 167 = NIM HTLC refunding tx size

                /**
                 * Calculate future ValidityStartHeight for the refund transaction.
                 *
                 * This is not exact, unfortunately. But hopefully close enough. The calculated VSH is always
                 * smaller than it should be (blocks are faster than 1/second on average, time taken between
                 * request creation and this code is subtracted as well). Additionally, if the user's system
                 * clock is off, the resulting VHS will be wrong, too.
                 *
                 * But the watchtower only sends the refund transaction once the timeout _timestamp_ of the swap
                 * has passed, at which point the transaction will still be valid (except if totally wrong because
                 * of system clock).
                 *
                 * If the refund transaction is invalid when it is supposed to be sent, the user can always
                 * trigger a refund manually from the transaction details in the Wallet.
                 */
                const validityStartHeight = Math.max(
                    transaction.validityStartHeight,
                    transaction.validityStartHeight
                        + (parsedRequest.fund.htlcDetails.timeoutTimestamp - Math.round(Date.now() / 1e3)),
                );

                // Create refund transaction
                const refundTransaction = new Nimiq.Transaction(
                    transaction.recipient, Nimiq.AccountType.HTLC, new Uint8Array(0),
                    transaction.sender, Nimiq.AccountType.Basic, new Uint8Array(0),
                    transaction.value - fee, fee,
                    Nimiq.TransactionFlag.None,
                    validityStartHeight,
                    CONFIG.NIMIQ_NETWORK_ID,
                );

                const refundSignature = Nimiq.Signature.create(
                    privateKey,
                    publicKey,
                    refundTransaction.serializeContent(),
                );
                const refundSignatureProof = Nimiq.SignatureProof.singleSig(publicKey, refundSignature);

                const proof = new Nimiq.SerialBuffer(1 + Nimiq.SignatureProof.SINGLE_SIG_SIZE);
                proof.writeUint8(2 /* Nimiq.HashedTimeLockedContract.ProofType.TIMEOUT_RESOLVE */);
                proof.write(refundSignatureProof.serialize());
                refundTransaction.proof = proof;

                result.refundTx = Nimiq.BufferUtils.toHex(refundTransaction.serialize());
            }
        }

        if (parsedRequest.fund.type === 'BTC' && storedRequest.fund.type === 'BTC') {
            const inputs = storedRequest.fund.inputs;

            // Sort inputs by tx hash ASC, then index ASC
            inputs.sort((a, b) => {
                if (a.hash !== b.hash) return a.hash < b.hash ? -1 : 1;
                return a.index - b.index;
            });

            // Construct outputs
            const outputs = [{
                address: parsedRequest.fund.htlcAddress,
                value: storedRequest.fund.recipientOutput.value,
            }];

            // Add change output
            if (storedRequest.fund.changeOutput) {
                // The address is set in SignSwap after password entry.
                if (!storedRequest.fund.changeOutput.address) {
                    throw new Errors.KeyguardError('Missing address in funding change output');
                }

                outputs.push(/** @type {{address: string, value: number}} */ (storedRequest.fund.changeOutput));
            }

            // Sort outputs by value ASC, then address ASC
            outputs.sort((a, b) => (a.value - b.value) || (a.address < b.address ? -1 : 1));

            // Construct transaction
            const psbt = new BitcoinJS.Psbt({ network: BitcoinUtils.Network });

            // Add inputs
            psbt.addInputs(inputs.map(BitcoinUtils.toPsbtInput));
            // Add outputs
            psbt.addOutputs(outputs.map(BitcoinUtils.toPsbtOutput));
            // Set locktime
            if (storedRequest.fund.locktime) {
                psbt.locktime = storedRequest.fund.locktime;
            }

            // Sign
            const keyPairs = privateKeys.btc.map(privateKey => BitcoinJS.ECPair.fromPrivateKey(
                Nimiq.BufferUtils.fromHex(privateKey),
            ));
            for (const keyPair of keyPairs) {
                psbt.signAllInputs(keyPair);
            }

            // Verify that all inputs are signed
            if (!psbt.validateSignaturesOfAllInputs(BitcoinUtils.validateSignature)) {
                throw new Error('Invalid or missing signature(s) for BTC transaction.');
            }

            // Finalize
            psbt.finalizeAllInputs();

            // Extract tx
            const tx = psbt.extractTransaction();

            /** @type {KeyguardRequest.SignedBitcoinTransaction} */
            result.btc = {
                transactionHash: tx.getId(),
                raw: tx.toHex(),
            };

            if (privateKeys.btc_refund && privateKeys.btc_refund.length === 64) {
                const sumInputs = storedRequest.fund.inputs.reduce((sum, input) => sum + input.witnessUtxo.value, 0);
                const sumOutputs = storedRequest.fund.recipientOutput.value + (storedRequest.fund.changeOutput
                    ? storedRequest.fund.changeOutput.value
                    : 0);
                const feePerUnit = (sumInputs - sumOutputs) / tx.weight();
                const fee = Math.ceil(feePerUnit * 540); // 540 = BTC HTLC refunding tx weight units

                const htlcAddress = parsedRequest.fund.htlcAddress;
                const htlcScript = /** @type {Uint8Array} */ (BitcoinJS.payments.p2wsh({
                    witness: [parsedRequest.fund.htlcScript],
                    network: BitcoinUtils.Network,
                }).output);

                // Construct refund transaction
                const refundPsbt = new BitcoinJS.Psbt({ network: BitcoinUtils.Network });

                // Add HTLC UTXO as input
                refundPsbt.addInput({
                    hash: tx.getId(),
                    index: outputs.findIndex(output => output.address === htlcAddress),
                    witnessUtxo: {
                        script: htlcScript,
                        value: BigInt(storedRequest.fund.recipientOutput.value),
                    },
                    witnessScript: parsedRequest.fund.htlcScript,
                });

                // Add refund output
                refundPsbt.addOutput({
                    address: storedRequest.fund.refundAddress,
                    value: BigInt(storedRequest.fund.recipientOutput.value - fee),
                });

                // The timeoutTimestamp we parse from the BTC HTLC script is forwarded one hour
                // (because the timeout in the script itself is set back one hour, because the BTC
                // network only accepts locktimes that are at least one hour old). So we need to
                // remove this added hour before using it as the transaction's locktime.
                refundPsbt.locktime = parsedRequest.fund.htlcDetails.timeoutTimestamp - (60 * 60) + 1;
                // Signal to use locktime, but to not opt into replace-by-fee
                refundPsbt.setInputSequence(0, 0xfffffffe);

                // Sign
                const refundKeyPair = BitcoinJS.ECPair.fromPrivateKey(
                    Nimiq.BufferUtils.fromHex(privateKeys.btc_refund),
                );
                refundPsbt.signInput(0, refundKeyPair);

                // Verify that all inputs are signed
                if (!refundPsbt.validateSignaturesOfAllInputs(BitcoinUtils.validateSignature)) {
                    throw new Error('Invalid or missing signature(s) for BTC transaction.');
                }

                // Finalize (with custom logic for the HTLC)
                refundPsbt.finalizeInput(0, (
                    /** @type {number} */ inputIndex,
                    /** @type {BitcoinJSTypes.PsbtInput} */ input,
                    /* script, isSegwit, isP2SH, isP2WSH */
                ) => {
                    if (!input.partialSig) {
                        throw new Errors.KeyguardError('UNEXPECTED: Input does not have a partial signature');
                    }

                    if (!input.witnessScript) {
                        throw new Errors.KeyguardError('UNEXPECTED: Input does not have a witnessScript');
                    }

                    const witnessBytes = BitcoinJS.script.fromASM([
                        Nimiq.BufferUtils.toHex(input.partialSig[0].signature),
                        Nimiq.BufferUtils.toHex(input.partialSig[0].pubkey),
                        'OP_0', // OP_0 (false) activates the refund branch in the HTLC script
                        Nimiq.BufferUtils.toHex(input.witnessScript),
                    ].join(' '));

                    const witnessStack = BitcoinJS.script.toStack(witnessBytes);

                    return {
                        finalScriptSig: undefined,
                        finalScriptWitness: HtlcUtils.witnessStackToScriptWitness(witnessStack),
                    };
                });

                result.refundTx = refundPsbt.extractTransaction().toHex();
            }
        }

        if (parsedRequest.fund.type === 'EUR' && storedRequest.fund.type === 'EUR') {
            // Nothing to do for funding EUR
            result.eur = '';
        }

        if (parsedRequest.redeem.type === 'NIM' && storedRequest.redeem.type === 'NIM') {
            await loadNimiq();

            const privateKey = new Nimiq.PrivateKey(Nimiq.BufferUtils.fromHex(privateKeys.nim));
            const publicKey = Nimiq.PublicKey.derive(privateKey);

            const transaction = Nimiq.Transaction.fromPlain({
                ...storedRequest.redeem.transaction.toPlain(),
                sender: parsedRequest.redeem.htlcAddress,
            });

            const signature = Nimiq.Signature.create(privateKey, publicKey, transaction.serializeContent());

            /** @type {KeyguardRequest.SignatureResult} */
            result.nim = {
                publicKey: publicKey.serialize(),
                signature: signature.serialize(),
            };
        }

        if (parsedRequest.redeem.type === 'BTC' && storedRequest.redeem.type === 'BTC') {
            const inputs = [{
                hash: parsedRequest.redeem.transactionHash,
                index: parsedRequest.redeem.outputIndex,
                witnessUtxo: {
                    script: parsedRequest.redeem.outputScript,
                    value: storedRequest.redeem.input.witnessUtxo.value,
                },
                witnessScript: parsedRequest.redeem.htlcScript,
            }];

            // The address is set in SignSwap after password entry.
            if (!storedRequest.redeem.output.address) {
                throw new Errors.KeyguardError('Missing address in redeem output');
            }
            const output = /** @type {{address: string, value: number}} */ (storedRequest.redeem.output);

            // Construct transaction
            const psbt = new BitcoinJS.Psbt({ network: BitcoinUtils.Network });

            // Add inputs
            psbt.addInputs(inputs.map(BitcoinUtils.toPsbtInput));
            // Add outputs
            psbt.addOutput(BitcoinUtils.toPsbtOutput(output));

            // Sign
            const keyPair = BitcoinJS.ECPair.fromPrivateKey(
                Nimiq.BufferUtils.fromHex(privateKeys.btc[0]),
            );
            psbt.signInput(0, keyPair);

            // Verify that all inputs are signed
            if (!psbt.validateSignaturesOfAllInputs(BitcoinUtils.validateSignature)) {
                throw new Error('Invalid or missing signature(s) for BTC transaction.');
            }

            // Finalize (with custom logic for the HTLC)
            psbt.finalizeInput(0, (
                /** @type {number} */ inputIndex,
                /** @type {BitcoinJSTypes.PsbtInput} */ input,
                /* script, isSegwit, isP2SH, isP2WSH */
            ) => {
                if (!input.partialSig) {
                    throw new Errors.KeyguardError('UNEXPECTED: Input does not have a partial signature');
                }

                if (!input.witnessScript) {
                    throw new Errors.KeyguardError('UNEXPECTED: Input does not have a witnessScript');
                }

                const witnessBytes = BitcoinJS.script.fromASM([
                    Nimiq.BufferUtils.toHex(input.partialSig[0].signature),
                    Nimiq.BufferUtils.toHex(input.partialSig[0].pubkey),
                    // Use zero-bytes as a dummy secret, required for signing
                    '0000000000000000000000000000000000000000000000000000000000000000',
                    'OP_1', // OP_1 (true) activates the redeem branch in the HTLC script
                    Nimiq.BufferUtils.toHex(input.witnessScript),
                ].join(' '));

                const witnessStack = BitcoinJS.script.toStack(witnessBytes);

                return {
                    finalScriptSig: undefined,
                    finalScriptWitness: HtlcUtils.witnessStackToScriptWitness(witnessStack),
                };
            });

            // Extract tx
            const tx = psbt.extractTransaction();

            /** @type {KeyguardRequest.SignedBitcoinTransaction} */
            result.btc = {
                transactionHash: tx.getId(),
                raw: tx.toHex(),
            };
        }

        if (parsedRequest.redeem.type === 'EUR' && storedRequest.redeem.type === 'EUR') {
            await loadNimiq();

            // Create and sign a JWS of the settlement instructions
            const privateKey = new Nimiq.PrivateKey(Nimiq.BufferUtils.fromHex(privateKeys.eur));
            const key = new Key(privateKey);

            /** @type {KeyguardRequest.SettlementInstruction} */
            const settlement = {
                ...storedRequest.redeem.settlement,
                contractId: parsedRequest.redeem.htlcId,
            };

            if (settlement.type === 'sepa') {
                // Remove spaces from IBAN
                settlement.recipient.iban = settlement.recipient.iban.replace(/\s/g, '');
            }

            result.eur = OasisSettlementInstructionUtils.signSettlementInstruction(key, 'm', settlement);
        }

        return result;
    }
}
