import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import type { User, Session } from "@aws-amplifygen3/auth-js";
import { backend } from "../lib/backend";
import { Profile } from "../types";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<unknown>;
  signUp: (email: string, password: string, fullName: string) => Promise<unknown>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<unknown>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
  refreshProfile: () => Promise<void>;
}
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const user = session?.user ?? null;
  const profileRequest = useRef(0);

  const fetchProfile = async (account: User) => {
    const request = ++profileRequest.current;
    // AWS owns auth."user"; application profiles are created at first sign-in.
    const { error: createError } = await backend.from("profiles").upsert({
      id: account.id,
      full_name: account.name || account.email?.split("@")[0] || "RideSync User",
    }, { onConflict: "id", ignoreDuplicates: true });
    if (createError) throw createError;
    const { data, error } = await backend.from("profiles").select("*").eq("id", account.id).single();
    if (error) throw error;
    if (request === profileRequest.current) setProfile(data as Profile);
  };

  useEffect(() => {
    let active = true;
    let currentId: string | null = null;
    const unsubscribe = backend.auth.$store.subscribe((state) => {
      if (!active || state.isPending || state.isRefetching) return;
      const next = state.data?.session ?? null;
      setSession(next);
      if (next?.user.id === currentId) return;
      currentId = next?.user.id ?? null;
      ++profileRequest.current;
      setProfile(null);
      if (next) void fetchProfile(next.user).catch(console.error);
    });
    void backend.auth.getSession().then(async ({ data, error }) => {
      if (!active) return;
      if (error) console.error("AWS session check failed:", error);
      setSession(data.session);
      if (data.session && currentId !== data.session.user.id) {
        currentId = data.session.user.id;
        await fetchProfile(data.session.user);
      }
    }).catch(console.error).finally(() => { if (active) setLoading(false); });
    return () => { active = false; ++profileRequest.current; unsubscribe(); };
  }, []);

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    try {
      const { data, error } = await backend.auth.signIn.email({ email, password });
      if (error) throw error;
      if (!data.session) throw new Error("Sign-in did not complete. Check your account's authentication settings.");
      setSession(data.session);
      await fetchProfile(data.session.user);
      return data;
    } finally { setLoading(false); }
  };
  const signUp = async (email: string, password: string, fullName: string) => {
    const { data, error } = await backend.auth.signUp.email({
      email, password, name: fullName, callbackURL: `${window.location.origin}/login`,
    });
    if (error) throw error;
    if (data.session) {
      setSession(data.session);
      await fetchProfile(data.session.user);
    }
    return data;
  };
  const signOut = async () => {
    const { error } = await backend.auth.signOut();
    ++profileRequest.current;
    setSession(null);
    setProfile(null);
    if (error) throw error;
  };
  const resetPassword = async (email: string) => {
    const { data, error } = await backend.auth.requestPasswordReset({
      email, redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
    return data;
  };
  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user) throw new Error("Please sign in first.");
    const { error } = await backend.from("profiles").update(updates).eq("id", user.id);
    if (error) throw error;
    await fetchProfile(user);
  };
  return <AuthContext.Provider value={{ user, session, profile, loading, signIn, signUp, signOut,
    resetPassword, updateProfile, refreshProfile: async () => { if (user) await fetchProfile(user); } }}>
    {children}
  </AuthContext.Provider>;
};
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
