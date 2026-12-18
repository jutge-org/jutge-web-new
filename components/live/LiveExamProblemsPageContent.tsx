'use client'

import { LivePage } from '@/components/live/LiveChrome'
import { LiveExamProblemsList } from '@/components/live/LiveExamProblemsList'
import { LiveListLayoutToggle } from '@/components/live/LiveListLayoutToggle'
import { useLiveExamListLayout } from '@/hooks/useLiveExamListLayout'
import type { RunningExam } from '@/lib/jutge_api_client'

export function LiveExamProblemsPageContent({ exam }: { exam: RunningExam }) {
    const { layout, toggleLayout } = useLiveExamListLayout('problems', { problemCount: exam.problems.length })

    return (
        <LivePage>
            <div className="flex justify-end">
                <LiveListLayoutToggle layout={layout} scope="problems" onToggle={toggleLayout} />
            </div>
            <LiveExamProblemsList exam={exam} layout={layout} />
        </LivePage>
    )
}
