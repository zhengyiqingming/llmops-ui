<script setup lang="ts">
import { ref } from 'vue'
import { Message, type ValidatedError } from '@arco-design/web-vue'
import { useSignUp } from '@/hooks/use-auth'

// 1.定义组件事件
const emit = defineEmits<{ (e: 'back'): void }>()

// 2.定义自定义组件所需数据，密码规则与后端pkg.password保持一致
const errorMessage = ref('')
const passwordPattern = /^(?=.*[a-zA-Z])(?=.*\d).{8,16}$/
const signUpForm = ref({ email: '', password: '', passwordConfirm: '' })
const { loading: signUpLoading, handleSignUp } = useSignUp()

// 3.校验确认密码与密码是否一致
const validatePasswordConfirm = (value: any, callback: (error?: string) => void) => {
  if (value !== signUpForm.value.password) {
    callback('两次输入的密码不一致')
    return
  }
  callback()
}

// 4.账号注册
const handleSubmit = async ({ errors }: { errors: Record<string, ValidatedError> | undefined }) => {
  // 4.1 判断表单是否校验成功
  if (errors) return

  // 4.2 如果没有出错则发起请求进行注册
  try {
    await handleSignUp(
      signUpForm.value.email,
      signUpForm.value.password,
      signUpForm.value.passwordConfirm,
    )
    Message.success('注册成功，请返回登录')
    emit('back')
  } catch (error: any) {
    // 4.3 添加错误信息并清除密码
    errorMessage.value = error.message
    signUpForm.value.password = ''
    signUpForm.value.passwordConfirm = ''
  }
}
</script>

<template>
  <div class="">
    <!-- 顶部标题 -->
    <div class="text-gray-900 font-bold text-2xl leading-8">注册 LLMOps AppBuilder</div>
    <p class="text-base leading-6 text-gray-600">注册账号，开启你的AI原生应用开发</p>
    <!-- 错误提示占位符 -->
    <div class="h-8 text-red-700 leading-8 line-clamp-1">{{ errorMessage }}</div>
    <!-- 注册表单 -->
    <a-form
      :model="signUpForm"
      @submit="handleSubmit"
      layout="vertical"
      size="large"
      class="flex flex-col w-full"
    >
      <a-form-item
        field="email"
        :rules="[{ type: 'email', required: true, message: '注册账号必须是合法的邮箱' }]"
        :validate-trigger="['change', 'blur']"
        hide-label
      >
        <a-input v-model="signUpForm.email" size="large" placeholder="注册邮箱">
          <template #prefix>
            <icon-user />
          </template>
        </a-input>
      </a-form-item>
      <a-form-item
        field="password"
        :rules="[
          { required: true, message: '注册密码不能为空' },
          { match: passwordPattern, message: '密码最少包含一个字母、一个数字，并且长度为8-16' },
        ]"
        :validate-trigger="['change', 'blur']"
        hide-label
      >
        <a-input-password v-model="signUpForm.password" size="large" placeholder="注册密码">
          <template #prefix>
            <icon-lock />
          </template>
        </a-input-password>
      </a-form-item>
      <a-form-item
        field="passwordConfirm"
        :rules="[
          { required: true, message: '确认密码不能为空' },
          { validator: validatePasswordConfirm },
        ]"
        :validate-trigger="['change', 'blur']"
        hide-label
      >
        <a-input-password
          v-model="signUpForm.passwordConfirm"
          size="large"
          placeholder="确认注册密码"
        >
          <template #prefix>
            <icon-lock />
          </template>
        </a-input-password>
      </a-form-item>
      <a-space :size="16" direction="vertical">
        <a-button
          :loading="signUpLoading"
          size="large"
          type="primary"
          html-type="submit"
          long
        >
          注册
        </a-button>
        <div class="flex justify-center text-sm">
          <a-link @click="emit('back')">已有账号？返回登录</a-link>
        </div>
      </a-space>
    </a-form>
  </div>
</template>

<style scoped></style>