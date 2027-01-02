import { lazy } from "react"

export const Sheet = lazy(async () => ({ default: (await import("@/routes/-components/console-sheet")).Sheet }))
export const EditUserModal = lazy(async () => ({ default: (await import("./profile-edit-modal")).EditUserModal }))
export const ChangePasswordModal = lazy(async () => ({
  default: (await import("./change-password-modal")).ChangePasswordModal,
}))
export const TwoFactorModal = lazy(async () => ({ default: (await import("./two-factor-modal")).TwoFactorModal }))
