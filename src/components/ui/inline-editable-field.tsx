'use client';

import { useState, useRef, useEffect, ReactNode } from 'react';
import { Pencil, Loader2, Lock, Calendar as CalendarIcon, Check } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export type InlineEditableFieldType = 'text' | 'number' | 'select' | 'date' | 'textarea';

export interface InlineEditableFieldProps {
  value: string | number | Date | null | undefined;
  onSave: (newValue: any) => Promise<void>;
  type?: InlineEditableFieldType;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
  options?: { value: string; label: string }[];
  formatDisplay?: (value: any) => ReactNode;
  placeholder?: string;
  className?: string;
  /**
   * Visual variant.
   * - `default`: label above, value below (grid cells)
   * - `hero`: large heading style for page titles
   */
  variant?: 'default' | 'hero';
}

export function InlineEditableField({
  value,
  onSave,
  type = 'text',
  label,
  icon,
  disabled = false,
  options,
  formatDisplay,
  placeholder = 'Não informado',
  className,
  variant = 'default',
}: InlineEditableFieldProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState<any>(value);
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  useEffect(() => {
    setEditValue(value);
  }, [value]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      if (inputRef.current instanceof HTMLInputElement) {
        inputRef.current.select();
      }
    }
  }, [isEditing]);

  const flashSaved = () => {
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1200);
  };

  const handleSave = async () => {
    if (editValue === value) {
      setIsEditing(false);
      return;
    }
    setIsSaving(true);
    try {
      await onSave(editValue);
      setIsEditing(false);
      flashSaved();
    } catch {
      toast.error('Falha ao salvar. Tente novamente.');
      setEditValue(value);
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setEditValue(value);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && type !== 'textarea') {
      e.preventDefault();
      handleSave();
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      handleCancel();
    }
  };

  const displayValue = formatDisplay
    ? formatDisplay(value)
    : value instanceof Date
      ? format(value, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })
      : (value ?? '');

  const isEmpty = value === null || value === undefined || value === '';

  const isHero = variant === 'hero';

  // ── View mode ──────────────────────────────────────────────────────────
  if (!isEditing && !isSaving) {
    return (
      <div className={cn('group relative', !isHero && 'space-y-1', className)}>
        {label && (
          <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground/80">
            {icon}
            {label}
          </p>
        )}
        <div
          className={cn(
            'flex items-center gap-2 min-h-[40px] rounded-md -mx-1.5 px-1.5 py-0.5',
            'transition-all duration-200',
            !disabled &&
              'cursor-text ring-1 ring-transparent hover:bg-primary/5 hover:ring-primary/20',
            isHero && 'min-h-[44px]',
          )}
          onClick={() => !disabled && setIsEditing(true)}
          role={disabled ? undefined : 'button'}
          tabIndex={disabled ? undefined : 0}
          onKeyDown={(e) => {
            if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              setIsEditing(true);
            }
          }}
          aria-label={disabled ? undefined : `Editar ${label || 'campo'}`}
        >
          <span
            className={cn(
              'flex-1 min-w-0 transition-colors',
              isHero
                ? 'text-2xl sm:text-3xl font-bold tracking-tight text-foreground'
                : 'text-[15px] font-semibold text-foreground',
              // Persistent "this is editable" cue for typed fields: a dashed
              // underline that always shows (so it works on touch, with no
              // hover) and strengthens on hover. Skipped for selects (which
              // render badges) and the hero heading.
              !disabled &&
                !isHero &&
                type !== 'select' &&
                'border-b border-dashed border-muted-foreground/30 pb-0.5 group-hover:border-primary/50',
              isEmpty && 'text-muted-foreground/70 italic font-normal',
            )}
          >
            {isEmpty ? placeholder : displayValue}
          </span>
          {justSaved ? (
            <Check className="h-3.5 w-3.5 text-primary animate-in fade-in zoom-in duration-300 shrink-0" />
          ) : disabled ? (
            <Lock className="h-3.5 w-3.5 text-muted-foreground/40 shrink-0" />
          ) : (
            <Pencil className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50 transition-colors duration-200 group-hover:text-primary" />
          )}
        </div>
      </div>
    );
  }

  // ── Saving state ───────────────────────────────────────────────────────
  if (isSaving && type !== 'select' && type !== 'date') {
    return (
      <div className={cn(!isHero && 'space-y-1', className)}>
        {label && (
          <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground/80">
            {icon}
            {label}
          </p>
        )}
        <div className="flex items-center gap-2 min-h-[30px] px-1.5">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Salvando...</span>
        </div>
      </div>
    );
  }

  // ── Edit mode ──────────────────────────────────────────────────────────
  return (
    <div
      className={cn(
        !isHero && 'space-y-1',
        'animate-in fade-in-0 duration-150',
        className,
      )}
    >
      {label && (
        <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground/80">
          {icon}
          {label}
        </p>
      )}

      {type === 'text' && (
        <Input
          ref={inputRef as React.RefObject<HTMLInputElement>}
          value={editValue ?? ''}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className={cn(
            'transition-all duration-150',
            isHero ? 'h-11 text-2xl sm:text-3xl font-bold tracking-tight' : 'h-9',
          )}
        />
      )}

      {type === 'number' && (
        <Input
          ref={inputRef as React.RefObject<HTMLInputElement>}
          type="number"
          value={editValue ?? ''}
          onChange={(e) =>
            setEditValue(e.target.value === '' ? null : Number(e.target.value))
          }
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className="h-9 transition-all duration-150"
        />
      )}

      {type === 'textarea' && (
        <Textarea
          ref={inputRef as React.RefObject<HTMLTextAreaElement>}
          value={editValue ?? ''}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={handleSave}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              handleCancel();
            }
          }}
          rows={3}
          className="transition-all duration-150"
        />
      )}

      {type === 'select' && options && (
        <Select
          value={editValue ?? ''}
          onValueChange={(v) => {
            setEditValue(v);
            setIsSaving(true);
            onSave(v)
              .then(() => {
                setIsEditing(false);
                flashSaved();
              })
              .catch(() => {
                toast.error('Falha ao salvar. Tente novamente.');
                setEditValue(value);
                setIsEditing(false);
              })
              .finally(() => setIsSaving(false));
          }}
        >
          <SelectTrigger
            className="h-9"
            onKeyDown={(e) => {
              if (e.key === 'Escape') handleCancel();
            }}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {type === 'date' && (
        <Popover
          open
          onOpenChange={(open) => {
            if (!open) handleCancel();
          }}
        >
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                'h-9 w-full justify-start text-left font-normal',
                !editValue && 'text-muted-foreground',
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {editValue
                ? format(new Date(editValue), 'PPP', { locale: ptBR })
                : 'Escolha uma data'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={editValue ? new Date(editValue) : undefined}
              onSelect={(d) => {
                if (d) {
                  setEditValue(d);
                  setIsSaving(true);
                  onSave(d)
                    .then(() => {
                      setIsEditing(false);
                      flashSaved();
                    })
                    .catch(() => {
                      toast.error('Falha ao salvar. Tente novamente.');
                      setEditValue(value);
                      setIsEditing(false);
                    })
                    .finally(() => setIsSaving(false));
                }
              }}
              disabled={(date) => date > new Date() || date < new Date('1900-01-01')}
              locale={ptBR}
            />
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
