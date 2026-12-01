'use client'

import { useSubNav, type SubNavConfig } from '@/store/SubNav'
import { useEffect, useId, useMemo } from 'react'

/**
 * Registers sticky header sub-nav items for the current page (like MainBreadcrumbs).
 * Renders nothing; the bar is drawn by SubNavInLayout inside AppShell.
 * Pages without this component keep a single main nav bar only.
 */
export function SubNav({ items, activeKey, ariaLabel }: SubNavConfig) {
    const ownerId = useId()
    const setSubNav = useSubNav((s) => s.setSubNav)
    const clearSubNav = useSubNav((s) => s.clearSubNav)
    const storeOwnerId = useSubNav((s) => s.ownerId)
    const config = useMemo(() => ({ items, activeKey, ariaLabel }), [items, activeKey, ariaLabel])

    useEffect(() => {
        setSubNav(ownerId, config)
    }, [ownerId, config, setSubNav])

    // Page-level tabs clear the store on unmount; shell-level nav (e.g. live exam sections) must re-register.
    useEffect(() => {
        if (storeOwnerId === null && items.length > 0) {
            setSubNav(ownerId, config)
        }
    }, [storeOwnerId, ownerId, items.length, config, setSubNav])

    useEffect(() => {
        return () => clearSubNav(ownerId)
    }, [ownerId, clearSubNav])

    return null
}
