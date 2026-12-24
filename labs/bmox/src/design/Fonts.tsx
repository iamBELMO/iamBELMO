import { createContext, useContext, type PropsWithChildren } from 'react';
import { useFonts, Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold } from '@expo-google-fonts/ibm-plex-sans-arabic';
const FontContext = createContext(false);
export function DesignFonts({ children }: PropsWithChildren) {
  const [ready] = useFonts({ Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold });
  // A failed font download never blocks login. Bundled fonts replace a readable system fallback.
  return <FontContext.Provider value={ready}>{children}</FontContext.Provider>;
}
export const useDesignFonts = () => useContext(FontContext);
