import { ref } from 'vue'
import { audioToText } from '@/services/audio'
import { Message } from '@arco-design/web-vue'

export const useAudioToText = () => {
  // 1.定义自定义hooks所需数据
  const loading = ref(false)
  const text = ref('')

  // 2.定义语音转文本处理器
  const handleAudioToText = async (file: Blob) => {
    try {
      loading.value = true
      const resp = await audioToText(file)
      Message.success('语音转文本成功')
      text.value = resp.data.text
    } finally {
      loading.value = false
    }
  }

  return { loading, text, handleAudioToText }
}
