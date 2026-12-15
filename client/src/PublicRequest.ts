import * as Nimiq from '@nimiq/core';
import { KeyguardCommand } from './KeyguardCommand';

export type ObjectType = {
    [key: string]: any;
};

// Returns B if T and B have same keys. Ignores modifiers (readonly, optional)
export type Is<T, B> = keyof T extends keyof B ? keyof B extends keyof T ? B : never : never;
export type Transform<T, K extends keyof T, E> = Omit<T, K> & E;

// Base types for Requests
export type BasicRequest = {
    appName: string,
};

export type SingleKeyResult = {
    keyId: string;
    keyType: Nimiq.Secret.Type;
    keyLabel?: string;
    addresses: Array<{
        keyPath: string,
        address: Uint8Array,
    }>;
    fileExported: boolean;
    wordsExported: boolean;
    backupCodesExported: boolean;
    bitcoinXPub?: string;
    polygonAddresses?: Array<{
        address: string,
        keyPath: string,
    }>;
    tmpCookieEncryptionKey?: Uint8Array;
};

export type TransactionInfo = {
    senderLabel?: string,
    sender: Uint8Array,
    senderType: Nimiq.AccountType,
    senderData?: Uint8Array,
    recipient: Uint8Array,
    recipientType?: Nimiq.AccountType,
    recipientData?: Uint8Array,
    value: number,
    fee: number,
    validityStartHeight: number,
    flags?: number,
};

export type TransactionInfoWithKeyPath = TransactionInfo & { keyPath: string };

export enum BitcoinTransactionInputType {
    STANDARD = 'standard',
    HTLC_REDEEM = 'htlc-redeem',
    HTLC_REFUND = 'htlc-refund',
}

export type BitcoinTransactionInput = {
    keyPath: string,
    transactionHash: string,
    outputIndex: number,
    outputScript: string,
    value: number,
} & ({
    type?: BitcoinTransactionInputType.STANDARD,
} | {
    type: BitcoinTransactionInputType.HTLC_REDEEM | BitcoinTransactionInputType.HTLC_REFUND,
    witnessScript: string,
    sequence?: number,
});

export type BitcoinTransactionOutput = {
    address: string,
    value: number,
    label?: string,
};

export type BitcoinTransactionChangeOutput = {
    keyPath: string, // We require a key path for the change output to make sure that this output goes to the same key.
    address?: string, // An address can still be passed in and will be checked against the derived address.
    value: number,
};

export type BitcoinTransactionInfo = {
    inputs: BitcoinTransactionInput[],
    recipientOutput: BitcoinTransactionOutput,
    changeOutput?: BitcoinTransactionChangeOutput,
    locktime?: number,
};

export type SignTransactionRequestLayout = 'standard' | 'checkout' | 'cashlink' | 'switch-validator' | 'unstaking';
export type SignMultisigTransactionRequestLayout = 'standard';
export type SignBtcTransactionRequestLayout = 'standard' | 'checkout';

// Specific Requests

export type CreateRequest = BasicRequest & {
    defaultKeyPath: string,
    enableBackArrow?: boolean,
    bitcoinXPubPath: string,
    polygonAccountPath: string,
};

export type DeriveAddressRequest = SimpleRequest & {
    baseKeyPath: string
    indicesToDerive: string[],
};

export type DeriveAddressesRequest = {
    keyId: string,
    paths: string[],
    tmpCookieEncryptionKey?: Uint8Array,
};

export type EmptyRequest = null;

export type ImportRequest = BasicRequest & {
    requestedKeyPaths: string[],
    isKeyLost?: boolean,
    enableBackArrow?: boolean,
    wordsOnly?: boolean,
    bitcoinXPubPath: string,
    polygonAccountPath: string,
};

export type ResetPasswordRequest = ImportRequest & {
    expectedKeyId: string,
};

export type ReleaseKeyRequest = {
    keyId: string,
    shouldBeRemoved: boolean,
};

export type RemoveKeyRequest = BasicRequest & {
    keyId: string,
    keyLabel: string,
};

export type SignatureResult = {
    publicKey: Uint8Array,
    signature: Uint8Array,
};

export type SimpleRequest = BasicRequest & {
    keyId: string,
    keyLabel?: string,
};

