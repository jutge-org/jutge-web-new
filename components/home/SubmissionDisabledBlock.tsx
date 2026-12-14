'use client'

import MaskRevealUp from '@/components/smoothui/mask-reveal-up'
import { fetchPlatformStatus } from '@/lib/data/misc'
import {
    FORCE_DISPLAY_SUBMISSION_DISABLED,
    FORCE_DISPLAY_SUBMISSION_DISABLED_MESSAGE,
    resolveSubmissionsDisabledMessage,
} from '@/lib/submissionGate'
import { WrenchIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'

const REFRESH_MS = 5 * 60 * 1000

const statCardClassName =
    'group relative w-full overflow-hidden rounded-xl border bg-primary/5 p-6 ring-1 ring-primary/10 transition-all hover:scale-[1.02] hover:shadow-md'

export function SubmissionDisabledBlock() {
    const shouldReduceMotion = useReducedMotion()
    const [message, setMessage] = useState<string | null>(() =>
        FORCE_DISPLAY_SUBMISSION_DISABLED ? FORCE_DISPLAY_SUBMISSION_DISABLED_MESSAGE : null,
    )

    useEffect(() => {
        let cancelled = false

        async function refresh() {
            const status = await fetchPlatformStatus()
            if (cancelled) {
                return
            }
            setMessage(resolveSubmissionsDisabledMessage(status))
        }

        void refresh()
        const intervalId = window.setInterval(() => {
            void refresh()
        }, REFRESH_MS)

        return () => {
            cancelled = true
            window.clearInterval(intervalId)
        }
    }, [])

    if (!message) {
        return null
    }

    return (
        <section
            id="home-submissions-disabled"
            aria-labelledby="home-submissions-disabled-heading"
            className="scroll-mt-14"
        >
            <div className="mx-auto max-w-7xl px-0 sm:px-6">
                <motion.div
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className={statCardClassName}
                    initial={false}
                    transition={
                        shouldReduceMotion
                            ? { duration: 0 }
                            : {
                                  duration: 0.6,
                                  type: 'spring' as const,
                                  stiffness: 100,
                              }
                    }
                >
                    <div className="relative z-[1] text-center">
                        <motion.div
                            animate={{ rotate: 0, scale: 1 }}
                            className="mb-4 flex justify-center text-3xl"
                            initial={false}
                            transition={
                                shouldReduceMotion
                                    ? { duration: 0 }
                                    : {
                                          duration: 0.6,
                                          type: 'spring' as const,
                                          stiffness: 200,
                                      }
                            }
                        >
                            <WrenchIcon className="size-8 text-[var(--color-brand)]" aria-hidden />
                        </motion.div>
                        <h2
                            id="home-submissions-disabled-heading"
                            className="mb-4 font-bold text-3xl text-[var(--color-brand-title)] lg:text-4xl dark:text-foreground"
                        >
                            <MaskRevealUp as="span" triggerOnView>
                                Submissions are currently disabled
                            </MaskRevealUp>
                            {FORCE_DISPLAY_SUBMISSION_DISABLED ? (
                                <span className="font-normal text-muted-foreground"> (preview)</span>
                            ) : null}
                        </h2>
                        <MaskRevealUp
                            as="p"
                            className="mx-auto max-w-2xl text-pretty text-foreground text-lg dark:text-foreground/70"
                            delay={180}
                            triggerOnView
                        >
                            {message}
                        </MaskRevealUp>
                    </div>
                    <motion.div
                        className="pointer-events-none absolute inset-0 hidden bg-gradient-to-br from-brand/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 dark:block"
                        initial={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        whileHover={{ opacity: 1 }}
                    />
                </motion.div>
            </div>
        </section>
    )
}