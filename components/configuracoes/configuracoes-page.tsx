"use client"

import type React from "react"

import { useState, useEffect } from "react"
import {
  ChevronDown,
  Layout,
  LogOut,
  FileText,
  Users,
  Settings,
  Save,
  Database,
  Palette,
  Download,
  Upload,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { getPatients } from "@/app/actions/patient-actions"
import { getExams } from "@/app/actions/exam-actions"

// Configurações padrão
const defaultConfiguracoes = {
  nomeClinica: "Clínica OptiSys",
  endereco: "Rua das Clínicas, 123",
  telefone: "(11) 3456-7890",
  email: "contato@optisys.com",
  cnpj: "12.345.678/0001-90",
  tema: "light",
  backupAutomatico: true,
  frequenciaBackup: "diario",
  manterHistorico: "12",
  validarCpf: true,
  obrigarTelefone: true,
}

export function ConfiguracoesPage() {
  const [configuracoes, setConfiguracoes] = useState(defaultConfiguracoes)
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  // Função para aplicar tema
  const applyTheme = (theme: string) => {
    const root = document.documentElement
    if (theme === "dark") {
      root.classList.add("dark")
    } else {
      root.classList.remove("dark")
    }
  }

  // Função para manipular mudanças nos inputs
  const handleChange = (campo: keyof typeof defaultConfiguracoes, valor: string | boolean) => {
    const newConfig = {
      ...configuracoes,
      [campo]: valor,
    }

    setConfiguracoes(newConfig)

    // Se o campo alterado for o tema, aplicar imediatamente e salvar
    if (campo === "tema") {
      applyTheme(valor as string)
      localStorage.setItem("optisys-tema", valor as string)

      // Disparar evento customizado para notificar outras páginas
      window.dispatchEvent(
        new CustomEvent("theme-changed", {
          detail: { theme: valor as string },
        }),
      )

      // Mostrar toast para mudança de tema
      toast({
        title: "✅ Tema Alterado!",
        description: `Tema ${valor === "dark" ? "escuro" : "claro"} aplicado com sucesso.`,
      })
    }
  }

  // Carregar configurações do localStorage na inicialização
  useEffect(() => {
    const savedConfig = localStorage.getItem("optisys-configuracoes")
    if (savedConfig) {
      try {
        const parsed = JSON.parse(savedConfig)
        setConfiguracoes({ ...defaultConfiguracoes, ...parsed })
      } catch (error) {
        console.error("Erro ao carregar configurações:", error)
      }
    }

    // Aplicar tema salvo
    const savedTheme = localStorage.getItem("optisys-tema") || "light"
    setConfiguracoes((prev) => ({ ...prev, tema: savedTheme }))
    applyTheme(savedTheme)
  }, [])

  // Função para salvar configurações
  const saveConfiguracoes = (newConfig: typeof configuracoes) => {
    localStorage.setItem("optisys-configuracoes", JSON.stringify(newConfig))

    // Salvar tema separadamente também
    localStorage.setItem("optisys-tema", newConfig.tema)

    // Aplicar tema
    applyTheme(newConfig.tema)

    setConfiguracoes(newConfig)
  }

  const handleSave = (categoria: string) => {
    saveConfiguracoes(configuracoes)

    // Mostrar toast de sucesso
    toast({
      title: "✅ Configurações Salvas!",
      description: `As configurações de ${categoria} foram salvas com sucesso.`,
    })
  }

  // Função para fazer backup dos dados
  const handleBackupDados = async () => {
    setIsLoading(true)
    try {
      const [pacientes, exames] = await Promise.all([getPatients(), getExams()])

      const backupData = {
        timestamp: new Date().toISOString(),
        versao: "1.0",
        configuracoes,
        pacientes,
        exames,
        totalPacientes: pacientes.length,
        totalExames: exames.length,
      }

      // Criar arquivo para download
      const dataStr = JSON.stringify(backupData, null, 2)
      const dataBlob = new Blob([dataStr], { type: "application/json" })
      const url = URL.createObjectURL(dataBlob)

      const link = document.createElement("a")
      link.href = url
      link.download = `optisys-backup-${new Date().toISOString().split("T")[0]}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      toast({
        title: "✅ Backup Realizado!",
        description: "Backup dos dados realizado e baixado com sucesso!",
      })
    } catch (error) {
      console.error("Erro ao fazer backup:", error)
      toast({
        title: "❌ Erro no Backup",
        description: "Não foi possível realizar o backup dos dados.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Função para restaurar backup
  const handleRestaurarBackup = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const backupData = JSON.parse(e.target?.result as string)

        if (backupData.configuracoes) {
          saveConfiguracoes(backupData.configuracoes)
        }

        toast({
          title: "✅ Backup Restaurado!",
          description: "Configurações restauradas com sucesso! Recarregue a página para ver todas as alterações.",
        })
      } catch (error) {
        console.error("Erro ao restaurar backup:", error)
        toast({
          title: "❌ Erro na Restauração",
          description: "Arquivo de backup inválido ou corrompido.",
          variant: "destructive",
        })
      }
    }
    reader.readAsText(file)
  }

  // Função para limpar dados
  const handleLimparDados = () => {
    if (confirm("Tem certeza que deseja limpar todos os dados? Esta ação não pode ser desfeita.")) {
      localStorage.clear()
      setConfiguracoes(defaultConfiguracoes)
      applyTheme("light")

      toast({
        title: "🗑️ Dados Limpos",
        description: "Todos os dados foram removidos. Recarregue a página.",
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
          <h1 className="text-xl font-semibold">Configurações</h1>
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
                  <a href="/configuracoes">
                    <Settings className="mr-2 h-4 w-4" />
                    Configurações
                  </a>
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
          <div className="max-w-4xl mx-auto">
            <Tabs defaultValue="geral" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="geral">Geral</TabsTrigger>
                <TabsTrigger value="aparencia">Aparência</TabsTrigger>
                <TabsTrigger value="sistema">Sistema</TabsTrigger>
              </TabsList>

              <TabsContent value="geral" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Settings className="h-5 w-5" />
                      Informações da Clínica
                    </CardTitle>
                    <CardDescription>Configure as informações básicas da sua clínica.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid gap-2">
                      <Label htmlFor="nomeClinica">Nome da Clínica</Label>
                      <Input
                        id="nomeClinica"
                        value={configuracoes.nomeClinica}
                        onChange={(e) => handleChange("nomeClinica", e.target.value)}
                      />
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="endereco">Endereço</Label>
                      <Input
                        id="endereco"
                        value={configuracoes.endereco}
                        onChange={(e) => handleChange("endereco", e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="grid gap-2">
                        <Label htmlFor="telefone">Telefone</Label>
                        <Input
                          id="telefone"
                          value={configuracoes.telefone}
                          onChange={(e) => handleChange("telefone", e.target.value)}
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          value={configuracoes.email}
                          onChange={(e) => handleChange("email", e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="cnpj">CNPJ</Label>
                      <Input
                        id="cnpj"
                        value={configuracoes.cnpj}
                        onChange={(e) => handleChange("cnpj", e.target.value)}
                      />
                    </div>

                    <div className="flex justify-end">
                      <Button onClick={() => handleSave("informações gerais")}>
                        <Save className="mr-2 h-4 w-4" />
                        Salvar
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="aparencia" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Palette className="h-5 w-5" />
                      Personalização
                    </CardTitle>
                    <CardDescription>Personalize a aparência do sistema.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid gap-2">
                      <Label htmlFor="tema">Tema</Label>
                      <Select value={configuracoes.tema} onValueChange={(value) => handleChange("tema", value)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="light">Claro</SelectItem>
                          <SelectItem value="dark">Escuro</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-sm text-muted-foreground">
                        O tema será aplicado imediatamente em todo o sistema.
                      </p>
                    </div>

                    <div className="flex justify-end">
                      <Button onClick={() => handleSave("aparência")}>
                        <Save className="mr-2 h-4 w-4" />
                        Salvar Configurações
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="sistema" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Database className="h-5 w-5" />
                      Backup e Dados
                    </CardTitle>
                    <CardDescription>Configure as opções de backup e gerenciamento de dados.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Backup Automático</Label>
                        <p className="text-sm text-muted-foreground">Realizar backup automático dos dados</p>
                      </div>
                      <Switch
                        checked={configuracoes.backupAutomatico}
                        onCheckedChange={(checked) => handleChange("backupAutomatico", checked)}
                      />
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="frequenciaBackup">Frequência do Backup</Label>
                      <Select
                        value={configuracoes.frequenciaBackup}
                        onValueChange={(value) => handleChange("frequenciaBackup", value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="diario">Diário</SelectItem>
                          <SelectItem value="semanal">Semanal</SelectItem>
                          <SelectItem value="mensal">Mensal</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="manterHistorico">Manter Histórico (meses)</Label>
                      <Select
                        value={configuracoes.manterHistorico}
                        onValueChange={(value) => handleChange("manterHistorico", value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="6">6 meses</SelectItem>
                          <SelectItem value="12">12 meses</SelectItem>
                          <SelectItem value="24">24 meses</SelectItem>
                          <SelectItem value="36">36 meses</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="border-t pt-6">
                      <h4 className="font-medium mb-4">Ações de Backup</h4>
                      <div className="flex flex-wrap gap-2">
                        <Button onClick={handleBackupDados} disabled={isLoading}>
                          <Download className="mr-2 h-4 w-4" />
                          {isLoading ? "Gerando..." : "Fazer Backup"}
                        </Button>

                        <Label htmlFor="restaurarBackup">
                          <Button variant="outline" asChild>
                            <span>
                              <Upload className="mr-2 h-4 w-4" />
                              Restaurar Backup
                            </span>
                          </Button>
                        </Label>
                        <Input
                          id="restaurarBackup"
                          type="file"
                          accept=".json"
                          onChange={handleRestaurarBackup}
                          className="hidden"
                        />

                        <Button variant="destructive" onClick={handleLimparDados}>
                          Limpar Todos os Dados
                        </Button>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <Button onClick={() => handleSave("sistema")}>
                        <Save className="mr-2 h-4 w-4" />
                        Salvar
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>
    </div>
  )
}
