"use server"

import { redis, KEYS, generateId, safeRedisOperation, isRedisAvailable } from "@/lib/redis"
import { revalidatePath } from "next/cache"

// Define exam type
export type Exam = {
  id: string
  data: string
  pacienteId: string
  pacienteNome: string
  motivoConsulta: string
  antecedentes: boolean
  antecedentesObs: string
  farmacologia: boolean
  farmacologiaObs: string
  fundoscopia: boolean
  fundoscopiaObs: string
  examesExternos: boolean
  examesExternosObs: string
  dnpEsquerdo: string
  dnpDireito: string
  acuidadeOD: string
  acuidadeOE: string
  // Campos para acuidade visual de perto
  acuidadePertoSCOD: string
  acuidadePertoSCOE: string
  acuidadePertoCCOD: string
  acuidadePertoCCOE: string
  // Novos campos para receita
  odEsf: string
  oeEsf: string
  cylOD: string
  cylOE: string
  eixoOD: string
  eixoOE: string
  // Campo ADD
  add: string
}

// Mock data for fallback when Redis is unavailable
const mockExams: Exam[] = [
  {
    id: "E001",
    data: "15/04/2023",
    pacienteId: "P001",
    pacienteNome: "Maria Silva",
    motivoConsulta: "Dor nos olhos e visão embaçada",
    antecedentes: true,
    antecedentesObs: "Histórico de glaucoma na família",
    farmacologia: true,
    farmacologiaObs: "Uso de colírios para pressão ocular",
    fundoscopia: false,
    fundoscopiaObs: "",
    examesExternos: true,
    examesExternosObs: "Trouxe exame de tonometria recente",
    dnpEsquerdo: "32",
    dnpDireito: "31",
    acuidadeOD: "20/40",
    acuidadeOE: "20/30",
    acuidadePertoSCOD: "J3",
    acuidadePertoSCOE: "J2",
    acuidadePertoCCOD: "J1",
    acuidadePertoCCOE: "J1",
    odEsf: "+2.50",
    oeEsf: "+2.25",
    cylOD: "-0.75",
    cylOE: "-0.50",
    eixoOD: "180",
    eixoOE: "175",
    add: "200",
  },
  {
    id: "E002",
    data: "22/04/2023",
    pacienteId: "P002",
    pacienteNome: "João Santos",
    motivoConsulta: "Revisão anual",
    antecedentes: false,
    antecedentesObs: "",
    farmacologia: false,
    farmacologiaObs: "",
    fundoscopia: true,
    fundoscopiaObs: "Fundo de olho normal",
    examesExternos: false,
    examesExternosObs: "",
    dnpEsquerdo: "30",
    dnpDireito: "30",
    acuidadeOD: "20/20",
    acuidadeOE: "20/20",
    acuidadePertoSCOD: "J1",
    acuidadePertoSCOE: "J1",
    acuidadePertoCCOD: "J1",
    acuidadePertoCCOE: "J1",
    odEsf: "-1.00",
    oeEsf: "-1.25",
    cylOD: "-0.50",
    cylOE: "-0.50",
    eixoOD: "090",
    eixoOE: "090",
    add: "0",
  },
]

// Get all exams
export async function getExams(): Promise<Exam[]> {
  // Se Redis não está disponível, retorna dados mock imediatamente
  if (!isRedisAvailable) {
    console.log("Redis not available, returning mock exams")
    return mockExams
  }

  const examIds = await safeRedisOperation(
    async () => {
      const client = await redis()
      return client.smembers(`${KEYS.EXAMS}:ids`)
    },
    [],
    "getExams-smembers",
  )

  if (!examIds || !Array.isArray(examIds) || examIds.length === 0) {
    console.log("No exam IDs found, returning mock data")
    return mockExams
  }

  const exams = await Promise.all(
    examIds.map(async (id) => {
      const exam = await safeRedisOperation(
        async () => {
          const client = await redis()
          return client.hgetall(`${KEYS.EXAMS}:${id}`)
        },
        null,
        `getExams-hgetall-${id}`,
      )

      if (!exam || Object.keys(exam).length === 0) {
        return null
      }

      return {
        ...exam,
        antecedentes: exam.antecedentes === "true",
        farmacologia: exam.farmacologia === "true",
        fundoscopia: exam.fundoscopia === "true",
        examesExternos: exam.examesExternos === "true",
      } as Exam
    }),
  )

  const validExams = exams.filter(Boolean) as Exam[]
  return validExams.length > 0 ? validExams : mockExams
}

