import { GalleryHeader } from '@/design/gallery/GalleryHeader';
import { CollectionSection } from '@/design/gallery/CollectionSection';
import { useDesignTheme as useDirectionTheme , createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { Notice } from '@/components/Experience';
import { errorMessage } from '@/lib/production';
import { Alert } from '@/lib/alert';
import { AppButton, IconButton } from '@/components/Buttons';
import { AppText } from '@/components/Typography';
import { NavigationRow } from '@/components/PlatformUi';
import { ContentWidth, Radius, Space } from '@/constants/theme';
import {
  EMPLOYMENT_TYPE_OPTIONS,
  getMyCandidateSkillSlugs,
  SKILL_OPTIONS,
  WORK_MODE_OPTIONS,
} from '@/lib/candidateProfile';
import { supabase } from '@/lib/supabase';
import { profilePhotoUrl, uploadProfilePhoto } from '@/lib/profilePhoto';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type ProjectSummary = {
  id: string;
  title: string;
  category: string | null;
  status: 'draft' | 'published' | 'archived';
  verification_status: 'unverified' | 'pending' | 'verified' | 'rejected';
};

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>
        <Ionicons name={icon} size={18} color={Colors.accentText} />
      </View>
      <View style={styles.detailCopy}>
        <AppText variant="caption" tone="tertiary">
          {label}
        </AppText>
        <AppText variant="bodyStrong">{value}</AppText>
      </View>
    </View>
  );
}

