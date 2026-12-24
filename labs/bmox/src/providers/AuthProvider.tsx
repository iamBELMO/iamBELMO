import { getMyCompanyWorkspace, type CompanyWorkspace } from '@/lib/companyPlatform';
import { errorMessage, logClientError } from '@/lib/production';
import { supabase } from '@/lib/supabase';
import type { Session, User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import {
  PropsWithChildren,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

export type AccountType = 'candidate' | 'company' | 'admin';

export type AuthProfile = {
  id: string;
  account_type: AccountType;
  full_name: string;
  headline: string | null;
  bio: string | null;
  avatar_path: string | null;
  city: string | null;
  country_code: string;
  is_discoverable: boolean;
};

export type CandidateProfile = {
  user_id: string;
  university: string | null;
  degree: string | null;
  graduation_year: number | null;
  years_experience: number;
  availability_date: string | null;
  preferred_work_modes: ('on_site' | 'hybrid' | 'remote')[];
  preferred_employment_types: (
    | 'full_time'
    | 'part_time'
    | 'internship'
    | 'freelance'
    | 'contract'
  )[];
  proof_score: number;
  profile_completion: number;
  onboarding_completed_at: string | null;
  preferred_location_id: string | null;
  search_radius_km: number;
  willing_to_relocate: boolean;
  job_alerts_enabled: boolean;
};

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  profile: AuthProfile | null;
  candidateProfile: CandidateProfile | null;
  companyWorkspace: CompanyWorkspace | null;
  isLoading: boolean;
  isProfileLoading: boolean;
  profileError: string | null;
  refreshProfile: () => Promise<AuthProfile | null>;
  signOut: () => Promise<void>;
  signOutEverywhere: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function readCodeFromUrl(url: string) {
  const parsed = Linking.parse(url);
  const code = parsed.queryParams?.code;
  return typeof code === 'string' ? code : Array.isArray(code) ? code[0] : null;
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [candidateProfile, setCandidateProfile] = useState<CandidateProfile | null>(null);
  const [companyWorkspace, setCompanyWorkspace] = useState<CompanyWorkspace | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const exchangedCodes = useRef(new Set<string>());
  const profileRequest = useRef(0);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const exchangeRecoveryCode = async (url: string | null) => {
      if (!url) return;
      const code = readCodeFromUrl(url);
      if (!code || exchangedCodes.current.has(code)) return;
      exchangedCodes.current.add(code);
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        exchangedCodes.current.delete(code);
        console.warn('Unable to finish BMOX secure link:', error.message);
      }
    };

    const handleLink = (url: string | null) => exchangeRecoveryCode(url).catch(() => {
      console.warn('Unable to finish the secure link. Request a fresh link and try again.');
    });
    void Linking.getInitialURL().then(handleLink).catch(() => undefined);
    const linkSubscription = Linking.addEventListener('url', ({ url }) => {
      void handleLink(url);
    });

    let authEventReceived = false;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!isMounted) return;

      if (error) {
        console.warn('Unable to restore the BMOX session:', error.message);
      }

      if (!authEventReceived) setSession(data.session ?? null);
      setIsLoading(false);
    }).catch(() => {
      if (!isMounted) return;
      // Storage/network failures must not leave the app on an endless spinner.
      setIsLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      authEventReceived = true;
      if (isMounted) {
        setSession(nextSession);
        setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
      linkSubscription.remove();
      subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = useCallback(async () => {
    const userId = session?.user.id;
    const request = ++profileRequest.current;
    if (!userId) return null;
    setIsProfileLoading(true);
    setProfileError(null);
    try {
      const { data, error } = await supabase.from('profiles')
        .select('id, account_type, full_name, headline, bio, avatar_path, city, country_code, is_discoverable')
        .eq('id', userId).maybeSingle<AuthProfile>();
      if (error) throw error;
      if (!data) throw new Error('Your account profile could not be found. Please contact BMOX support.');
      let nextCandidate: CandidateProfile | null = null;
      let nextCompany: CompanyWorkspace | null = null;
      if (data.account_type === 'candidate') {
        const result = await supabase.from('candidate_profiles')
          .select('user_id, university, degree, graduation_year, years_experience, availability_date, preferred_work_modes, preferred_employment_types, proof_score, profile_completion, onboarding_completed_at, preferred_location_id, search_radius_km, willing_to_relocate, job_alerts_enabled')
          .eq('user_id', userId).maybeSingle<CandidateProfile>();
        if (result.error) throw result.error;
        nextCandidate = result.data;
      } else if (data.account_type === 'company') {
        nextCompany = await getMyCompanyWorkspace();
      }
      if (request !== profileRequest.current) return null;
      // Commit a complete snapshot. A failed refresh must not erase a valid profile.
      setProfile(data);
      setCandidateProfile(nextCandidate);
      setCompanyWorkspace(nextCompany);
      return data;
    } catch (error) {
      if (request !== profileRequest.current) return null;
      setProfileError(errorMessage(error));
      void logClientError(error, { route: 'AuthProvider.refreshProfile' });
      return null;
    } finally {
      if (request === profileRequest.current) setIsProfileLoading(false);
    }
  }, [session?.user.id]);

  useEffect(() => {
    setProfile(null);
    setCandidateProfile(null);
    setCompanyWorkspace(null);
    setProfileError(null);
    void refreshProfile();
    return () => { profileRequest.current += 1; };
  }, [refreshProfile]);

  const clearProfileState = useCallback(() => {
    setProfile(null);
    setCandidateProfile(null);
    setCompanyWorkspace(null);
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
    clearProfileState();
  }, [clearProfileState]);

  const signOutEverywhere = useCallback(async () => {
    const { error } = await supabase.auth.signOut({ scope: 'global' });
    if (error) throw error;
    clearProfileState();
  }, [clearProfileState]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile: profile?.id === session?.user.id ? profile : null,
      candidateProfile: candidateProfile?.user_id === session?.user.id ? candidateProfile : null,
      companyWorkspace: profile?.id === session?.user.id ? companyWorkspace : null,
      profileError,
      isLoading,
      isProfileLoading,
      refreshProfile,
      signOut,
      signOutEverywhere,
    }),
    [
      candidateProfile,
      companyWorkspace,
      isLoading,
      isProfileLoading,
      profileError,
      profile,
      refreshProfile,
      session,
      signOut,
      signOutEverywhere,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
