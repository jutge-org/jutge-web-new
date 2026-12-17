'use client'

import { useEffect, useState } from 'react'

import { InstructorSubNav } from '@/components/instructor/InstructorSubNav'
import { fetchAbstractProblem } from '@/lib/data/problemDetail'
import { instructorProblemSubNav } from '@/lib/instructor/menus'

type InstructorProblemSubNavProps = {
    problem_nm: string
    baseHref: string
    activeSegment: string
}

export function InstructorProblemSubNav({ problem_nm, baseHref, activeSegment }: InstructorProblemSubNavProps) {
    const [driverId, setDriverId] = useState<string | null | undefined>(undefined)

    useEffect(() => {
        let cancelled = false
        void fetchAbstractProblem(problem_nm).then((abstractProblem) => {
            if (cancelled) {
                return
            }
            setDriverId(abstractProblem?.driver_id ?? null)
        })
        return () => {
            cancelled = true
        }
    }, [problem_nm])

    const items = instructorProblemSubNav(problem_nm, driverId)

    return <InstructorSubNav items={items} baseHref={baseHref} activeSegment={activeSegment} />
}