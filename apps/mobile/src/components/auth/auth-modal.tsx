import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useEffect, useState } from 'react';
import { Image, type ImageLoadEventData } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts } from '@/constants/theme';

export type AuthStage = 'signup' | 'login' | 'profile' | 'card' | 'contacts' | 'emails' | null;

const PLAN_PRESETS = [
  "Right now I’m planning to focus on work, gaining experience, and figuring out my next steps.",
  "I’m excited for the future and ready to start working and building my career.",
  "I’m looking forward to continuing school and learning more.",
];

type LegalSection = {
  title: string;
  paragraphs: string[];
  bullets?: string[];
  afterBullets?: string[];
};

const TERMS_INTRO = [
  'Effective Date: May 13, 2026',
  'Welcome to My Grad Card (“Company,” “we,” “our,” or “us”). By accessing or using our platform, website, applications, or services (collectively, the “Service”), you agree to these Terms of Service (“Terms”).',
];

const TERMS_SECTIONS: LegalSection[] = [
  {
    title: '1. Eligibility',
    paragraphs: [
      'You must be at least 18 years old or have permission from a parent or legal guardian to use the Service.',
    ],
  },
  {
    title: '2. User Accounts',
    paragraphs: [
      'Users may create accounts to access certain features of the Service. You are responsible for maintaining the security of your account and all activity that occurs under it.',
      'We reserve the right to suspend or terminate accounts that violate these Terms.',
    ],
  },
  {
    title: '3. Platform Purpose',
    paragraphs: [
      'The Service allows users to create opportunities, campaigns, pages, or other fundraising and sharing experiences through the platform.',
    ],
  },
  {
    title: '4. Payments and Fee Structure',
    paragraphs: [
      'The Company uses Stripe to process payments and payouts.',
      'By using the Service, you understand and agree that:',
    ],
    bullets: [
      'Users creating opportunities or campaigns will receive 70% of eligible funds collected through the platform.',
      'The Company retains 30% of eligible funds collected through the platform for operating the Service, platform development, processing costs, support, marketing, fraud prevention, and related business purposes.',
      'Additional payment processing fees charged by Stripe or other providers may apply.',
      'Payout timing may vary depending on payment processing, verification, fraud review, or account status.',
      'The Company reserves the right to withhold or delay payouts when fraud, abuse, chargebacks, or violations of these Terms are suspected.',
      'Fees may be updated in the future with notice provided through the platform or by email.',
    ],
  },
  {
    title: '5. Prohibited Conduct',
    paragraphs: ['You agree not to:'],
    bullets: [
      'Use the platform for unlawful purposes',
      'Upload fraudulent, misleading, abusive, or harmful content',
      'Attempt to interfere with the operation or security of the Service',
      'Impersonate another person or organization',
      'Use the Service for scams, money laundering, or unauthorized fundraising',
    ],
  },
  {
    title: '6. User Content',
    paragraphs: [
      'Users retain ownership of the content they upload, including photos, videos, text, and other materials.',
      'By uploading content, you grant the Company a non-exclusive license to host, display, reproduce, and distribute that content solely for operating and promoting the Service.',
    ],
  },
  {
    title: '7. Intellectual Property',
    paragraphs: [
      'The platform, branding, software, design, and related materials are owned by the Company and protected by applicable intellectual property laws.',
    ],
  },
  {
    title: '8. Third-Party Services',
    paragraphs: [
      'The Service may rely on third-party providers including Stripe and cloud hosting providers. We are not responsible for outages, errors, or actions caused by third-party services.',
    ],
  },
  {
    title: '9. Disclaimer of Warranties',
    paragraphs: [
      'The Service is provided “as is” and “as available” without warranties of any kind.',
      'We do not guarantee uninterrupted service, successful fundraising outcomes, or error-free operation.',
    ],
  },
  {
    title: '10. Limitation of Liability',
    paragraphs: [
      'To the maximum extent permitted by law, the Company shall not be liable for indirect, incidental, special, consequential, or punitive damages arising from use of the Service.',
    ],
  },
  {
    title: '11. Termination',
    paragraphs: [
      'We may suspend or terminate access to the Service at any time for violations of these Terms or suspected abuse of the platform.',
    ],
  },
  {
    title: '12. Changes to These Terms',
    paragraphs: [
      'We may update these Terms from time to time. Continued use of the Service after updates constitutes acceptance of the revised Terms.',
    ],
  },
  {
    title: '13. Contact',
    paragraphs: ['For questions regarding these Terms, contact:\nteam@mygradcard.com'],
  },
];

const PRIVACY_INTRO = [
  'Effective Date: May 13, 2026',
  'My Grad Card (“Company,” “we,” “our,” or “us”) respects your privacy. This Privacy Policy explains how we collect, use, and protect information when you use our platform and services.',
];

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    title: '1. Information We Collect',
    paragraphs: [
      'We may collect:',
    ],
    bullets: [
      'Name',
      'Email address',
      'Payment-related information',
      'Uploaded photos, videos, and content',
      'Device and browser information',
      'Usage analytics and interaction data',
    ],
    afterBullets: [
      'Payment information may be processed by third-party providers such as Stripe. We do not directly store full payment card information on our servers.',
    ],
  },
  {
    title: '2. How We Use Information',
    paragraphs: ['We use information to:'],
    bullets: [
      'Operate and improve the platform',
      'Process payments and payouts',
      'Provide customer support',
      'Prevent fraud and abuse',
      'Analyze platform usage and performance',
      'Communicate with users',
    ],
  },
  {
    title: '3. Sharing of Information',
    paragraphs: ['We may share information with:'],
    bullets: [
      'Payment processors such as Stripe',
      'Cloud hosting and infrastructure providers',
      'Analytics and security providers',
      'Law enforcement when required by law',
    ],
    afterBullets: ['We do not sell personal information to third parties.'],
  },
  {
    title: '4. User Content',
    paragraphs: [
      'Content uploaded by users may be visible to others depending on platform functionality and privacy settings.',
    ],
  },
  {
    title: '5. Cookies and Analytics',
    paragraphs: [
      'We may use cookies, analytics tools, and similar technologies to improve user experience and understand platform activity.',
    ],
  },
  {
    title: '6. Data Security',
    paragraphs: [
      'We use reasonable administrative, technical, and organizational safeguards to protect user information. However, no system can be guaranteed completely secure.',
    ],
  },
  {
    title: '7. Data Retention',
    paragraphs: [
      'We may retain information for operational, legal, security, and compliance purposes.',
    ],
  },
  {
    title: '8. Your Rights',
    paragraphs: ['Depending on your jurisdiction, you may have rights to:'],
    bullets: [
      'Access your data',
      'Request correction or deletion',
      'Opt out of certain communications',
    ],
    afterBullets: ['Requests may be submitted to:\nteam@mygradcard.com'],
  },
  {
    title: "9. Children's Privacy",
    paragraphs: ['The Service is not intended for children under 13.'],
  },
  {
    title: '10. Changes to This Privacy Policy',
    paragraphs: [
      'We may update this Privacy Policy from time to time. Continued use of the Service after updates constitutes acceptance of the revised policy.',
    ],
  },
  {
    title: '11. Contact',
    paragraphs: ['For privacy-related questions, contact:\nteam@mygradcard.com'],
  },
];

