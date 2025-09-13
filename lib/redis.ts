import { Redis } from "@upstash/redis"

// Estado do Redis
let redis: Redis | null = null
let isRedisAvailable = false
let initializationAttempted = false
let lastConnectionTest = 0
const CONNECTION_TEST_INTERVAL = 30000 // 30 segundos

// Cliente mock para fallback
const mockRedisClient = {
  get: async () => null,
  set: async () => null,
  hset: async () => null,
  hgetall: async () => ({}),
  incr: async () => 0,
  sadd: async () => 0,
  srem: async () => 0,
  smembers: async () => [],
  scard: async () => 0,
  del: async () => 0,
  ping: async () => "PONG",
}

// Função para testar se o Redis está funcionando
async function testRedisConnection(client: Redis): Promise<boolean> {
  try {
    // Teste simples com timeout curto
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error("Connection test timeout")), 3000)
    })

    const pingPromise = client.ping()
    const result = await Promise.race([pingPromise, timeoutPromise])

    return result === "PONG"
  } catch (error) {
    console.log("Redis connection test failed:", error instanceof Error ? error.message : "Unknown error")
    return false
  }
}

// Função para inicializar o Redis
async function initializeRedis(): Promise<void> {
  if (initializationAttempted) {
    return
  }

  initializationAttempted = true

  try {
    // Verifica se as variáveis de ambiente estão definidas
    if (!process.env.KV_REST_API_URL || !process.env.KV_REST_API_TOKEN) {
      console.log("Redis environment variables not found, using mock client")
      redis = mockRedisClient as unknown as Redis
      isRedisAvailable = false
      return
    }

    console.log("Attempting to initialize Redis client...")

    // Cria o cliente Redis
    const redisClient = new Redis({
      url: process.env.KV_REST_API_URL,
      token: process.env.KV_REST_API_TOKEN,
    })

    // Testa a conexão
    const connectionWorks = await testRedisConnection(redisClient)

    if (connectionWorks) {
      redis = redisClient
      isRedisAvailable = true
      lastConnectionTest = Date.now()
      console.log("Redis client initialized successfully")
    } else {
      console.log("Redis connection test failed, using mock client")
      redis = mockRedisClient as unknown as Redis
      isRedisAvailable = false
    }
  } catch (error) {
    console.error("Failed to initialize Redis:", error)
    redis = mockRedisClient as unknown as Redis
    isRedisAvailable = false
  }
}

// Função para verificar se devemos testar a conexão novamente
async function shouldRetestConnection(): Promise<boolean> {
  const now = Date.now()
  return !isRedisAvailable && now - lastConnectionTest > CONNECTION_TEST_INTERVAL
}

// Função para obter o cliente Redis
async function getRedisClient(): Promise<Redis> {
  if (!initializationAttempted) {
    await initializeRedis()
  }

  // Se Redis não está disponível e já passou tempo suficiente, tenta reconectar
  if ((await shouldRetestConnection()) && redis && redis !== mockRedisClient) {
    console.log("Retesting Redis connection...")
    const connectionWorks = await testRedisConnection(redis as Redis)
    if (connectionWorks) {
      isRedisAvailable = true
      console.log("Redis connection restored")
    }
    lastConnectionTest = Date.now()
  }

  return redis!
}

// Função wrapper para operações Redis com tratamento de erro robusto
async function safeRedisOperation<T>(operation: () => Promise<T>, fallback: T, operationName: string): Promise<T> {
  try {
    const client = await getRedisClient()

    // Se não temos Redis disponível, retorna fallback imediatamente
    if (!isRedisAvailable) {
      console.log(`Redis not available for ${operationName}, using fallback`)
      return fallback
    }

    // Executa a operação com timeout
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error("Redis operation timeout")), 5000)
    })

    const result = await Promise.race([operation(), timeoutPromise])
    return result
  } catch (error) {
    console.error(`Redis operation ${operationName} failed:`, error)

    // Marca Redis como indisponível em caso de erro
    if (error instanceof Error) {
      const errorMessage = error.message.toLowerCase()
      if (
        errorMessage.includes("invalid") ||
        errorMessage.includes("unauthorized") ||
        errorMessage.includes("failed to fetch") ||
        errorMessage.includes("timeout") ||
        errorMessage.includes("unexpected token") ||
        errorMessage.includes("not valid json")
      ) {
        console.warn(`Redis marked as unavailable due to: ${error.message}`)
        isRedisAvailable = false
        lastConnectionTest = Date.now()
      }
    }

    return fallback
  }
}

// Não inicializar automaticamente - deixar para quando for necessário
export { getRedisClient as redis, safeRedisOperation, isRedisAvailable }

// Key prefixes for different data types
export const KEYS = {
  PATIENTS: "patients",
  EXAMS: "exams",
  USERS: "users",
  PATIENT_IDS: "patient_ids",
  EXAM_IDS: "exam_ids",
  USER_IDS: "user_ids",
}

// Helper function to generate a unique ID with prefix
export async function generateId(type: "patient" | "exam" | "user"): Promise<string> {
  const counterKey = type === "patient" ? KEYS.PATIENT_IDS : type === "exam" ? KEYS.EXAM_IDS : KEYS.USER_IDS
  const prefix = type === "patient" ? "P" : type === "exam" ? "E" : "U"

  const count = await safeRedisOperation(
    async () => {
      const client = await getRedisClient()
      return client.incr(counterKey)
    },
    Math.floor(Math.random() * 900) + 100, // Fallback: número aleatório entre 100-999
    `generateId-${type}`,
  )

  return `${prefix}${count.toString().padStart(3, "0")}`
}
