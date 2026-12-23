import { useGSAP } from '@gsap/react'
import type { RefObject } from 'react'
import { ScrollTrigger } from '../../lib/motion'
import { stage, type SectionId } from '../../lib/stage'

/** Escribe `section` y `sectionProgress` en el puente mientras la sección cruza el centro de la pantalla. */
export function useSectionTrigger(ref: RefObject<HTMLElement | null>, id: SectionId) {
  useGSAP(
    () => {
      if (!ref.current) return
      ScrollTrigger.create({
        trigger: ref.current,
        start: 'top center',
        end: 'bottom center',
        onToggle: (self) => {
          if (self.isActive) stage.set({ section: id, sectionProgress: self.progress })
        },
        onUpdate: (self) => {
          if (self.isActive) stage.set({ sectionProgress: self.progress })
        },
      })
    },
    { scope: ref },
  )
}
