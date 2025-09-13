"use client"

import type React from "react"
import { useToast } from "@/hooks/use-toast"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { DialogFooter } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Check, ChevronsUpDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { Exam } from "@/app/actions/exam-actions"

interface ExameFormProps {
  exame?: Partial<Exam>
  pacientes: { id: string; codigo: string; nome: string }[]
  onSave: (exame: Partial<Exam>) => void
  onCancel: () => void
}

// Opções para a escala Jaeger
const jaegerOptions = ["J1", "J2", "J3", "J4", "J5", "J6"]

export function ExameForm({ exame, pacientes, onSave, onCancel }: ExameFormProps) {
  const [formData, setFormData] = useState<Partial<Exam>>({
    id: "",
    data: new Date().toLocaleDateString("pt-BR"),
    pacienteId: "",
    pacienteNome: "",
    motivoConsulta: "",
    antecedentes: false,
    antecedentesObs: "",
    farmacologia: false,
    farmacologiaObs: "",
    fundoscopia: false,
    fundoscopiaObs: "",
    examesExternos: false,
    examesExternosObs: "",
    dnpEsquerdo: "",
    dnpDireito: "",
    acuidadeOD: "20/",
    acuidadeOE: "20/",
    acuidadePertoSCOD: "J1",
    acuidadePertoSCOE: "J1",
    acuidadePertoCCOD: "J1",
    acuidadePertoCCOE: "J1",
    odEsf: "",
    oeEsf: "",
    cylOD: "",
    cylOE: "",
    eixoOD: "",
    eixoOE: "",
    add: "0",
  })

  const [open, setOpen] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    if (exame) {
      setFormData({
        ...formData,
        ...exame,
      })
    }
  }, [exame])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target

    // Validação para campos DnP (apenas números e máximo 2 dígitos)
    if (name === "dnpEsquerdo" || name === "dnpDireito") {
      const numericValue = value.replace(/\D/g, "")
      if (numericValue.length <= 2) {
        setFormData((prev) => ({
          ...prev,
          [name]: numericValue,
        }))
      }
      return
    }

    // Validação para campos de acuidade visual
    if (name === "acuidadeOD" || name === "acuidadeOE") {
      // Garantir que o formato seja mantido como "20/"
      if (!value.startsWith("20/")) {
        setFormData((prev) => ({
          ...prev,
          [name]: "20/",
        }))
        return
      }

      // Permitir apenas números após o "20/"
      const prefix = "20/"
      const numericPart = value.substring(prefix.length).replace(/\D/g, "")

      setFormData((prev) => ({
        ...prev,
        [name]: `${prefix}${numericPart}`,
      }))
      return
    }

    // Validação para campos de receita
    if (name === "odEsf" || name === "oeEsf") {
      // Permitir sinal de + ou - no início e até 4 dígitos (incluindo ponto decimal)
      let formattedValue = value

      // Remover todos os caracteres exceto números, ponto decimal e sinais + e -
      formattedValue = formattedValue.replace(/[^\d+\-.]/g, "")

      // Garantir que só tenha um sinal no início
      if (formattedValue.length > 1) {
        const firstChar = formattedValue.charAt(0)
        if (firstChar === "+" || firstChar === "-") {
          const restOfValue = formattedValue.substring(1).replace(/[+-]/g, "")
          formattedValue = firstChar + restOfValue
        } else {
          formattedValue = formattedValue.replace(/[+-]/g, "")
        }
      }

      setFormData((prev) => ({
        ...prev,
        [name]: formattedValue,
      }))
      return
    }

    // Validação para campos de cilindro
    if (name === "cylOD" || name === "cylOE") {
      // Permitir sinal de - no início e até 3 dígitos (incluindo ponto decimal)
      let formattedValue = value

      // Remover todos os caracteres exceto números, ponto decimal e sinal -
      formattedValue = formattedValue.replace(/[^\d\-.]/g, "")

      // Garantir que só tenha um sinal no início
      if (formattedValue.length > 1) {
        const firstChar = formattedValue.charAt(0)
        if (firstChar === "-") {
          const restOfValue = formattedValue.substring(1).replace(/[-]/g, "")
          formattedValue = firstChar + restOfValue
        } else {
          formattedValue = formattedValue.replace(/[-]/g, "")
        }
      }

      setFormData((prev) => ({
        ...prev,
        [name]: formattedValue,
      }))
      return
    }

    // Validação para campos de eixo (apenas números até 3 dígitos)
    if (name === "eixoOD" || name === "eixoOE") {
      const numericValue = value.replace(/\D/g, "")
      if (numericValue.length <= 3) {
        setFormData((prev) => ({
          ...prev,
          [name]: numericValue,
        }))
      }
      return
    }

    // Validação para campo ADD (apenas números até 3 dígitos)
    if (name === "add") {
      const numericValue = value.replace(/\D/g, "")
      if (numericValue.length <= 3) {
        setFormData((prev) => ({
          ...prev,
          [name]: numericValue,
        }))
      }
      return
    }

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSelectChange = (value: string, name: string) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSwitchChange = (name: string, checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      [name]: checked,
    }))
  }

  const handlePacienteSelect = (value: string) => {
    const paciente = pacientes.find((p) => p.id === value)
    setFormData((prev) => ({
      ...prev,
      pacienteId: value,
      pacienteNome: paciente ? paciente.nome : "",
    }))
    setOpen(false)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)

    // Mostrar toast de sucesso
    toast({
      title: "Sucesso!",
      description: "Dados do exame salvos com sucesso.",
    })
  }

  return (
    <form onSubmit={handleSubmit}>
      <Tabs defaultValue="principal" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="principal">Dados Principais</TabsTrigger>
          <TabsTrigger value="acuidade">Acuidade Visual</TabsTrigger>
          <TabsTrigger value="receita">Receita</TabsTrigger>
          <TabsTrigger value="detalhes">Detalhes Clínicos</TabsTrigger>
        </TabsList>

        <TabsContent value="principal" className="space-y-4 pt-4">
          {exame && exame.id && (
            <div className="grid gap-2">
              <Label htmlFor="id">ID do Exame</Label>
              <Input id="id" name="id" value={formData.id} disabled />
            </div>
          )}

          <div className="grid gap-2">
            <Label htmlFor="pacienteId">Paciente</Label>
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={open}
                  className="w-full justify-between bg-transparent"
                >
                  {formData.pacienteId
                    ? `${pacientes.find((p) => p.id === formData.pacienteId)?.codigo} - ${formData.pacienteNome}`
                    : "Selecione um paciente"}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-full p-0">
                <Command>
                  <CommandInput placeholder="Buscar paciente..." />
                  <CommandList>
                    <CommandEmpty>Nenhum paciente encontrado.</CommandEmpty>
                    <CommandGroup>
                      {pacientes.map((paciente) => (
                        <CommandItem
                          key={paciente.id}
                          value={`${paciente.id} ${paciente.nome} ${paciente.codigo}`}
                          onSelect={() => handlePacienteSelect(paciente.id)}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              formData.pacienteId === paciente.id ? "opacity-100" : "opacity-0",
                            )}
                          />
                          {paciente.codigo} - {paciente.nome}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="motivoConsulta">Motivo da Consulta</Label>
            <Textarea
              id="motivoConsulta"
              name="motivoConsulta"
              value={formData.motivoConsulta}
              onChange={handleChange}
              placeholder="Descreva o motivo da consulta"
              className="min-h-[100px]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="grid gap-2">
              <Label htmlFor="dnpEsquerdo">DnP - Olho Esquerdo (mm)</Label>
              <Input
                id="dnpEsquerdo"
                name="dnpEsquerdo"
                value={formData.dnpEsquerdo}
                onChange={handleChange}
                placeholder="00"
                maxLength={2}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="dnpDireito">DnP - Olho Direito (mm)</Label>
              <Input
                id="dnpDireito"
                name="dnpDireito"
                value={formData.dnpDireito}
                onChange={handleChange}
                placeholder="00"
                maxLength={2}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="add">ADD</Label>
              <Input id="add" name="add" value={formData.add} onChange={handleChange} placeholder="000" maxLength={3} />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="acuidade" className="space-y-6 pt-4">
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Acuidade Visual para Longe</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="acuidadeOD">S/C OD (Sem Correção - Olho Direito)</Label>
                <Input
                  id="acuidadeOD"
                  name="acuidadeOD"
                  value={formData.acuidadeOD}
                  onChange={handleChange}
                  placeholder="20/XX"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="acuidadeOE">S/C OE (Sem Correção - Olho Esquerdo)</Label>
                <Input
                  id="acuidadeOE"
                  name="acuidadeOE"
                  value={formData.acuidadeOE}
                  onChange={handleChange}
                  placeholder="20/XX"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-medium">Acuidade Visual para Perto</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="acuidadePertoSCOD">S/C OD (Sem Correção - Olho Direito)</Label>
                <Select
                  value={formData.acuidadePertoSCOD}
                  onValueChange={(value) => handleSelectChange(value, "acuidadePertoSCOD")}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um valor" />
                  </SelectTrigger>
                  <SelectContent>
                    {jaegerOptions.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="acuidadePertoSCOE">S/C OE (Sem Correção - Olho Esquerdo)</Label>
                <Select
                  value={formData.acuidadePertoSCOE}
                  onValueChange={(value) => handleSelectChange(value, "acuidadePertoSCOE")}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um valor" />
                  </SelectTrigger>
                  <SelectContent>
                    {jaegerOptions.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="acuidadePertoCCOD">C/C OD (Com Correção - Olho Direito)</Label>
                <Select
                  value={formData.acuidadePertoCCOD}
                  onValueChange={(value) => handleSelectChange(value, "acuidadePertoCCOD")}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um valor" />
                  </SelectTrigger>
                  <SelectContent>
                    {jaegerOptions.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="acuidadePertoCCOE">C/C OE (Com Correção - Olho Esquerdo)</Label>
                <Select
                  value={formData.acuidadePertoCCOE}
                  onValueChange={(value) => handleSelectChange(value, "acuidadePertoCCOE")}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um valor" />
                  </SelectTrigger>
                  <SelectContent>
                    {jaegerOptions.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="receita" className="space-y-6 pt-4">
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Receita</h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="odEsf">OD ESF (Olho Direito Esférico)</Label>
                <Input
                  id="odEsf"
                  name="odEsf"
                  value={formData.odEsf}
                  onChange={handleChange}
                  placeholder="+0.00 ou -0.00"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="oeEsf">OE ESF (Olho Esquerdo Esférico)</Label>
                <Input
                  id="oeEsf"
                  name="oeEsf"
                  value={formData.oeEsf}
                  onChange={handleChange}
                  placeholder="+0.00 ou -0.00"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="cylOD">CYL OD (Cilindro Olho Direito)</Label>
                <Input id="cylOD" name="cylOD" value={formData.cylOD} onChange={handleChange} placeholder="-0.00" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cylOE">CYL OE (Cilindro Olho Esquerdo)</Label>
                <Input id="cylOE" name="cylOE" value={formData.cylOE} onChange={handleChange} placeholder="-0.00" />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="eixoOD">EIXO OD (Eixo Olho Direito)</Label>
                <Input
                  id="eixoOD"
                  name="eixoOD"
                  value={formData.eixoOD}
                  onChange={handleChange}
                  placeholder="000"
                  maxLength={3}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="eixoOE">EIXO OE (Eixo Olho Esquerdo)</Label>
                <Input
                  id="eixoOE"
                  name="eixoOE"
                  value={formData.eixoOE}
                  onChange={handleChange}
                  placeholder="000"
                  maxLength={3}
                />
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="detalhes" className="space-y-6 pt-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="antecedentes" className="text-base">
                  Antecedentes Pessoais
                </Label>
                <p className="text-sm text-muted-foreground">O paciente possui antecedentes pessoais relevantes?</p>
              </div>
              <Switch
                id="antecedentes"
                checked={formData.antecedentes}
                onCheckedChange={(checked) => handleSwitchChange("antecedentes", checked)}
              />
            </div>
            <Textarea
              id="antecedentesObs"
              name="antecedentesObs"
              value={formData.antecedentesObs}
              onChange={handleChange}
              placeholder="Observações sobre antecedentes pessoais"
              className="min-h-[80px]"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="farmacologia" className="text-base">
                  Farmacologia
                </Label>
                <p className="text-sm text-muted-foreground">O paciente faz uso de medicamentos?</p>
              </div>
              <Switch
                id="farmacologia"
                checked={formData.farmacologia}
                onCheckedChange={(checked) => handleSwitchChange("farmacologia", checked)}
              />
            </div>
            <Textarea
              id="farmacologiaObs"
              name="farmacologiaObs"
              value={formData.farmacologiaObs}
              onChange={handleChange}
              placeholder="Observações sobre medicamentos em uso"
              className="min-h-[80px]"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="fundoscopia" className="text-base">
                  Fundoscopia
                </Label>
                <p className="text-sm text-muted-foreground">Foi realizado exame de fundoscopia?</p>
              </div>
              <Switch
                id="fundoscopia"
                checked={formData.fundoscopia}
                onCheckedChange={(checked) => handleSwitchChange("fundoscopia", checked)}
              />
            </div>
            <Textarea
              id="fundoscopiaObs"
              name="fundoscopiaObs"
              value={formData.fundoscopiaObs}
              onChange={handleChange}
              placeholder="Observações sobre o exame de fundoscopia"
              className="min-h-[80px]"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="examesExternos" className="text-base">
                  Exames Externos
                </Label>
                <p className="text-sm text-muted-foreground">O paciente trouxe exames externos?</p>
              </div>
              <Switch
                id="examesExternos"
                checked={formData.examesExternos}
                onCheckedChange={(checked) => handleSwitchChange("examesExternos", checked)}
              />
            </div>
            <Textarea
              id="examesExternosObs"
              name="examesExternosObs"
              value={formData.examesExternosObs}
              onChange={handleChange}
              placeholder="Observações sobre exames externos"
              className="min-h-[80px]"
            />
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
