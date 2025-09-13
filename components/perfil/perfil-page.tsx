"use client"

import type React from "react"
import { useEffect } from "react"
import { useState } from "react"
import { ChevronDown, Layout, LogOut, FileText, Users, User, Save, Camera, Upload } from "lucide-react"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"

export function PerfilPage() {
  const [formData, setFormData] = useState({
    nome: "Ailton",
    email: "ailton@optisys.com",
    telefone: "(11) 99999-9999",
    endereco: "Rua das Clínicas, 123",
    cidade: "São Paulo",
    estado: "SP",
    cep: "01234-567",
  })

  const [profileImage, setProfileImage] = useState("https://avatar.vercel.sh/personal")
  const [imageFile, setImageFile] = useState<File | null>(null)

  const [senhaData, setSenhaData] = useState({
    senhaAtual: "",
    novaSenha: "",
    confirmarSenha: "",
  })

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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSenhaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setSenhaData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Verificar se é uma imagem
      if (!file.type.startsWith("image/")) {
        toast({
          title: "Erro",
          description: "Por favor, selecione apenas arquivos de imagem.",
          variant: "destructive",
        })
        return
      }

      // Verificar tamanho do arquivo (máximo 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "Erro",
          description: "A imagem deve ter no máximo 5MB.",
          variant: "destructive",
        })
        return
      }

      setImageFile(file)

      // Criar preview da imagem
      const reader = new FileReader()
      reader.onload = (event) => {
        if (event.target?.result) {
          setProfileImage(event.target.result as string)
        }
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSavePerfil = () => {
    // Aqui você pode implementar o upload da imagem para o servidor
    if (imageFile) {
      // Simular upload da imagem
      console.log("Uploading image:", imageFile.name)
    }

    toast({
      title: "✅ Perfil Atualizado!",
      description: "Suas informações pessoais foram salvas com sucesso.",
    })
  }

  const handleSaveSenha = () => {
    if (senhaData.novaSenha !== senhaData.confirmarSenha) {
      toast({
        title: "❌ Erro",
        description: "As senhas não coincidem.",
        variant: "destructive",
      })
      return
    }

    if (senhaData.novaSenha.length < 6) {
      toast({
        title: "❌ Erro",
        description: "A nova senha deve ter pelo menos 6 caracteres.",
        variant: "destructive",
      })
      return
    }

    toast({
      title: "✅ Senha Alterada!",
      description: "Sua senha foi alterada com sucesso.",
    })

    setSenhaData({
      senhaAtual: "",
      novaSenha: "",
      confirmarSenha: "",
    })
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
          <h1 className="text-xl font-semibold">Meu Perfil</h1>
          <div className="flex items-center gap-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2">
                  <img
                    src={profileImage || "/placeholder.svg"}
                    alt="Avatar"
                    className="h-6 w-6 rounded-full object-cover"
                  />
                  <span>Ailton</span>
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem asChild>
                  <a href="/perfil">
                    <User className="mr-2 h-4 w-4" />
                    Meu Perfil
                  </a>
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
          <div className="max-w-4xl mx-auto">
            <Tabs defaultValue="dados" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="dados">Dados Pessoais</TabsTrigger>
                <TabsTrigger value="senha">Alterar Senha</TabsTrigger>
              </TabsList>

              <TabsContent value="dados" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Informações Pessoais</CardTitle>
                    <CardDescription>Atualize suas informações pessoais e profissionais.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Foto de Perfil */}
                    <div className="flex flex-col items-center space-y-4">
                      <div className="relative">
                        <img
                          src={profileImage || "/placeholder.svg"}
                          alt="Foto de perfil"
                          className="h-32 w-32 rounded-full object-cover border-4 border-background shadow-lg"
                        />
                        <div className="absolute bottom-0 right-0 bg-primary rounded-full p-2 shadow-lg">
                          <Camera className="h-4 w-4 text-primary-foreground" />
                        </div>
                      </div>
                      <div className="flex flex-col items-center space-y-2">
                        <Label htmlFor="profileImage" className="cursor-pointer">
                          <Button variant="outline" className="gap-2 bg-transparent" asChild>
                            <span>
                              <Upload className="h-4 w-4" />
                              Alterar Foto
                            </span>
                          </Button>
                        </Label>
                        <Input
                          id="profileImage"
                          type="file"
                          accept="image/*"
                          onChange={handleImageChange}
                          className="hidden"
                        />
                        <p className="text-xs text-muted-foreground text-center">
                          Formatos aceitos: JPG, PNG, GIF
                          <br />
                          Tamanho máximo: 5MB
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="grid gap-2">
                        <Label htmlFor="nome">Nome Completo</Label>
                        <Input id="nome" name="nome" value={formData.nome} onChange={handleChange} />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" name="email" type="email" value={formData.email} onChange={handleChange} />
                      </div>
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="telefone">Telefone</Label>
                      <Input id="telefone" name="telefone" value={formData.telefone} onChange={handleChange} />
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="endereco">Endereço</Label>
                      <Input id="endereco" name="endereco" value={formData.endereco} onChange={handleChange} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="grid gap-2">
                        <Label htmlFor="cidade">Cidade</Label>
                        <Input id="cidade" name="cidade" value={formData.cidade} onChange={handleChange} />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="estado">Estado</Label>
                        <Input id="estado" name="estado" value={formData.estado} onChange={handleChange} />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="cep">CEP</Label>
                        <Input id="cep" name="cep" value={formData.cep} onChange={handleChange} />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <Button onClick={handleSavePerfil}>
                        <Save className="mr-2 h-4 w-4" />
                        Salvar Alterações
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="senha" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Alterar Senha</CardTitle>
                    <CardDescription>Altere sua senha de acesso ao sistema.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid gap-2">
                      <Label htmlFor="senhaAtual">Senha Atual</Label>
                      <Input
                        id="senhaAtual"
                        name="senhaAtual"
                        type="password"
                        value={senhaData.senhaAtual}
                        onChange={handleSenhaChange}
                      />
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="novaSenha">Nova Senha</Label>
                      <Input
                        id="novaSenha"
                        name="novaSenha"
                        type="password"
                        value={senhaData.novaSenha}
                        onChange={handleSenhaChange}
                      />
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="confirmarSenha">Confirmar Nova Senha</Label>
                      <Input
                        id="confirmarSenha"
                        name="confirmarSenha"
                        type="password"
                        value={senhaData.confirmarSenha}
                        onChange={handleSenhaChange}
                      />
                    </div>

                    <div className="flex justify-end">
                      <Button onClick={handleSaveSenha}>
                        <Save className="mr-2 h-4 w-4" />
                        Alterar Senha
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
