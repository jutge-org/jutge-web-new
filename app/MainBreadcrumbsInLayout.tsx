'use client'

import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import {
    SmoothDropdownMenuContent,
    SmoothDropdownMenuSubContent,
} from '@/components/smoothui/dropdown-menu/animated-content'
import { headerToolbarMenuIconButtonClassName } from '@/components/layout/headerToolbarClasses'
import SmoothButton from '@/components/smoothui/smooth-button'
import {
    DropdownMenu,
    DropdownMenuItem,
    DropdownMenuPortal,
    DropdownMenuSeparator,
    DropdownMenuSub,
    DropdownMenuSubTrigger,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useAuth } from '@/components/AuthProvider'
import { fetchEnrolledCoursesNavItems } from '@/lib/data/courses'
import { ENROLLED_COURSES_NAV_CHANGED_EVENT } from '@/lib/enrolledCoursesNav'
import jutge from '@/lib/jutge'
import { CourseIconImage } from '@/components/courses/CourseIconImage'
import { ExternalLink } from '@/components/ExternalLink'
import { GithubIcon } from '@/components/GithubIcon'
import { aboutNavItems } from '@/lib/about'
import { administratorExternalNavLinks, administratorIndexItems } from '@/lib/administrator'
import { documentationNavItems } from '@/lib/documentation'
import { interpretersNavItems } from '@/lib/interpreters'
import { utilitiesNavItems } from '@/lib/utilities'
import { instructorIndexItems } from '@/lib/instructor'
import { coursesPageTitles, coursesTabHref, DEFAULT_COURSES_TAB, type CoursesNavItem } from '@/lib/courses'
import { GITHUB_REPO_URL } from '@/lib/github'
import { getSiteNavLinks, homeLink, pathsHrefEqual, type SiteNavLink } from '@/lib/siteNavLinks'
import { cn } from '@/lib/utils'
import { useMainBreadcrumbs } from '@/store/MainBreadcrumbs'
import {
    AccessibilityIcon,
    AudioLinesIcon,
    BookMarkedIcon,
    BookOpen,
    BookOpenCheckIcon,
    BookText,
    ActivityIcon,
    BotIcon,
    CalendarIcon,
    CameraIcon,
    ChartPieIcon,
    ClockIcon,
    Code2Icon,
    FileIcon,
    FilePenIcon,
    FileTextIcon,
    GitBranchIcon,
    FolderGit2Icon,
    GavelIcon,
    GaugeIcon,
    HelpCircleIcon,
    ListIcon,
    MegaphoneIcon,
    ScrollTextIcon,
    SendIcon,
    ServerCogIcon,
    FileBracesCornerIcon,
    FileCodeIcon,
    CrownIcon,
    EyeIcon,
    GraduationCap,
    House,
    SchoolIcon,
    Info,
    LayersIcon,
    MenuIcon,
    SearchIcon,
    ShieldIcon,
    ShoppingBagIcon,
    TableIcon,
    TrophyIcon,
    UserRoundPenIcon,
    UsersIcon,
    User,
    PocketKnifeIcon,
    SquareTerminalIcon,
    SquareTextIcon,
    WrenchIcon,
    LanguagesIcon,
    LineSquiggleIcon,
    MonitorOffIcon,
    TerminalIcon,
    TurtleIcon,
} from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

import { usePublicPathname } from '@/hooks/usePublicPathname'
import { Fragment, useEffect, useRef, useState, type ComponentType } from 'react'

type MainNavSubmenuItem = {
    href: string
    label: string
    external?: boolean
    iconUrl?: string
}

function orderMainNavMenuLinks(links: readonly SiteNavLink[]): SiteNavLink[] {
    const withoutProfile = links.filter((l) => l.href !== '/profile')
    const interpreters = withoutProfile.find((l) => l.href === '/interpreters')
    const utilities = withoutProfile.find((l) => l.href === '/utilities')
    const documentation = withoutProfile.find((l) => l.href === '/documentation')
    const about = withoutProfile.find((l) => l.href === '/about')
    const withoutMeta = withoutProfile.filter(
        (l) =>
            l.href !== '/about' && l.href !== '/documentation' && l.href !== '/utilities' && l.href !== '/interpreters',
    )
    const metaLinks = [interpreters, utilities, documentation, about].filter((l): l is SiteNavLink => l != null)
    return [homeLink, ...withoutMeta, ...metaLinks]
}

