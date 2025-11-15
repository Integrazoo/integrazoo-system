"use client"
import React, { useState, useEffect, useCallback } from 'react'
import { Card, CardHeader, CardTitle, CardContent, CardAction } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Edit2, Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { AddReproductiveEventModal } from '@/components/reproductive-event/add-reproductive-event-modal'
import { EditReproductiveEventModal } from '@/components/reproductive-event/edit-reproductive-event-modal'
import { ReproductiveEvent } from '@/lib/models/reproductive_event'
import ResultBadge from '@/components/reproductive-event/result-badge'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'

export default function ReproductivePage() {
  const [events, setEvents] = useState<ReproductiveEvent[]>([])
  const [query, setQuery] = useState('')
  const [selectedEvent, setSelectedEvent] = useState<ReproductiveEvent | null>(null)
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const fetchEvents = useCallback(async (q = '') => {
    setIsLoading(true)
    try {
      const url = `/api/bovinos/reproductive-event?search=${encodeURIComponent(q)}&limit=100`
      const res = await fetch(url)
      const json = await res.json()
      setEvents(json.data || [])
    } finally { setIsLoading(false) }
  }, [])

  useEffect(() => { fetchEvents() }, [fetchEvents])

  useEffect(() => {
    const t = setTimeout(() => fetchEvents(query), 500)
    return () => clearTimeout(t)
  }, [query, fetchEvents])

  return (
    <div className="w-full p-6 space-y-6">
      <div className="flex flex-wrap gap-4 justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Reprodução</h1>
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between w-full">
            <CardTitle>Registros</CardTitle>
            <CardAction>
              <Button onClick={() => setIsAddOpen(true)}>Adicionar</Button>
            </CardAction>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 mb-4">
            <Input placeholder="Buscar por brinco, touro, tipo..." value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Resultado</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Brinco</TableHead>
                <TableHead>Touro</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.length === 0 && !isLoading ? (
                <>
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-6">Sem dados, adicione novos eventos.</TableCell>
                  </TableRow>
                </>
              ) : (
                events.map((ev) => (
                <TableRow key={ev.id}>
                  <TableCell>{format(new Date(ev.date), 'dd/MM/yyyy')}</TableCell>
                  <TableCell>{ev.eventType}</TableCell>
                  <TableCell><ResultBadge result={ev.result} /></TableCell>
                  <TableCell>{ev.observation || 'N/A'}</TableCell>
                  <TableCell>{ev.bovineEarTag}</TableCell>
                  <TableCell>{ev.bullEarTag}</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => { setSelectedEvent(ev); setIsEditOpen(true) }} aria-label="Editar evento">
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={async () => {
                        if (!confirm('Deseja excluir este evento?')) return
                        await fetch(`/api/bovinos/reproductive-event?id=${ev.id}`, { method: 'DELETE' })
                        fetchEvents(query);
                        router.refresh();
                      }} aria-label="Excluir evento">
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <AddReproductiveEventModal isOpen={isAddOpen} onClose={() => { setIsAddOpen(false) }} onEventAdded={() => { setIsAddOpen(false); fetchEvents(query); router.refresh() }} />
      <EditReproductiveEventModal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} event={selectedEvent} onEventUpdated={() => { setIsEditOpen(false); fetchEvents(query); router.refresh() }} />
    </div>
  )
}
