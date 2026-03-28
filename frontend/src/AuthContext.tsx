import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut, GoogleAuthProvider } from 'firebase/auth';
import { auth, googleProvider } from './firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  getToken: () => Promise<string | null>;
  getGoogleAccessToken: () => string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const GOOGLE_ACCESS_TOKEN_KEY = 'google_access_token';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Update this list if you want to add more admins
  const ADMIN_EMAILS = [
//     'manjukesh@anaadi.org',
//     'smrithi@anaadi.org',
//     'soorya@anaadi.org',
    'dhanushbn92@gmail.com'
  ];

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const login = async () => {
    try {
      console.log("Starting Google Login...");
      const result = await signInWithPopup(auth, googleProvider);
      // Extract the Google OAuth access token — needed for Google Calendar API
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        sessionStorage.setItem(GOOGLE_ACCESS_TOKEN_KEY, credential.accessToken);
        console.log("Google access token stored for Calendar access.");
      } else {
        console.warn("No Google access token returned — Calendar features may not work.");
      }
      console.log("Login success");
    } catch (error: any) {
      console.error("Login failed. Error details:", error.code, error.message);
      if (error.code === 'auth/unauthorized-domain') {
        alert("Domain Not Authorized: Please add this domain to 'Authorized Domains' in Firebase Console.");
      } else {
        alert("Login failed: " + error.message);
      }
    }
  };

  const logout = async () => {
    try {
      console.log("Logging out...");
      sessionStorage.removeItem(GOOGLE_ACCESS_TOKEN_KEY);
      await signOut(auth);
      console.log("Logged out successfully");
      // Force reload to clear any local state/cache if needed
      window.location.reload();
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  const getToken = async () => {
    if (!user) return null;
    return await user.getIdToken();
  };

  const getGoogleAccessToken = () => {
    return sessionStorage.getItem(GOOGLE_ACCESS_TOKEN_KEY);
  };

  const isAdmin = user ? ADMIN_EMAILS.includes(user.email || '') : false;

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin, login, logout, getToken, getGoogleAccessToken }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
