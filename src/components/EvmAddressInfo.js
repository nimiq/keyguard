class EvmAddressInfo { // eslint-disable-line no-unused-vars
    /**
     * Shows the full address, for cases where sending to a wrong address can not be undone.
     *
     * @param {string} address - With its checksum
     * @param {string} chainName
     */
    constructor(address, chainName) {
        this._address = address;
        this._chainName = chainName;
    }

    /**
     * Inserts this EvmAddressInfo into $el overwriting the original content of $el.
     * @param {HTMLElement} $el
     */
    renderTo($el) {
        $el.classList.add('evm-address-info');

        const $avatar = document.createElement('div');
        $avatar.classList.add('avatar');

        const $label = document.createElement('div');
        $label.classList.add('label');
        $label.textContent = this._chainName;

        const $address = document.createElement('div');
        $address.classList.add('evm-address');
        $address.textContent = this._address;

        $el.replaceChildren($avatar, $label, $address);
    }
}
