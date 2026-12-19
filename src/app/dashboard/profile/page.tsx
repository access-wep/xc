'use client'

import React, { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { Card, Button, Input, Badge } from '@/components/ui'
import { SettingsSections } from '@/components/settings/LanguageSection'
import { useLanguage } from '@/contexts/LanguageContext'
import {
  User,
  Mail,
  Phone,
  Calendar,
  Lock,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react'

export default function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth()
  const { t } = useLanguage()
  const supabase = createClient()

  // Profile Edit State
  const [fullName, setFullName] = useState(profile?.full_name || '')
  const [phone, setPhone] = useState(profile?.phone || '')
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false)
  const [profileMessage, setProfileMessage] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  // Fill the form once the profile arrives (the page can render before it loads).
  useEffect(() => {
    if (!profile) return
    setFullName(prev => (prev ? prev : profile.full_name || ''))
    setPhone(prev => (prev ? prev : profile.phone || ''))
  }, [profile])

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  // Update Profile
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setIsUpdatingProfile(true)
    setProfileMessage(null)

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: fullName,
          phone: phone || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id)

      if (error) throw error
      await refreshProfile()
      setProfileMessage({
        type: 'success',
        text: t('profile.saved'),
      })
    } catch (err: any) {
      setProfileMessage({
        type: 'error',
        text: err.message || t('profile.saveError'),
      })
    } finally {
      setIsUpdatingProfile(false)
    }
  }

  // Update Password
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordMessage(null)

    if (newPassword.length < 8) {
      setPasswordMessage({
        type: 'error',
        text: t('profile.passwordTooShort'),
      })
      return
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage({
        type: 'error',
        text: t('profile.passwordMismatch'),
      })
      return
    }

    if (!currentPassword) {
      setPasswordMessage({
        type: 'error',
        text: t('profile.currentPasswordRequired'),
      })
      return
    }

    if (!user?.email) {
      setPasswordMessage({
        type: 'error',
        text: t('profile.passwordError'),
      })
      return
    }

    setIsUpdatingPassword(true)

    try {
      // Re-authenticate with the current password before allowing a change.
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      })

      if (verifyError) {
        setPasswordMessage({
          type: 'error',
          text: t('profile.currentPasswordWrong'),
        })
        return
      }

      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      })

      if (error) throw error
      setPasswordMessage({
        type: 'success',
        text: t('profile.passwordChanged'),
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: any) {
      setPasswordMessage({
        type: 'error',
        text: err.message || t('profile.passwordError'),
      })
    } finally {
      setIsUpdatingPassword(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <User className="w-6 h-6 text-indigo-600" />
          <span>{t('profile.title')}</span>
        </h1>
        <p className="text-sm text-gray-400 mt-1">
          {t('profile.subtitle')}
        </p>
      </div>

      {/* Settings sections: language now, the rest in the next phase */}
      <SettingsSections />

      {/* Account Overview Card */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white font-bold text-2xl flex items-center justify-center shadow-lg shadow-indigo-500/25">
            {profile?.full_name ? profile.full_name.slice(0, 2) : 'ف'}
          </div>
          <div className="text-center sm:text-start flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                {profile?.full_name || t('profile.user')}
              </h2>
              <Badge variant="success">{t('profile.verified')}</Badge>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              {profile?.email}
            </p>
            <div className="flex items-center gap-4 mt-3 text-xs text-gray-500 justify-center sm:justify-start">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                {t('profile.age', { age: profile?.age || 18 })}
              </span>
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                {t('profile.status')}
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Edit Profile Information */}
      <Card className="p-6">
        <h3 className="text-base font-bold text-gray-900 dark:text-white mb-4">
          {t('profile.editTitle')}
        </h3>

        {profileMessage && (
          <div
            className={`mb-4 p-3 rounded-xl text-xs flex items-center gap-2 ${
              profileMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400'
            }`}
          >
            {profileMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{profileMessage.text}</span>
          </div>
        )}

        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <Input
            label={t('profile.fullName')}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={t('profile.fullName')}
            icon={<User className="w-4 h-4" />}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('profile.emailLocked')}
              disabled
              value={profile?.email || ''}
              icon={<Mail className="w-4 h-4" />}
            />

            <Input
              label={t('profile.phone')}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+966 50 000 0000"
              icon={<Phone className="w-4 h-4" />}
            />
          </div>

          <div className="pt-2">
            <Button type="submit" variant="primary" isLoading={isUpdatingProfile}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Card>

      {/* Change Password */}
      <Card className="p-6">
        <h3 className="text-base font-bold text-gray-900 dark:text-white mb-4">
          {t('profile.passwordTitle')}
        </h3>

        {passwordMessage && (
          <div
            className={`mb-4 p-3 rounded-xl text-xs flex items-center gap-2 ${
              passwordMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400'
            }`}
          >
            {passwordMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{passwordMessage.text}</span>
          </div>
        )}

        <form onSubmit={handleUpdatePassword} className="space-y-4">
          <Input
            label={t('profile.currentPassword')}
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="••••••••"
            icon={<Lock className="w-4 h-4" />}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('profile.newPassword')}
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              icon={<Lock className="w-4 h-4" />}
            />

            <Input
              label={t('profile.confirmPassword')}
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              icon={<Lock className="w-4 h-4" />}
            />
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              variant="outline"
              isLoading={isUpdatingPassword}
            >
              {t('profile.updatePassword')}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
