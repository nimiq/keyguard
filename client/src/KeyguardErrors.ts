import '../../src/lib/ErrorConstants.js';
import { KeyguardError } from './PublicRequest';

// eslint-disable-next-line @typescript-eslint/naming-convention
export const Errors: KeyguardError = window.__keyguardErrorContainer.ErrorConstants!;
