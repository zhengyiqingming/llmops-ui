import { ref } from 'vue'
import { audioToText, messageToAudio } from '@/services/audio'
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

export const useMessageToAudio = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)

  // 2.定义消息转音频处理器
  const handleMessageToAudio = async (
    message_id: string,
    onData: (event_response: Record<string, any>) => void,
  ) => {
    try {
      loading.value = true
      await messageToAudio(message_id, onData)
    } finally {
      loading.value = false
    }
  }

  return { loading, handleMessageToAudio }
}

const isPlaying = ref(false)
const isAudioLoaded = ref(false)
const audioContext = ref<AudioContext | null>(null)
let nextPlayTime = 0 // 记录下一块音频的播放时间
let audioQueue: AudioBufferSourceNode[] = []
export const useAudioPlayer = () => {
  const { loading: textToAudioLoading, handleMessageToAudio } = useMessageToAudio()

  // 将 base64 转换为 Float32Array (更健壮的写法)
  const base64ToFloat32Array = (base64: string) => {
    const binaryString = atob(base64)
    const len = binaryString.length
    const bytes = new Uint8Array(len)
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i)
    }

    // 使用 DataView 安全读取 16位 整数
    const dataView = new DataView(bytes.buffer)
    // 确保是偶数，防止越界
    const samples = Math.floor(len / 2)
    const float32Array = new Float32Array(samples)

    for (let i = 0; i < samples; i++) {
      // 读取出 16 位有符号整数 (true 代表小端序 Little Endian)
      const int16 = dataView.getInt16(i * 2, true)
      // 转换为 -1.0 到 1.0 的浮点数
      float32Array[i] = int16 / 32768.0
    }

    return float32Array
  }

  // 播放单个 PCM 块
  const playChunk = (float32Array: Float32Array) => {
    if (!audioContext.value || !isPlaying.value) return

    // ！！！注意：DeepSeek 的 PCM 采样率通常是 24000Hz 或 16000Hz，如果不匹配声音会变调 ！！！
    const SAMPLE_RATE = 24000
    const audioBuffer = audioContext.value.createBuffer(1, float32Array.length, SAMPLE_RATE)
    audioBuffer.getChannelData(0).set(float32Array)

    const source = audioContext.value.createBufferSource()
    source.buffer = audioBuffer
    source.connect(audioContext.value.destination)

    // 计算播放时间，实现无缝拼接
    const currentTime = audioContext.value.currentTime
    if (nextPlayTime < currentTime) {
      nextPlayTime = currentTime
    }

    source.start(nextPlayTime)
    nextPlayTime += audioBuffer.duration
    // 👇 新增：监听当前音频块播放结束
    source.onended = () => {
      // 从队列中移除已播放完的 source
      const index = audioQueue.indexOf(source)
      if (index > -1) {
        audioQueue.splice(index, 1)
      }

      // 如果队列为空了（说明这是最后一块音频），并且当前还是播放状态，就重置状态
      if (audioQueue.length === 0 && isPlaying.value) {
        isPlaying.value = false
        isAudioLoaded.value = false
      }
    }
    audioQueue.push(source)
  }

  const startAudioStream = async (messageId: string) => {
    stopAudioStream() // 先停止之前的播放

    // 初始化 Web Audio API
    audioContext.value = new (window.AudioContext || (window as any).webkitAudioContext)()
    await audioContext.value.resume() // 需要用户交互才能恢复上下文

    isPlaying.value = true
    isAudioLoaded.value = false
    nextPlayTime = 0
    audioQueue = []

    await handleMessageToAudio(messageId, (event_response) => {
      const event = event_response?.event
      const data = event_response?.data
      if (event === 'tts_message' && data?.audio) {
        const float32Array = base64ToFloat32Array(data.audio)
        playChunk(float32Array)
      }
    })
    isAudioLoaded.value = true
  }

  const stopAudioStream = () => {
    isPlaying.value = false
    audioQueue.forEach((source) => {
      try {
        source.stop()
      } catch (e) {}
    })
    audioQueue = []
    if (audioContext.value) {
      audioContext.value.close()
      audioContext.value = null
    }
  }

  return {
    isAudioLoaded,
    isPlaying,
    textToAudioLoading,
    startAudioStream,
    stopAudioStream,
  }
}