export type ExportRequest = SimpleRequest & {
    fileOnly?: boolean,
    wordsOnly?: boolean,
    backupCodesOnly?: boolean,
};

export type ExportResult = {
    fileExported: boolean,
    wordsExported: boolean,
    backupCodesExported: boolean,
};

type SignTransactionRequestCommon = SimpleRequest & TransactionInfoWithKeyPath;

// Standard layout supports both single and multiple transactions
export type SignTransactionRequestStandard = ((
    // Legacy request type for a single transaction
    SignTransactionRequestCommon & {
        recipientLabel?: string,
    }
) | (
    // New request type for a single transaction. senderLabel and recipientLabel are supported.
    SimpleRequest & {
        keyPath: string,
        senderLabel?: string,
        recipientLabel?: string,
        transactions: [Omit<TransactionInfo, 'senderLabel'> | Uint8Array],
    }
) | (
    // New request type for multiple transactions. senderLabel and recipientLabel are not supported.
    SimpleRequest & {
        keyPath: string,
        transactions: Array<Omit<TransactionInfo, 'senderLabel'> | Uint8Array>,
    }
)) & {
    layout?: 'standard',
};

export type SignTransactionRequestCheckout = SignTransactionRequestCommon & {
    layout: 'checkout',
    shopOrigin: string,
    shopLogoUrl?: string,
    time?: number,
    expires?: number,
    fiatCurrency?: string,
    fiatAmount?: number,
    vendorMarkup?: number,
};

export type SignTransactionRequestCashlink = SignTransactionRequestCommon & {
    layout: 'cashlink',
    cashlinkMessage?: string,
};

export type SignTransactionRequestSwitchValidator = SimpleRequest & {
    layout: 'switch-validator',
    keyPath: string,
    // Exactly two transactions in order: set-active-stake then update-staker. Enforced by
    // the Keyguard at parse time. Mixed TransactionInfo / Uint8Array entries are allowed.
    transactions: Array<Omit<TransactionInfo, 'senderLabel'> | Uint8Array>,
    // In a switch-validator request, senderLabel and recipientLabel name the validators, and stakerLabel names the user
    // address the stake belongs to.
    senderLabel?: string,
    recipientLabel?: string,
    stakerLabel?: string,
    validatorImageUrl?: string,
    fromValidatorAddress: string,
    fromValidatorImageUrl?: string,
};

export type SignTransactionRequestUnstaking = SimpleRequest & {
    layout: 'unstaking',
    keyPath: string,
    // Exactly three transactions in order: set-active-stake, retire-stake, remove-stake.
    // Enforced by the Keyguard at parse time. Mixed TransactionInfo / Uint8Array entries are allowed.
    transactions: Array<Omit<TransactionInfo, 'senderLabel'> | Uint8Array>,
    senderLabel?: string,
    recipientLabel?: string,
    validatorAddress: string,
    validatorImageUrl?: string,
};

export type SignTransactionRequest
    = SignTransactionRequestStandard
    | SignTransactionRequestCheckout
    | SignTransactionRequestCashlink
    | SignTransactionRequestSwitchValidator
    | SignTransactionRequestUnstaking;

export type MultisigConfig = {
    /**
     * The public keys of all n potential signers of a k of n multisig. So notably, these are not pre-aggregated public
     * keys over signer combinations, but the original public keys. This also means that the Keyguard's multisig support
     * is currently limited to k of n multisigs, where each combination of signers which can sign together has identical
     * size k. Arbitrary public key combinations, for example of varying size or varying overlap, are not supported.
     */
    publicKeys: Uint8Array[],
    /** The k of n potential signers involved in signing this transaction. */
    signers: Array<{
        publicKey: Uint8Array,
        /** The commitments shared by the signer. Must be at least 2 for musig2. */
        commitments: Uint8Array[],
    }>,
    /**
     * The signing state returned for my own signer by the create-multisig-commitments request (round 1). The Keyguard
     * derives the secrets for my own commitments from it. Commitment secrets are not accepted from the caller.
     */
    state: Uint8Array,
    userName?: string,
};