// Get a exam by ID
export async function getExamById(id: string): Promise<Exam | null> {
  // Se Redis não está disponível, busca nos dados mock
  if (!isRedisAvailable) {
    return mockExams.find((e) => e.id === id) || null
  }

  const exam = await safeRedisOperation(
    async () => {
      const client = await redis()
      return client.hgetall(`${KEYS.EXAMS}:${id}`)
    },
    null,
    `getExamById-${id}`,
  )

  if (exam && Object.keys(exam).length > 0) {
    return {
      ...exam,
      antecedentes: exam.antecedentes === "true",
      farmacologia: exam.farmacologia === "true",
      fundoscopia: exam.fundoscopia === "true",
      examesExternos: exam.examesExternos === "true",
    } as Exam
  }

  return mockExams.find((e) => e.id === id) || null
}

// Create a new exam
export async function createExam(examData: Omit<Exam, "id">): Promise<Exam | null> {
  try {
    const id = await generateId("exam")

    const exam: Exam = {
      ...examData,
      id,
    }

    // Se Redis não está disponível, simula criação
    if (!isRedisAvailable) {
      console.log("Redis not available, simulating exam creation")
      return exam
    }

    // Store exam data
    const success = await safeRedisOperation(
      async () => {
        const client = await redis()
        await client.hset(`${KEYS.EXAMS}:${id}`, {
          ...exam,
          antecedentes: exam.antecedentes.toString(),
          farmacologia: exam.farmacologia.toString(),
          fundoscopia: exam.fundoscopia.toString(),
          examesExternos: exam.examesExternos.toString(),
        })
        await client.sadd(`${KEYS.EXAMS}:ids`, id)
        return true
      },
      false,
      `createExam-${id}`,
    )

    if (success) {
      revalidatePath("/exames")
      revalidatePath("/dashboard")
    }

    return exam
  } catch (error) {
    console.error("Error creating exam:", error)
    return null
  }
}

// Update an existing exam
export async function updateExam(id: string, examData: Partial<Exam>): Promise<Exam | null> {
  try {
    const existingExam = await getExamById(id)

    if (!existingExam) {
      return null
    }

    const updatedExam = {
      ...existingExam,
      ...examData,
    }

    // Se Redis não está disponível, simula atualização
    if (!isRedisAvailable) {
      console.log("Redis not available, simulating exam update")
      return updatedExam as Exam
    }

    await safeRedisOperation(
      async () => {
        const client = await redis()
        return client.hset(`${KEYS.EXAMS}:${id}`, {
          ...updatedExam,
          antecedentes: updatedExam.antecedentes?.toString() ?? existingExam.antecedentes.toString(),
          farmacologia: updatedExam.farmacologia?.toString() ?? existingExam.farmacologia.toString(),
          fundoscopia: updatedExam.fundoscopia?.toString() ?? existingExam.fundoscopia.toString(),
          examesExternos: updatedExam.examesExternos?.toString() ?? existingExam.examesExternos.toString(),
        })
      },
      null,
      `updateExam-${id}`,
    )

    revalidatePath("/exames")
    revalidatePath(`/exames/${id}`)

    return updatedExam as Exam
  } catch (error) {
    console.error(`Error updating exam ${id}:`, error)
    return null
  }
}

// Delete a exam
export async function deleteExam(id: string): Promise<boolean> {
  // Se Redis não está disponível, simula exclusão
  if (!isRedisAvailable) {
    console.log("Redis not available, simulating exam deletion")
    return true
  }

  const success = await safeRedisOperation(
    async () => {
      const client = await redis()
      await client.del(`${KEYS.EXAMS}:${id}`)
      await client.srem(`${KEYS.EXAMS}:ids`, id)
      return true
    },
    false,
    `deleteExam-${id}`,
  )

  if (success) {
    revalidatePath("/exames")
    revalidatePath("/dashboard")
  }

  return success
}

// Get total exam count - versão simplificada
export async function getExamCount(): Promise<number> {
  console.log("Getting exam count...")

  // Se Redis não está disponível, retorna contagem mock imediatamente
  if (!isRedisAvailable) {
    console.log("Redis not available, returning mock exam count")
    return mockExams.length
  }

  // Tenta obter contagem do Redis
  const count = await safeRedisOperation(
    async () => {
      const client = await redis()
      return client.scard(`${KEYS.EXAMS}:ids`)
    },
    mockExams.length, // Fallback para contagem mock
    "getExamCount-scard",
  )

  console.log(`Exam count: ${count}`)
  return count
}
