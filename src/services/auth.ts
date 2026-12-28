import { post } from '@/utils/request.ts'
import type { PasswordLoginResponse } from '@/models/auth.ts'
import type { BaseResponse } from '@/models/base.ts'

//账号密码登录请求
export const passwordLogin = (email: string, password: string) => {
  return post<PasswordLoginResponse>(`/auth/password-login`, {
    body: { email, password },
  })
}

//账号注册请求
export const signUp = (email: string, password: string, passwordConfirm: string) => {
  return post<BaseResponse<any>>(`/auth/sign-up`, {
    body: { email, password, password_confirm: passwordConfirm },
  })
}

//退出登录请求
export const logout = () => {
  return post<BaseResponse<any>>(`/auth/logout`, {})
}