/**
 * Round 1 of signing a multisig transaction: creates the commitments of the selected key for signing the given
 * transaction. The returned state must be passed to the sign-multisig-transaction request in round 2, together with
 * the commitments of all signers. Each state can be used to sign only once (repeating the identical request is
 * allowed), and expires after 7 days. If the signing session needs to be restarted, for example because a co-signer
 * changed, create new commitments.
 */
export type CreateMultisigCommitmentsRequest = SimpleRequest & TransactionInfo & {
    keyPath: string,
    keyLabel: string,
    recipientLabel?: string,
    multisigConfig: {
        /** The public keys of all n potential signers of the k of n multisig, see MultisigConfig. */
        publicKeys: Uint8Array[],
        /** The number k of signers of the k of n multisig. */
        numberOfSigners: number,
        userName?: string,
    },
};

export type MultisigCommitmentsResult = {
    publicKey: Uint8Array,
    /** The commitments of the selected key, to share with the co-signers. */
    commitments: Uint8Array[],
    /** Opaque, non-secret state to pass back with the sign-multisig-transaction request. */
    state: Uint8Array,
};

export type SignMultisigTransactionRequestCommon = Transform<
    SignTransactionRequestCommon,
    'keyLabel',
    Required<Pick<SignTransactionRequestCommon, 'keyLabel'>>
> & {
    multisigConfig: MultisigConfig,
};

export type SignMultisigTransactionRequestStandard = SignMultisigTransactionRequestCommon & {
    layout?: 'standard',
    recipientLabel?: string,
};

export type SignMultisigTransactionRequest
    = SignMultisigTransactionRequestStandard;

export type SignStakingRequest = SimpleRequest & {
    keyPath: string,
    transaction: Uint8Array | Uint8Array[], // An array is only allowed for retire_stake + remove_stake transactions
    senderLabel?: string,
    recipientLabel?: string,
    validatorAddress?: string,
    validatorImageUrl?: string,
    fromValidatorAddress?: string,
    fromValidatorImageUrl?: string,
    amount?: number,
};

/**
 * Locks NIM in a bridge contract, to be minted as wrapped NIM on an EVM chain. The Keyguard can not check the nonce,
 * and a lock with a wrong one can lose its NIM.
 */
export type SignBridgeLockRequest = SimpleRequest & {
    keyPath: string,
    sender: Uint8Array,
    senderType?: Nimiq.AccountType.Basic | Nimiq.AccountType.Vesting, // Defaults to basic
    senderLabel?: string,
    bridge: Uint8Array, // Must be one of the bridges known to the Keyguard
    evmChainId: number,
    evmBridge: string, // The bridge contract on the EVM chain
    evmRecipient: string, // The only address that can mint the wrapped NIM
    nonce: number, // The next mint nonce of the evmRecipient
    value: number,
    fee: number,
    validityStartHeight: number,
};

/**
 * Releases NIM from a bridge contract, against the proof that wrapped NIM were burned on an EVM chain. The released
 * amount is read from the burn record, and the fee is deducted from it.
 */
export type SignBridgeReleaseRequest = SimpleRequest & {
    keyPath: string,
    bridge: Uint8Array, // Must be one of the bridges known to the Keyguard
    recipient: Uint8Array, // The target of the burn, which has to sign the release
    recipientLabel?: string,
    burnRecord: Uint8Array, // source contract ++ data of the burn, as committed to by the bridge's oracle
    merkleProof: Uint8Array, // Serialized AnyMerkleProof
    oracleStateIndex: number,
    fee: number,
    validityStartHeight: number,
};

export type SignBtcTransactionRequestStandard = SimpleRequest & BitcoinTransactionInfo & {
    layout?: 'standard',
};

export type SignBtcTransactionRequestCheckout = SimpleRequest & BitcoinTransactionInfo & {
    layout: 'checkout',
    shopOrigin: string,
    shopLogoUrl?: string,
    time?: number,
    expires?: number,
    fiatCurrency?: string,
    fiatAmount?: number,
    vendorMarkup?: number,
};

export type SignBtcTransactionRequest
    = SignBtcTransactionRequestStandard
    | SignBtcTransactionRequestCheckout;

/**
 * A gasless USDC or USDT0 transfer on Polygon through the GaslessTransfer contract, see
 * https://github.com/NimiqToolbox/gas-abstraction. Amounts are in the token's smallest unit (6 decimals). Amounts and
 * fees must not be above `Number.MAX_SAFE_INTEGER`.
 */
