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
import { Badge } from '@/components/ui/badge'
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
  Activity,
  Baby,
  CalendarIcon,
  Edit2,
  Heart,
  Loader2,
  Plus,
  Stethoscope,
  Syringe,
  Trash2,
  X,
} from 'lucide-react'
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

type EventTypeConfig = { icon: React.ReactNode; label: string; color: string }

function getEventTypeConfig(eventType: string): EventTypeConfig {
  switch (eventType) {
    case 'inseminação':
      return { icon: <Syringe className="h-3.5 w-3.5" />, label: 'Inseminação', color: 'bg-violet-100 text-violet-700 border-violet-200' }
    case 'monta':
      return { icon: <Heart className="h-3.5 w-3.5" />, label: 'Monta', color: 'bg-pink-100 text-pink-700 border-pink-200' }
    case 'diagnóstico de gestação':
      return { icon: <Stethoscope className="h-3.5 w-3.5" />, label: 'Diagnóstico', color: 'bg-blue-100 text-blue-700 border-blue-200' }
    case 'parto':
      return { icon: <Baby className="h-3.5 w-3.5" />, label: 'Parto', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' }
    default:
      return { icon: <Activity className="h-3.5 w-3.5" />, label: eventType, color: 'bg-muted text-muted-foreground border-border' }
  }
}

function formatAge(dateOfBirth: string | null): string {
  if (!dateOfBirth) return ''
  const birth = new Date(dateOfBirth + 'T00:00:00')
  const now = new Date()
  let years = now.getFullYear() - birth.getFullYear()
  let months = now.getMonth() - birth.getMonth()
  if (months < 0) { years--; months += 12 }
  if (years === 0) return `${months} meses`
  if (months === 0) return `${years} anos`
  return `${years} anos ${months} meses`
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
        <DialogContent className="sm:max-w-[720px] max-h-[90vh] flex flex-col gap-0 p-0 overflow-hidden">
          {/* Modal header */}
          <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0">
            <DialogTitle className="sr-only">Eventos Reprodutivos</DialogTitle>
            <DialogDescription className="sr-only">
              Gerencie os eventos reprodutivos desta matriz.
            </DialogDescription>
            {/* Animal info card */}
            {matriz ? (
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pink-100 text-pink-700">
                    <Heart className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-base leading-tight">{matriz.earTag}</span>
                      {matriz.name && (
                        <span className="text-muted-foreground text-sm">· {matriz.name}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      {matriz.breed && (
                        <span className="text-xs text-muted-foreground">{matriz.breed}</span>
                      )}
                      {matriz.breed && matriz.dateOfBirth && (
                        <span className="text-xs text-muted-foreground">·</span>
                      )}
                      {matriz.dateOfBirth && (
                        <span className="text-xs text-muted-foreground">{formatAge(matriz.dateOfBirth)}</span>
                      )}
                    </div>
                  </div>
                </div>
                <Badge variant="secondary" className="shrink-0 gap-1.5 text-xs">
                  <Activity className="h-3 w-3" />
                  {isLoadingEvents ? '…' : events.length}{' '}
                  {events.length === 1 ? 'evento' : 'eventos'}
                </Badge>
              </div>
            ) : (
              <div className="h-10" />
            )}
          </DialogHeader>

          {/* Events section */}
          <div className="flex-1 overflow-y-auto px-6 py-4 min-h-0">
            {isLoadingEvents ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : events.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
                <Activity className="h-8 w-8 opacity-30" />
                <p className="text-sm">Nenhum evento registrado para esta matriz.</p>
                <p className="text-xs opacity-70">Use o botão abaixo para adicionar o primeiro evento.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {events.map((ev) => {
                  const config = getEventTypeConfig(ev.eventType)
                  return (
                    <div
                      key={ev.id}
                      className="group flex items-start gap-3 rounded-lg border bg-card px-4 py-3 hover:bg-muted/40 transition-colors"
                    >
                      {/* Event type icon */}
                      <div className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full border mt-0.5', config.color)}>
                        {config.icon}
                      </div>

                      {/* Event info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium', config.color)}>
                            {config.label}
                          </span>
                          <ResultBadge result={ev.result} />
                          {ev.bullEarTag && (
                            <span className="text-xs text-muted-foreground">
                              Touro: <span className="font-medium text-foreground">{ev.bullEarTag}</span>
                            </span>
                          )}
                        </div>
                        {ev.observation && (
                          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{ev.observation}</p>
                        )}
                      </div>

                      {/* Date + actions */}
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-xs tabular-nums text-muted-foreground mr-1">
                          {format(new Date(ev.date), 'dd/MM/yyyy')}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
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
                          className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => ev.id && handleDelete(ev.id)}
                          aria-label="Excluir evento"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Add event section */}
          <div className="border-t px-6 py-4 shrink-0 bg-muted/20">
            {!showAddForm ? (
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => setShowAddForm(true)}
              >
                <Plus className="h-4 w-4" />
                Adicionar Evento
              </Button>
            ) : (
              <div className="space-y-4">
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

                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                  {/* Date */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Data <span className="text-destructive">*</span></Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className={cn('w-full justify-start text-left font-normal', !formDate && 'text-muted-foreground')}
                        >
                          <CalendarIcon className="mr-2 h-3.5 w-3.5" />
                          {formDate ? format(formDate, 'dd/MM/yyyy', { locale: ptBR }) : 'Selecione'}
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
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Tipo <span className="text-destructive">*</span></Label>
                    <Select value={formEventType} onValueChange={setFormEventType}>
                      <SelectTrigger className="h-8 text-sm">
                        <SelectValue placeholder="Selecione o tipo" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="inseminação">Inseminação</SelectItem>
                        <SelectItem value="monta">Monta</SelectItem>
                        <SelectItem value="diagnóstico de gestação">Diagnóstico de gestação</SelectItem>
                        <SelectItem value="parto">Parto</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Result */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Resultado</Label>
                    <Select value={formResult} onValueChange={setFormResult} disabled={!formEventType}>
                      <SelectTrigger className="h-8 text-sm">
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
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">
                      Touro <span className="text-muted-foreground font-normal">(opcional)</span>
                    </Label>
                    <Input
                      className="h-8 text-sm"
                      placeholder="Brinco do touro"
                      value={formBullEarTag}
                      onChange={(e) => setFormBullEarTag(e.target.value)}
                    />
                  </div>
                </div>

                {/* Observation */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">
                    Observação <span className="text-muted-foreground font-normal">(opcional)</span>
                  </Label>
                  <Textarea
                    className="resize-none text-sm"
                    placeholder="Notas adicionais sobre o evento…"
                    value={formObservation}
                    onChange={(e) => setFormObservation(e.target.value)}
                    rows={2}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={handleCancelForm}>
                    Cancelar
                  </Button>
                  <Button
                    size="sm"
                    disabled={isSaving || !formEventType}
                    onClick={handleAddSubmit}
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                        Salvando…
                      </>
                    ) : (
                      'Salvar Evento'
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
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
