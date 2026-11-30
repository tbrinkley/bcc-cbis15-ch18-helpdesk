import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInAnonymously,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../services/firebase';
import { loadUserProfile, saveUserProfile } from '../services/storageService';
import type { UserProfile } from '../types';

interface SignInStudentInput {
  fullName: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isLiveFirebase: boolean;
  signInStudent: (input: SignInStudentInput) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const ACTIVE_LOCAL_SESSION_KEY = 'bcc_cbis15_active_user_v2';

function slugifyNameUid(fullName: string): string {
  const clean = fullName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `bcc-stu-${clean.slice(0, 48) || 'student'}`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const raw = localStorage.getItem(ACTIVE_LOCAL_SESSION_KEY);
      if (raw) {
        return JSON.parse(raw) as UserProfile;
      }
    } catch {
      // ignore corrupted storage
    }
    return null;
  });
  const [loading, setLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsub = onAuthStateChanged(auth, async (fbUser) => {
        if (!fbUser) {
          // Keep local session if already present so page refresh never loses progress
          setLoading(false);
          return;
        }
        try {
          const localRaw = localStorage.getItem(ACTIVE_LOCAL_SESSION_KEY);
          if (localRaw) {
            setUser(JSON.parse(localRaw) as UserProfile);
          } else {
            const profile = await loadUserProfile(fbUser.uid);
            if (profile) {
              localStorage.setItem(ACTIVE_LOCAL_SESSION_KEY, JSON.stringify(profile));
              setUser(profile);
            }
          }
        } catch (err) {
          console.error('Failed restoring Firebase user profile:', err);
        } finally {
          setLoading(false);
        }
      });
      return unsub;
    }

    setLoading(false);
    return undefined;
  }, []);

  const persistLocalSession = (profile: UserProfile) => {
    try {
      localStorage.setItem(ACTIVE_LOCAL_SESSION_KEY, JSON.stringify(profile));
    } catch (err) {
      console.warn('Unable to write active session to localStorage:', err);
    }
    setUser(profile);
  };

  const signInStudent = async (input: SignInStudentInput) => {
    const fullName = input.fullName.trim();
    if (fullName.length < 2) {
      throw new Error('Please enter your full name (first and last name).');
    }

    const now = new Date().toISOString();
    let uid = slugifyNameUid(fullName);

    if (isFirebaseConfigured && auth) {
      try {
        const cred = await signInAnonymously(auth);
        uid = cred.user.uid;
      } catch (err) {
        console.warn('Falling back to local identity:', err);
      }
    }

    const existing = await loadUserProfile(uid);
    const profile: UserProfile = {
      uid,
      fullName,
      email: '',
      studentId: '',
      role: 'student',
      createdAt: existing?.createdAt || now,
      lastLoginAt: now,
    };

    await saveUserProfile(profile);
    persistLocalSession(profile);
  };

  const signOut = async () => {
    if (isFirebaseConfigured && auth) {
      try {
        await firebaseSignOut(auth);
      } catch {
        // ignore
      }
    }
    localStorage.removeItem(ACTIVE_LOCAL_SESSION_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isLiveFirebase: isFirebaseConfigured,
        signInStudent,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