function SectionTitle({ title, action, onPress }: { title: string; action?: string; onPress?: () => void }) {
  const styles = useStyles();

  return (
    <View style={styles.sectionTitle}>
      <AppText variant="h3">{title}</AppText>
      {action && onPress ? (
        <Pressable onPress={onPress} style={({ pressed }) => pressed && styles.pressed}>
          <AppText variant="caption" style={styles.sectionAction}>
            {action}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function ProfileScreen() {
  const [galleryCollapsed,setGalleryCollapsed]=useState(false); const galleryTheme=useDesignTheme();

  const { isRtl: directionRtl } = useDirectionTheme();

  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter();
  const wide = useWindowDimensions().width >= 1100;
  const [loadError, setLoadError] = useState<string | null>(null);
  const retryLoad = useRef<() => void>(() => undefined);
  const { candidateProfile, profile, refreshProfile, signOut, user } = useAuth();
  const { translate } = usePreferences();
  const [skillSlugs, setSkillSlugs] = useState<string[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [photoBusy, setPhotoBusy] = useState(false);

  useFocusEffect(useCallback(() => {
    if (!user?.id) return;
    let active = true;
    const load = async () => {
      try {
        const [skills, result] = await Promise.all([getMyCandidateSkillSlugs(), supabase.from('projects')
          .select('id, title, category, status, verification_status').eq('owner_id', user.id).order('created_at', { ascending: false })]);
        if (result.error) throw result.error;
        if (active) { setSkillSlugs(skills); setProjects((result.data ?? []) as ProjectSummary[]); setLoadError(null); }
      } catch (caught) { if (active) setLoadError(errorMessage(caught)); }
    };
    retryLoad.current = () => void load(); void load();
    return () => { active = false; retryLoad.current = () => undefined; };
  }, [user?.id]));

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'BMOX Candidate';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
  const skillNames = useMemo(
    () => SKILL_OPTIONS.filter((skill) => skillSlugs.includes(skill.slug)).map((skill) => skill.name),
    [skillSlugs],
  );
  const workModes = WORK_MODE_OPTIONS.filter((item) =>
    candidateProfile?.preferred_work_modes?.includes(item.value),
  ).map((item) => item.label);
  const employmentTypes = EMPLOYMENT_TYPE_OPTIONS.filter((item) =>
    candidateProfile?.preferred_employment_types?.includes(item.value),
  ).map((item) => item.label);
  const completion = Number(candidateProfile?.profile_completion ?? 0);
  const proofScore = Math.round(Number(candidateProfile?.proof_score ?? 0));
  const isEmailVerified = Boolean(user?.email_confirmed_at);
  const avatarUrl = profilePhotoUrl(profile?.avatar_path);

  const editProfile = () =>
    router.push({ pathname: '/onboarding/candidate', params: { mode: 'edit' } });

  const choosePhoto = async () => {
    if (!user?.id || photoBusy) return;
    const result = await DocumentPicker.getDocumentAsync({
      type: ['image/jpeg', 'image/png', 'image/webp'],
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;
    setPhotoBusy(true);
    try {
      await uploadProfilePhoto(user.id, result.assets[0], profile?.avatar_path);
      await refreshProfile();
    } catch (error) {
      Alert.alert('Unable to update photo', error instanceof Error ? error.message : 'Please try another image.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      Alert.alert(
        translate('Unable to sign out'),
        error instanceof Error ? error.message : translate('Please try again.'),
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}><GalleryHeader title={galleryTheme.isRtl?'الملف الشخصي':'Profile'} collapsed={galleryCollapsed}/>
      <ScrollView scrollEventThrottle={32} onScroll={e=>setGalleryCollapsed(e.nativeEvent.contentOffset.y>100)} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <View style={styles.topBar}>
            <View style={{ flex: 1, minWidth: 200 }}>
              <AppText variant="caption" tone="secondary">
                Professional profile
              </AppText>
              <AppText variant="h1">The work behind your name.</AppText>
            </View>
            <View style={styles.topActions}>
              <IconButton icon="settings-outline" label="Settings" onPress={() => router.push('/settings')} />
              <IconButton icon="create-outline" label="Edit profile" onPress={editProfile} />
            </View>
          </View>

          {loadError ? <Notice message={loadError} onRetry={() => retryLoad.current()} /> : null}
          <View style={[styles.profileGrid, wide && styles.profileGridWide]}><View style={wide ? styles.profileAside : undefined}>
          <View style={styles.identityCard}>
            <View style={styles.profileCover}><AppText variant="eyebrow" style={{ color: Colors.textSecondary }}>BMOX / YOUR PROFESSIONAL STORY</AppText><AppText variant="h2" style={{ marginTop: 16 }}>Made of experience.</AppText></View>
            <View style={[styles.identityTop, wide && { flexDirection: 'column', alignItems: 'flex-start' }]}>
              <Pressable accessibilityRole="button" accessibilityLabel="Change profile photo" onPress={() => void choosePhoto()} style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}>
                {avatarUrl ? <Image source={{ uri: avatarUrl }} style={styles.avatarImage} /> : <AppText variant="h2" tone="inverse">{initials || 'BX'}</AppText>}
                <View style={styles.cameraBadge}>{photoBusy ? <ActivityIndicator size="small" color={Colors.white} /> : <Ionicons name="camera" size={13} color={Colors.white} />}</View>
              </Pressable>
              <View style={styles.identityCopy}>
                <AppText variant="h2">{displayName}</AppText>
                <AppText variant="bodyStrong" style={styles.headline}>
                  {profile?.headline ?? 'Professional headline not added'}
                </AppText>
                <View style={styles.locationRow}>
                  <Ionicons name="location-outline" size={14} color={Colors.textTertiary} />
                  <AppText variant="caption" tone="secondary">
                    {profile?.city ? `${profile.city}, Jordan` : 'Jordan'}
                  </AppText>
                </View>
              </View>
            </View>

            <View style={styles.statusRow}>
              <View style={[styles.statusBadge, !isEmailVerified && styles.statusBadgePending]}>
                <Ionicons
                  name="mail-outline"
                  size={14}
                  color={isEmailVerified ? Colors.success : Colors.warning}
                />
                <AppText
                  variant="caption"
                  style={[styles.statusText, !isEmailVerified && styles.statusTextPending]}>
                  {isEmailVerified ? 'Email verified' : 'Email verification pending'}
                </AppText>
              </View>
              <View style={[styles.statusBadge, styles.visibilityBadge]}>
                <Ionicons
                  name={profile?.is_discoverable ? 'eye-outline' : 'eye-off-outline'}
                  size={14}
                  color={Colors.accentText}
                />
                <AppText variant="caption" style={styles.visibilityText}>
                  {profile?.is_discoverable ? (galleryTheme.isRtl ? 'ظاهر في البحث' : 'Discoverable') : (galleryTheme.isRtl ? 'خاص' : 'Private')}
                </AppText>
              </View>
            </View>

            <AppText variant="body" tone="secondary" style={styles.bio}>
              {profile?.bio ?? 'Add a professional summary to tell hiring teams what you build.'}
            </AppText>

            <View style={styles.scoreRow}>
              <View style={styles.scoreItem}>
                <AppText variant="h2">{proofScore}</AppText>
                <AppText variant="caption" tone="tertiary">
                  Proof score
                </AppText>
              </View>
              <View style={styles.scoreDivider} />
              <View style={styles.scoreItem}>
                <AppText variant="h2">{projects.length}</AppText>
                <AppText variant="caption" tone="tertiary">
                  Projects
                </AppText>
              </View>
              <View style={styles.scoreDivider} />
              <View style={styles.scoreItem}>
                <AppText variant="h2">{skillNames.length}</AppText>
                <AppText variant="caption" tone="tertiary">
                  Core skills
                </AppText>
              </View>
            </View>
          </View>

          <View style={styles.completionCard}>
            <View style={styles.completionTop}>
              <View>
                <AppText variant="bodyStrong">Profile readiness</AppText>
                <AppText variant="caption" tone="secondary">
                  Add projects and evidence to reach 100%
                </AppText>
              </View>
              <AppText variant="h3" style={styles.completionValue}>
                {completion}%
              </AppText>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${Math.min(completion, 100)}%` }]} />
            </View>
          </View>

          </View><View style={wide ? styles.profileDetails : undefined}>
          <View style={styles.section}>
            <SectionTitle title="Career profile" action="Manage all" onPress={() => router.push('/profile/career')} />
            <View style={styles.careerCard}>
              <NavigationRow icon="storefront-outline" title="Project studio" subtitle="Your listings, team invitations and project requests" onPress={() => router.push('/market/studio')} />
              <NavigationRow icon="briefcase-outline" title="Career workspace" subtitle="Professional record, resume and applications" onPress={()=>router.push('/career-workspace')} />
              <NavigationRow icon="document-text-outline" title="CV & resume" subtitle="Private, application-ready document" onPress={() => router.push('/profile/cv')} />
              <NavigationRow icon="briefcase-outline" title="Work experience" subtitle="Roles, internships, and freelance work" onPress={() => router.push('/profile/experience')} />
              <NavigationRow icon="navigate-outline" title="Location & specializations" subtitle="Nearby roles and relevant alerts" onPress={() => router.push('/profile/preferences')} />
            </View>
          </View>

          <View style={styles.section}>
            <SectionTitle action="Edit" onPress={editProfile} title="Background" />
            <View style={styles.detailCard}>
              <DetailRow
                icon="school-outline"
                label="Education"
                value={candidateProfile?.degree ?? 'Not added'}
              />
              <View style={styles.rowDivider} />
              <DetailRow
                icon="business-outline"
                label="University"
                value={candidateProfile?.university ?? 'Not added'}
              />
              <View style={styles.rowDivider} />
              <DetailRow
                icon="calendar-outline"
                label="Graduation"
                value={candidateProfile?.graduation_year?.toString() ?? 'Not added'}
              />
              <View style={styles.rowDivider} />
              <DetailRow
                icon="briefcase-outline"
                label="Experience"
                value={`${Number(candidateProfile?.years_experience ?? 0)} years`}
              />
            </View>
          </View>

          <View style={styles.section}>
            <SectionTitle action="Manage" onPress={editProfile} title="Core skills" />
            <View style={styles.skillCard}>
              {skillNames.length ? (
                <View style={styles.chipGrid}>
                  {skillNames.map((skill) => (
                    <View key={skill} style={styles.chip}>
                      <AppText variant="caption" tone="secondary">
                        {skill}
                      </AppText>
                    </View>
                  ))}
                </View>
              ) : (
                <AppText variant="body" tone="secondary">
                  No skills added yet.
                </AppText>
              )}
            </View>
          </View>

          <View style={styles.section}>
            <SectionTitle action="Edit" onPress={() => router.push('/profile/preferences')} title="Work preferences" />
            <View style={styles.skillCard}>
              <AppText variant="caption" tone="tertiary">
                Work mode
              </AppText>
              <View style={styles.chipGrid}>
                {workModes.map((item) => (
                  <View key={item} style={styles.chip}>
                    <AppText variant="caption" tone="secondary">
                      {item}
                    </AppText>
                  </View>
                ))}
              </View>
              <View style={styles.preferenceRule} />
              <AppText variant="caption" tone="tertiary">
                Employment type
              </AppText>
              <View style={styles.chipGrid}>
                {employmentTypes.map((item) => (
                  <View key={item} style={styles.chip}>
                    <AppText variant="caption" tone="secondary">
                      {item}
                    </AppText>
                  </View>
                ))}
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <SectionTitle
              action="Add project"
              onPress={() => router.push('/profile/projects')}
              title="Projects"
            />
            {projects.length ? (
              <View style={styles.projectList}>
                {projects.slice(0, 4).map((project) => (
                  <Pressable key={project.id} style={styles.projectRow} onPress={() => router.push('/profile/projects')}>
                    <View style={styles.projectIcon}>
                      <Ionicons name="layers-outline" size={19} color={Colors.accentText} />
                    </View>
                    <View style={styles.projectCopy}>
                      <AppText variant="bodyStrong">{project.title}</AppText>
                      <AppText variant="caption" tone="secondary">
                        {project.category ?? 'Project'} · {project.status}
                      </AppText>
                    </View>
                    <Ionicons name={directionRtl ? 'chevron-back' : 'chevron-forward'} size={17} color={Colors.textTertiary} />
                  </Pressable>
                ))}
              </View>
            ) : (
              <View style={styles.emptyProject}>
                <View style={styles.emptyProjectIcon}>
                  <Ionicons name="folder-open-outline" size={22} color={Colors.accentText} />
                </View>
                <View style={styles.emptyProjectCopy}>
                  <AppText variant="bodyStrong">No projects added yet</AppText>
                  <AppText variant="caption" tone="secondary">
                    Your strongest proof starts with a real project.
                  </AppText>
                </View>
              </View>
            )}
          </View>

          </View></View>
          <CollectionSection />
          <View style={styles.accountSection}>
            <AppText variant="caption" tone="tertiary" style={styles.emailText}>
              Signed in as {user?.email}
            </AppText>
            <AppButton label="Sign out" icon="log-out-outline" variant="outline" onPress={handleSignOut} />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles(Colors => ({
  profileGrid: { gap: 24, marginTop: 26 }, profileGridWide: { flexDirection: 'row', alignItems: 'flex-start' }, profileAside: { flex: 0.9, minWidth: 0 }, profileDetails: { flex: 1.2, minWidth: 0 }, coverRing: { width: 200, height: 200, borderRadius: 100, borderWidth: 1, borderColor: '#49666B', position: 'absolute', right: -80, top: -90 },
  profileCover: { overflow: 'hidden', backgroundColor: Colors.surfaceMuted, marginHorizontal: -20, marginTop: -20, padding: 24, paddingBottom: 24, marginBottom: 24, borderTopLeftRadius: Radius.lg, borderTopRightRadius: Radius.lg },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  scrollContent: {
    paddingHorizontal: Space.xl,
    paddingBottom: 110,
  },
  content: {
    width: '100%',
    maxWidth: ContentWidth,
    alignSelf: 'center',
  },
  topBar: {
    flexWrap: 'wrap',
    paddingTop: Space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.lg,
  },
  topActions: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  identityCard: {
    marginTop: 0,
    padding: Space.xl,
    borderRadius: 0,
    borderTopWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.canvas,
  },
  identityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: Radius.md,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  avatarImage: { width: '100%', height: '100%', borderRadius: 17 },
  cameraBadge: { position: 'absolute', right: -5, bottom: -5, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.violet, borderWidth: 2, borderColor: Colors.surface },
  identityCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  headline: {
    color: Colors.accentText,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  statusRow: {
    marginTop: Space.lg,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.successSoft,
  },
  statusText: {
    color: Colors.success,
    fontWeight: '600',
  },
  statusBadgePending: {
    backgroundColor: Colors.warningSoft,
  },
  statusTextPending: {
    color: Colors.warning,
  },
  visibilityBadge: {
    backgroundColor: Colors.blueSoft,
  },
  visibilityText: {
    color: Colors.accentText,
    fontWeight: '600',
  },
  bio: {
    marginTop: Space.lg,
    paddingTop: Space.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
  },
  scoreRow: {
    marginTop: Space.lg,
    paddingTop: Space.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
    flexDirection: 'row',
    alignItems: 'center',
  },
  scoreItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  scoreDivider: {
    width: 1,
    height: 34,
    backgroundColor: Colors.line,
  },
  completionCard: {
    marginTop: Space.md,
    padding: Space.lg,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  completionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  completionValue: {
    color: Colors.accentText,
  },
  progressTrack: {
    marginTop: Space.md,
    height: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.violet,
  },
  section: {
    marginTop: Space.xxxl,
  },
  careerCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.line,
    overflow: 'hidden',
  },
  sectionTitle: {
    marginBottom: Space.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionAction: {
    color: Colors.accentText,
    fontWeight: '700',
  },
  detailCard: {
    padding: Space.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  detailRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: Colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailCopy: {
    flex: 1,
    gap: 2,
  },
  rowDivider: {
    height: 1,
    marginVertical: Space.sm,
    backgroundColor: Colors.line,
  },
  skillCard: {
    padding: Space.lg,
    borderRadius: 0,
    borderTopWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.canvas,
    gap: Space.md,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceMuted,
  },
  preferenceRule: {
    height: 1,
    backgroundColor: Colors.line,
  },
  projectList: {
    borderRadius: 0,
    borderTopWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.canvas,
    overflow: 'hidden',
  },
  projectRow: {
    minHeight: 72,
    paddingHorizontal: Space.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  projectIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm,
    backgroundColor: Colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  projectCopy: {
    flex: 1,
    gap: 2,
  },
  emptyProject: {
    padding: Space.xl,
    borderRadius: 0,
    borderTopWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.canvas,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  emptyProjectIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    backgroundColor: Colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyProjectCopy: {
    flex: 1,
    gap: 2,
  },
  accountSection: {
    marginTop: Space.xxxl,
    gap: Space.md,
  },
  emailText: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
}));
