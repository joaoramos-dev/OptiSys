"use server"

import { redis, KEYS, generateId, safeRedisOperation, isRedisAvailable } from "@/lib/redis"
import { revalidatePath } from "next/cache"

// Define patient type
export type Patient = {
  id: string
  codigo: string
  nome: string
  email: string
  telefone: string
  telefone2: string
  telefone3: string
  cpf: string
  rg: string
  profissao: string
  dataNascimento: string
  idade: number
  endereco: string
  bairro: string
  cidade: string
  estado: string
  cep: string
  complemento: string
  ultimaConsulta: string
}

// Mock data for fallback when Redis is unavailable
const mockPatients: Patient[] = [
  {
    id: "P001",
    codigo: "001",
    nome: "Maria Silva",
    email: "maria.silva@email.com",
    telefone: "(11) 98765-4321",
    telefone2: "",
    telefone3: "",
    cpf: "123.456.789-00",
    rg: "12.345.678-9",
    profissao: "Engenheira",
    dataNascimento: "15/05/1985",
    idade: 38,
    endereco: "Rua das Flores, 123",
    bairro: "Jardim Paulista",
    cidade: "São Paulo",
    estado: "SP",
    cep: "01234-567",
    complemento: "",
    ultimaConsulta: "10/03/2023",
  },
  {
    id: "P002",
    codigo: "002",
    nome: "João Santos",
    email: "joao.santos@email.com",
    telefone: "(11) 91234-5678",
    telefone2: "(11) 3456-7890",
    telefone3: "",
    cpf: "987.654.321-00",
    rg: "98.765.432-1",
    profissao: "Advogado",
    dataNascimento: "22/08/1990",
    idade: 33,
    endereco: "Av. Paulista, 1000",
    bairro: "Bela Vista",
    cidade: "São Paulo",
    estado: "SP",
    cep: "01310-100",
    complemento: "Apto 123",
    ultimaConsulta: "05/04/2023",
  },
]

// Get all patients
export async function getPatients(): Promise<Patient[]> {
  // Se Redis não está disponível, retorna dados mock imediatamente
  if (!isRedisAvailable) {
    console.log("Redis not available, returning mock patients")
    return mockPatients
  }

  const patientIds = await safeRedisOperation(
    async () => {
      const client = await redis()
      return client.smembers(`${KEYS.PATIENTS}:ids`)
    },
    [],
    "getPatients-smembers",
  )

  if (!patientIds || !Array.isArray(patientIds) || patientIds.length === 0) {
    console.log("No patient IDs found, returning mock data")
    return mockPatients
  }

  const patients = await Promise.all(
    patientIds.map(async (id) => {
      const patient = await safeRedisOperation(
        async () => {
          const client = await redis()
          return client.hgetall(`${KEYS.PATIENTS}:${id}`)
        },
        null,
        `getPatients-hgetall-${id}`,
      )

      if (!patient || Object.keys(patient).length === 0) {
        return null
      }

      return patient as Patient
    }),
  )

  const validPatients = patients.filter(Boolean) as Patient[]
  return validPatients.length > 0 ? validPatients : mockPatients
}

// Get a patient by ID
export async function getPatientById(id: string): Promise<Patient | null> {
  // Se Redis não está disponível, busca nos dados mock
  if (!isRedisAvailable) {
    return mockPatients.find((p) => p.id === id) || null
  }

  const patient = await safeRedisOperation(
    async () => {
      const client = await redis()
      return client.hgetall(`${KEYS.PATIENTS}:${id}`)
    },
    null,
    `getPatientById-${id}`,
  )

  if (patient && Object.keys(patient).length > 0) {
    return patient as Patient
  }

  return mockPatients.find((p) => p.id === id) || null
}

// Create a new patient
export async function createPatient(patientData: Omit<Patient, "id" | "codigo">): Promise<Patient | null> {
  try {
    const id = await generateId("patient")
    const codigo = id.replace("P", "") // Remove P prefix for codigo

    const patient: Patient = {
      ...patientData,
      id,
      codigo,
    }

    // Se Redis não está disponível, simula criação
    if (!isRedisAvailable) {
      console.log("Redis not available, simulating patient creation")
      return patient
    }

    // Store patient data
    const success = await safeRedisOperation(
      async () => {
        const client = await redis()
        await client.hset(`${KEYS.PATIENTS}:${id}`, patient)
        await client.sadd(`${KEYS.PATIENTS}:ids`, id)
        return true
      },
      false,
      `createPatient-${id}`,
    )

    if (success) {
      revalidatePath("/pacientes")
      revalidatePath("/dashboard")
    }

    return patient
  } catch (error) {
    console.error("Error creating patient:", error)
    return null
  }
}

// Update an existing patient
export async function updatePatient(id: string, patientData: Partial<Patient>): Promise<Patient | null> {
  try {
    const existingPatient = await getPatientById(id)

    if (!existingPatient) {
      return null
    }

    const updatedPatient = {
      ...existingPatient,
      ...patientData,
    }

    // Se Redis não está disponível, simula atualização
    if (!isRedisAvailable) {
      console.log("Redis not available, simulating patient update")
      return updatedPatient
    }

    await safeRedisOperation(
      async () => {
        const client = await redis()
        return client.hset(`${KEYS.PATIENTS}:${id}`, updatedPatient)
      },
      null,
      `updatePatient-${id}`,
    )

    revalidatePath("/pacientes")
    revalidatePath(`/pacientes/${id}`)

    return updatedPatient
  } catch (error) {
    console.error(`Error updating patient ${id}:`, error)
    return null
  }
}

// Delete a patient
export async function deletePatient(id: string): Promise<boolean> {
  // Se Redis não está disponível, simula exclusão
  if (!isRedisAvailable) {
    console.log("Redis not available, simulating patient deletion")
    return true
  }

  const success = await safeRedisOperation(
    async () => {
      const client = await redis()
      await client.del(`${KEYS.PATIENTS}:${id}`)
      await client.srem(`${KEYS.PATIENTS}:ids`, id)
      return true
    },
    false,
    `deletePatient-${id}`,
  )

  if (success) {
    revalidatePath("/pacientes")
    revalidatePath("/dashboard")
  }

  return success
}

// Get total patient count - versão simplificada
export async function getPatientCount(): Promise<number> {
  console.log("Getting patient count...")

  // Se Redis não está disponível, retorna contagem mock imediatamente
  if (!isRedisAvailable) {
    console.log("Redis not available, returning mock patient count")
    return mockPatients.length
  }

  // Tenta obter contagem do Redis
  const count = await safeRedisOperation(
    async () => {
      const client = await redis()
      return client.scard(`${KEYS.PATIENTS}:ids`)
    },
    mockPatients.length, // Fallback para contagem mock
    "getPatientCount-scard",
  )

  console.log(`Patient count: ${count}`)
  return count
}