function mainNavMenuIconHref(href: string): string {
    if (href.startsWith('/problems')) return '/problems'
    if (href.startsWith('/courses')) return '/courses'
    return href
}

function MainNavMenuItemIcon({ href }: { href: string }) {
    switch (mainNavMenuIconHref(href)) {
        case '/':
            return <House aria-hidden />
        case '/problems':
            return <FileBracesCornerIcon aria-hidden />
        case '/submissions':
            return <SendIcon aria-hidden />
        case '/exams':
            return <SchoolIcon aria-hidden />
        case '/courses':
            return <BookOpen aria-hidden />
        case '/activity':
            return <ActivityIcon aria-hidden />
        case '/collectible-cards':
            return <LayersIcon aria-hidden />
        case '/profile':
            return <User aria-hidden />
        case '/supervision':
            return <EyeIcon aria-hidden />
        case '/instructor':
            return <GraduationCap aria-hidden />
        case '/administrator':
            return <CrownIcon aria-hidden />
        case '/interpreters':
            return <SquareTerminalIcon aria-hidden />
        case '/utilities':
            return <PocketKnifeIcon aria-hidden />
        case '/documentation':
            return <BookText aria-hidden />
        case '/about':
            return <Info aria-hidden />
        default:
            return null
    }
}

function MainNavSubmenuItemIcon({
    item,
    SubItemIcon,
}: {
    item: Pick<MainNavSubmenuItem, 'href' | 'iconUrl'>
    SubItemIcon: ComponentType<{ href: string }>
}) {
    if (item.iconUrl) {
        return <CourseIconImage iconUrl={item.iconUrl} size="xs" className="rounded" />
    }

    return <SubItemIcon href={item.href} />
}

function MainNavInstructorSubItemIcon({ href }: { href: string }) {
    switch (href) {
        case '/instructor/courses':
            return <TableIcon aria-hidden />
        case '/instructor/lists':
            return <ListIcon aria-hidden />
        case '/instructor/exams':
            return <FilePenIcon aria-hidden />
        case '/instructor/documents':
            return <FileIcon aria-hidden />
        case '/instructor/problems':
            return <FileBracesCornerIcon aria-hidden />
        case '/instructor/search':
            return <SearchIcon aria-hidden />
        case '/instructor/jutgeai':
            return <BotIcon aria-hidden />
        default:
            return null
    }
}

function MainNavAdministratorSubItemIcon({ href }: { href: string }) {
    switch (href) {
        case '/administrator/queue':
            return <ScrollTextIcon aria-hidden />
        case '/administrator/exams':
            return <CalendarIcon aria-hidden />
        case '/administrator/users':
            return <UsersIcon aria-hidden />
        case '/administrator/instructors':
            return <UserRoundPenIcon aria-hidden />
        case '/administrator/courses':
            return <BookOpenCheckIcon aria-hidden />
        case '/administrator/statistics':
            return <ChartPieIcon aria-hidden />
        case '/administrator/heatmaps':
            return <AudioLinesIcon aria-hidden />
        case '/administrator/ranking':
            return <TrophyIcon aria-hidden />
        case '/administrator/jutgeai':
            return <BotIcon aria-hidden />
        case '/administrator/profiler':
            return <GaugeIcon aria-hidden />
        case '/administrator/profiler/analyze':
            return <BotIcon aria-hidden />
        case GITHUB_REPO_URL:
            return <GithubIcon className="size-4 shrink-0" />
        default:
            return null
    }
}

const administratorSubmenuFooterItems: readonly MainNavSubmenuItem[] = administratorExternalNavLinks.map(
    ({ href, label, external }) => ({ href, label, external }),
)

function MainNavInterpretersSubItemIcon({ href }: { href: string }) {
    switch (href) {
        case '/interpreters/pyodide':
            return <TerminalIcon aria-hidden />
        case '/interpreters/pyweb':
            return <TurtleIcon aria-hidden />
        case '/interpreters/jscpp':
            return <FileCodeIcon aria-hidden />
        default:
            return null
    }
}

