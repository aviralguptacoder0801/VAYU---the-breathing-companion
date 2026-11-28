import { AlertTriangle, FileText, type LucideIcon, ShieldAlert } from 'lucide-react';
import type { SymptomAlertLevel } from '../types';

export interface AlertToneStyle {
  surface: string;
  labelClass: string;
  icon: LucideIcon;
}

const ALERT_TONE_MAP: Record<SymptomAlertLevel, AlertToneStyle> = {
  urgent: {
    surface: 'bg-red-50 border-red-200',
    labelClass: 'text-red-800',
    icon: ShieldAlert,
  },
  elevated: {
    surface: 'bg-amber-50 border-amber-200',
    labelClass: 'text-amber-900',
    icon: AlertTriangle,
  },
  routine: {
    surface: 'bg-slate-50 border-slate-200',
    labelClass: 'text-teal-800',
    icon: FileText,
  },
};

export function getAlertTone(level: SymptomAlertLevel): AlertToneStyle {
  return ALERT_TONE_MAP[level];
}
