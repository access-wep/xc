'use client'

import React from 'react'
import {
  BookOpen,
  Dumbbell,
  Book,
  Moon,
  Briefcase,
  FileText,
  Sparkles,
  HelpCircle,
  Sun,
  Coffee,
  Code,
  Laptop,
  CheckCircle2,
  Calendar,
  Heart,
  Droplets,
  PenTool,
  Music,
  Compass,
  Smile,
} from 'lucide-react'

interface TaskIconRendererProps {
  iconName?: string | null
  className?: string
}

export function TaskIconRenderer({ iconName, className = 'w-4 h-4' }: TaskIconRendererProps) {
  switch (iconName) {
    case 'Dumbbell':
      return <Dumbbell className={className} />
    case 'Book':
      return <Book className={className} />
    case 'Moon':
      return <Moon className={className} />
    case 'Briefcase':
      return <Briefcase className={className} />
    case 'FileText':
      return <FileText className={className} />
    case 'HelpCircle':
      return <HelpCircle className={className} />
    case 'Sun':
      return <Sun className={className} />
    case 'Coffee':
      return <Coffee className={className} />
    case 'Code':
      return <Code className={className} />
    case 'Laptop':
      return <Laptop className={className} />
    case 'Heart':
      return <Heart className={className} />
    case 'Droplets':
      return <Droplets className={className} />
    case 'PenTool':
      return <PenTool className={className} />
    case 'Music':
      return <Music className={className} />
    case 'Compass':
      return <Compass className={className} />
    case 'Smile':
      return <Smile className={className} />
    case 'BookOpen':
    default:
      return <BookOpen className={className} />
  }
}
