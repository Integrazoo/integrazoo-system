'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Separator } from '@/components/ui/separator'
import { CalendarIcon, Edit2, Loader2, Plus, Trash2, X } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { MatrizRow } from '@/lib/models/bovine'
import { ReproductiveEvent, createReproductiveEventSchema } from '@/lib/models/reproductive_event'
import ResultBadge from './result-badge'
import { EditReproductiveEventModal } from './edit-reproductive-event-modal'

interface MatrizEventsModalProps {
  isOpen: boolean
  onClose: () => void
  matriz: MatrizRow | null
  onEventsChanged: () => void
}

const ALLOWED_RESULTS: Record<string, string[]> = {
  'diagnóstico de gestação': ['positiva', 'negativa', 'inconclusiva'],
  parto: ['normal', 'cesarea'],
}

const ALL_RESULTS = ['positiva', 'negativa', 'normal', 'cesarea', 'inconclusiva', 'na']

function getAllowedResults(eventType: string): string[] {
  return ALLOWED_RESULTS[eventType] ?? ALL_RESULTS
}

export function MatrizEventsModal({
  isOpen,
  onClose,
  matriz,
  onEventsChanged,
}: MatrizEventsModalProps) {
  const [events, setEvents] = useState<ReproductiveEvent[]>([])
  const [isLoadingEvents, setIsLoadingEvents] = useState(false)
  const [showAddForm, setShowAddForm] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<ReproductiveEvent | null>(null)
  const [isEditOpen, setIsEditOpen] = useState(false)

  // Add form state
  const [formDate, setFormDate] = useState<Date>(new Date())
  const [formEventType, setFormEventType] = useState('')
  const [formResult, setFormResult] = useState('')
  const [formBullEarTag, setFormBullEarTag] = useState('')
  const [formObservation, setFormObservation] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const resetForm = () => {
    setFormDate(new Date())
    setFormEventType('')
    setFormResult('')
    setFormBullEarTag('')
    setFormObservation('')
  }

  // Clear invalid result when event type changes
  useEffect(() => {
    if (!formEventType) return
    const allowed = getAllowedResults(formEventType)
    if (formResult && !allowed.includes(formResult)) setFormResult('')
  }, [formEventType])

  const fetchEvents = useCallback(async () => {
    if (!matriz) return
    setIsLoadingEvents(true)
    try {
      const res = await fetch(
        `/api/bovinos/reproductive-event?earTag=${encodeURIComponent(matriz.earTag)}&limit=100`,
      )
      const json = await res.json()
      setEvents(json.data || [])
    } finally {
      setIsLoadingEvents(false)
    }
  }, [matriz])

  useEffect(() => {
    if (isOpen && matriz) {
      fetchEvents()
    }
    if (!isOpen) {
      setShowAddForm(false)
      setEvents([])
      resetForm()
    }
  }, [isOpen, matriz])

  const handleDelete = async (id: string) => {
    if (!confirm('Deseja excluir este evento?')) return
    try {
      const res = await fetch(`/api/bovinos/reproductive-event?id=${id}`, {
        method: 'DELETE',
      })
      if (!res.ok) throw new Error('Falha ao excluir evento')
      toast.success('Evento excluído')
      await fetchEvents()
      onEventsChanged()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao excluir')
    }
  }

  const handleAddSubmit = async () => {
    if (!matriz || !formEventType) {
      toast.error('Tipo do evento é obrigatório')
      return
    }
    setIsSaving(true)
    try {
      const body = {
        bovineEarTag: matriz!.earTag,
        date: formDate,
        eventType: formEventType,
        result: formResult || undefined,
        bullEarTag: formBullEarTag || undefined,
        observation: formObservation || undefined,
      }
      const validation = createReproductiveEventSchema.safeParse(body)
      if (!validation.success) {
        toast.error('Dados do formulário inválidos')
        return
      }
      const res = await fetch('/api/bovinos/reproductive-event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Falha ao criar evento')
      toast.success('Evento registrado com sucesso')
      resetForm()
      setShowAddForm(false)
      await fetchEvents()
      onEventsChanged()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao salvar')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancelForm = () => {
    setShowAddForm(false)
    resetForm()
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>
              Eventos Reprodutivos —{' '}
              {matriz?.earTag}
              {matriz?.name ? ` (${matriz.name})` : ''}
            </DialogTitle>
            <DialogDescription>
              Gerencie os eventos reprodutivos desta matriz.
            </DialogDescription>
          </DialogHeader>

          {/* Events list */}
          <div className="overflow-y-auto max-h-[280px] rounded-md border">
            {isLoadingEvents ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : events.length === 0 ? (
              <p className="text-center text-muted-foreground py-10 text-sm">
                Nenhum evento registrado para esta matriz.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Resultado</TableHead>
                    <TableHead>Touro</TableHead>
                    <TableHead>Observação</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.map((ev) => (
                    <TableRow key={ev.id}>
                      <TableCell className="whitespace-nowrap text-sm">
                        {format(new Date(ev.date), 'dd/MM/yyyy')}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm">
                        {ev.eventType}
                      </TableCell>
                      <TableCell>
                        <ResultBadge result={ev.result} />
                      </TableCell>
                      <TableCell className="text-sm">{ev.bullEarTag || '—'}</TableCell>
                      <TableCell className="text-sm max-w-[120px] truncate">
                        {ev.observation || '—'}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => {
                              setSelectedEvent(ev)
                              setIsEditOpen(true)
                            }}
                            aria-label="Editar evento"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => ev.id && handleDelete(ev.id)}
                            aria-label="Excluir evento"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>

          <Separator />

          {/* Add form toggle */}
          {!showAddForm ? (
            <Button
              variant="outline"
              size="sm"
              className="self-start gap-2"
              onClick={() => setShowAddForm(true)}
            >
              <Plus className="h-4 w-4" />
              Adicionar Evento
            </Button>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold">Novo Evento</h4>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={handleCancelForm}
                  aria-label="Cancelar adição"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Date */}
                <div className="flex flex-col gap-1.5">
                  <Label>Data</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className={cn(
                          'justify-start text-left',
                          !formDate && 'text-muted-foreground',
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {formDate
                          ? format(formDate, 'dd/MM/yyyy', { locale: ptBR })
                          : 'Selecione'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={formDate}
                        onSelect={(d) => d && setFormDate(d)}
                        captionLayout="dropdown"
                        locale={ptBR}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Event Type */}
                <div className="flex flex-col gap-1.5">
                  <Label>Tipo</Label>
                  <Select value={formEventType} onValueChange={setFormEventType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Tipo de evento" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="inseminação">Inseminação</SelectItem>
                      <SelectItem value="monta">Monta</SelectItem>
                      <SelectItem value="diagnóstico de gestação">
                        Diagnóstico de gestação
                      </SelectItem>
                      <SelectItem value="parto">Parto</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Result */}
                <div className="flex flex-col gap-1.5">
                  <Label>Resultado</Label>
                  <Select value={formResult} onValueChange={setFormResult}>
                    <SelectTrigger>
                      <SelectValue placeholder="Resultado" />
                    </SelectTrigger>
                    <SelectContent>
                      {formEventType === 'diagnóstico de gestação' ? (
                        <>
                          <SelectItem value="positiva">Positiva</SelectItem>
                          <SelectItem value="negativa">Negativa</SelectItem>
                          <SelectItem value="inconclusiva">Inconclusiva</SelectItem>
                        </>
                      ) : formEventType === 'parto' ? (
                        <>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="cesarea">Cesárea</SelectItem>
                        </>
                      ) : (
                        <>
                          <SelectItem value="positiva">Positiva</SelectItem>
                          <SelectItem value="negativa">Negativa</SelectItem>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="cesarea">Cesárea</SelectItem>
                          <SelectItem value="inconclusiva">Inconclusiva</SelectItem>
                          <SelectItem value="na">N/A</SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {/* Bull EarTag */}
                <div className="flex flex-col gap-1.5">
                  <Label>Touro (opcional)</Label>
                  <Input
                    placeholder="Brinco do touro"
                    value={formBullEarTag}
                    onChange={(e) => setFormBullEarTag(e.target.value)}
                  />
                </div>
              </div>

              {/* Observation — full width */}
              <div className="flex flex-col gap-1.5">
                <Label>Observação (opcional)</Label>
                <Textarea
                  placeholder="Notas adicionais sobre o evento"
                  value={formObservation}
                  onChange={(e) => setFormObservation(e.target.value)}
                  rows={2}
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={handleCancelForm}>
                  Cancelar
                </Button>
                <Button size="sm" disabled={isSaving} onClick={handleAddSubmit}>
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                      Salvando...
                    </>
                  ) : (
                    'Salvar Evento'
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <EditReproductiveEventModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        event={selectedEvent}
        onEventUpdated={async () => {
          setIsEditOpen(false)
          await fetchEvents()
          onEventsChanged()
        }}
      />
    </>
  )
}
