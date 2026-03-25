import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Calendar, Crown, Settings, LogOut, Edit2, Save, X } from 'lucide-react';
import { useSupabaseAuth } from '~/lib/hooks/useSupabaseAuth';
import { useLanguage } from '~/lib/hooks/useLanguage';

interface UserProfileProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
}

export function UserProfile({ isOpen, onClose, onOpenSettings }: UserProfileProps) {
  const { user, userProfile, signOut, updateProfile, loading } = useSupabaseAuth();
  const { t } = useLanguage();
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    displayName: userProfile?.displayName || '',
    email: userProfile?.email || '',
  });

  const handleSave = async () => {
    if (!userProfile) {
      return;
    }

    const result = await updateProfile({
      displayName: editData.displayName,
      email: editData.email,
    });

    if (result.success) {
      setIsEditing(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    onClose();
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat(userProfile?.settings.language || 'es', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  };

  const getSubscriptionBadge = () => {
    const tier = userProfile?.subscription.tier || 'free';
    const badges = {
      free: { label: t('profile.free'), color: 'bg-gray-100 text-gray-700' },
      pro: { label: t('profile.pro'), color: 'bg-purple-100 text-purple-700' },
      enterprise: { label: t('profile.enterprise'), color: 'bg-gold-100 text-gold-700' },
    };

    return badges[tier] || badges.free;
  };

  if (!isOpen || !userProfile) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative bg-gradient-to-r from-purple-600 to-blue-600 p-6 text-white">
          <button onClick={onClose} className="absolute right-4 top-4 text-white/80 hover:text-white transition-colors">
            <X size={24} />
          </button>

          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
                {userProfile.photoURL ? (
                  <img
                    src={userProfile.photoURL}
                    alt={userProfile.displayName}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <User size={40} className="text-white" />
                )}
              </div>

              {/* Subscription Badge */}
              <div
                className={`absolute -bottom-2 -right-2 px-2 py-1 rounded-full text-xs font-semibold ${getSubscriptionBadge().color}`}
              >
                {getSubscriptionBadge().label}
              </div>
            </div>

            <div className="flex-1">
              {isEditing ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={editData.displayName}
                    onChange={(e) => setEditData((prev) => ({ ...prev, displayName: e.target.value }))}
                    className="w-full px-3 py-2 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white/50"
                    placeholder={t('profile.displayName')}
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleSave}
                      disabled={loading}
                      className="flex items-center gap-1 px-3 py-1 bg-white/20 rounded-lg text-sm hover:bg-white/30 transition-colors disabled:opacity-50"
                    >
                      <Save size={16} />
                      {t('common.save')}
                    </button>
                    <button
                      onClick={() => setIsEditing(false)}
                      className="flex items-center gap-1 px-3 py-1 bg-white/20 rounded-lg text-sm hover:bg-white/30 transition-colors"
                    >
                      <X size={16} />
                      {t('common.cancel')}
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-bold">{userProfile.displayName}</h2>
                    <button
                      onClick={() => setIsEditing(true)}
                      className="p-1 hover:bg-white/20 rounded-lg transition-colors"
                    >
                      <Edit2 size={16} />
                    </button>
                  </div>
                  <p className="text-purple-100 flex items-center gap-1">
                    <Mail size={16} />
                    {userProfile.email}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Account Info */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{t('profile.accountInfo')}</h3>

            <div className="grid grid-cols-1 gap-4">
              <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <Calendar className="text-gray-500" size={20} />
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t('profile.memberSince')}</p>
                  <p className="font-medium text-gray-900 dark:text-white">{formatDate(userProfile.createdAt)}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <User className="text-gray-500" size={20} />
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t('profile.lastLogin')}</p>
                  <p className="font-medium text-gray-900 dark:text-white">{formatDate(userProfile.lastLoginAt)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Subscription Info */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{t('profile.subscription')}</h3>

            <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-lg">
              <div className="flex items-center gap-3 mb-3">
                <Crown className="text-purple-600" size={24} />
                <div>
                  <p className="font-semibold text-purple-900 dark:text-purple-100">
                    {t('profile.currentPlan')}: {getSubscriptionBadge().label}
                  </p>
                  {userProfile.subscription.expiresAt && (
                    <p className="text-sm text-purple-700 dark:text-purple-300">
                      {t('profile.expires')}: {formatDate(userProfile.subscription.expiresAt)}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('profile.features')}:</p>
                <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                  {userProfile.subscription.features.map((feature, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-purple-500 rounded-full"></div>
                      {t(`features.${feature}`)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={onOpenSettings}
              className="flex-1 flex items-center justify-center gap-2 py-3 px-4 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              <Settings size={20} />
              {t('common.settings')}
            </button>

            <button
              onClick={handleSignOut}
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 py-3 px-4 bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/30 transition-colors disabled:opacity-50"
            >
              <LogOut size={20} />
              {t('auth.signOut')}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