function MainNavUtilitiesSubItemIcon({ href }: { href: string }) {
    switch (href) {
        case '/utilities/translator':
            return <LanguagesIcon aria-hidden />
        case '/utilities/editor':
            return <SquareTextIcon aria-hidden />
        case '/utilities/whiteboard':
            return <LineSquiggleIcon aria-hidden />
        case '/utilities/blackscreen':
            return <MonitorOffIcon aria-hidden />
        case '/utilities/clock':
            return <ClockIcon aria-hidden />
        default:
            return null
    }
}

function MainNavDocumentationSubItemIcon({ href }: { href: string }) {
    switch (href) {
        case '/documentation/faq':
            return <HelpCircleIcon aria-hidden />
        case '/documentation/compilers':
            return <Code2Icon aria-hidden />
        case '/documentation/verdicts':
            return <GavelIcon aria-hidden />
        case 'https://github.com/jutge-org/jutge-toolkit':
            return <WrenchIcon aria-hidden />
        case 'https://api.jutge.org':
            return <ServerCogIcon aria-hidden />
        case '/documentation/references':
            return <BookMarkedIcon aria-hidden />
        case 'https://github.com/jutge-org/':
            return <FolderGit2Icon aria-hidden />
        default:
            return null
    }
}

function MainNavAboutSubItemIcon({ href }: { href: string }) {
    switch (href) {
        case 'https://t.me/jutge':
            return <SendIcon aria-hidden />
        case '/about/terms-of-service':
            return <MegaphoneIcon aria-hidden />
        case '/about/honor-code':
            return <ShieldIcon aria-hidden />
        case '/about/accessibility':
            return <AccessibilityIcon aria-hidden />
        case '/about/gallery':
            return <CameraIcon aria-hidden />
        case '/about/publications':
            return <FileTextIcon aria-hidden />
        case '/about/merchandising':
            return <ShoppingBagIcon aria-hidden />
        case '/about/credits':
            return <UsersIcon aria-hidden />
        case '/about/version':
            return <GitBranchIcon aria-hidden />
        default:
            return null
    }
}

const interpretersSubmenuItems = interpretersNavItems
    .filter((item) => item.tab !== 'index')
    .map(({ href, label }) => ({ href, label }))

const utilitiesSubmenuItems = utilitiesNavItems
    .filter((item) => item.tab !== 'index')
    .map(({ href, label }) => ({ href, label }))

const documentationSubmenuItems = documentationNavItems
    .filter((item) => item.tab !== 'index')
    .map(({ href, label, external }) => ({ href, label, external }))

const aboutSubmenuItems = aboutNavItems
    .filter((item) => item.tab !== 'index')
    .map(({ href, label, external }) => ({ href, label, external }))

const coursesSubmenuFooterItems: readonly MainNavSubmenuItem[] = [
    {
        href: coursesTabHref('available'),
        label: coursesPageTitles.available,
    },
]

function navSubItemIsCurrent(
    pathname: string,
    href: string,
    indexHref: string,
    searchParams: URLSearchParams | null,
): boolean {
    const queryIndex = href.indexOf('?')
    if (queryIndex !== -1) {
        const path = href.slice(0, queryIndex)
        if (pathname !== path && !pathname.startsWith(`${path}/`)) return false
        const expected = new URLSearchParams(href.slice(queryIndex + 1))
        for (const [key, value] of expected) {
            if (searchParams?.get(key) !== value) return false
        }
        return true
    }
    if (href === indexHref) {
        if (pathname === indexHref) {
            const tab = searchParams?.get('tab')
            if (tab && tab !== DEFAULT_COURSES_TAB) return false
        }
        return pathname === indexHref
    }
    return pathname === href || pathname.startsWith(`${href}/`)
}

type MainNavRoleSubmenuProps = {
    href: string
    label: string
    indexHref: string
    indexLabel?: string
    showIndexSeparator?: boolean
    items: readonly MainNavSubmenuItem[]
    footerItems?: readonly MainNavSubmenuItem[]
    pathname: string
    isCurrentSection: boolean
    subItemIcon: ComponentType<{ href: string }>
}