export type PolygonGaslessTransfer = {
    token: string,
    from: string,
    to: string,
    amount: string, // decimal string
    fee: string, // decimal string, the relay's fee quote
    relay: string, // the relay address from the fee quote, which selects the GaslessTransfer contract
    /**
     * The intent nonce, a decimal string. It identifies the payment: every version of a payment (e.g. re-signed with a
     * higher fee) keeps it, so that at most one version executes. For a new payment, it is the sender's current
     * `nonces(from)` in the GaslessTransfer contract that the `relay` works with, read on-chain right before, and only
     * once the sender's previous payment is decided. The Keyguard does not know about earlier versions of a payment.
     * To sign a new version, keep its `nonce`, `token`, `to` and `relay`, request it only after checking on-chain that
     * the nonce is still unused (`nonces(from)` is not above it), and before using the result check that its deadline
     * is not earlier than the previous version's, for example with `checkCorrection` of `@nimiq/gasless-sdk`.
     */
    nonce: string,
};

/**
 * A signed transfer intent.
 */
export type PolygonGaslessTransferRequest = PolygonGaslessTransfer & {
    deadline: string, // unix seconds, decimal string
};

/**
 * A signed permit, v is 27 or 28.
 */
export type PolygonTokenPermit = {
    mode: 'permit',
    v: number,
    r: string,
    s: string,
};

type SignPolygonTransactionRequestCommon = Omit<SimpleRequest, 'keyLabel'> & {
    keyLabel: string,
    keyPath: string,
};

export type SignPolygonGaslessTransferRequest = SignPolygonTransactionRequestCommon & {
    operation?: 'transfer',
    request: PolygonGaslessTransfer,
    /**
     * The sender's current permit nonce in the token contract (`nonces(from)`).
     */
    tokenNonce: number,
    recipientLabel?: string,
};

export type SignPolygonTransactionRequest = SignPolygonGaslessTransferRequest;

export type MockSettlementInstruction = {
    type: 'mock',
    contractId: string,
};

export type SepaSettlementInstruction = {
    type: 'sepa',
    contractId: string,
    recipient: {
        name: string,
        iban: string,
        bic: string,
    },
};

export type SettlementInstruction = MockSettlementInstruction | SepaSettlementInstruction;

export type SignSwapRequestLayout = 'standard' | 'slider';

export type KycProvider = 'TEN31 Pass';

