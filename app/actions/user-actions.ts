"use server"

import { redis, KEYS, generateId } from "@/lib/redis"
import { revalidatePath } from "next/cache"
import bcrypt from "bcryptjs"

// Define user type
export type User = {
  id: string
  nome: string
  email: string
  senha: string
  telefone: string
  dataCadastro: string
  ultimoAcesso: string
  ativo: boolean
}

// Mock data for fallback when Redis is unavailable
const mockUsers: User[] = [
  {
    id: "U001",
    nome: "Administrador",
    email: "admin@optisys.com",
    senha: "$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi", // password
    telefone: "(11) 99999-9999",
    dataCadastro: "01/01/2023",
    ultimoAcesso: "12/01/2025",
    ativo: true,
  },
]

// Get all users
export async function getUsers(): Promise<User[]> {
  try {
    const userIds = await redis.smembers(`${KEYS.USERS}:ids`)

    if (!userIds.length) {
      console.log("No user IDs found, returning mock data")
      return mockUsers
    }

    const users = await Promise.all(
      userIds.map(async (id) => {
        try {
          const user = await redis.hgetall(`${KEYS.USERS}:${id}`)
          if (!user || Object.keys(user).length === 0) return null

          return {
            ...user,
            ativo: user.ativo === "true",
          } as User
        } catch (error) {
          console.error(`Error fetching user ${id}:`, error)
          return null
        }
      }),
    )

    return users.filter(Boolean) as User[]
  } catch (error) {
    console.error("Error fetching users:", error)
    return mockUsers
  }
}

// Get a user by email
export async function getUserByEmail(email: string): Promise<User | null> {
  try {
    const users = await getUsers()
    return users.find((user) => user.email.toLowerCase() === email.toLowerCase()) || null
  } catch (error) {
    console.error(`Error fetching user by email ${email}:`, error)
    return mockUsers.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null
  }
}

// Get a user by ID
export async function getUserById(id: string): Promise<User | null> {
  try {
    const user = await redis.hgetall(`${KEYS.USERS}:${id}`)
    if (!user || Object.keys(user).length === 0) return null

    return {
      ...user,
      ativo: user.ativo === "true",
    } as User
  } catch (error) {
    console.error(`Error fetching user ${id}:`, error)
    return mockUsers.find((u) => u.id === id) || null
  }
}

// Create a new user
export async function createUser(userData: Omit<User, "id" | "dataCadastro" | "ultimoAcesso">): Promise<User | null> {
  try {
    // Check if user already exists
    const existingUser = await getUserByEmail(userData.email)
    if (existingUser) {
      throw new Error("Usuário já existe com este email")
    }

    const id = await generateId("user")

    // Hash the password
    const hashedPassword = await bcrypt.hash(userData.senha, 10)

    const user: User = {
      ...userData,
      id,
      senha: hashedPassword,
      dataCadastro: new Date().toLocaleDateString("pt-BR"),
      ultimoAcesso: "",
      ativo: true,
    }

    // Store user data
    await redis.hset(`${KEYS.USERS}:${id}`, {
      ...user,
      ativo: user.ativo.toString(),
    })
    // Add user ID to the set of all user IDs
    await redis.sadd(`${KEYS.USERS}:ids`, id)

    revalidatePath("/login")

    return user
  } catch (error) {
    console.error("Error creating user:", error)
    throw error
  }
}

// Authenticate user
export async function authenticateUser(email: string, senha: string): Promise<User | null> {
  try {
    const user = await getUserByEmail(email)
    if (!user || !user.ativo) {
      return null
    }

    const isValidPassword = await bcrypt.compare(senha, user.senha)
    if (!isValidPassword) {
      return null
    }

    // Update last access
    await redis.hset(`${KEYS.USERS}:${user.id}`, {
      ultimoAcesso: new Date().toLocaleDateString("pt-BR"),
    })

    return user
  } catch (error) {
    console.error("Error authenticating user:", error)
    return null
  }
}

// Update an existing user
export async function updateUser(id: string, userData: Partial<User>): Promise<User | null> {
  try {
    const existingUser = await getUserById(id)

    if (!existingUser) {
      return null
    }

    // If password is being updated, hash it
    if (userData.senha) {
      userData.senha = await bcrypt.hash(userData.senha, 10)
    }

    const updatedUser = {
      ...existingUser,
      ...userData,
    }

    await redis.hset(`${KEYS.USERS}:${id}`, {
      ...updatedUser,
      ativo: updatedUser.ativo?.toString() ?? existingUser.ativo.toString(),
    })

    revalidatePath("/login")

    return updatedUser as User
  } catch (error) {
    console.error(`Error updating user ${id}:`, error)
    return null
  }
}

// Delete a user
export async function deleteUser(id: string): Promise<boolean> {
  try {
    // Delete user data
    await redis.del(`${KEYS.USERS}:${id}`)
    // Remove user ID from the set of all user IDs
    await redis.srem(`${KEYS.USERS}:ids`, id)

    revalidatePath("/login")

    return true
  } catch (error) {
    console.error(`Error deleting user ${id}:`, error)
    return false
  }
}
