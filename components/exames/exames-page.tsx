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
import { ExameForm } from "./exame-form"
import { useRouter } from "next/navigation"
import { type Exam, getExams, createExam, updateExam, deleteExam } from "@/app/actions/exam-actions"
import { getPatients } from "@/app/actions/patient-actions"
import { useToast } from "@/hooks/use-toast"

export function ExamesPage() {
  const [exames, setExames] = useState<Exam[]>([])
  const [pacientes, setPacientes] = useState<{ id: string; codigo: string; nome: string }[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [currentExame, setCurrentExame] = useState<Exam | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()
  const { toast } = useToast()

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

  // Carregar exames e pacientes do Redis
  useEffect(() => {
    async function loadData() {
      setIsLoading(true)
      try {
        const [examsData, patientsData] = await Promise.all([getExams(), getPatients()])

        setExames(examsData)

        // Extrair apenas os campos necessários dos pacientes
        const simplifiedPatients = patientsData.map((p) => ({
          id: p.id,
          codigo: p.codigo,
          nome: p.nome,
        }))
        setPacientes(simplifiedPatients)
      } catch (error) {
        console.error("Erro ao carregar dados:", error)
        toast({
          title: "Erro",
          description: "Não foi possível carregar os dados.",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [toast])

  // Filtrar exames com base no termo de pesquisa
  const filteredExames = exames.filter(
    (exame) =>
      exame.pacienteNome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exame.motivoConsulta.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exame.id.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  // Função para adicionar ou atualizar um exame
  const handleSaveExame = async (exameData: Partial<Exam>) => {
    try {
      if (currentExame) {
        // Atualizar exame existente
        const updatedExam = await updateExam(currentExame.id, exameData)
        if (updatedExam) {
          setExames(exames.map((e) => (e.id === updatedExam.id ? updatedExam : e)))
          toast({
            title: "Sucesso",
            description: "Exame atualizado com sucesso.",
          })
        }
      } else {
        // Adicionar novo exame
        const newExam = await createExam(exameData as Omit<Exam, "id">)
        if (newExam) {
          setExames([...exames, newExam])
          toast({
            title: "Sucesso",
            description: "Exame cadastrado com sucesso.",
          })
        }
      }
      setIsDialogOpen(false)
      setCurrentExame(null)
    } catch (error) {
      console.error("Erro ao salvar exame:", error)
      toast({
        title: "Erro",
        description: "Não foi possível salvar o exame.",
        variant: "destructive",
      })
    }
  }

  // Função para editar um exame
  const handleEditExame = (exame: Exam) => {
    setCurrentExame(exame)
    setIsDialogOpen(true)
  }

  // Função para excluir um exame
  const handleDeleteExame = async (id: string) => {
    try {
      const success = await deleteExam(id)
      if (success) {
        setExames(exames.filter((e) => e.id !== id))
        toast({
          title: "Sucesso",
          description: "Exame excluído com sucesso.",
        })
      }
    } catch (error) {
      console.error(`Erro ao excluir exame ${id}:`, error)
      toast({
        title: "Erro",
        description: "Não foi possível excluir o exame.",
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
          <Button variant="ghost" className="w-full justify-start gap-2" asChild>
            <a href="/pacientes">
              <Users className="h-4 w-4" />
              Pacientes
            </a>
          </Button>
          <Button variant="secondary" className="w-full justify-start gap-2" asChild>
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
          <h1 className="text-xl font-semibold">Exames</h1>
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
                  placeholder="Buscar exames..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button onClick={() => setCurrentExame(null)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Novo Exame
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[700px]">
                  <DialogHeader>
                    <DialogTitle>{currentExame ? "Editar Exame" : "Novo Exame"}</DialogTitle>
                    <DialogDescription>
                      Preencha os dados do exame e clique em salvar quando terminar.
                    </DialogDescription>
                  </DialogHeader>
                  <ExameForm
                    exame={currentExame || undefined}
                    pacientes={pacientes}
                    onSave={handleSaveExame}
                    onCancel={() => {
                      setIsDialogOpen(false)
                      setCurrentExame(null)
                    }}
                  />
                </DialogContent>
              </Dialog>
            </div>

            {/* Exams Table */}
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>Paciente</TableHead>
                      <TableHead>Motivo da Consulta</TableHead>
                      <TableHead>Acuidade</TableHead>
                      <TableHead>Receita</TableHead>
                      <TableHead>ADD</TableHead>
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
                    ) : filteredExames.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                          Nenhum exame encontrado.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredExames.map((exame) => (
                        <TableRow key={exame.id}>
                          <TableCell className="font-medium">{exame.id}</TableCell>
                          <TableCell>{exame.data}</TableCell>
                          <TableCell>{exame.pacienteNome}</TableCell>
                          <TableCell className="max-w-[200px] truncate">{exame.motivoConsulta}</TableCell>
                          <TableCell>
                            <div className="space-y-1 text-xs">
                              <div>
                                <strong>Longe:</strong> OD {exame.acuidadeOD} | OE {exame.acuidadeOE}
                              </div>
                              <div>
                                <strong>Perto S/C:</strong> OD {exame.acuidadePertoSCOD} | OE {exame.acuidadePertoSCOE}
                              </div>
                              <div>
                                <strong>Perto C/C:</strong> OD {exame.acuidadePertoCCOD} | OE {exame.acuidadePertoCCOE}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1 text-xs">
                              <div>
                                <strong>ESF:</strong> OD {exame.odEsf || "-"} | OE {exame.oeEsf || "-"}
                              </div>
                              <div>
                                <strong>CYL:</strong> OD {exame.cylOD || "-"} | OE {exame.cylOE || "-"}
                              </div>
                              <div>
                                <strong>EIXO:</strong> OD {exame.eixoOD || "-"} | OE {exame.eixoOE || "-"}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>{exame.add || "0"}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button variant="ghost" size="icon" onClick={() => handleEditExame(exame)}>
                                <Edit className="h-4 w-4" />
                                <span className="sr-only">Editar</span>
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive"
                                onClick={() => handleDeleteExame(exame.id)}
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
