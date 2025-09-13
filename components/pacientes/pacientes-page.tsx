"use client"

import { useState, useEffect } from "react"
import { ChevronDown, Layout, LogOut, FileText, Users, Plus, Search, Edit, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { PacienteForm } from "./paciente-form"
import { useRouter } from "next/navigation"
import { type Patient, getPatients, createPatient, updatePatient, deletePatient } from "@/app/actions/patient-actions"
import { useToast } from "@/hooks/use-toast"

export function PacientesPage() {
  const [pacientes, setPacientes] = useState<Patient[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [currentPaciente, setCurrentPaciente] = useState<Patient | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()
  const { toast } = useToast()

  // Apply saved theme immediately and listen for theme changes in other tabs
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

  // Carregar pacientes do Redis
  useEffect(() => {
    async function loadPatients() {
      setIsLoading(true)
      try {
        const data = await getPatients()
        setPacientes(data)
      } catch (error) {
        console.error("Erro ao carregar pacientes:", error)
        toast({
          title: "Erro",
          description: "Não foi possível carregar os pacientes.",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadPatients()
  }, [toast])

  // Filtrar pacientes com base no termo de pesquisa
  const filteredPacientes = pacientes.filter(
    (paciente) =>
      paciente.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      paciente.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      paciente.codigo.includes(searchTerm.toLowerCase()) ||
      paciente.cpf.includes(searchTerm),
  )

  // Função para adicionar ou atualizar um paciente
  const handleSavePaciente = async (pacienteData: Partial<Patient>) => {
    try {
      if (currentPaciente) {
        // Atualizar paciente existente
        const updatedPatient = await updatePatient(currentPaciente.id, pacienteData)
        if (updatedPatient) {
          setPacientes(pacientes.map((p) => (p.id === updatedPatient.id ? updatedPatient : p)))
          toast({
            title: "Sucesso",
            description: "Paciente atualizado com sucesso.",
          })
        }
      } else {
        // Adicionar novo paciente
        const newPatient = await createPatient(pacienteData as Omit<Patient, "id" | "codigo">)
        if (newPatient) {
          setPacientes([...pacientes, newPatient])
          toast({
            title: "Sucesso",
            description: "Paciente cadastrado com sucesso.",
          })
        }
      }
      setIsDialogOpen(false)
      setCurrentPaciente(null)
    } catch (error) {
      console.error("Erro ao salvar paciente:", error)
      toast({
        title: "Erro",
        description: "Não foi possível salvar o paciente.",
        variant: "destructive",
      })
    }
  }

  // Função para editar um paciente
  const handleEditPaciente = (paciente: Patient) => {
    setCurrentPaciente(paciente)
    setIsDialogOpen(true)
  }

  // Função para excluir um paciente
  const handleDeletePaciente = async (id: string) => {
    try {
      const success = await deletePatient(id)
      if (success) {
        setPacientes(pacientes.filter((p) => p.id !== id))
        toast({
          title: "Sucesso",
          description: "Paciente excluído com sucesso.",
        })
      }
    } catch (error) {
      console.error(`Erro ao excluir paciente ${id}:`, error)
      toast({
        title: "Erro",
        description: "Não foi possível excluir o paciente.",
        variant: "destructive",
      })
    }
  }

  return (
    <div className="min-h-svh bg-gray-100 dark:bg-gray-900">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 border-r bg-background">
        <div className="flex h-16 items-center border-b px-6">
          <h2 className="text-lg font-semibold">OptiSys</h2>
        </div>
        <nav className="space-y-1 p-4">
          <Button variant="ghost" className="w-full justify-start gap-2" asChild>
            <a href="/dashboard">
              <Layout className="h-4 w-4" />
              Dashboard
            </a>
          </Button>
          <Button variant="secondary" className="w-full justify-start gap-2" asChild>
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
          <h1 className="text-xl font-semibold">Pacientes</h1>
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
            {/* Actions Bar */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full max-w-sm">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Buscar pacientes..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button onClick={() => setCurrentPaciente(null)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Novo Paciente
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[700px]">
                  <DialogHeader>
                    <DialogTitle>{currentPaciente ? "Editar Paciente" : "Novo Paciente"}</DialogTitle>
                    <DialogDescription>
                      Preencha os dados do paciente e clique em salvar quando terminar.
                    </DialogDescription>
                  </DialogHeader>
                  <PacienteForm
                    paciente={currentPaciente || undefined}
                    onSave={handleSavePaciente}
                    onCancel={() => {
                      setIsDialogOpen(false)
                      setCurrentPaciente(null)
                    }}
                  />
                </DialogContent>
              </Dialog>
            </div>

            {/* Patients Table */}
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Código</TableHead>
                      <TableHead>Nome</TableHead>
                      <TableHead>Idade</TableHead>
                      <TableHead>Telefone</TableHead>
                      <TableHead>CPF</TableHead>
                      <TableHead>Profissão</TableHead>
                      <TableHead>Última Consulta</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8">
                          <div className="flex justify-center">
                            <div className="animate-spin h-6 w-6 border-2 border-primary rounded-full border-t-transparent"></div>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : filteredPacientes.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                          Nenhum paciente encontrado.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredPacientes.map((paciente) => (
                        <TableRow key={paciente.id}>
                          <TableCell className="font-medium">{paciente.codigo}</TableCell>
                          <TableCell>{paciente.nome}</TableCell>
                          <TableCell>{paciente.idade} anos</TableCell>
                          <TableCell>{paciente.telefone}</TableCell>
                          <TableCell>{paciente.cpf}</TableCell>
                          <TableCell>{paciente.profissao}</TableCell>
                          <TableCell>{paciente.ultimaConsulta}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button variant="ghost" size="icon" onClick={() => handleEditPaciente(paciente)}>
                                <Edit className="h-4 w-4" />
                                <span className="sr-only">Editar</span>
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive"
                                onClick={() => handleDeletePaciente(paciente.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Excluir</span>
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </div>
        </main>
      </div>
    </div>
  )
}
