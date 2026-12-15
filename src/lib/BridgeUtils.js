/* global Nimiq */
/* global Errors */

/**
 * The data formats of the NIM bridge, see docs/bridge-architecture.md in github.com/nimiq/interoperability.
 */
class BridgeUtils { // eslint-disable-line no-unused-vars
    /**
     * Encodes the data of a lock, which the EVM bridge contract reads the mint from:
     * nonce (u64) ++ recipient (20) ++ EVM chain id (u64) ++ EVM bridge (20), all big-endian.
     *
     * @param {{ nonce: number, evmRecipient: string, evmChainId: number, evmBridge: string }} lock
     * @returns {Uint8Array}
     */
    static encodeLockData(lock) {
        const data = new Uint8Array(BridgeUtils.LOCK_DATA_LENGTH);
        const view = new DataView(data.buffer);
        view.setBigUint64(0, BigInt(lock.nonce));
        data.set(Nimiq.BufferUtils.fromHex(lock.evmRecipient.substring(2)), 8);
        view.setBigUint64(28, BigInt(lock.evmChainId));
        data.set(Nimiq.BufferUtils.fromHex(lock.evmBridge.substring(2)), 36);
        return data;
    }

    /**
     * Decodes the record of a burn, which the Nimiq bridge contract reads the release from:
     * source contract (20) ++ target (20) ++ nonce (u256) ++ amount (u256) ++ EVM chain id (u256) ++ Nimiq bridge (20),
     * all big-endian.
     *
     * @param {Uint8Array} record
     * @returns {{
     *     evmBridge: string,
     *     target: Nimiq.Address,
     *     nonce: bigint,
     *     amount: bigint,
     *     evmChainId: bigint,
     *     nimiqBridge: Nimiq.Address,
     * }}
     */
    static decodeBurnRecord(record) {
        if (record.length !== BridgeUtils.BURN_RECORD_LENGTH) {
            throw new Errors.InvalidRequestError(`burnRecord must be ${BridgeUtils.BURN_RECORD_LENGTH} bytes`);
        }
        return {
            evmBridge: BridgeUtils._toHex(record.subarray(0, 20)),
            target: new Nimiq.Address(record.slice(20, 40)),
            nonce: BigInt(BridgeUtils._toHex(record.subarray(40, 72))),
            amount: BigInt(BridgeUtils._toHex(record.subarray(72, 104))),
            evmChainId: BigInt(BridgeUtils._toHex(record.subarray(104, 136))),
            nimiqBridge: new Nimiq.Address(record.slice(136, 156)),
        };
    }

    /**
     * @private
     * @param {Uint8Array} bytes
     * @returns {string}
     */
    static _toHex(bytes) {
        return `0x${Nimiq.BufferUtils.toHex(bytes)}`;
    }
}

BridgeUtils.LOCK_DATA_LENGTH = 56;
BridgeUtils.BURN_RECORD_LENGTH = 156;
BridgeUtils.MAX_NONCE = BigInt('0xffffffffffffffff');
