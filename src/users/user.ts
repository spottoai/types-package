import type { CustomPropertyValues } from '../customProperties';
import type { UserImpersonationContext } from '../identity/userImpersonation';

export type InviteType = 'standard' | 'trial';
export type OnboardingIntent = 'azureDelegatedConnect';

export interface InviteOnboardingIntent {
  inviteType?: InviteType;
  onboardingIntent?: OnboardingIntent;
  canConnectAzureTrial?: boolean;
  onboardingIntentCreatedAt?: Date | string;
  onboardingIntentExpiresAt?: Date | string;
}

export interface BaseUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  authProviderName?: string;
  authProviderType?: string;
  createdAt: string;
  updatedAt: string;
}

export interface User extends BaseUser {
  companyId: string;
  role: number;
  isPendingInvite: boolean;
  invitedBy: string;
  inviteType?: InviteType;
  onboardingIntent?: OnboardingIntent;
  canConnectAzureTrial?: boolean;
  onboardingIntentCreatedAt?: Date | string;
  onboardingIntentExpiresAt?: Date | string;
  customProperties?: CustomPropertyValues;
}

export interface UserProfile extends BaseUser {
  name?: string;
  Timestamp: string;
  criticalAlertsEnabled: boolean;
  emailNotificationsEnabled: boolean;
  language: string;
  marketingNotificationsEnabled: boolean;
  monthlyReportsEnabled: boolean;
  newRecommendationsNotify: boolean;
  /** Present on `GET /me` only while the request is impersonated; the profile fields are then the target user's. */
  impersonation?: UserImpersonationContext;
}

export interface UserInviteLink extends InviteOnboardingIntent {
  link: string;
}
