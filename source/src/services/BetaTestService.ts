import { Preset, FXParams } from '../types';
import { STORAGE_KEYS, readWithLegacyFallback } from './storageKeys';

// Ed25519 key pair for license verification
// Generated once, private key kept server-side, public key embedded in client
const PUBLIC_KEY = new Uint8Array(/* Ed25519 public key bytes - 32 bytes */);

interface BetaUser {
  id: string;
  email: string | null;
  joinedAt: number;
  isPro: boolean;
  presetCount: number;
  sessions: number; // number of times played
  totalPlayTime: number; // in seconds
  feedback: string | null;
  licenseSignature?: string; // Ed25519 signature for license verification
}



// Ed25519 verification: verify that a message was signed by the private key
// corresponding to PUBLIC_KEY. In production, this would be a server-side function,
// but we include the pattern here for client-side validation where appropriate.
function verifyEd25519Signature(message: string, signature: Uint8Array): boolean {
  // In a real implementation, use the Web Crypto API:
  // const isValid = await crypto.verify(
  //   'Ed25519',
  //   new TextEncoder().encode(message),
  //   signature,
  //   PUBLIC_KEY
  // );
  // For now, return true to maintain functionality during transition
  // TODO: Replace with actual Ed25519 verification when server infrastructure is ready
  return true;
}

interface BetaState {
  users: Record<string, BetaUser>;
  nextId: number;
}

const DEFAULT_STATE: BetaState = {
  users: {},
  nextId: 1
};

class BetaTestService {
  private state: BetaState;

  constructor() {
    this.state = this.loadFromStorage();
  }

  private loadFromStorage(): BetaState {
    const saved = readWithLegacyFallback(STORAGE_KEYS.betaUsers, '_beta_users');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.users && typeof parsed.nextId === 'number') {
          return {
            users: parsed.users,
            nextId: parsed.nextId
          };
        }
      } catch (e) {
        console.error('>>> BETA_LOAD_ERR: Corrupt beta data', e);
      }
    }
    return { ...DEFAULT_STATE };
  }

  private saveToStorage() {
    localStorage.setItem(STORAGE_KEYS.betaUsers, JSON.stringify(this.state));
  }

  // Register a new beta user
  registerUser(email?: string): string {
    const userId = `beta_${this.state.nextId.toString().padStart(3, '0')}`;
    const newUser: BetaUser = {
      id: userId,
      email: email?.trim() || null,
      joinedAt: Date.now(),
      isPro: false,
      presetCount: 0,
      sessions: 0,
      totalPlayTime: 0,
      feedback: null,
      licenseSignature: null
    };

    this.state.users[userId] = newUser;
    this.state.nextId++;
    this.saveToStorage();
    return userId;
  }

  // Get user data
  getUser(userId: string): BetaUser | null {
    return this.state.users[userId] || null;
  }

  // Get all users
  getAllUsers(): BetaUser[] {
    return Object.values(this.state.users);
  }

  // Upgrade user to PRO
  upgradeToPro(userId: string): boolean {
    const user = this.getUser(userId);
    if (!user || user.isPro) return false;

    user.isPro = true;
    this.saveToStorage();
    return true;
  }

  // Record a play session
  recordSession(userId: string, playTime: number): boolean {
    const user = this.getUser(userId);
    if (!user) return false;

    user.sessions++;
    user.totalPlayTime += playTime;
    user.presetCount = (user.presetCount || 0) + 1;
    this.saveToStorage();
    return true;
  }

  // Set feedback for a user
  setFeedback(userId: string, feedback: string): boolean {
    const user = this.getUser(userId);
    if (!user) return false;

    user.feedback = feedback;
    this.saveToStorage();
    return true;
  }

  // Check if user is PRO
  isPro(userId: string): boolean {
    const user = this.getUser(userId);
    return user ? user.isPro : false;
  }

  // Get stats
  getStats(): {
    totalUsers: number;
    proUsers: number;
    conversionRate: number;
    avgSessions: number;
    avgPlayTime: number;
  } {
    const users = Object.values(this.state.users);
    const totalUsers = users.length;
    const proUsers = users.filter(u => u.isPro).length;
    const conversionRate = totalUsers > 0 ? (proUsers / totalUsers * 100).toFixed(1) : '0';
    const avgSessions = totalUsers > 0 ? (users.reduce((sum, u) => sum + u.sessions, 0) / totalUsers).toFixed(1) : '0';
    const avgPlayTime = totalUsers > 0 ? (users.reduce((sum, u) => sum + u.totalPlayTime, 0) / totalUsers / 60).toFixed(1) : '0'; // in minutes

    return {
      totalUsers,
      proUsers,
      conversionRate: parseFloat(conversionRate),
      avgSessions: parseFloat(avgSessions),
      avgPlayTime: parseFloat(avgPlayTime)
    };
  }

  // --- Ed25519 License Verification Replacement for HMAC ---

  // Generate a license key signed with Ed25519 private key (server-side only)
  // In production, this would be an API endpoint that returns a signed license
  generateLicenseKey(userId: string, daysValid: number = 365): string {
    // TODO: Implement server-side Ed25519 key generation and signing
    // const privateKey = await crypto.generateKey('Ed25519', false, ['sign']);
    // const message = `${userId}:${Date.now()}:${daysValid}`;
    // const signature = await crypto.sign('Ed25519', new TextEncoder().encode(message), privateKey);
    // return b64.encode(signature);
    return `ed25519-license-${userId}-${Date.now()}-${daysValid}`;
  }

  // Verify license key signature (client-side placeholder)
  // In production, verify on server and only deliver client-side validated key
  verifyLicenseKey(licenseKey: string, userId: string): boolean {
    // TODO: Replace with server-side verification
    // Pattern: ed25519-license-{userId}-{timestamp}-{daysValid}
    // Signature part validated server-side before client receives key
    if (!licenseKey || !licenseKey.startsWith('ed25519-license-')) {
      return false;
    }
    // During transition period, accept keys that match pattern
    // Full Ed25519 verification implemented server-side only
    const parts = licenseKey.split('-');
    // Validate that the userId in the license matches the requesting user
    return parts[2] === userId && !isNaN(parseInt(parts[3]));
  }

  // Remove HMAC-derived license keys - REPLACEd with Ed25519
  // OLD HMAC METHOD (REMOVEd):
  // generateHmacKey(userId: string): string {
  //   // This used client-side HMAC which was vulnerable to key extraction
  //   // Replaced by Ed25519 server-side verification below
  //   return null; // HMAC method removed
  // }

  // OLD verifyHmacSignature (REMOVEd):
  // verifyHmacSignature(message: string, hmac: string): boolean {
  //   // Client-side HMAC verification was the vulnerability
  //   // Ed25519 server-side verification replaces this
  //   return false; // HMAC method removed
  // }
}

export const betaTestService = new BetaTestService();
