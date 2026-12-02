import { create } from 'zustand'

import { isLiveExamSupervisionChromeActive } from '@/lib/supervision'

type LiveSupervisionPickerStore = {
    participantEmail: string
    setParticipantEmail: (email: string) => void
}

export const useLiveSupervisionPickerStore = create<LiveSupervisionPickerStore>((set) => ({
    participantEmail: '',
    setParticipantEmail: (participantEmail) => set({ participantEmail }),
}))

export function useLiveExamSupervisionChromeActive(pathname: string): boolean {
    const pickerParticipantEmail = useLiveSupervisionPickerStore((state) => state.participantEmail)
    return isLiveExamSupervisionChromeActive(pathname, pickerParticipantEmail)
}