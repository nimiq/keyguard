/* global Nimiq */
/* global Utf8Tools */

describe('Utf8Tools', () => {
    const ASCII_MESSAGE = 'This message is very nice!';
    const UTF8_MESSAGE = 'Örölö dürülü ❤';

    it('can encode and decode correctly', () => {
        const toolsEncodedAscii = Utf8Tools.stringToUtf8ByteArray(ASCII_MESSAGE);
        const nimiqEncodedAscii = Nimiq.BufferUtils.fromUtf8(ASCII_MESSAGE);
        expect(toolsEncodedAscii).toEqual(nimiqEncodedAscii);

        const toolsEncodedUtf8 = Utf8Tools.stringToUtf8ByteArray(UTF8_MESSAGE);
        const toolsDecodedUtf8 = Utf8Tools.utf8ByteArrayToString(toolsEncodedUtf8);
        expect(toolsDecodedUtf8).toEqual(UTF8_MESSAGE);
    });

    it('can detect valid UTF-8 byte arrays', () => {
        const toolsEncodedUtf8A = Utf8Tools.stringToUtf8ByteArray(ASCII_MESSAGE);
        const toolsEncodedUtf8B = Utf8Tools.stringToUtf8ByteArray(UTF8_MESSAGE);

        const isValidUtf8A = Utf8Tools.isValidUtf8(toolsEncodedUtf8A);
        const isValidUtf8B = Utf8Tools.isValidUtf8(toolsEncodedUtf8B);
        expect(isValidUtf8A).toBe(true);
        expect(isValidUtf8B).toBe(true);

        const invalidUtf8A = toolsEncodedUtf8B.slice(1); // Cut off first element
        const invalidUtf8B = toolsEncodedUtf8B.slice(0, toolsEncodedUtf8B.length - 2); // Cut off last element
        const isInvalidUtf8A = Utf8Tools.isValidUtf8(invalidUtf8A);
        const isInvalidUtf8B = Utf8Tools.isValidUtf8(invalidUtf8B);
        expect(isInvalidUtf8A).toBe(false);
        expect(isInvalidUtf8B).toBe(false);
    });

    it('can detect valid UTF-8 and decode correctly', () => {
        const vectors = [
            {
                data: new Uint8Array([72, 101, 108, 108, 111, 32, 87, 111, 114, 108, 100, 33]),
                isValid: true,
                decoded: 'Hello World!',
            },
            {
                data: new Uint8Array([72, 101, 108, 108, 111, 0, 32, 87, 111, 114, 108, 100, 33]),
                isValid: false,
                decoded: '48656c6c6f0020576f726c6421',
            },
            {
                // eslint-disable-next-line max-len
                data: new Uint8Array(Nimiq.BufferUtils.fromBase64('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACgAAAAAAAAAAAAAAASoAAAA=')),
                isValid: false,
                // eslint-disable-next-line max-len
                decoded: '0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000a0000000000000000000000012a000000',
            },
        ];

        for (const vector of vectors) {
            expect(Utf8Tools.isValidUtf8(vector.data)).toBe(vector.isValid);
            if (vector.isValid) {
                expect(Utf8Tools.utf8ByteArrayToString(vector.data)).toBe(vector.decoded);
            } else {
                expect(Nimiq.BufferUtils.toHex(vector.data)).toBe(vector.decoded);
            }
        }
    });
});
