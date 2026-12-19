import React from 'react';
import { User } from '../../types';
import { UserSubmissionsTab } from './UserSubmissionsTab';
import { UserAppearanceTab } from './UserAppearanceTab';
import { useUserProfile } from './profile/useUserProfile';
import { ProfileHeader } from './profile/ProfileHeader';
import { ProfileTabsNav } from './profile/ProfileTabsNav';
import { ProfileOverviewTab } from './profile/ProfileOverviewTab';
import { ProfileDetailsTab } from './profile/ProfileDetailsTab';
import { PasswordTab } from './profile/PasswordTab';
import { TwoFactorTab } from './profile/TwoFactorTab';
import { PasskeysTab } from './profile/PasskeysTab';
import { SocialAccountsTab } from './profile/SocialAccountsTab';
import { NotificationsTab } from './profile/NotificationsTab';
import { PrivateMessagesTab } from './profile/PrivateMessagesTab';
import { ProfileSecurityFootnote } from './profile/ProfileSecurityFootnote';

interface UserProfileViewProps {
  user: User;
  onProfileUpdated: (updatedUser: User) => void;
  onOpenCase?: () => void;
  onLogout?: () => void;
}

export const UserProfileView: React.FC<UserProfileViewProps> = ({ user, onProfileUpdated, onOpenCase, onLogout }) => {
  const profile = useUserProfile(user, onProfileUpdated);
  const { activeTab, setActiveTab } = profile;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs max-w-5xl mx-auto space-y-6">
      <ProfileHeader user={user} onOpenCase={onOpenCase} onLogout={onLogout} />

      <ProfileTabsNav activeTab={activeTab} setActiveTab={setActiveTab} />

      {activeTab === 'overview' && (
        <ProfileOverviewTab user={user} {...profile} />
      )}
      {activeTab === 'messages' && (
        <PrivateMessagesTab />
      )}
      {activeTab === 'profile' && (
        <ProfileDetailsTab user={user} {...profile} />
      )}

      {/* --- TAB 2: ZMĚNA HESLA --- */}
      {activeTab === 'appearance' && (
        <UserAppearanceTab user={user} />
      )}

      {activeTab === 'password' && (
        <PasswordTab {...profile} />
      )}

      {activeTab === 'security' && (
        <TwoFactorTab user={user} onProfileUpdated={onProfileUpdated} {...profile} />
      )}

      {activeTab === 'passkeys' && (
        <PasskeysTab {...profile} />
      )}

      {activeTab === 'social' && (
        <SocialAccountsTab {...profile} />
      )}

      {/* --- TAB 6: NOTIFIKACE & UPOZORNĚNÍ --- */}

      {activeTab === 'submissions' && (
        <UserSubmissionsTab />
      )}
      {activeTab === 'notifications' && (
        <NotificationsTab {...profile} />
      )}

      <ProfileSecurityFootnote />
    </div>
  );
};
