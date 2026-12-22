import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  serverTimestamp,
  setDoc,
  getDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { LanguageCode, ThemeMode, UserProfile } from '../types';
import { ADMIN_EMAIL } from '../data/catalog';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied on /test/connection simply confirms server reachability
    return true;
  }
}

export async function syncUserProfile(
  fbUser: User,
  preferredLang: LanguageCode,
  theme: ThemeMode
): Promise<UserProfile> {
  const userRef = doc(db, 'users', fbUser.uid);
  const privateRef = doc(db, 'users', fbUser.uid, 'private', 'info');
  const isDefaultAdmin =
    Boolean(fbUser.emailVerified) && fbUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  let role: 'passenger' | 'admin' = isDefaultAdmin ? 'admin' : 'passenger';

  try {
    const existingSnap = await getDoc(userRef);
    const displayName = (fbUser.displayName || fbUser.email?.split('@')[0] || 'Passenger').slice(0, 100);
    if (!existingSnap.exists()) {
      await setDoc(userRef, {
        uid: fbUser.uid,
        displayName,
        ...(fbUser.photoURL ? { photoURL: fbUser.photoURL.slice(0, 500) } : {}),
        preferredLang,
        theme,
        role: 'passenger',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = existingSnap.data();
      if (existingData.role === 'admin' || isDefaultAdmin) {
        role = 'admin';
      }
      await setDoc(
        userRef,
        {
          displayName,
          ...(fbUser.photoURL ? { photoURL: fbUser.photoURL.slice(0, 500) } : {}),
          preferredLang,
          theme,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    await setDoc(
      privateRef,
      {
        uid: fbUser.uid,
        ...(fbUser.email ? { email: fbUser.email.slice(0, 200) } : {}),
        ...(fbUser.phoneNumber ? { phone: fbUser.phoneNumber.slice(0, 25) } : {}),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    if (!isDefaultAdmin) {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', fbUser.uid));
        if (adminSnap.exists()) role = 'admin';
      } catch {
        // Non-admins cannot read others' admin docs
      }
    }

    return {
      uid: fbUser.uid,
      displayName,
      photoURL: fbUser.photoURL || undefined,
      preferredLang,
      theme,
      role,
      email: fbUser.email || undefined,
      phone: fbUser.phoneNumber || undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${fbUser.uid}`);
  }
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signInEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

export async function registerEmail(name: string, email: string, password: string) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (name.trim()) {
    await updateProfile(cred.user, { displayName: name.trim().slice(0, 100) });
  }
  await sendEmailVerification(cred.user);
  return cred;
}

export async function sendResetEmail(email: string) {
  return sendPasswordResetEmail(auth, email);
}

export function createPhoneRecaptcha(containerId: string): RecaptchaVerifier {
  return new RecaptchaVerifier(auth, containerId, { size: 'invisible' });
}

export async function startPhoneOtp(
  phoneE164: string,
  verifier: RecaptchaVerifier
): Promise<ConfirmationResult> {
  return signInWithPhoneNumber(auth, phoneE164, verifier);
}

export async function signOutUser() {
  return signOut(auth);
}

export { sendEmailVerification };