function MainNavRoleSubmenu({
    href,
    label,
    indexHref,
    indexLabel = 'Index',
    showIndexSeparator = true,
    items,
    footerItems,
    pathname,
    isCurrentSection,
    subItemIcon: SubItemIcon,
}: MainNavRoleSubmenuProps) {
    const searchParams = useSearchParams()

    return (
        <DropdownMenuSub>
            <DropdownMenuSubTrigger className={cn(isCurrentSection && 'font-semibold text-foreground')}>
                <MainNavMenuItemIcon href={href} />
                {label}
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
                <SmoothDropdownMenuSubContent className="min-w-52 shadow-lg **:data-[slot=dropdown-menu-item]:py-1.5 **:data-[slot=dropdown-menu-item]:text-base">
                    <DropdownMenuItem asChild>
                        <Link
                            href={indexHref}
                            className={cn(
                                navSubItemIsCurrent(pathname, indexHref, indexHref, searchParams) && 'text-foreground',
                            )}
                        >
                            <MainNavMenuItemIcon href={href} />
                            {indexLabel}
                        </Link>
                    </DropdownMenuItem>
                    {showIndexSeparator ? <DropdownMenuSeparator /> : null}
                    {items.map((item) =>
                        item.external ? (
                            <DropdownMenuItem asChild key={item.href}>
                                <ExternalLink href={item.href} icon={false}>
                                    <MainNavSubmenuItemIcon item={item} SubItemIcon={SubItemIcon} />
                                    {item.label}
                                </ExternalLink>
                            </DropdownMenuItem>
                        ) : (
                            <DropdownMenuItem asChild key={item.href}>
                                <Link
                                    href={item.href}
                                    className={cn(
                                        navSubItemIsCurrent(pathname, item.href, indexHref, searchParams) &&
                                            'font-semibold text-foreground',
                                    )}
                                >
                                    <MainNavSubmenuItemIcon item={item} SubItemIcon={SubItemIcon} />
                                    {item.label}
                                </Link>
                            </DropdownMenuItem>
                        ),
                    )}
                    {footerItems && footerItems.length > 0 ? (
                        <>
                            <DropdownMenuSeparator />
                            {footerItems.map((item) =>
                                item.external ? (
                                    <DropdownMenuItem asChild key={item.href}>
                                        <ExternalLink href={item.href} icon={false}>
                                            <MainNavSubmenuItemIcon item={item} SubItemIcon={SubItemIcon} />
                                            {item.label}
                                        </ExternalLink>
                                    </DropdownMenuItem>
                                ) : (
                                    <DropdownMenuItem asChild key={item.href}>
                                        <Link
                                            href={item.href}
                                            className={cn(
                                                navSubItemIsCurrent(pathname, item.href, indexHref, searchParams) &&
                                                    'font-semibold text-foreground',
                                            )}
                                        >
                                            <MainNavSubmenuItemIcon item={item} SubItemIcon={SubItemIcon} />
                                            {item.label}
                                        </Link>
                                    </DropdownMenuItem>
                                ),
                            )}
                        </>
                    ) : null}
                </SmoothDropdownMenuSubContent>
            </DropdownMenuPortal>
        </DropdownMenuSub>
    )
}

