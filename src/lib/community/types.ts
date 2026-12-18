export type CommunityAccountStatus = 'pending' | 'active' | 'suspended' | 'deactivated'

export type CommunityAdmin = {
  email: string
  passwordHash: string
  passwordSalt: string
  name?: string
  role: 'super_admin' | 'admin'
  active: boolean
  lastLoginAt?: Date
  createdAt: Date
  updatedAt: Date
}

export type ConsentRecord = {
  status: boolean
  timestamp: Date
  source: string
}

export type CommunityMember = {
  name: string
  email: string
  emailVerifiedAt?: Date
  mobile?: string
  city: string
  country: string
  currentRole: string
  organisation?: string
  humansFirstInterest: string
  emailConsent: ConsentRecord
  whatsappConsent: ConsentRecord
  accountStatus: CommunityAccountStatus
  joinedAt?: Date
  lastLoginAt?: Date
  createdAt: Date
  updatedAt: Date
  /** Set during signup before OTP; cleared after activation. */
  pendingSignup?: boolean
}

export type OtpPurpose = 'signup' | 'login'

export type CommunityOtp = {
  destination: string
  purpose: OtpPurpose
  codeHash: string
  expiresAt: Date
  attemptCount: number
  maxAttempts: number
  resendAvailableAt: Date
  consumedAt?: Date
  createdAt: Date
  /** Optional member snapshot used to create the account after signup OTP. */
  signupPayload?: {
    name: string
    email: string
    mobile?: string
    city: string
    country: string
    currentRole: string
    organisation?: string
    humansFirstInterest: string
    emailConsent: boolean
    whatsappConsent: boolean
  }
}

export type CommunityAdminSession = {
  adminId: string
  email: string
  exp: number
}

export type CommunityMemberSession = {
  memberId: string
  email: string
  exp: number
}