function MailFieldIcon() {
  return (
    <View style={styles.mailIconWrap}>
      <View style={styles.mailIconBody} />
      <View style={styles.mailIconFlapLeft} />
      <View style={styles.mailIconFlapRight} />
    </View>
  );
}

function LockFieldIcon() {
  return (
    <View style={styles.lockIconWrap}>
      <View style={styles.lockIconShackle} />
      <View style={styles.lockIconBody} />
    </View>
  );
}

function AddPhotoIcon() {
  return (
    <MaterialCommunityIcons name="image-plus-outline" size={58} color="#98a1b2" />
  );
}

type Props = {
  stage: AuthStage;
  busy: boolean;
  errorMessage: string | null;
  modalScrollKey: string;
  authPanelMaxHeight: number;
  loginEmail: string;
  loginPassword: string;
  signupEmail: string;
  signupPassword: string;
  profileName: string;
  profileSchool: string;
  profilePhotoUri: string;
  onboardingCardImageUri: string;
  onboardingPlans: string;
  onClose: () => void;
  onOpenSignup: () => void;
  onSwitchToLoginFromSignup: () => void;
  onLogin: () => void;
  onCreateAccount: () => void;
  onCompleteProfile: () => void;
  onPickProfilePhoto: () => void;
  onPickOnboardingCardImage: () => void;
  onCompleteCard: () => void;
  onShareOnboardingCard: () => void;
  onCompleteContactsStep: () => void;
  onCompleteEmailsStep: () => void;
  onSendOnboardingEmails: (recipients: string[]) => Promise<boolean>;
  onBackToProfile: () => void;
  onBackToCard: () => void;
  setLoginEmail: (value: string) => void;
  setLoginPassword: (value: string) => void;
  setSignupEmail: (value: string) => void;
  setSignupPassword: (value: string) => void;
  setProfileName: (value: string) => void;
  setProfileSchool: (value: string) => void;
  setOnboardingPlans: (value: string) => void;
  campaignMessagesSent: number;
  onboardingEmailsSent: number;
};

