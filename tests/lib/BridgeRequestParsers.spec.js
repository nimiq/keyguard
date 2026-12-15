/* global Nimiq */
/* global Errors */
/* global BridgeUtils */
/* global BridgeTransactionConfirmation */
/* global SignBridgeLockApi */
/* global SignBridgeReleaseApi */
/* global SignTransactionApi */
/* global SignStakingApi */
/* global Dummy */

describe('Bridge request parsers', () => {
    // The bridge of config.local.js
    const BRIDGE = 'NQ14 9A8H KP90 QAB9 C0U3 FE4D 7B61 YRDL S6DA';
    const EVM_BRIDGE = '0xb2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2';
    // Bridge contracts are enabled from this version on, which core doesn't support on all networks yet.
    const BRIDGE_PROTOCOL_VERSION = 3;
    const EVM_RECIPIENT = '0x8ba1f109551bD432803012645Ac136ddd64DBA72';

    // The release of python-bridge-tool/tests/vectors/burn-vectors.json in github.com/nimiq/interoperability
    const RELEASE_PRIVATE_KEY = '135a06c2fac777832dc59e53558bce0f135e6cb5112aabfdca354567b782ba10';
    const RELEASE_RECIPIENT = 'NQ89 4K8G Y6PD 8VCJ 2FCC L0H3 53NH QCNB X76H';
    const BURN_RECORD = (
        'b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b224d10f9aed4759213d8ca022328ed1c32cbf1cd10000000000000000'
        + '000000000000000000000000000000000000000000000001000000000000000000000000000000000000000000000000'
        + '00000000002625a000000000000000000000000000000000000000000000000000000000000138824a9119dd20c29696'
        + '03837b88d3acc1fe5b4d19aa'
    );
    const MERKLE_PROOF = (
        '0305010805636b8179c1f023b1af823cb4b0dc93b63611d5fa9c7fd0938dfddee5f9b653d036ff4999d6f6c4f94957ae'
        + 'c7bb420556c4bb9ace769eca720f8a58f7de679a592b8d6add21f55d3c06ade19d3f889127fe1e5d3433c069dee51a21'
        + 'e080b335fe45655a8ffc4ab08b0fb41ba71c7e0eddeabf026cf44dadbda32148cd71383f7ae460d942f611c030849079'
        + '13a6fb82aee81fcadf08ebaa307a3f7af1ff2fd115'
    );
    const RELEASE_TRANSACTION = (
        '014a9119dd20c2969603837b88d3acc1fe5b4d19aa05a6039c01b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b224d1'
        + '0f9aed4759213d8ca022328ed1c32cbf1cd1000000000000000000000000000000000000000000000000000000000000'
        + '000100000000000000000000000000000000000000000000000000000000002625a00000000000000000000000000000'
        + '0000000000000000000000000000000138824a9119dd20c2969603837b88d3acc1fe5b4d19aa0305010805636b8179c1'
        + 'f023b1af823cb4b0dc93b63611d5fa9c7fd0938dfddee5f9b653d036ff4999d6f6c4f94957aec7bb420556c4bb9ace76'
        + '9eca720f8a58f7de679a592b8d6add21f55d3c06ade19d3f889127fe1e5d3433c069dee51a21e080b335fe45655a8ffc'
        + '4ab08b0fb41ba71c7e0eddeabf026cf44dadbda32148cd71383f7ae460d942f611c03084907913a6fb82aee81fcadf08'
        + 'ebaa307a3f7af1ff2fd11508000d4db02fdb8fce98d4cac996d58f0bf9492b3d6b5694996db5be40372536524d009e1c'
        + 'e61dee7c843de5807526f62756f39c02a3e6aac361d03550ce8a2b03c64ce0e45c30556593374fdf8aa1161a226de72c'
        + '211debc0fa0ec2e9b1d966fc0a0124d10f9aed4759213d8ca022328ed1c32cbf1cd1000000000000002621b800000000'
        + '000003e800000009050000'
    );

    beforeEach(async () => {
        await Dummy.Utils.createDummyKeyStore();
    });

    afterEach(async () => {
        await Dummy.Utils.deleteDummyKeyStore();
    });

    /** @param {string} address @returns {Uint8Array} */
    function addressBytes(address) {
        return Nimiq.Address.fromString(address).serialize();
    }

    /**
     * The constructor of the request APIs refuses to run in a frame, which the tests run in. The parser methods don't
     * depend on it.
     * @param {{ prototype: { parseRequest: (request: any) => Promise<any> } }} api
     * @param {Record<string, unknown>} request
     * @returns {Promise<any>}
     */
    async function parse(api, request) {
        return Object.create(api.prototype).parseRequest({
            appName: 'Test',
            keyId: Dummy.keyInfos()[0].id,
            keyPath: 'm/44\'/242\'/0\'/0\'',
            ...request,
        });
    }

    /**
     * @param {Promise<unknown>} parsing
     * @param {string} expectedMessagePart - To make sure that the request is rejected for the expected reason
     */
    async function expectInvalidRequest(parsing, expectedMessagePart) {
        let error = null;
        try {
            await parsing;
        } catch (e) {
            error = /** @type {Error} */ (e);
        }
        expect(error instanceof Errors.InvalidRequestError).withContext(expectedMessagePart).toBe(true);
        expect(error ? error.message : null).toContain(expectedMessagePart);
    }

    /** @param {Record<string, unknown>} [overrides] @returns {Record<string, unknown>} */
    function lockRequest(overrides = {}) {
        return {
            sender: addressBytes(RELEASE_RECIPIENT),
            bridge: addressBytes(BRIDGE),
            evmChainId: 80002,
            evmBridge: EVM_BRIDGE,
            evmRecipient: EVM_RECIPIENT,
            nonce: 258,
            value: 1234500000,
            fee: 138,
            validityStartHeight: 42,
            ...overrides,
        };
    }

    /** @param {Record<string, unknown>} [overrides] @returns {Record<string, unknown>} */
    function releaseRequest(overrides = {}) {
        return {
            bridge: addressBytes(BRIDGE),
            recipient: addressBytes(RELEASE_RECIPIENT),
            burnRecord: Nimiq.BufferUtils.fromHex(BURN_RECORD),
            merkleProof: Nimiq.BufferUtils.fromHex(MERKLE_PROOF),
            oracleStateIndex: 8,
            fee: 1000,
            validityStartHeight: 9,
            ...overrides,
        };
    }

    /**
     * @param {number} start
     * @param {string} hex
     * @returns {Uint8Array} - The burn record with the bytes from start replaced
     */
    function changedBurnRecord(start, hex) {
        const record = Nimiq.BufferUtils.fromHex(BURN_RECORD);
        record.set(Nimiq.BufferUtils.fromHex(hex), start);
        return record;
    }

    describe('of sign-bridge-lock', () => {
        it('builds the lock transaction', async () => {
            const { transaction, bridge, evmRecipient } = await parse(SignBridgeLockApi, lockRequest());

            expect(Nimiq.BufferUtils.toHex(transaction.data)).toBe(
                '0000000000000102' // nonce
                + '8ba1f109551bd432803012645ac136ddd64dba72' // recipient
                + '0000000000013882' // chain id
                + 'b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2', // bridge
            );
            expect(transaction.sender.toUserFriendlyAddress()).toBe(RELEASE_RECIPIENT);
            expect(transaction.senderType).toBe(Nimiq.AccountType.Basic);
            expect(transaction.recipient.toUserFriendlyAddress()).toBe(BRIDGE);
            expect(transaction.recipientType).toBe(Nimiq.AccountType.Bridge);
            expect(transaction.value).toBe(BigInt(1234500000));
            expect(transaction.fee).toBe(BigInt(138));
            expect(transaction.flags).toBe(Nimiq.TransactionFlag.None);
            expect(transaction.validityStartHeight).toBe(42);
            expect(bridge.evmChainName).toBe('Polygon Amoy');
            expect(evmRecipient).toBe(EVM_RECIPIENT);
        });

        it('encodes large numbers in the lock data', () => {
            const data = BridgeUtils.encodeLockData({
                nonce: Number.MAX_SAFE_INTEGER,
                evmRecipient: EVM_RECIPIENT,
                evmChainId: 2 ** 32 + 1,
                evmBridge: EVM_BRIDGE,
            });
            expect(data.length).toBe(56);
            expect(Nimiq.BufferUtils.toHex(data.slice(0, 8))).toBe('001fffffffffffff');
            expect(Nimiq.BufferUtils.toHex(data.slice(28, 36))).toBe('0000000100000001');
        });

        for (const type of /** @type {const} */ (['Basic', 'Vesting'])) {
            it(`signs valid locks from ${type} accounts`, async () => {
                const keyPair = Nimiq.KeyPair.derive(Nimiq.PrivateKey.fromHex(RELEASE_PRIVATE_KEY));
                const { transaction } = await parse(SignBridgeLockApi, lockRequest({
                    senderType: Nimiq.AccountType[type],
                }));
                const result = BridgeTransactionConfirmation.signTransaction(
                    transaction,
                    keyPair,
                    type === 'Basic' ? transaction.sender : null,
                );

                const signed = Nimiq.Transaction.deserialize(result.serializedTx);
                expect(() => signed.verify(BRIDGE_PROTOCOL_VERSION, 5)).not.toThrow();
                expect(signed.senderType).toBe(Nimiq.AccountType[type]);
                expect(signed.recipientType).toBe(Nimiq.AccountType.Bridge);
                expect(signed.data.length).toBe(56);
                expect(keyPair.publicKey.verify(
                    Nimiq.Signature.deserialize(result.signature),
                    signed.serializeContent(),
                )).toBe(true);
                expect(result.publicKey).toEqual(keyPair.publicKey.serialize());
            });
        }

        it('does not sign with a key of another address', async () => {
            const { transaction } = await parse(SignBridgeLockApi, lockRequest());
            const otherKeyPair = Nimiq.KeyPair.generate();
            expect(() => BridgeTransactionConfirmation.signTransaction(transaction, otherKeyPair, transaction.sender))
                .toThrowError(Errors.InvalidRequestError, 'Signer does not match the address in the request');
        });

        it('rejects invalid requests', async () => {
            /** @type {Array<[Record<string, unknown>, string]>} */
            const cases = [
                [{ bridge: addressBytes(RELEASE_RECIPIENT) }, 'bridge is not a known bridge'],
                [{ evmChainId: 137 }, 'evmChainId'],
                [{ evmChainId: '80002' }, 'evmChainId'],
                [{ evmBridge: EVM_RECIPIENT }, 'evmBridge does not match'],
                [{ evmBridge: undefined }, 'evmBridge'],
                [{ evmRecipient: undefined }, 'evmRecipient'],
                [{ evmRecipient: EVM_RECIPIENT.slice(0, -1) }, 'evmRecipient'],
                [{ evmRecipient: EVM_RECIPIENT.replace('bD', 'Bd') }, 'evmRecipient'], // Wrong checksum
                [{ evmRecipient: `0x${'0'.repeat(40)}` }, 'zero address'],
                [{ evmRecipient: EVM_BRIDGE }, 'evmBridge'],
                [{ nonce: 0 }, 'nonce'],
                [{ nonce: 1.5 }, 'nonce'],
                [{ nonce: 2 ** 53 }, 'nonce'],
                [{ nonce: undefined }, 'nonce'],
                [{ value: 0 }, 'value'],
                [{ value: -1 }, 'value'],
                [{ value: 2 ** 53 }, 'value'],
                [{ fee: 0.5 }, 'fee'],
                [{ fee: undefined }, 'fee'],
                [{ validityStartHeight: undefined }, 'validityStartHeight'],
                [{ validityStartHeight: 2 ** 32 }, 'validityStartHeight'],
                [{ sender: addressBytes(BRIDGE) }, 'must not match'],
                [{ senderType: Nimiq.AccountType.HTLC }, 'Invalid sender type'],
                [{ senderType: Nimiq.AccountType.Bridge }, 'Invalid sender type'],
            ];
            for (const [overrides, message] of cases) {
                await expectInvalidRequest(parse(SignBridgeLockApi, lockRequest(overrides)), message);
            }
        });
    });

    describe('of sign-bridge-release', () => {
        it('signs the same transaction as the reference implementation', async () => {
            const keyPair = Nimiq.KeyPair.derive(Nimiq.PrivateKey.fromHex(RELEASE_PRIVATE_KEY));
            const { transaction } = await parse(SignBridgeReleaseApi, releaseRequest());
            expect(transaction.value).toBe(BigInt(2499000));
            expect(transaction.fee).toBe(BigInt(1000));
            expect(transaction.recipient.toUserFriendlyAddress()).toBe(RELEASE_RECIPIENT);

            const result = BridgeTransactionConfirmation.signTransaction(transaction, keyPair, transaction.recipient);
            expect(Nimiq.BufferUtils.toHex(result.serializedTx)).toBe(RELEASE_TRANSACTION);
            const signed = Nimiq.Transaction.deserialize(result.serializedTx);
            expect(() => signed.verify(BRIDGE_PROTOCOL_VERSION, 5)).not.toThrow();
            expect(RELEASE_TRANSACTION).toContain(Nimiq.BufferUtils.toHex(result.signature));
            expect(result.signature.length).toBe(64);
        });

        it('does not sign with a key of another address', async () => {
            const { transaction } = await parse(SignBridgeReleaseApi, releaseRequest());
            expect(() => BridgeTransactionConfirmation.signTransaction(
                transaction,
                Nimiq.KeyPair.generate(),
                transaction.recipient,
            )).toThrowError(Errors.InvalidRequestError, 'Signer does not match the address in the request');
        });

        it('rejects invalid requests', async () => {
            /** @type {Array<[Record<string, unknown>, string]>} */
            const cases = [
                [{ bridge: addressBytes(RELEASE_RECIPIENT) }, 'bridge is not a known bridge'],
                [{ burnRecord: undefined }, 'burnRecord'],
                [{ burnRecord: Nimiq.BufferUtils.fromHex(BURN_RECORD).slice(1) }, 'burnRecord must be 156 bytes'],
                [{ burnRecord: changedBurnRecord(0, 'c3') }, 'burnRecord does not match the bridge'],
                [{ burnRecord: changedBurnRecord(20, 'ff') }, 'burnRecord does not match the recipient'],
                [{ burnRecord: changedBurnRecord(71, '00') }, 'invalid nonce'],
                [{ burnRecord: changedBurnRecord(63, '01') }, 'invalid nonce'], // 2 ** 64 + 1
                [{ burnRecord: changedBurnRecord(72, '01') }, 'invalid amount'],
                [{ burnRecord: changedBurnRecord(104, '01') }, 'burnRecord does not match the bridge'], // Chain id
                [{ burnRecord: changedBurnRecord(155, '00') }, 'burnRecord does not match the bridge'],
                [{ recipient: addressBytes(BRIDGE) }, 'burnRecord does not match the recipient'],
                [{ fee: 2500000 }, 'fee must be smaller'],
                [{ fee: -1 }, 'fee'],
                [{ merkleProof: undefined }, 'merkleProof'],
                [{ merkleProof: new Uint8Array(0) }, ''],
                [{ merkleProof: Nimiq.BufferUtils.fromHex(`${MERKLE_PROOF}00`) }, ''],
                [{ oracleStateIndex: -1 }, 'oracleStateIndex'],
                [{ oracleStateIndex: undefined }, 'oracleStateIndex'],
                [{ validityStartHeight: 2 ** 32 }, 'validityStartHeight'],
            ];
            for (const [overrides, message] of cases) {
                await expectInvalidRequest(parse(SignBridgeReleaseApi, releaseRequest(overrides)), message);
            }
        });
    });

    describe('of the generic transaction requests', () => {
        it('reject serialized bridge transactions', async () => {
            const { transaction: lock } = await parse(SignBridgeLockApi, lockRequest());
            const { transaction: release } = await parse(SignBridgeReleaseApi, releaseRequest());

            await expectInvalidRequest(
                parse(SignTransactionApi, { transactions: [lock.serialize()] }),
                'Invalid recipient type',
            );
            await expectInvalidRequest(
                parse(SignTransactionApi, { transactions: [release.serialize()] }),
                'Invalid sender type',
            );
            await expectInvalidRequest(
                parse(SignStakingApi, { transaction: lock.serialize() }),
                'must be a staking transaction',
            );
        });

        it('reject transactions between staking and bridge contracts', async () => {
            const transaction = new Nimiq.Transaction(
                Nimiq.Address.fromString(BRIDGE),
                Nimiq.AccountType.Bridge,
                new Uint8Array(0),
                new Nimiq.Address(new Uint8Array(20)),
                Nimiq.AccountType.Staking,
                new Uint8Array(0),
                BigInt(1),
                BigInt(0),
                Nimiq.TransactionFlag.None,
                1,
                5,
            );
            await expectInvalidRequest(
                parse(SignStakingApi, { transaction: transaction.serialize() }),
                'Invalid sender type',
            );
        });
    });
});