export function MainBreadcrumbsInLayout() {
    const { user } = useAuth()
    const authenticated = user !== null
    const instructor = user?.instructor ?? false
    const tutor = user?.tutor ?? false
    const administrator = user?.administrator ?? false
    const [enrolledCoursesNavItems, setEnrolledCoursesNavItems] = useState<readonly CoursesNavItem[]>([])
    const [enrolledCoursesNavReloadToken, setEnrolledCoursesNavReloadToken] = useState(0)

    useEffect(() => {
        if (!authenticated || !jutge.meta?.token) {
            setEnrolledCoursesNavItems([])
            return
        }
        void fetchEnrolledCoursesNavItems(jutge)
            .then(setEnrolledCoursesNavItems)
            .catch(() => setEnrolledCoursesNavItems([]))
    }, [authenticated, user?.id, enrolledCoursesNavReloadToken])

    useEffect(() => {
        function onEnrolledCoursesNavChanged() {
            setEnrolledCoursesNavReloadToken((token) => token + 1)
        }
        window.addEventListener(ENROLLED_COURSES_NAV_CHANGED_EVENT, onEnrolledCoursesNavChanged)
        return () => window.removeEventListener(ENROLLED_COURSES_NAV_CHANGED_EVENT, onEnrolledCoursesNavChanged)
    }, [])

    const breadcrumbs = useMainBreadcrumbs((s) => s.breadcrumbs)
    const pathname = usePublicPathname()
    const navLinks = getSiteNavLinks({ authenticated, instructor, tutor, administrator })
    const mainMenuLinks = orderMainNavMenuLinks(navLinks)
    const metaStartHref = mainMenuLinks.find(
        (link) => link.href === '/interpreters' || link.href === '/utilities' || link.href === '/documentation',
    )?.href
    const scrollRef = useRef<HTMLElement>(null)

    /** First crumb encodes the main-menu section shown next to Jutge.org. */
    const menuAnchor = breadcrumbs[0]
    const trail = breadcrumbs.length > 0 ? breadcrumbs.slice(1) : []

    useEffect(() => {
        const el = scrollRef.current
        if (!el) return
        el.scrollLeft = el.scrollWidth - el.clientWidth
    }, [breadcrumbs])

    function linkIsCurrentMainSection(linkHref: string): boolean {
        if (menuAnchor) return pathsHrefEqual(menuAnchor.url, linkHref)
        const link = linkHref === homeLink.href ? homeLink : navLinks.find((l) => l.href === linkHref)
        return link?.match(pathname) ?? false
    }

    return (
        <div className="flex min-w-0 flex-1 items-center font-bold tracking-tight">
            <div className="flex shrink-0 items-center gap-1">
                <DropdownMenu>
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <DropdownMenuTrigger asChild>
                                    <SmoothButton
                                        type="button"
                                        variant="outline"
                                        size="icon-sm"
                                        className={headerToolbarMenuIconButtonClassName}
                                        aria-haspopup="menu"
                                        aria-label={
                                            menuAnchor
                                                ? `Open main menu (current section: ${menuAnchor.title})`
                                                : 'Open main menu'
                                        }
                                    >
                                        <MenuIcon className="shrink-0" aria-hidden />
                                    </SmoothButton>
                                </DropdownMenuTrigger>
                            </TooltipTrigger>
                            <TooltipContent>Main menu</TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                    <SmoothDropdownMenuContent
                        align="start"
                        className="min-w-52 -translate-y-2 translate-x-4 overflow-visible shadow-lg **:data-[slot=dropdown-menu-item]:py-1.5 **:data-[slot=dropdown-menu-item]:text-base **:data-[slot=dropdown-menu-sub-trigger]:py-1.5 **:data-[slot=dropdown-menu-sub-trigger]:text-base"
                    >
                        {mainMenuLinks.map(({ href, label }) => (
                            <Fragment key={href}>
                                {href === metaStartHref ? <DropdownMenuSeparator /> : null}
                                {href === '/supervision' || href === '/instructor' ? <DropdownMenuSeparator /> : null}
                                {href === '/documentation' ? <DropdownMenuSeparator /> : null}
                                {href === '/instructor' ? (
                                    <MainNavRoleSubmenu
                                        href={href}
                                        label={label}
                                        indexHref="/instructor"
                                        items={instructorIndexItems}
                                        pathname={pathname}
                                        isCurrentSection={linkIsCurrentMainSection(href)}
                                        subItemIcon={MainNavInstructorSubItemIcon}
                                    />
                                ) : href === '/administrator' ? (
                                    <MainNavRoleSubmenu
                                        href={href}
                                        label={label}
                                        indexHref="/administrator"
                                        indexLabel="Dashboard"
                                        showIndexSeparator={false}
                                        items={administratorIndexItems}
                                        footerItems={administratorSubmenuFooterItems}
                                        pathname={pathname}
                                        isCurrentSection={linkIsCurrentMainSection(href)}
                                        subItemIcon={MainNavAdministratorSubItemIcon}
                                    />
                                ) : href === '/courses' && authenticated ? (
                                    <MainNavRoleSubmenu
                                        href={href}
                                        label={label}
                                        indexHref="/courses"
                                        items={enrolledCoursesNavItems}
                                        footerItems={coursesSubmenuFooterItems}
                                        pathname={pathname}
                                        isCurrentSection={linkIsCurrentMainSection(href)}
                                        subItemIcon={MainNavMenuItemIcon}
                                    />
                                ) : href === '/interpreters' ? (
                                    <MainNavRoleSubmenu
                                        href={href}
                                        label={label}
                                        indexHref="/interpreters"
                                        items={interpretersSubmenuItems}
                                        pathname={pathname}
                                        isCurrentSection={linkIsCurrentMainSection(href)}
                                        subItemIcon={MainNavInterpretersSubItemIcon}
                                    />
                                ) : href === '/utilities' ? (
                                    <MainNavRoleSubmenu
                                        href={href}
                                        label={label}
                                        indexHref="/utilities"
                                        items={utilitiesSubmenuItems}
                                        pathname={pathname}
                                        isCurrentSection={linkIsCurrentMainSection(href)}
                                        subItemIcon={MainNavUtilitiesSubItemIcon}
                                    />
                                ) : href === '/documentation' ? (
                                    <MainNavRoleSubmenu
                                        href={href}
                                        label={label}
                                        indexHref="/documentation"
                                        items={documentationSubmenuItems}
                                        pathname={pathname}
                                        isCurrentSection={linkIsCurrentMainSection(href)}
                                        subItemIcon={MainNavDocumentationSubItemIcon}
                                    />
                                ) : href === '/about' ? (
                                    <MainNavRoleSubmenu
                                        href={href}
                                        label={label}
                                        indexHref="/about"
                                        items={aboutSubmenuItems}
                                        pathname={pathname}
                                        isCurrentSection={linkIsCurrentMainSection(href)}
                                        subItemIcon={MainNavAboutSubItemIcon}
                                    />
                                ) : (
                                    <DropdownMenuItem asChild>
                                        <Link
                                            href={href}
                                            className={cn(
                                                linkIsCurrentMainSection(href) && 'font-semibold text-foreground',
                                            )}
                                        >
                                            <MainNavMenuItemIcon href={href} />
                                            {label}
                                        </Link>
                                    </DropdownMenuItem>
                                )}
                            </Fragment>
                        ))}
                    </SmoothDropdownMenuContent>
                </DropdownMenu>
            </div>
            <Breadcrumb ref={scrollRef} className="no-scrollbar min-w-0 flex-1 overflow-x-auto">
                <BreadcrumbList className="flex-nowrap gap-2 text-base text-foreground sm:gap-2">
                    <BreadcrumbItem className="shrink-0">
                        <div className="flex items-center gap-1">
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <BreadcrumbLink asChild>
                                            <Link href="/" className="shrink-0 transition-opacity hover:opacity-80">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src="/logos/jutge.svg"
                                                    alt="Jutge.org"
                                                    className="ml-3 h-6 w-auto dark:invert"
                                                />
                                            </Link>
                                        </BreadcrumbLink>
                                    </TooltipTrigger>
                                    <TooltipContent>Home</TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                            {menuAnchor && menuAnchor.url !== '/' ? (
                                <BreadcrumbLink asChild className="ml-3">
                                    <Link
                                        href={menuAnchor.url}
                                        className="shrink-0 font-semibold text-foreground transition-colors hover:text-primary hover:underline hover:underline-offset-4"
                                    >
                                        {menuAnchor.title}
                                    </Link>
                                </BreadcrumbLink>
                            ) : (
                                <BreadcrumbPage className="ml-3 shrink-0 font-bold">Jutge.org</BreadcrumbPage>
                            )}
                        </div>
                    </BreadcrumbItem>

                    {trail.map((segment, index) => {
                        const isLast = index === trail.length - 1

                        return (
                            <Fragment key={`${segment.url}::${index}`}>
                                <BreadcrumbSeparator className="shrink-0" />
                                <BreadcrumbItem className="min-w-0 max-w-48 shrink-0 sm:max-w-md">
                                    {isLast ? (
                                        <BreadcrumbPage className="truncate font-semibold">
                                            {segment.title}
                                        </BreadcrumbPage>
                                    ) : (
                                        <BreadcrumbLink asChild>
                                            <Link
                                                href={segment.url}
                                                className="truncate font-semibold text-foreground hover:text-primary hover:underline hover:underline-offset-4"
                                            >
                                                {segment.title}
                                            </Link>
                                        </BreadcrumbLink>
                                    )}
                                </BreadcrumbItem>
                            </Fragment>
                        )
                    })}
                </BreadcrumbList>
            </Breadcrumb>
        </div>
    )
}