export type SignSwapRequestCommon = SimpleRequest & {
    swapId: string,
    fund: (
        {type: 'NIM'}
        & Omit<TransactionInfoWithKeyPath,
            | 'recipient' // Only known in second step (in swap-iframe), derived from htlcData
            | 'recipientType' // Must be HTLC
            | 'recipientLabel' // Not used
            | 'data' // Only known in second step (in swap-iframe)
            | 'flags' // Must be CONTRACT_CREATION
        >
        & { senderLabel: string }
    ) | (
        {type: 'BTC'}
        & Transform<BitcoinTransactionInfo, 'recipientOutput', {
            recipientOutput: Omit<BitcoinTransactionOutput,
                | 'address' // Only known in second step (in swap-iframe), derived from htlcScript
                | 'label' // Not used
            >,
            refundKeyPath: string, // To validate that we own the HTLC script's refund address
        }>
    ) | (
        {type: 'USDC_MATIC' | 'USDT_MATIC'}
        & {
            keyPath: string,
            request: {
                from: string,
                amount: string,
                fee: string,
            },
        }
    ) | (
        {type: 'EUR'}
        & {
            amount: number,
            fee: number,
            bankLabel?: string,
            // bankLogoUrl?: string,
            // bankColor?: string,
        }
    ),
    redeem: (
        {type: 'NIM'}
        & Omit<TransactionInfoWithKeyPath,
            | 'sender' // Only known in second step (in swap-iframe)
            | 'senderType' // Must be HTLC
            | 'senderLabel' // Not used
            | 'recipientType' // Must be BASIC (can only redeem to signer address)
            | 'flags' // Must be NONE, as it cannot be CONTRACT_CREATION
        >
        & { recipientLabel: string }
    ) | (
        {type: 'BTC'}
        & {
            input: Omit<BitcoinTransactionInput, // Only allow one input (the HTLC UTXO)
                | 'transactionHash' // Only known in second step (in swap-iframe)
                | 'outputIndex' // Only known in second step (in swap-iframe)
                | 'outputScript' // Only known in second step (in swap-iframe), derived from htlcScript
                | 'witnessScript' // Only known in second step (in swap-iframe)
                | 'type' // Must be 'htlc-redeem'
            >,
            output: BitcoinTransactionChangeOutput,
        }
    ) | (
        {type: 'USDC_MATIC' | 'USDT_MATIC'}
        & {
            keyPath: string,
            request: {
                from: string,
                fee: string,
            },
            amount: number, // The amount the user receives: the HTLC amount minus the fee
        }
    ) | (
        {type: 'EUR'}
        & {
            keyPath: string,
            // A SettlementInstruction contains a `type`, so cannot be in the
            // root of the object (it conflicts with the 'EUR' type).
            settlement: Omit<SettlementInstruction, 'contractId'>,
            amount: number,
            fee: number,
            bankLabel?: string,
            // bankLogoUrl?: string,
            // bankColor?: string,
        }
    ),

    // Data needed for display
    fiatCurrency: string,
    fundingFiatRate: number,
    redeemingFiatRate: number,
    fundFees: { // In the currency that gets funded
        processing: number,
        redeeming: number,
    },
    redeemFees: { // In the currency that gets redeemed
        funding: number,
        processing: number,
    },
    serviceSwapFee: number, // Luna, Sats or USDC/T-units, depending which one gets funded

    // Optional KYC info for swapping at higher limits.
    // KYC-enabled swaps facilitated by S3/Fastspot require an s3GrantToken and swaps from or to Euro via OASIS
    // additionally require a clearing or settlement specific oasisGrantToken.
    kyc?: {
        provider: KycProvider,
        s3GrantToken: string,
        oasisGrantToken?: string,
    };
};

export type SignSwapRequestStandard = SignSwapRequestCommon & {
    layout: 'standard',
};

export type SignSwapRequestSlider = SignSwapRequestCommon & {
    layout: 'slider',
    direction: 'left-to-right' | 'right-to-left',
    nimiqAddresses: Array<{
        address: string,
        balance: number, // Luna
    }>,
    bitcoinAccount: {
        balance: number, // Sats
    },
    polygonAddresses: Array<{
        address: string,
        usdcBalance: number, // smallest unit of USDC (= 0.000001 USDC)
        usdtBalance: number, // smallest unit of USDT (= 0.000001 USDT)
    }>,
};

export type SignSwapRequest = SignSwapRequestStandard | SignSwapRequestSlider;

export type SignSwapResult = SimpleResult & {
    eurPubKey?: string,
    tmpCookieEncryptionKey?: Uint8Array;
};

// Used in swap-iframe
export type SignSwapTransactionsRequest = {
    swapId: string,
    fund: {
        type: 'NIM'
        htlcData: Uint8Array,
    } | {
        type: 'BTC',
        htlcScript: Uint8Array,
    } | {
        type: 'USDC_MATIC' | 'USDT_MATIC',
        htlcData: string,
    } | {
        type: 'EUR',
        hash: string,
        timeout: number,
        htlcId: string,
    },
    redeem: {
        type: 'NIM',
        htlcData: Uint8Array,
        htlcAddress: string,
    } | {
        type: 'BTC',
        htlcScript: Uint8Array,
        transactionHash: string,
        outputIndex: number;
    } | {
        type: 'USDC_MATIC' | 'USDT_MATIC',
        hash: string,
        timeout: number,
        htlcId: string,
    } | {
        type: 'EUR',
        hash: string,
        timeout: number,
        htlcId: string,
    },
    tmpCookieEncryptionKey?: Uint8Array;
};

export type SignMessageRequest = SimpleRequest & {
    keyPath: string,
    message: Uint8Array | string,
    // `signer` is the address, because Keyguard would otherwise only be able to display it after decryption.
    // The Keyguard validates that the `keyPath` generates this address, before signing the message.
    signer: Uint8Array,
    signerLabel: string,
};

