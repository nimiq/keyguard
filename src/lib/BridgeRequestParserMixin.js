/* global Nimiq */
/* global Errors */
/* global CONFIG */

/**
 * @template {{}} T
 * @typedef {new (...args: any[]) => T} BridgeRequestParserMixinConstructor;
 */

/**
 * A mixin to add request parsers shared by the bridge requests to a RequestParser class.
 *
 * @template {BridgeRequestParserMixinConstructor<RequestParser>} TBase
 * @param {TBase} clazz
 */
function BridgeRequestParserMixin(clazz) { // eslint-disable-line no-unused-vars
    class Clazz extends clazz {
        /**
         * Looks up a bridge in the bridges known to the Keyguard. All others are rejected.
         *
         * @param {unknown} address - Address of the Nimiq bridge contract
         * @returns {BridgeInfo}
         */
        parseBridge(address) {
            const bridgeAddress = this.parseAddress(address, 'bridge', false);
            const bridge = CONFIG.NIMIQ_BRIDGES.find(
                ({ nimiqBridge }) => Nimiq.Address.fromUserFriendlyAddress(nimiqBridge).equals(bridgeAddress),
            );
            if (!bridge) {
                throw new Errors.InvalidRequestError('bridge is not a known bridge');
            }
            return bridge;
        }

        /**
         * Parses an integer which can be converted to BigInt without loss of precision.
         *
         * @param {unknown} value
         * @param {string} name - name of the property, used in error case only
         * @param {boolean} [allowZero = true]
         * @returns {number}
         */
        parseSafeInteger(value, name, allowZero = true) {
            const parsed = this.parsePositiveInteger(value, allowZero, name);
            if (!Number.isSafeInteger(parsed)) {
                throw new Errors.InvalidRequestError(`${name} exceeds the safe integer limit`);
            }
            return parsed;
        }

        /**
         * @param {unknown} value
         * @returns {number}
         */
        parseValidityStartHeight(value) {
            const height = this.parseSafeInteger(value, 'validityStartHeight');
            // Larger values would silently get truncated when passed to core.
            if (height > 0xffffffff) {
                throw new Errors.InvalidRequestError('validityStartHeight must fit into 32 bits');
            }
            return height;
        }

        /**
         * @param {unknown} value
         * @param {string} name - name of the property, used in error case only
         * @returns {Uint8Array}
         */
        parseByteArray(value, name) {
            if (!(value instanceof Uint8Array)) {
                throw new Errors.InvalidRequestError(`${name} must be a Uint8Array`);
            }
            return value;
        }

        /**
         * Builds a transaction with core, which throws for example on invalid proofs or amounts.
         *
         * @param {() => Nimiq.Transaction} build
         * @returns {Nimiq.Transaction}
         */
        buildTransaction(build) {
            try {
                return build();
            } catch (error) {
                throw new Errors.InvalidRequestError(error instanceof Error ? error : String(error));
            }
        }
    }

    return Clazz;
}
