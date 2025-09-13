"use client"

import type React from "react"
import { useToast } from "@/hooks/use-toast"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { DialogFooter } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { Patient } from "@/app/actions/patient-actions"
import { calculateAge } from "@/lib/utils"

interface PacienteFormProps {
  paciente?: Patient
  onSave: (paciente: Partial<Patient>) => void
  onCancel: () => void
}

export function PacienteForm({ paciente, onSave, onCancel }: PacienteFormProps) {
  const [formData, setFormData] = useState<Partial<Patient>>({
    id: "",
    codigo: "",
    nome: "",
    email: "",
    telefone: "",
    telefone2: "",
    telefone3: "",
    cpf: "",
    rg: "",
    profissao: "",
    dataNascimento: "",
    idade: 0,
    endereco: "",
    bairro: "",
    cidade: "",
    estado: "",
    cep: "",
    complemento: "",
    ultimaConsulta: "",
  })

  const { toast } = useToast()

  useEffect(() => {
    if (paciente) {
      setFormData({
        ...paciente,
      })
    }
  }, [paciente])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target

    // Formatação específica para telefone
    if (name === "telefone" || name === "telefone2" || name === "telefone3") {
      // Se o usuário não digitou o DDD, adiciona (00) automaticamente
      if (value.length === 9 && !value.includes("(")) {
        setFormData((prev) => ({
          ...prev,
          [name]: `(00) ${value}`,
        }))
        return
      }

      // Formatação básica para telefone
      let formattedValue = value
      // Remove todos os caracteres não numéricos
      const numbers = value.replace(/\D/g, "")

      if (numbers.length <= 2) {
        formattedValue = numbers.length ? `(${numbers}` : ""
      } else if (numbers.length <= 7) {
        formattedValue = `(${numbers.substring(0, 2)}) ${numbers.substring(2)}`
      } else {
        formattedValue = `(${numbers.substring(0, 2)}) ${numbers.substring(2, 7)}-${numbers.substring(7, 11)}`
      }

      setFormData((prev) => ({
        ...prev,
        [name]: formattedValue,
      }))
      return
    }

    // Formatação para CPF
    if (name === "cpf") {
      const numbers = value.replace(/\D/g, "")
      let formattedValue = ""

      if (numbers.length <= 3) {
        formattedValue = numbers
      } else if (numbers.length <= 6) {
        formattedValue = `${numbers.substring(0, 3)}.${numbers.substring(3)}`
      } else if (numbers.length <= 9) {
        formattedValue = `${numbers.substring(0, 3)}.${numbers.substring(3, 6)}.${numbers.substring(6)}`
      } else {
        formattedValue = `${numbers.substring(0, 3)}.${numbers.substring(3, 6)}.${numbers.substring(6, 9)}-${numbers.substring(9, 11)}`
      }

      setFormData((prev) => ({
        ...prev,
        [name]: formattedValue,
      }))
      return
    }

    // Formatação para RG
    if (name === "rg") {
      const numbers = value.replace(/\D/g, "")
      let formattedValue = ""

      if (numbers.length <= 2) {
        formattedValue = numbers
      } else if (numbers.length <= 5) {
        formattedValue = `${numbers.substring(0, 2)}.${numbers.substring(2)}`
      } else if (numbers.length <= 8) {
        formattedValue = `${numbers.substring(0, 2)}.${numbers.substring(2, 5)}.${numbers.substring(5)}`
      } else {
        formattedValue = `${numbers.substring(0, 2)}.${numbers.substring(2, 5)}.${numbers.substring(5, 8)}-${numbers.substring(8, 9)}`
      }

      setFormData((prev) => ({
        ...prev,
        [name]: formattedValue,
      }))
      return
    }

    // Formatação para data de nascimento
    if (name === "dataNascimento") {
      const numbers = value.replace(/\D/g, "")
      let formattedValue = ""

      if (numbers.length <= 2) {
        formattedValue = numbers
      } else if (numbers.length <= 4) {
        formattedValue = `${numbers.substring(0, 2)}/${numbers.substring(2)}`
      } else {
        formattedValue = `${numbers.substring(0, 2)}/${numbers.substring(2, 4)}/${numbers.substring(4, 8)}`
      }

      setFormData((prev) => ({
        ...prev,
        [name]: formattedValue,
      }))
      return
    }

    // Para outros campos, apenas atualiza o valor
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // Calcular idade com base na data de nascimento
    if (formData.dataNascimento) {
      const dateParts = formData.dataNascimento.split("/")
      if (dateParts.length === 3) {
        const birthDate = new Date(
          Number.parseInt(dateParts[2]),
          Number.parseInt(dateParts[1]) - 1,
          Number.parseInt(dateParts[0]),
        )
        formData.idade = calculateAge(birthDate)
      }
    }

    onSave(formData)

    // Mostrar toast de sucesso
    toast({
      title: "Sucesso!",
      description: "Dados do paciente salvos com sucesso.",
    })
  }

  return (
    <form onSubmit={handleSubmit}>
      <Tabs defaultValue="pessoal" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="pessoal">Dados Pessoais</TabsTrigger>
          <TabsTrigger value="endereco">Endereço</TabsTrigger>
        </TabsList>

        <TabsContent value="pessoal" className="space-y-4 pt-4">
          {paciente && (
            <div className="grid gap-2">
              <Label htmlFor="codigo">Código do Paciente</Label>
              <Input id="codigo" name="codigo" value={formData.codigo} onChange={handleChange} disabled />
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="nome">Nome Completo</Label>
              <Input id="nome" name="nome" value={formData.nome} onChange={handleChange} required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" value={formData.email} onChange={handleChange} required />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="grid gap-2">
              <Label htmlFor="telefone">Telefone Principal</Label>
              <Input
                id="telefone"
                name="telefone"
                value={formData.telefone}
                onChange={handleChange}
                placeholder="(00) 00000-0000"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="telefone2">Telefone 2</Label>
              <Input
                id="telefone2"
                name="telefone2"
                value={formData.telefone2}
                onChange={handleChange}
                placeholder="(00) 00000-0000"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="telefone3">Telefone 3</Label>
              <Input
                id="telefone3"
                name="telefone3"
                value={formData.telefone3}
                onChange={handleChange}
                placeholder="(00) 00000-0000"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="grid gap-2">
              <Label htmlFor="cpf">CPF</Label>
              <Input
                id="cpf"
                name="cpf"
                value={formData.cpf}
                onChange={handleChange}
                placeholder="000.000.000-00"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="rg">RG</Label>
              <Input
                id="rg"
                name="rg"
                value={formData.rg}
                onChange={handleChange}
                placeholder="00.000.000-0"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="dataNascimento">Data de Nascimento</Label>
              <Input
                id="dataNascimento"
                name="dataNascimento"
                value={formData.dataNascimento}
                onChange={handleChange}
                placeholder="DD/MM/AAAA"
                required
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="profissao">Profissão</Label>
            <Input id="profissao" name="profissao" value={formData.profissao} onChange={handleChange} required />
          </div>
        </TabsContent>

        <TabsContent value="endereco" className="space-y-4 pt-4">
          <div className="grid gap-2">
            <Label htmlFor="endereco">Endereço</Label>
            <Input id="endereco" name="endereco" value={formData.endereco} onChange={handleChange} required />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="bairro">Bairro</Label>
              <Input id="bairro" name="bairro" value={formData.bairro} onChange={handleChange} required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="cep">CEP</Label>
              <Input id="cep" name="cep" value={formData.cep} onChange={handleChange} required />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="cidade">Cidade</Label>
              <Input id="cidade" name="cidade" value={formData.cidade} onChange={handleChange} required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="estado">Estado</Label>
              <Input id="estado" name="estado" value={formData.estado} onChange={handleChange} required />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="complemento">Complemento</Label>
            <Input id="complemento" name="complemento" value={formData.complemento} onChange={handleChange} />
          </div>
        </TabsContent>
      </Tabs>

      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit">Salvar</Button>
      </DialogFooter>
    </form>
  )
}