export type DeriveBtcXPubRequest = SimpleRequest & {
    bitcoinXPubPath: string,
};

export type DeriveBtcXPubResult = {
    bitcoinXPub: string,
};

export type DerivePolygonAddressRequest = SimpleRequest & {
    polygonAccountPath: string,
};

export type DerivePolygonAddressResult = {
    polygonAddresses: Array<{
        address: string,
        keyPath: string,
    }>,
};

export type ConnectRequest = SimpleRequest & {
    appLogoUrl: string,
    requestedKeyPaths: string[],
    challenge: string,
    // permissions: KeyguardCommand[],
};

export type ConnectResult = {
    signatures: SignatureResult[],
};

// Request unions

export type RedirectRequest
    = CreateRequest
    | DeriveAddressRequest
    | ExportRequest
    | ImportRequest
    | RemoveKeyRequest
    | SignMessageRequest
    | ConnectRequest
    | SignTransactionRequest
    | SignStakingRequest
    | SignBridgeLockRequest
    | SignBridgeReleaseRequest
    | SignBtcTransactionRequest
    | SignPolygonTransactionRequest
    | CreateMultisigCommitmentsRequest
    | SignMultisigTransactionRequest
    | SimpleRequest
    | DeriveBtcXPubRequest
    | DerivePolygonAddressRequest
    | SignSwapRequest;

export type IFrameRequest
    = EmptyRequest
    | DeriveAddressesRequest
    | ReleaseKeyRequest
    | SignSwapTransactionsRequest;

export type Request = RedirectRequest | IFrameRequest;

// Base types for Results

export type KeyInfoObject = {
    id: string;
    type: Nimiq.Secret.Type;
    hasPin: boolean;
};

export type LegacyKeyInfoObject = KeyInfoObject & {
    legacyAccount: {
        label: string,
        address: Uint8Array,
    };
};

// Specific Results

export type DerivedAddress = {
    address: Uint8Array,
    keyPath: string,
};
export type KeyResult = SingleKeyResult[];
export type ListResult = KeyInfoObject[];
export type ListLegacyResult = LegacyKeyInfoObject[];
export type SignTransactionResult = SignatureResult & {
    serializedTx: Uint8Array,
};
export type SignStakingResult = SignatureResult & {
    transaction: Uint8Array,
};
export type SimpleResult = { success: boolean };
export type SignedBitcoinTransaction = {
    transactionHash: string,
    raw: string,
};
/**
 * The signed gasless transfer, in the shape of the relay's POST /v1/transfer body. The token authorization never gets
 * persisted or logged by the Keyguard; callers should neither.
 */
export type SignedPolygonGaslessTransfer = {
    request: PolygonGaslessTransferRequest,
    signature: string, // 65 bytes hex, over the GaslessTransfer typed data, which includes the authorization
    authorization: PolygonTokenPermit,
};
export type SignedPolygonTransaction = SignedPolygonGaslessTransfer;
export type SignSwapTransactionsResult = {
    nim?: SignatureResult,
    btc?: SignedBitcoinTransaction,
    usdc?: SignedPolygonTransaction,
    usdt?: SignedPolygonTransaction,
    eur?: string, // When funding EUR: empty string, when redeeming EUR: JWS of the settlement instructions
    refundTx?: string,
};

// Result unions

export type IFrameResult
    = DerivedAddress[]
    | ListLegacyResult
    | ListResult
    | SimpleResult
    | SignSwapTransactionsResult;

export type RedirectResult
    = DerivedAddress[]
    | ExportResult
    | KeyResult
    | SignatureResult
    | MultisigCommitmentsResult
    | ConnectResult
    | SignTransactionResult
    | SignTransactionResult[]
    | SignStakingResult[]
    | SignedBitcoinTransaction
    | SignedPolygonTransaction
    | SimpleResult
    | DeriveBtcXPubResult
    | DerivePolygonAddressResult
    | SignSwapResult;

export type Result = RedirectResult | IFrameResult;

// Derived Result types

