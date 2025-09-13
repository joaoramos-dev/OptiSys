"use client"

import { useEffect, useState } from "react"
import { ChevronDown, Layout, LogOut, FileText, Users } from "lucide-react"
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Card } from "@/components/ui/card"
import { getPatientCount } from "@/app/actions/patient-actions"
import { getExamCount } from "@/app/actions/exam-actions"
import { useToast } from "@/hooks/use-toast"

// Hook para verificar tema salvo e escutar mudanças
const useSavedTheme = () => {
  useEffect(() => {
    const applyTheme = (theme: string) => {
      const root = document.documentElement
      if (theme === "dark") {
        root.classList.add("dark")
      } else {
        root.classList.remove("dark")
      }
    }

    // Aplicar tema inicial
    const savedTheme = localStorage.getItem("optisys-tema") || "light"
    applyTheme(savedTheme)

    // Escutar mudanças no localStorage (entre abas)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "optisys-tema" && e.newValue) {
        applyTheme(e.newValue)
      }
    }

    // Escutar evento customizado (mesma aba)
    const handleThemeChange = (e: CustomEvent) => {
      applyTheme(e.detail.theme)
    }

    window.addEventListener("storage", handleStorageChange)
    window.addEventListener("theme-changed", handleThemeChange as EventListener)

    return () => {
      window.removeEventListener("storage", handleStorageChange)
      window.removeEventListener("theme-changed", handleThemeChange as EventListener)
    }
  }, [])
}

export function Dashboard() {
  const [totalPacientes, setTotalPacientes] = useState(0)
  const [totalExames, setTotalExames] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [usingMockData, setUsingMockData] = useState(false)
  const { toast } = useToast()

  useSavedTheme()

  // Carregar contagens
  useEffect(() => {
    async function loadCounts() {
      setIsLoading(true)

      try {
        // Carrega as contagens com timeout mais curto
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error("Timeout")), 8000) // 8 segundos
        })

        const countsPromise = Promise.all([getPatientCount(), getExamCount()])

        const [patientCount, examCount] = await Promise.race([countsPromise, timeoutPromise])

        setTotalPacientes(patientCount)
        setTotalExames(examCount)

        // Se os valores são exatamente os valores mock, indica que estamos usando dados de exemplo
        if (patientCount === 2 && examCount === 2) {
          setUsingMockData(true)
          toast({
            title: "Modo de Demonstração",
            description: "Exibindo dados de exemplo. Configure o Redis para dados reais.",
            variant: "default",
          })
        }
      } catch (error) {
        console.error("Dashboard: Error loading counts:", error)

        // Em caso de erro, usar valores padrão
        setTotalPacientes(2)
        setTotalExames(2)
        setUsingMockData(true)

        toast({
          title: "Dados de Exemplo",
          description: "Não foi possível conectar ao banco de dados. Exibindo dados de demonstração.",
          variant: "default",
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadCounts()
  }, [toast])

  const chartData = [
    {
      periodo: "Hoje",
      pacientes: 45,
      exames: 38,
    },
    {
      periodo: "Mês",
      pacientes: 320,
      exames: 280,
    },
    {
      periodo: "1º Semestre",
      pacientes: 1890,
      exames: 1654,
    },
    {
      periodo: "2º Semestre",
      pacientes: 2100,
      exames: 1890,
    },
    {
      periodo: "Ano",
      pacientes: 3990,
      exames: 3544,
    },
  ]

  return (
    <div className="min-h-svh bg-gray-100 dark:bg-gray-900">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 border-r bg-background">
        <div className="flex h-16 items-center border-b px-6">
          <h2 className="text-lg font-semibold">OptiSys</h2>
        </div>
        <nav className="space-y-1 p-4">
          <Button variant="secondary" className="w-full justify-start gap-2">
            <Layout className="h-4 w-4" />
            Dashboard
          </Button>
          <Button variant="ghost" className="w-full justify-start gap-2" asChild>
            <a href="/pacientes">
              <Users className="h-4 w-4" />
              Pacientes
            </a>
          </Button>
          <Button variant="ghost" className="w-full justify-start gap-2" asChild>
            <a href="/exames">
              <FileText className="h-4 w-4" />
              Exames
            </a>
          </Button>
        </nav>
      </div>

      {/* Main Content */}
      <div className="pl-64">
        {/* Header */}
        <header className="flex h-16 items-center justify-between border-b px-6 bg-background">
          <h1 className="text-xl font-semibold">Dashboard</h1>
          <div className="flex items-center gap-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2">
                  <img src="https://avatar.vercel.sh/personal" alt="Avatar" className="h-6 w-6 rounded-full" />
                  <span>Ailton</span>
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem asChild>
                  <a href="/perfil">Meu Perfil</a>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <a href="/configuracoes">Configurações</a>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="p-6">
          <div className="grid gap-6">
            {/* Welcome Card */}
            <div className="rounded-lg border bg-background p-6">
              <h2 className="text-2xl font-bold">Bem-vindo ao OptiSys, Ailton!</h2>
              <p className="text-muted-foreground">
                Este é seu painel de controle. Aqui você pode gerenciar todas as funcionalidades do sistema.
              </p>
              {usingMockData && (
                <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md text-blue-800">
                  <p className="text-sm">
                    <strong>Modo Demonstração:</strong> Você está visualizando dados de exemplo. Para usar dados reais,
                    configure a integração com Redis.
                  </p>
                </div>
              )}
            </div>

            {/* Stats Grid */}
            <div className="grid gap-6 grid-cols-1 md:grid-cols-2">
              <div className="rounded-lg border bg-background p-6">
                <h3 className="text-sm font-medium text-muted-foreground">
                  Total de Pacientes {usingMockData && "(Exemplo)"}
                </h3>
                {isLoading ? (
                  <div className="mt-2 flex items-center">
                    <div className="animate-spin h-5 w-5 border-2 border-primary rounded-full border-t-transparent mr-2"></div>
                    <span>Carregando...</span>
                  </div>
                ) : (
                  <p className="mt-2 text-3xl font-bold">{totalPacientes.toLocaleString()}</p>
                )}
              </div>
              <div className="rounded-lg border bg-background p-6">
                <h3 className="text-sm font-medium text-muted-foreground">
                  Total de Exames {usingMockData && "(Exemplo)"}
                </h3>
                {isLoading ? (
                  <div className="mt-2 flex items-center">
                    <div className="animate-spin h-5 w-5 border-2 border-primary rounded-full border-t-transparent mr-2"></div>
                    <span>Carregando...</span>
                  </div>
                ) : (
                  <p className="mt-2 text-3xl font-bold">{totalExames.toLocaleString()}</p>
                )}
              </div>
            </div>

            {/* Chart Section */}
            <Card className="p-6 bg-background">
              <div className="mb-4">
                <h3 className="text-lg font-semibold">Análise de Pacientes e Exames</h3>
                <p className="text-sm text-muted-foreground">Distribuição por período (dados de exemplo)</p>
              </div>
              <div className="h-[400px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.1)" />
                    <XAxis dataKey="periodo" tick={{ fill: "hsl(var(--foreground))" }} />
                    <YAxis tick={{ fill: "hsl(var(--foreground))" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                      }}
                      labelStyle={{ color: "hsl(var(--foreground))" }}
                    />
                    <Legend />
                    <Bar name="Pacientes" dataKey="pacientes" fill="black" radius={[4, 4, 0, 0]} />
                    <Bar name="Exames" dataKey="exames" fill="rgba(0,0,0,0.5)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </main>
      </div>
    </div>
  )
}