export function AuthModal({
  stage,
  busy,
  errorMessage,
  modalScrollKey,
  authPanelMaxHeight,
  loginEmail,
  loginPassword,
  signupEmail,
  signupPassword,
  profileName,
  profileSchool,
  profilePhotoUri,
  onboardingCardImageUri,
  onboardingPlans,
  onClose,
  onOpenSignup,
  onSwitchToLoginFromSignup,
  onLogin,
  onCreateAccount,
  onCompleteProfile,
  onPickProfilePhoto,
  onPickOnboardingCardImage,
  onCompleteCard,
  onShareOnboardingCard,
  onCompleteContactsStep,
  onCompleteEmailsStep,
  onSendOnboardingEmails,
  onBackToProfile,
  onBackToCard,
  setLoginEmail,
  setLoginPassword,
  setSignupEmail,
  setSignupPassword,
  setProfileName,
  setProfileSchool,
  setOnboardingPlans,
  campaignMessagesSent,
  onboardingEmailsSent,
}: Props) {
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [emailRecipients, setEmailRecipients] = useState<string[]>([]);
  const [emailInputFocused, setEmailInputFocused] = useState(false);
  const [showPlanPresets, setShowPlanPresets] = useState(false);
  const [termsModalVisible, setTermsModalVisible] = useState(false);
  const [privacyModalVisible, setPrivacyModalVisible] = useState(false);
  const [cardPreviewImageRatio, setCardPreviewImageRatio] = useState<{
    uri: string;
    value: number;
  } | null>(null);

  useEffect(() => {
    if (stage === 'signup') {
      setTermsAccepted(false);
    }
  }, [stage]);

  useEffect(() => {
    if (stage !== 'emails') {
      setEmailInput('');
      setEmailRecipients([]);
    }
  }, [stage]);

  const onCardPreviewImageLoad = (event: ImageLoadEventData) => {
    const { width, height } = event.source;
    if (width > 0 && height > 0) {
      setCardPreviewImageRatio({
        uri: onboardingCardImageUri,
        value: width / height,
      });
    }
  };

  const cardPreviewAspectRatio =
    cardPreviewImageRatio?.uri === onboardingCardImageUri ? cardPreviewImageRatio.value : 4 / 3;
  const cardTemplateSubtitle = profileSchool.trim() ? `${profileSchool.trim()} Graduate` : 'Graduate';

  const canSubmitSignup = !!signupEmail.trim() && !!signupPassword && termsAccepted;
  const canSubmitProfile = !!profileName.trim() && !!profileSchool.trim() && !!profilePhotoUri;
  const canSubmitCard = !!onboardingCardImageUri && !!onboardingPlans.trim();
  const canSubmitLogin = !!loginEmail.trim() && !!loginPassword;
  const stampDots = Array.from({ length: 24 });
  const templateYear = new Date().getFullYear();
  const emailProgress = Math.min(onboardingEmailsSent, 5);
  const normalizedEmailInput = emailInput.trim().toLowerCase();
  const isValidEmail = /^[^\s@]+@[^\s@]+$/.test(normalizedEmailInput);
  const canAddRecipient =
    isValidEmail &&
    !emailRecipients.includes(normalizedEmailInput) &&
    emailRecipients.length < 5;

  const onAddRecipient = () => {
    if (!canAddRecipient) {
      return;
    }

    setEmailRecipients((prev) => [...prev, normalizedEmailInput]);
    setEmailInput('');
  };

  const onRemoveRecipient = (email: string) => {
    setEmailRecipients((prev) => prev.filter((item) => item !== email));
  };

  const currentStep =
    stage === 'signup'
      ? 1
      : stage === 'profile'
      ? 2
      : stage === 'card'
      ? 3
      : stage === 'contacts'
      ? 4
      : stage === 'emails'
      ? 5
      : stage === 'login'
      ? 1
      : 0;

  const renderProgress = () => {
    if (stage === 'login') {
      return null;
    }

    return (
      <View style={styles.progressRow}>
        {[1, 2, 3, 4, 5].map((num, idx) => {
          const active = num === currentStep;
          const completed = num < currentStep;

          return (
            <View key={num} style={styles.progressItem}>
              <View style={[styles.progressDot, (active || completed) && styles.progressDotActive, active && styles.progressDotCurrent]}>
                <ThemedText style={[styles.progressNumber, (active || completed) && styles.progressNumberActive]}>
                  {completed ? '✓' : num}
                </ThemedText>
              </View>
              {idx < 4 ? <View style={[styles.progressLine, (completed || active) && styles.progressLineActive]} /> : null}
            </View>
          );
        })}
      </View>
    );
  };

  const renderLegalModal = (params: {
    visible: boolean;
    title: string;
    intro: string[];
    sections: LegalSection[];
    onClose: () => void;
  }) => (
    <Modal
      animationType="fade"
      transparent
      visible={params.visible}
      onRequestClose={params.onClose}
    >
      <View style={styles.termsModalOverlay}>
        <ThemedView style={styles.termsModalCard}>
          <View style={styles.termsModalHeader}>
            <ThemedText style={styles.termsModalTitle}>{params.title}</ThemedText>
            <Pressable
              style={styles.termsModalCloseButton}
              onPress={params.onClose}
              accessibilityRole="button"
              accessibilityLabel={`Close ${params.title}`}
            >
              <MaterialCommunityIcons name="close" size={20} color="#4b5563" />
            </Pressable>
          </View>
          <ScrollView style={styles.termsModalScroll} contentContainerStyle={styles.termsModalContent}>
            {params.intro.map((paragraph) => (
              <ThemedText key={paragraph} style={styles.termsModalIntroText}>
                {paragraph}
              </ThemedText>
            ))}

            {params.sections.map((section) => (
              <View key={section.title} style={styles.termsSection}>
                <ThemedText style={styles.termsSectionTitle}>{section.title}</ThemedText>
                {section.paragraphs.map((paragraph) => (
                  <ThemedText key={paragraph} style={styles.termsModalText}>
                    {paragraph}
                  </ThemedText>
                ))}
                {section.bullets ? (
                  <View style={styles.termsBulletList}>
                    {section.bullets.map((bullet) => (
                      <View key={bullet} style={styles.termsBulletRow}>
                        <ThemedText style={styles.termsBulletDot}>•</ThemedText>
                        <ThemedText style={styles.termsBulletText}>{bullet}</ThemedText>
                      </View>
                    ))}
                  </View>
                ) : null}
                {section.afterBullets?.map((paragraph) => (
                  <ThemedText key={paragraph} style={styles.termsModalText}>
                    {paragraph}
                  </ThemedText>
                ))}
              </View>
            ))}
          </ScrollView>
        </ThemedView>
      </View>
    </Modal>
  );

  if (stage === null) {
    return null;
  }

  return (
    <ThemedView style={styles.authFlowContainer}>
      {renderProgress()}

      <ScrollView
        key={modalScrollKey}
        style={styles.authPanelScrollView}
        contentContainerStyle={styles.authPanelScroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <ThemedView style={[styles.authPanel, stage !== 'card' && { maxHeight: authPanelMaxHeight }]}>
          {stage === 'login' ? (
            <Pressable style={styles.closeButton} onPress={onClose}>
              <ThemedText style={styles.closeButtonText}>Back</ThemedText>
            </Pressable>
          ) : null}

          {stage === 'login' && (
            <>
              <ThemedText style={styles.authTitle}>Welcome Back</ThemedText>
              <ThemedText
                style={styles.authSubtitle}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.72}
              >
                Sign in to continue your announcement campaign.
              </ThemedText>

              <View style={styles.formStack}>
                <View style={styles.fieldGroup}>
                  <ThemedText style={styles.fieldLabel}>Email Address</ThemedText>
                  <View style={styles.inputWithIcon}>
                    <MailFieldIcon />
                    <TextInput
                      value={loginEmail}
                      onChangeText={setLoginEmail}
                      placeholder="you@school.edu"
                      autoCapitalize="none"
                      keyboardType="email-address"
                      placeholderTextColor="#9ca3af"
                      style={styles.inputWithIconField}
                    />
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <ThemedText style={styles.fieldLabel}>Password</ThemedText>
                  <View style={styles.inputWithIcon}>
                    <LockFieldIcon />
                    <TextInput
                      value={loginPassword}
                      onChangeText={setLoginPassword}
                      placeholder="••••••••"
                      secureTextEntry
                      placeholderTextColor="#9ca3af"
                      style={styles.inputWithIconField}
                    />
                  </View>
                </View>
              </View>

              <Pressable
                style={[styles.primaryButton, (!canSubmitLogin || busy) && styles.primaryButtonDisabled]}
                onPress={onLogin}
                disabled={busy || !canSubmitLogin}>
                {busy ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <ThemedText style={styles.primaryButtonText}>Log in</ThemedText>
                )}
              </Pressable>

              <Pressable onPress={onOpenSignup}>
                <ThemedText style={styles.signupBottomLink}>
                  Don&apos;t have an account?{' '}
                  <ThemedText style={styles.signupBottomLinkAccent}>Create one</ThemedText>
                </ThemedText>
              </Pressable>
            </>
          )}

          {stage === 'signup' && (
            <>
              <ThemedText style={styles.authTitle}>Create Your Account</ThemedText>
              <ThemedText
                style={styles.authSubtitle}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.72}
              >
                Join us and start your first announcement campaign.
              </ThemedText>

              <View style={styles.formStack}>
                <View style={styles.fieldGroup}>
                  <ThemedText style={styles.fieldLabel}>Email Address</ThemedText>
                  <View style={styles.inputWithIcon}>
                    <MailFieldIcon />
                    <TextInput
                      value={signupEmail}
                      onChangeText={setSignupEmail}
                      placeholder="you@school.edu"
                      autoCapitalize="none"
                      keyboardType="email-address"
                      placeholderTextColor="#9ca3af"
                      style={styles.inputWithIconField}
                    />
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <ThemedText style={styles.fieldLabel}>Password</ThemedText>
                  <View style={styles.inputWithIcon}>
                    <LockFieldIcon />
                    <TextInput
                      value={signupPassword}
                      onChangeText={setSignupPassword}
                      placeholder="••••••••"
                      secureTextEntry
                      placeholderTextColor="#9ca3af"
                      style={styles.inputWithIconField}
                    />
                  </View>
                </View>
              </View>

              <View style={styles.termsRow}>
                <Pressable
                  onPress={() => setTermsAccepted((prev) => !prev)}
                  style={[styles.checkbox, termsAccepted ? styles.checkboxChecked : null]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: termsAccepted }}
                >
                  {termsAccepted ? <ThemedText style={styles.checkboxMark}>✓</ThemedText> : null}
                </Pressable>
                <View style={styles.legalTextRow}>
                  <ThemedText style={styles.legalText}>I understand and agree to the </ThemedText>
                  <Pressable onPress={() => setTermsModalVisible(true)} hitSlop={6}>
                    <ThemedText style={styles.legalLink}>Terms of Service</ThemedText>
                  </Pressable>
                  <ThemedText style={styles.legalText}> and </ThemedText>
                  <Pressable onPress={() => setPrivacyModalVisible(true)} hitSlop={6}>
                    <ThemedText style={styles.legalLink}>Privacy Policy</ThemedText>
                  </Pressable>
                </View>
              </View>

              <Pressable
                style={[styles.primaryButton, (!canSubmitSignup || busy) && styles.primaryButtonDisabled]}
                onPress={onCreateAccount}
                disabled={busy || !canSubmitSignup}>
                {busy ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <ThemedText style={styles.primaryButtonText}>Create Account</ThemedText>
                )}
              </Pressable>

              <Pressable onPress={onSwitchToLoginFromSignup}>
                <ThemedText style={styles.signupBottomLink}>
                  Already have an account? <ThemedText style={styles.signupBottomLinkAccent}>Sign in</ThemedText>
                </ThemedText>
              </Pressable>
            </>
          )}

          {stage === 'profile' && (
            <>
              <ThemedText style={styles.authTitle}>Set Up Your Profile</ThemedText>
              <ThemedText style={styles.authSubtitle}>
                Let&apos;s personalize your announcement campaigns.
              </ThemedText>

              <View style={styles.profilePhotoWrap}>
                <View style={styles.profilePhotoCircle}>
                  {profilePhotoUri ? (
                    <Image source={{ uri: profilePhotoUri }} style={styles.profilePhotoImage} contentFit="cover" />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <MaterialCommunityIcons name="account-outline" size={54} color="#98a1b2" />
                    </View>
                  )}
                </View>
                <Pressable style={styles.profilePhotoButton} onPress={onPickProfilePhoto}>
                  <MaterialCommunityIcons name="camera-outline" size={18} color="#ffffff" />
                </Pressable>
              </View>

              <ThemedText style={styles.fieldLabel}>Full Name</ThemedText>
              <View style={styles.inputWithIcon}>
                  <MaterialCommunityIcons name="account-outline" size={18} color="#98a1b2" style={styles.fieldIcon} />
                <TextInput
                  value={profileName}
                  onChangeText={setProfileName}
                  placeholder="John Doe"
                  placeholderTextColor="#8a8f97"
                  style={styles.inputWithIconField}
                />
              </View>

              <ThemedText style={styles.fieldLabel}>School / University</ThemedText>
              <View style={styles.inputWithIcon}>
                <MaterialCommunityIcons name="school-outline" size={18} color="#98a1b2" style={styles.fieldIcon} />
                <TextInput
                  value={profileSchool}
                  onChangeText={setProfileSchool}
                  placeholder="Stanford University"
                  placeholderTextColor="#8a8f97"
                  style={styles.inputWithIconField}
                />
              </View>

              <Pressable
                style={[styles.primaryButton, (!canSubmitProfile || busy) && styles.primaryButtonDisabled]}
                onPress={onCompleteProfile}
                disabled={busy || !canSubmitProfile}>
                {busy ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <ThemedText style={styles.primaryButtonText}>Continue</ThemedText>
                )}
              </Pressable>
            </>
          )}

          {stage === 'card' && (
            <>
              <Pressable style={styles.stepBackButton} onPress={onBackToProfile} disabled={busy}>
                <ThemedText style={styles.stepBackButtonText}>← Back</ThemedText>
              </Pressable>

              <ThemedText style={styles.authTitle}>Design Your Card</ThemedText>
              <ThemedText style={styles.authSubtitle}>Add a photo to your announcement card.</ThemedText>

              <View
                style={[
                  styles.cardPreviewBox,
                  onboardingCardImageUri
                    ? { aspectRatio: cardPreviewAspectRatio }
                    : styles.cardPreviewPlaceholderBox,
                ]}>
                {onboardingCardImageUri ? (
                  <>
                    <Image
                      source={{ uri: onboardingCardImageUri }}
                      style={styles.cardPreviewImage}
                      contentFit="contain"
                      onLoad={onCardPreviewImageLoad}
                    />
                    <View style={styles.cardTemplateShade} pointerEvents="none" />
                    <View style={styles.cardTemplateContent} pointerEvents="none">
                      <ThemedText style={styles.cardTemplateCaption}>Class of</ThemedText>
                      <ThemedText style={styles.cardTemplateYear}>{templateYear}</ThemedText>
                      <View style={styles.cardTemplateRule} />
                      <ThemedText style={styles.cardTemplateName}>{profileName.trim() || 'XXX'}</ThemedText>
                      <ThemedText style={styles.cardTemplateSubtitle}>{cardTemplateSubtitle}</ThemedText>
                    </View>
                    <Pressable style={styles.cardTemplateChangeButton} onPress={onPickOnboardingCardImage}>
                      <ThemedText style={styles.cardTemplateChangeText}>Change</ThemedText>
                    </Pressable>
                  </>
                ) : (
                  <Pressable style={styles.cardPreviewPlaceholder} onPress={onPickOnboardingCardImage}>
                    <AddPhotoIcon />
                    <ThemedText style={styles.addPhotoLabel}>ADD PHOTO</ThemedText>
                  </Pressable>
                )}

                <View pointerEvents="none" style={styles.stampEdgeTop}>
                  {stampDots.map((_, index) => (
                    <View key={`top-${index}`} style={styles.stampDot} />
                  ))}
                </View>
                <View pointerEvents="none" style={styles.stampEdgeBottom}>
                  {stampDots.map((_, index) => (
                    <View key={`bottom-${index}`} style={styles.stampDot} />
                  ))}
                </View>
                <View pointerEvents="none" style={styles.stampEdgeLeft}>
                  {stampDots.map((_, index) => (
                    <View key={`left-${index}`} style={styles.stampDot} />
                  ))}
                </View>
                <View pointerEvents="none" style={styles.stampEdgeRight}>
                  {stampDots.map((_, index) => (
                    <View key={`right-${index}`} style={styles.stampDot} />
                  ))}
                </View>
                <View pointerEvents="none" style={[styles.stampDot, styles.stampCornerTopLeft]} />
                <View pointerEvents="none" style={[styles.stampDot, styles.stampCornerTopRight]} />
                <View pointerEvents="none" style={[styles.stampDot, styles.stampCornerBottomLeft]} />
                <View pointerEvents="none" style={[styles.stampDot, styles.stampCornerBottomRight]} />
              </View>

              <ThemedText style={styles.fieldLabel}>Your Plans</ThemedText>
              <View style={styles.planPresetWrap}>
                <Pressable
                  style={styles.planPresetButton}
                  onPress={() => setShowPlanPresets((current) => !current)}>
                  <ThemedText style={styles.planPresetButtonText}>Choose a suggested plan</ThemedText>
                  <MaterialCommunityIcons
                    name={showPlanPresets ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color="#4f46e5"
                  />
                </Pressable>
                {showPlanPresets ? (
                  <ThemedView style={styles.planPresetMenu}>
                    {PLAN_PRESETS.map((preset) => (
                      <Pressable
                        key={preset}
                        style={styles.planPresetOption}
                        onPress={() => {
                          setOnboardingPlans(preset);
                          setShowPlanPresets(false);
                        }}>
                        <ThemedText style={styles.planPresetOptionText}>{preset}</ThemedText>
                      </Pressable>
                    ))}
                  </ThemedView>
                ) : null}
              </View>
              <TextInput
                value={onboardingPlans}
                onChangeText={setOnboardingPlans}
                placeholder="Share what you're working on or your future plans..."
                placeholderTextColor="#9aa3ac"
                style={[styles.input, styles.multilineInput]}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />

              <Pressable
                style={[styles.primaryButton, (!canSubmitCard || busy) && styles.primaryButtonDisabled]}
                onPress={onCompleteCard}
                disabled={busy || !canSubmitCard}>
                {busy ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <ThemedText style={styles.primaryButtonText}>Continue</ThemedText>
                )}
              </Pressable>
            </>
          )}

          {stage === 'contacts' && (
            <>
              <Pressable style={styles.stepBackButton} onPress={onBackToCard} disabled={busy}>
                <ThemedText style={styles.stepBackButtonText}>← Back</ThemedText>
              </Pressable>

              <ThemedText style={styles.authTitle}>Share with Your Contacts</ThemedText>
              <ThemedText style={styles.authSubtitle}>Send your card to 10 contacts to complete this step.</ThemedText>

              <ThemedView style={styles.contactsProgressCard}>
                <View style={styles.contactsProgressHeader}>
                  <ThemedText style={styles.contactsProgressLabel}>Progress</ThemedText>
                  <ThemedText style={styles.contactsProgressCount}>{`${campaignMessagesSent}/10`}</ThemedText>
                </View>

                <ThemedView style={styles.contactsProgressTrack}>
                  <ThemedView
                    style={[
                      styles.contactsProgressFill,
                      { width: `${Math.min(campaignMessagesSent, 10) * 10}%` },
                    ]}
                  />
                </ThemedView>

                {campaignMessagesSent >= 10 ? (
                  <ThemedView style={styles.contactsSuccessBanner}>
                    <ThemedText style={styles.contactsSuccessText}>✓ Great job! You can continue now</ThemedText>
                  </ThemedView>
                ) : null}
              </ThemedView>

              <ThemedView style={styles.contactsHelpBox}>
                <ThemedText style={styles.contactsHelpText}>
                  <ThemedText style={styles.contactsHelpBold}>How to share:</ThemedText> Tap the button below to send your card via text message to your contacts. Each message counts toward your 10 contact goal!
                </ThemedText>
              </ThemedView>

              <Pressable
                style={[styles.contactsShareButton, busy && styles.primaryButtonDisabled]}
                onPress={onShareOnboardingCard}
                disabled={busy}>
                <View style={styles.sendButtonContentRow}>
                  <MaterialCommunityIcons name="message-outline" size={18} color="#ffffff" />
                  <ThemedText style={styles.contactsShareButtonText}>Send Message ({campaignMessagesSent})</ThemedText>
                </View>
              </Pressable>

              {campaignMessagesSent >= 10 ? (
                <Pressable style={[styles.contactsNextButton, busy && styles.primaryButtonDisabled]} onPress={onCompleteContactsStep} disabled={busy}>
                  <ThemedText style={styles.contactsNextButtonText}>Next: Send Emails</ThemedText>
                </Pressable>
              ) : null}

              <Pressable onPress={onCompleteContactsStep} disabled={busy}>
                <ThemedText style={styles.contactsSkipLink}>Skip for now</ThemedText>
              </Pressable>
            </>
          )}

          {stage === 'emails' && (
            <>
              <ThemedText style={styles.authTitle}>Send Email Invitations</ThemedText>
              <ThemedText style={styles.authSubtitle}>Add email addresses and we'll send your card</ThemedText>

              <ThemedView style={styles.emailsProgressCard}>
                <View style={styles.emailsProgressHeader}>
                  <ThemedText style={styles.emailsProgressLabel}>Progress</ThemedText>
                  <ThemedText style={styles.emailsProgressCount}>{`${onboardingEmailsSent}/5`}</ThemedText>
                </View>
                <ThemedView style={styles.emailsProgressTrack}>
                  <ThemedView style={[styles.emailsProgressFill, { width: `${emailProgress * 20}%` }]} />
                </ThemedView>
              </ThemedView>

              <ThemedText style={styles.fieldLabel}>Email Addresses</ThemedText>
              <View style={styles.emailsInputRow}>
                <View style={[styles.emailsInputFocusRing, emailInputFocused && styles.emailsInputFocusRingActive]}>
                  <TextInput
                    value={emailInput}
                    onChangeText={setEmailInput}
                    onFocus={() => setEmailInputFocused(true)}
                    onBlur={() => setEmailInputFocused(false)}
                    placeholder="friend@email.com"
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholderTextColor="#9ca3af"
                    style={styles.emailsInputField}
                  />
                </View>
                <Pressable
                  style={[styles.emailsAddButton, canAddRecipient ? styles.emailsAddButtonEnabled : styles.primaryButtonDisabled]}
                  onPress={onAddRecipient}
                  disabled={!canAddRecipient}>
                  <ThemedText style={styles.emailsAddButtonText}>Add</ThemedText>
                </Pressable>
              </View>

              {emailRecipients.length > 0 ? (
                <View style={styles.emailsRecipientsWrap}>
                  <ThemedText style={styles.emailsRecipientsTitle}>{`Recipients (${emailRecipients.length})`}</ThemedText>
                  <ScrollView style={styles.emailsRecipientsList} nestedScrollEnabled>
                    {emailRecipients.map((email) => (
                      <View key={email} style={styles.emailsRecipientItem}>
                        <MaterialCommunityIcons name="email-outline" size={16} color="#9333ea" />
                        <ThemedText style={styles.emailsRecipientText} numberOfLines={1}>{email}</ThemedText>
                        <Pressable onPress={() => onRemoveRecipient(email)}>
                          <ThemedText style={styles.emailsRecipientRemove}>✕</ThemedText>
                        </Pressable>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              ) : null}

              <ThemedView style={styles.emailsHelpBox}>
                <ThemedText style={styles.emailsHelpText}>
                  <ThemedText style={styles.emailsHelpBold}>We'll send for you:</ThemedText> Once you submit, we'll send your custom card link to all the email addresses above.
                </ThemedText>
              </ThemedView>

              <Pressable
                style={[styles.emailsSendButton, (emailRecipients.length === 0 || busy) && styles.primaryButtonDisabled]}
                disabled={emailRecipients.length === 0 || busy}
                onPress={() => {
                  void (async () => {
                    const didSend = await onSendOnboardingEmails(emailRecipients);
                    if (didSend) {
                      setEmailRecipients([]);
                      setEmailInput('');
                    }
                  })();
                }}>
                <View style={styles.sendButtonContentRow}>
                  <MaterialCommunityIcons name="email-outline" size={18} color="#ffffff" />
                  <ThemedText style={styles.emailsSendButtonText}>{`Send to ${emailRecipients.length} People`}</ThemedText>
                </View>
              </Pressable>

              <Pressable onPress={onCompleteEmailsStep} disabled={busy}>
                <ThemedText style={styles.contactsSkipLink}>Skip for now</ThemedText>
              </Pressable>
            </>
          )}

          {errorMessage && <ThemedText style={styles.errorText}>{errorMessage}</ThemedText>}
        </ThemedView>
      </ScrollView>

      {renderLegalModal({
        visible: termsModalVisible,
        title: 'Terms of Service',
        intro: TERMS_INTRO,
        sections: TERMS_SECTIONS,
        onClose: () => setTermsModalVisible(false),
      })}

      {renderLegalModal({
        visible: privacyModalVisible,
        title: 'Privacy Policy',
        intro: PRIVACY_INTRO,
        sections: PRIVACY_SECTIONS,
        onClose: () => setPrivacyModalVisible(false),
      })}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  authFlowContainer: {
    flex: 1,
    minHeight: '100%',
    width: '100%',
    backgroundColor: '#eef2ff',
    paddingTop: 120,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 38,
    paddingRight: 6,
    marginBottom: 12,
  },
  progressItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'visible',
  },
  progressLine: {
    flex: 1,
    height: 4,
    backgroundColor: '#d1d5db',
    borderRadius: 4,
  },
  progressLineActive: {
    backgroundColor: '#4f46e5',
  },
  progressDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#d1d5db',
    zIndex: 1,
  },
  progressDotActive: {
    backgroundColor: '#4f46e5',
  },
  progressDotCurrent: {
    borderWidth: 3,
    borderColor: '#c7d2fe',
  },
  progressNumber: {
    color: '#4b5563',
    fontWeight: '700',
    fontSize: 13,
  },
  progressNumberActive: {
    color: '#ffffff',
  },
  authPanelScrollView: {
    width: '100%',
    flex: 1,
  },
  authPanelScroll: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    paddingHorizontal: 12,
    paddingTop: 0,
    paddingBottom: 6,
  },
  authPanel: {
    width: '100%',
    alignSelf: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 18,
    gap: 7,
    minHeight: 0,
    shadowColor: '#111827',
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 6,
  },
  closeButton: {
    alignSelf: 'flex-start',
    marginBottom: -2,
    paddingHorizontal: 0,
    paddingVertical: 2,
  },
  closeButtonText: {
    color: '#4f46e5',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  authTitle: {
    fontSize: 25,
    lineHeight: 34,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 0,
    paddingVertical: 0,
  },
  authSubtitle: {
    color: '#6b7280',
    marginBottom: 0,
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 14,
    paddingHorizontal: 0,
  },
  formStack: {
    gap: 10,
    marginTop: 0,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    marginTop: 0,
    marginBottom: 0,
    color: '#374151',
    fontWeight: '500',
    fontSize: 14,
    lineHeight: 20,
  },
  inputWithIcon: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    minHeight: 5,
    paddingHorizontal: 10,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
  },
  fieldIcon: {
    marginRight: 10,
  },
  inputWithIconField: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    color: '#111827',
    paddingVertical: 12,
  },
  mailIconWrap: {
    width: 18,
    height: 14,
    marginRight: 10,
    position: 'relative',
  },
  mailIconBody: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderWidth: 1.6,
    borderColor: '#9ca3af',
    borderRadius: 3,
  },
  mailIconFlapLeft: {
    position: 'absolute',
    left: 2,
    top: 4,
    width: 8,
    height: 1.6,
    backgroundColor: '#9ca3af',
    transform: [{ rotate: '33deg' }],
  },
  mailIconFlapRight: {
    position: 'absolute',
    right: 2,
    top: 4,
    width: 8,
    height: 1.6,
    backgroundColor: '#9ca3af',
    transform: [{ rotate: '-33deg' }],
  },
  lockIconWrap: {
    width: 18,
    height: 18,
    marginRight: 10,
    alignItems: 'center',
  },
  lockIconShackle: {
    width: 10,
    height: 7,
    borderWidth: 1.6,
    borderBottomWidth: 0,
    borderColor: '#9ca3af',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  lockIconBody: {
    marginTop: -1,
    width: 14,
    height: 10,
    borderRadius: 3,
    borderWidth: 1.6,
    borderColor: '#9ca3af',
  },
  personFieldIcon: {
    width: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  personFieldHead: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#98a1b2',
  },
  personFieldBody: {
    marginTop: 2,
    width: 14,
    height: 7,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: '#98a1b2',
  },
  gradCapIcon: {
    width: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  gradCapTop: {
    width: 14,
    height: 14,
    borderWidth: 2,
    borderColor: '#98a1b2',
    backgroundColor: 'transparent',
    transform: [{ rotate: '45deg' }],
  },
  gradCapBase: {
    marginTop: -2,
    width: 12,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#98a1b2',
  },
  gradCapTassel: {
    position: 'absolute',
    right: 2,
    top: 8,
    width: 2,
    height: 10,
    backgroundColor: '#98a1b2',
    borderRadius: 1,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#ffffff',
  },
  multilineInput: {
    minHeight: 88,
  },
  planPresetWrap: {
    gap: 8,
  },
  planPresetButton: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#c7d2fe',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#eef2ff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  planPresetButtonText: {
    flex: 1,
    color: '#4f46e5',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  planPresetMenu: {
    borderWidth: 1,
    borderColor: '#e0e7ff',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
  },
  planPresetOption: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#eef2ff',
  },
  planPresetOptionText: {
    color: '#374151',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  passwordHintBox: {
    borderRadius: 10,
    backgroundColor: '#ebf2fb',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  passwordHintText: {
    color: '#4d5965',
    fontSize: 13,
  },
  primaryButton: {
    backgroundColor: '#4f46e5',
    borderRadius: 18,
    alignItems: 'center',
    paddingVertical: 16,
    marginTop: 8,
  },
  primaryButtonDisabled: {
    opacity: 1,
    backgroundColor: '#d1d5db',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontWeight: '500',
    fontSize: 15,
    lineHeight: 22,
  },
  legalText: {
    color: '#374151',
    fontSize: 12,
    lineHeight: 18,
  },
  legalTextRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  legalLink: {
    color: '#4f46e5',
    fontWeight: '500',
    fontSize: 12,
    lineHeight: 18,
    textDecorationLine: 'underline',
  },
  termsRow: {
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  checkbox: {
    marginTop: 0,
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#9ca3af',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  checkboxChecked: {
    borderColor: '#4f46e5',
    backgroundColor: '#4f46e5',
  },
  checkboxMark: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 10,
  },
  termsModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  termsModalCard: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '82%',
    borderRadius: 18,
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  termsModalHeader: {
    minHeight: 58,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  termsModalTitle: {
    color: '#111827',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
  },
  termsModalCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  termsModalScroll: {
    flexGrow: 0,
  },
  termsModalContent: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 26,
  },
  termsModalIntroText: {
    color: '#111827',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 18,
  },
  termsSection: {
    marginTop: 14,
  },
  termsSectionTitle: {
    color: '#111827',
    fontSize: 15,
    lineHeight: 15,
    fontWeight: '900',
    marginBottom: 15,
  },
  termsModalText: {
    color: '#111827',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 14,
  },
  termsBulletList: {
    marginTop: 2,
    marginBottom: 8,
    paddingLeft: 18,
    gap: 6,
  },
  termsBulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  termsBulletDot: {
    color: '#111827',
    fontSize: 18,
    lineHeight: 21,
    fontWeight: '800',
  },
  termsBulletText: {
    flex: 1,
    color: '#111827',
    fontSize: 14,
    lineHeight: 21,
  },
  signupBottomLink: {
    color: '#6b7280',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 0,
    marginBottom: 0,
  },
  signupBottomLinkAccent: {
    color: '#4f46e5',
    fontWeight: '500',
    fontSize: 14,
  },
  profilePhotoWrap: {
    alignSelf: 'center',
    marginTop: 4,
    marginBottom: 6,
  },
  profilePhotoCircle: {
    width: 110,
    height: 110,
    borderRadius: 66,
    backgroundColor: '#d4d7de',
    borderWidth: 8,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#111827',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  profilePhotoImage: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  profilePhotoButton: {
    position: 'absolute',
    right: -2,
    bottom: 6,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#4f46e5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardPreviewBox: {
    width: '100%',
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 0,
    backgroundColor: '#cfcccd',
    marginBottom: 12,
  },
  cardPreviewPlaceholderBox: {
    height: 300,
  },
  stampEdgeTop: {
    position: 'absolute',
    top: -5,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stampEdgeBottom: {
    position: 'absolute',
    bottom: -5,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stampEdgeLeft: {
    position: 'absolute',
    left: -5,
    top: 12,
    bottom: 12,
    justifyContent: 'space-between',
  },
  stampEdgeRight: {
    position: 'absolute',
    right: -5,
    top: 12,
    bottom: 12,
    justifyContent: 'space-between',
  },
  stampDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#ffffff',
  },
  stampCornerTopLeft: {
    position: 'absolute',
    top: -1,
    left: -1,
  },
  stampCornerTopRight: {
    position: 'absolute',
    top: -1,
    right: -1,
  },
  stampCornerBottomLeft: {
    position: 'absolute',
    bottom: -1,
    left: -1,
  },
  stampCornerBottomRight: {
    position: 'absolute',
    right: -1,
    bottom: -1,
  },
  cardPreviewImage: {
    width: '100%',
    height: '100%',
  },
  cardTemplateShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(16, 24, 40, 0.18)',
  },
  cardTemplateContent: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 10,
    alignItems: 'center',
  },
  cardTemplateCaption: {
    color: '#f8c94d',
    fontSize: 26,
    lineHeight: 30,
    fontWeight: '500',
    fontStyle: 'italic',
    fontFamily: Platform.select({ ios: 'Snell Roundhand', android: 'cursive', web: 'cursive' }),
  },
  cardTemplateYear: {
    color: '#ffffff',
    fontSize: 50,
    lineHeight: 54,
    fontWeight: '700',
    letterSpacing: 2,
    marginTop: 0,
    fontFamily: Fonts.serif,
  },
  cardTemplateRule: {
    width: '68%',
    height: 1,
    backgroundColor: 'rgba(255, 215, 90, 0.75)',
    marginTop: 5,
    marginBottom: 5,
  },
  cardTemplateName: {
    color: '#ffffff',
    fontSize: 21,
    lineHeight: 24,
    fontWeight: '600',
    letterSpacing: 3,
    fontFamily: Fonts.serif,
  },
  cardTemplateSubtitle: {
    color: '#ffffff',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    fontStyle: 'italic',
    marginTop: 2,
    fontFamily: Fonts.serif,
  },
  cardTemplateChangeButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    shadowColor: '#111827',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
  cardTemplateChangeText: {
    color: '#374151',
    fontWeight: '700',
    fontSize: 13,
    lineHeight: 16,
  },
  cardPreviewPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  contactsProgressCard: {
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 14,
    backgroundColor: '#f5f1fb',
    gap: 14,
  },
  contactsProgressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  contactsProgressLabel: {
    color: '#374151',
    fontWeight: '700',
    fontSize: 16,
    lineHeight: 20,
  },
  contactsProgressCount: {
    color: '#4f46e5',
    fontWeight: '800',
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: 0.5,
  },
  contactsProgressTrack: {
    height: 16,
    borderRadius: 999,
    backgroundColor: '#e4e7ee',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  contactsProgressFill: {
    height: 16,
    borderRadius: 999,
    backgroundColor: '#4f46e5',
  },
  contactsSuccessBanner: {
    borderRadius: 16,
    backgroundColor: '#e8f8ec',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  contactsSuccessText: {
    color: '#12823e',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  contactsHelpBox: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#b9d3ff',
    backgroundColor: '#edf4ff',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  contactsHelpText: {
    color: '#2d4f8d',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  contactsHelpBold: {
    color: '#1d3d73',
    fontWeight: '800',
  },
  contactsShareButton: {
    borderRadius: 18,
    backgroundColor: '#0ea548',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  contactsShareButtonText: {
    color: '#ffffff',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  },
  sendButtonContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  contactsNextButton: {
    borderRadius: 18,
    backgroundColor: '#4f46e5',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  contactsNextButtonText: {
    color: '#ffffff',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  },
  contactsSkipLink: {
    color: '#6b7280',
    textDecorationLine: 'underline',
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  emailsProgressCard: {
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 14,
    backgroundColor: '#f6f1f9',
    gap: 14,
  },
  emailsProgressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emailsProgressLabel: {
    color: '#374151',
    fontWeight: '700',
    fontSize: 16,
    lineHeight: 20,
  },
  emailsProgressCount: {
    color: '#9333ea',
    fontWeight: '800',
    fontSize: 28,
    lineHeight: 32,
  },
  emailsProgressTrack: {
    height: 16,
    borderRadius: 999,
    backgroundColor: '#d7dbe2',
    overflow: 'hidden',
  },
  emailsProgressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#9333ea',
  },
  emailsInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  emailsInputFocusRing: {
    flex: 1,
    borderRadius: 18,
    padding: 2,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  emailsInputFocusRingActive: {
    borderColor: '#7c3aed',
  },
  emailsInputField: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: '#111827',
    backgroundColor: '#ffffff',
  },
  emailsAddButton: {
    minWidth: 78,
    borderRadius: 16,
    backgroundColor: '#c5cad4',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  emailsAddButtonEnabled: {
    backgroundColor: '#7c3aed',
  },
  emailsAddButtonText: {
    color: '#ffffff',
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '700',
  },
  emailsRecipientsWrap: {
    gap: 8,
  },
  emailsRecipientsTitle: {
    color: '#374151',
    fontWeight: '700',
    fontSize: 15,
    lineHeight: 20,
  },
  emailsRecipientsList: {
    maxHeight: 184,
  },
  emailsRecipientItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    backgroundColor: '#f2ecf8',
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 8,
  },
  emailsRecipientText: {
    flex: 1,
    color: '#374151',
    fontSize: 15,
    lineHeight: 20,
  },
  emailsRecipientRemove: {
    color: '#9ca3af',
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '700',
    paddingHorizontal: 4,
  },
  emailsHelpBox: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#d9b8f7',
    backgroundColor: '#f6eeff',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  emailsHelpText: {
    color: '#5b2b96',
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '500',
  },
  emailsHelpBold: {
    color: '#5b21b6',
    fontWeight: '800',
  },
  emailsSendButton: {
    borderRadius: 18,
    backgroundColor: '#9333ea',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  emailsSendButtonText: {
    color: '#ffffff',
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '700',
  },
  addPhotoIconWrap: {
    width: 52,
    height: 52,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoIconFrame: {
    position: 'absolute',
    top: 11,
    width: 30,
    height: 26,
    borderWidth: 2.5,
    borderColor: '#ffffff',
    borderRadius: 4,
  },
  addPhotoIconSun: {
    position: 'absolute',
    top: 16,
    left: 18,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#ffffff',
  },
  addPhotoIconMountain: {
    position: 'absolute',
    top: 19,
    left: 15,
    width: 16,
    height: 11,
    borderLeftWidth: 2.5,
    borderBottomWidth: 2.5,
    borderColor: '#ffffff',
    transform: [{ rotate: '45deg' }],
  },
  addPhotoIconPlusBadge: {
    position: 'absolute',
    top: 4,
    right: 2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoIconPlus: {
    color: '#5f5652',
    fontSize: 13,
    lineHeight: 13,
    fontWeight: '900',
  },
  addPhotoLabel: {
    color: '#5f5652',
    fontWeight: '800',
    letterSpacing: 0.7,
    fontSize: 14,
  },
  cardActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  stepBackButton: {
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  stepBackButtonText: {
    color: '#4b5563',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  errorText: {
    color: '#ba1a1a',
    fontWeight: '600',
    marginTop: 2,
  },
  placeholderBox: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#cfd5df',
    backgroundColor: '#eef1f7',
    paddingVertical: 28,
    alignItems: 'center',
    marginVertical: 16,
  },
  placeholderText: {
    color: '#4d5b70',
    fontWeight: '700',
    fontSize: 16,
  },
});
