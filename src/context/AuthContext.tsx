import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { auth, INSTRUCTOR_PASSCODE, isFirebaseConfigured } from '../services/firebase';
import { loadUserProfile, saveUserProfile } from '../services/storageService';
import type { UserProfile, UserRole } from '../types';

interface SignInStudentInput {
  fullName: string;
  email: string;
  studentId: string;
  password?: string;
}

interface SignInInstructorInput {
  fullName: string;
  email: string;
  passcode: string;
  password?: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isLiveFirebase: boolean;
  signInStudent: (input: SignInStudentInput) => Promise<void>;
  signInInstructor: (input: SignInInstructorInput) => Promise<void>;
  signInDemoAccount: (preset: 'new-student' | 'completed-student' | 'instructor') => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const ACTIVE_LOCAL_SESSION_KEY = 'bcc_cbis15_active_user_v1';

function slugifyUid(email: string, studentId: string): string {
  const clean = `${email}-${studentId}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `stu-${clean.slice(0, 42)}`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsub = onAuthStateChanged(auth, async (fbUser) => {
        if (!fbUser) {
          setUser(null);
          setLoading(false);
          return;
        }
        try {
          const profile = await loadUserProfile(fbUser.uid);
          if (profile) {
            setUser(profile);
          } else {
            const fallbackProfile: UserProfile = {
              uid: fbUser.uid,
              fullName: fbUser.displayName || fbUser.email?.split('@')[0] || 'BCC Student',
              email: fbUser.email || '',
              studentId: fbUser.uid.slice(0, 8).toUpperCase(),
              role: 'student',
              createdAt: new Date().toISOString(),
              lastLoginAt: new Date().toISOString(),
            };
            await saveUserProfile(fallbackProfile);
            setUser(fallbackProfile);
          }
        } catch (err) {
          console.error('Failed loading Firebase user profile:', err);
        } finally {
          setLoading(false);
        }
      });
      return unsub;
    }

    // Local Sandbox mode session restoration
    try {
      const raw = localStorage.getItem(ACTIVE_LOCAL_SESSION_KEY);
      if (raw) {
        setUser(JSON.parse(raw) as UserProfile);
      }
    } catch {
      // ignore corrupted storage
    }
    setLoading(false);
    return undefined;
  }, []);

  const persistLocalSession = (profile: UserProfile) => {
    localStorage.setItem(ACTIVE_LOCAL_SESSION_KEY, JSON.stringify(profile));
    setUser(profile);
  };

  const signInStudent = async (input: SignInStudentInput) => {
    const fullName = input.fullName.trim();
    const email = input.email.trim().toLowerCase();
    const studentId = input.studentId.trim().toUpperCase();

    if (!fullName || !email || !studentId) {
      throw new Error('Please enter your Full Name, Student Email, and Student ID.');
    }

    const now = new Date().toISOString();

    if (isFirebaseConfigured && auth) {
      const password = input.password?.trim() || `BCC-${studentId}-CBIS15!`;
      let uid: string;
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        uid = cred.user.uid;
      } catch {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        uid = cred.user.uid;
      }
      const existing = await loadUserProfile(uid);
      const profile: UserProfile = {
        uid,
        fullName,
        email,
        studentId,
        role: existing?.role || 'student',
        createdAt: existing?.createdAt || now,
        lastLoginAt: now,
      };
      await saveUserProfile(profile);
      setUser(profile);
      return;
    }

    const uid = slugifyUid(email, studentId);
    const existing = await loadUserProfile(uid);
    const profile: UserProfile = {
      uid,
      fullName,
      email,
      studentId,
      role: 'student',
      createdAt: existing?.createdAt || now,
      lastLoginAt: now,
    };
    await saveUserProfile(profile);
    persistLocalSession(profile);
  };

  const signInInstructor = async (input: SignInInstructorInput) => {
    const fullName = input.fullName.trim() || 'CBIS 15 Instructor';
    const email = input.email.trim().toLowerCase();
    const passcode = input.passcode.trim();

    if (!email) {
      throw new Error('Please enter your instructor email address.');
    }
    if (passcode !== INSTRUCTOR_PASSCODE) {
      throw new Error(`Invalid Instructor Access Code. (Default sandbox code: ${INSTRUCTOR_PASSCODE})`);
    }

    const now = new Date().toISOString();

    if (isFirebaseConfigured && auth) {
      const password = input.password?.trim() || `${passcode}-99!`;
      let uid: string;
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        uid = cred.user.uid;
      } catch {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        uid = cred.user.uid;
      }
      const profile: UserProfile = {
        uid,
        fullName,
        email,
        studentId: 'FACULTY',
        role: 'instructor',
        createdAt: now,
        lastLoginAt: now,
      };
      await saveUserProfile(profile);
      setUser(profile);
      return;
    }

    const profile: UserProfile = {
      uid: `inst-${email.replace(/[^a-z0-9]/g, '-')}`,
      fullName,
      email,
      studentId: 'FACULTY',
      role: 'instructor',
      createdAt: now,
      lastLoginAt: now,
    };
    await saveUserProfile(profile);
    persistLocalSession(profile);
  };

  const signInDemoAccount = async (preset: 'new-student' | 'completed-student' | 'instructor') => {
    const now = new Date().toISOString();
    let profile: UserProfile;

    if (preset === 'instructor') {
      profile = {
        uid: 'demo-instructor-bcc',
        fullName: 'Prof. R. Delgado (CBIS 15)',
        email: 'rdelgado@barstow.edu',
        studentId: 'FACULTY-CBIS15',
        role: 'instructor' as UserRole,
        createdAt: now,
        lastLoginAt: now,
      };
    } else if (preset === 'completed-student') {
      profile = {
        uid: 'demo-student-maya',
        fullName: 'Maya Alvarez',
        email: 'malvarez@my.barstow.edu',
        studentId: 'BCC904122',
        role: 'student' as UserRole,
        createdAt: '2026-11-28T17:12:00.000Z',
        lastLoginAt: now,
      };
    } else {
      profile = {
        uid: 'demo-student-alex',
        fullName: 'Alex Rivera',
        email: 'arivera@my.barstow.edu',
        studentId: 'BCC905401',
        role: 'student' as UserRole,
        createdAt: now,
        lastLoginAt: now,
      };
    }

    await saveUserProfile(profile);
    persistLocalSession(profile);
  };

  const signOut = async () => {
    if (isFirebaseConfigured && auth) {
      await firebaseSignOut(auth);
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
        signInInstructor,
        signInDemoAccount,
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
