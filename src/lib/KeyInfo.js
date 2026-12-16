/* global Nimiq */

// eslint-disable-next-line no-unused-vars
class KeyInfo {
    /**
     * @param {string} id
     * @param {Nimiq.Secret.Type} type
     * @param {boolean} hasPin
     * @param {Uint8Array} defaultAddress
     */
    constructor(id, type, hasPin, defaultAddress) {
        /** @private */
        this._id = id;
        /** @private */
        this._type = type;
        /** @private */
        this._hasPin = hasPin;
        /** @private */
        this._defaultAddress = new Nimiq.Address(defaultAddress);
        /**
         * @description Used for distinguishing pre-migration accountInfo from regular keyInfo
         * @type {boolean}
         */
        this.useLegacyStore = false;
    }

    /**
     * @type {string}
     */
    get id() {
        return this._id;
    }

    /**
     * @type {Nimiq.Secret.Type}
     */
    get type() {
        return this._type;
    }

    /**
     * @type {boolean}
     */
    get hasPin() {
        return this._hasPin;
    }

    /** @type {Nimiq.Address} */
    get defaultAddress() {
        return this._defaultAddress;
    }

    /**
     * @returns {KeyguardRequest.KeyInfoObject}
     */
    toObject() {
        return {
            id: this.id,
            type: this.type,
            hasPin: this.hasPin,
        };
    }

    /**
     * @param {KeyguardRequest.KeyInfoObject} obj
     * @param {Uint8Array} defaultAddress
     * @returns {KeyInfo}
     */
    static fromObject(obj, defaultAddress) {
        return new KeyInfo(obj.id, obj.type, obj.hasPin, defaultAddress);
    }

    /**
     * @param {unknown} other
     * @returns {other is KeyInfo}
     */
    equals(other) {
        return other instanceof KeyInfo
            && this.id === other.id
            && this.type === other.type
            && this.hasPin === other.hasPin
            && this.useLegacyStore === other.useLegacyStore
            && this.defaultAddress.equals(other.defaultAddress);
    }
}