export type ResultType<T extends RedirectRequest> =
    T extends Is<T, SignMessageRequest> ? SignatureResult :
    T extends Is<T, SignTransactionRequest> ? SignTransactionResult | SignTransactionResult[] :
    T extends Is<T, CreateMultisigCommitmentsRequest> ? MultisigCommitmentsResult :
    T extends Is<T, SignMultisigTransactionRequest> ? SignatureResult :
    T extends Is<T, SignStakingRequest> ? SignStakingResult[] :
    T extends Is<T, SignBridgeLockRequest> | Is<T, SignBridgeReleaseRequest> ? SignTransactionResult :
    T extends Is<T, ConnectRequest> ? ConnectResult :
    T extends Is<T, DeriveAddressRequest> ? DerivedAddress[] :
    T extends Is<T, CreateRequest> | Is<T, ImportRequest> | Is<T, ResetPasswordRequest> ? KeyResult :
    T extends Is<T, ExportRequest> ? ExportResult :
    T extends Is<T, RemoveKeyRequest> | Is<T, SimpleRequest> ? SimpleResult :
    T extends Is<T, SignBtcTransactionRequest> ? SignedBitcoinTransaction :
    T extends Is<T, DeriveBtcXPubRequest> ? DeriveBtcXPubResult :
    T extends Is<T, DerivePolygonAddressRequest> ? DerivePolygonAddressResult :
    T extends Is<T, SignPolygonGaslessTransferRequest> ? SignedPolygonGaslessTransfer :
    T extends Is<T, SignSwapRequest> ? SignSwapResult :
    never;

export type ResultByCommand<T extends KeyguardCommand> =
    T extends KeyguardCommand.SIGN_MESSAGE ? SignatureResult :
    T extends KeyguardCommand.SIGN_TRANSACTION ? SignTransactionResult | SignTransactionResult[] :
    T extends KeyguardCommand.CREATE_MULTISIG_COMMITMENTS ? MultisigCommitmentsResult :
    T extends KeyguardCommand.SIGN_MULTISIG_TRANSACTION ? SignatureResult :
    T extends KeyguardCommand.SIGN_STAKING ? SignStakingResult[] :
    T extends KeyguardCommand.SIGN_BRIDGE_LOCK | KeyguardCommand.SIGN_BRIDGE_RELEASE ? SignTransactionResult :
    T extends KeyguardCommand.CONNECT_ACCOUNT ? ConnectResult :
    T extends KeyguardCommand.DERIVE_ADDRESS ? DerivedAddress[] :
    T extends KeyguardCommand.CREATE | KeyguardCommand.IMPORT ? KeyResult :
    T extends KeyguardCommand.EXPORT ? ExportResult :
    T extends KeyguardCommand.REMOVE ? SimpleResult :
    T extends KeyguardCommand.SIGN_BTC_TRANSACTION ? SignedBitcoinTransaction :
    T extends KeyguardCommand.DERIVE_BTC_XPUB ? DeriveBtcXPubResult :
    T extends KeyguardCommand.DERIVE_POLYGON_ADDRESS ? DerivePolygonAddressResult :
    T extends KeyguardCommand.SIGN_POLYGON_TRANSACTION ? SignedPolygonTransaction :
    T extends KeyguardCommand.SIGN_SWAP ? SignSwapResult :
    never;

// Error constants

export type KeyguardError = {
    Types: {
        // used for request parsing errors.
        INVALID_REQUEST: 'InvalidRequest',
        // used for errors thrown from core methods
        CORE: 'Core',
        // used for internal keyguard Errors.
        KEYGUARD: 'Keyguard',
        // used for the remaining Errors which are not assigned an own type just yet.
        UNCLASSIFIED: 'Unclassified',
    },
    Messages: {
        // specifically used to trigger a redirect to create after returning to caller
        GOTO_CREATE: 'GOTO_CREATE',
        // Specifically used to trigger a redirect to a special import after returning to caller
        GOTO_RESET_PASSWORD: 'GOTO_RESET_PASSWORD',
        // used to signal a user initiated cancellation of the request
        CANCELED: 'CANCELED',
        // used to signal that the request expired
        EXPIRED: 'EXPIRED',
        // used to signal that a given keyId no longer exist in KG, to be treated by caller.
        KEY_NOT_FOUND: 'keyId not found',
        // network name does not exist
        INVALID_NETWORK_CONFIG: 'Invalid network config',
    },
};
