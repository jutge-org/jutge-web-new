'use client'

import { fetchSupervisionCourseStudents } from '@/lib/data/supervisionActions'
import { CommandSearchInput } from '@/components/CommandSearchInput'
import { CourseIconImage } from '@/components/courses/CourseIconImage'
import { ProfileFormRow } from '@/components/profile/ProfileFormRow'
import { SupervisionEntryAnalyzeButton } from '@/components/supervision/SupervisionEntryAnalyzeButton'
import SmoothButton from '@/components/smoothui/smooth-button'
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandItem,
    CommandList,
    CommandSeparator,
} from '@/components/ui/command'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useSupervisionCoursePreference } from '@/hooks/use-supervision-course-preference'
import { useSupervisionStudentPreference } from '@/hooks/use-supervision-student-preference'
import { fetchAdminUserProfiles } from '@/lib/administrator/client'
import {
    adminSupervisionHref,
    EXAM_SUPERVISION_ROSTER_KEY,
    supervisionHref,
    type SupervisionCourseOption,
    type SupervisionContext,
    type SupervisionStudentOption,
} from '@/lib/supervision'
import { cn, includesForSearch } from '@/lib/utils'
import { fetchSupervisionStudentProfile } from '@/lib/data/supervision'
import type { ProfileForAdmin } from '@/lib/jutge_api_client'
import { ChevronsUpDownIcon, CrownIcon, EyeIcon, Loader2Icon, SearchIcon } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'

type SupervisionFormProps = {
    userId: string
    courses: SupervisionCourseOption[] | null
}

type StudentOption = SupervisionStudentOption

const ADMIN_USER_SEARCH_MIN_LENGTH = 3
const ADMIN_USER_SEARCH_MAX_ITEMS = 100
const ADMIN_USER_SEARCH_MIN_HINT = 'Search must be at least 3 characters long'

function formatStudentLabel(student: StudentOption): string {
    return student.name ? `${student.name} (${student.email})` : student.email
}

function CourseCombobox({
    courses,
    value,
    onValueChange,
    disabled,
    placeholder,
}: {
    courses: SupervisionCourseOption[]
    value: string
    onValueChange: (courseKey: string) => void
    disabled?: boolean
    placeholder: string
}) {
    const [open, setOpen] = useState(false)
    const [search, setSearch] = useState('')

    const selectedCourse = courses.find((course) => course.courseKey === value)
    const filteredCourses = useMemo(() => {
        if (!search.trim()) {
            return courses
        }

        return courses.filter(
            (course) => includesForSearch(course.title, search) || includesForSearch(course.courseKey, search),
        )
    }, [courses, search])
    const activeCourses = filteredCourses.filter((course) => !course.archived)
    const archivedCourses = filteredCourses.filter((course) => course.archived)

    function renderCourseItem(course: SupervisionCourseOption) {
        return (
            <CommandItem
                key={course.courseKey}
                value={course.courseKey}
                onSelect={() => {
                    onValueChange(course.courseKey)
                    setOpen(false)
                    setSearch('')
                }}
            >
                <CourseIconImage iconUrl={course.iconUrl} size="xs" className="rounded" />
                <span className="truncate">{course.title}</span>
            </CommandItem>
        )
    }

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <SmoothButton
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    aria-label="Select course"
                    disabled={disabled}
                    className="w-full justify-between font-normal"
                    suffix={<ChevronsUpDownIcon className="size-4 shrink-0 opacity-50" aria-hidden />}
                >
                    <span className="flex min-w-0 items-center gap-2">
                        {selectedCourse ? (
                            <CourseIconImage iconUrl={selectedCourse.iconUrl} size="xs" className="rounded" />
                        ) : null}
                        <span className="truncate">{selectedCourse?.title ?? placeholder}</span>
                    </span>
                </SmoothButton>
            </PopoverTrigger>
            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                <Command shouldFilter={false}>
                    <CommandSearchInput placeholder="Search courses…" value={search} onValueChange={setSearch} />
                    <CommandList>
                        <CommandEmpty>No matching courses found.</CommandEmpty>
                        {activeCourses.length > 0 ? (
                            <CommandGroup>{activeCourses.map(renderCourseItem)}</CommandGroup>
                        ) : null}
                        {activeCourses.length > 0 && archivedCourses.length > 0 ? <CommandSeparator /> : null}
                        {archivedCourses.length > 0 ? (
                            <CommandGroup heading="Archived courses">
                                {archivedCourses.map(renderCourseItem)}
                            </CommandGroup>
                        ) : null}
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}

function StudentCombobox({
    students,
    value,
    onValueChange,
    disabled,
    placeholder,
}: {
    students: StudentOption[]
    value: string
    onValueChange: (email: string) => void
    disabled: boolean
    placeholder: string
}) {
    const [open, setOpen] = useState(false)
    const [search, setSearch] = useState('')

    const selectedStudent = students.find((student) => student.email === value)
    const filteredStudents = useMemo(() => {
        if (!search.trim()) {
            return students
        }

        return students.filter(
            (student) =>
                includesForSearch(student.name, search) ||
                includesForSearch(student.email, search) ||
                includesForSearch(formatStudentLabel(student), search),
        )
    }, [students, search])

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <SmoothButton
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    aria-label="Select student"
                    disabled={disabled}
                    className="w-full justify-between font-normal"
                    suffix={<ChevronsUpDownIcon className="size-4 shrink-0 opacity-50" aria-hidden />}
                >
                    <span className="truncate">
                        {selectedStudent ? formatStudentLabel(selectedStudent) : placeholder}
                    </span>
                </SmoothButton>
            </PopoverTrigger>
            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                <Command shouldFilter={false}>
                    <CommandSearchInput placeholder="Search students…" value={search} onValueChange={setSearch} />
                    <CommandList>
                        <CommandEmpty>No matching students found.</CommandEmpty>
                        <CommandGroup>
                            {filteredStudents.map((student) => (
                                <CommandItem
                                    key={student.email}
                                    value={student.email}
                                    onSelect={() => {
                                        onValueChange(student.email)
                                        setOpen(false)
                                        setSearch('')
                                    }}
                                >
                                    <span className="truncate">{formatStudentLabel(student)}</span>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}

function AdminUserNameEmailRow({
    name,
    email,
    emailClassName,
    emphasized,
}: {
    name: string | null
    email: string
    emailClassName?: string
    emphasized?: boolean
}) {
    return (
        <span
            className={cn(
                'grid w-full min-w-0 grid-cols-[minmax(0,1fr)_minmax(9rem,40%)] items-center gap-x-3',
                emphasized && 'text-foreground',
            )}
        >
            <span className={cn('truncate', emphasized && 'font-semibold')}>{name?.trim() ? name : '—'}</span>
            <span
                className={cn(
                    'truncate text-right text-xs sm:text-sm',
                    emphasized && 'font-semibold',
                    !emphasized && (emailClassName ?? 'text-muted-foreground'),
                )}
            >
                {email}
            </span>
        </span>
    )
}

function AdminStudentSearchPicker({
    value,
    onValueChange,
    disabled,
}: {
    value: string
    onValueChange: (email: string) => void
    disabled?: boolean
}) {
    const [search, setSearch] = useState('')
    const [results, setResults] = useState<ProfileForAdmin[]>([])
    const [loading, setLoading] = useState(false)
    const [resultsOpen, setResultsOpen] = useState(false)
    const [selectedProfile, setSelectedProfile] = useState<Pick<ProfileForAdmin, 'name' | 'email'> | null>(null)
    const [statusMessage, setStatusMessage] = useState(ADMIN_USER_SEARCH_MIN_HINT)

    useEffect(() => {
        const trimmed = search.trim()
        if (trimmed.length < ADMIN_USER_SEARCH_MIN_LENGTH) {
            setResults([])
            setLoading(false)
            setStatusMessage(ADMIN_USER_SEARCH_MIN_HINT)
            return
        }

        let cancelled = false
        setLoading(true)
        setResults([])

        void fetchAdminUserProfiles(trimmed)
            .then((users) => {
                if (cancelled) {
                    return
                }
                const limited = users.slice(0, ADMIN_USER_SEARCH_MAX_ITEMS)
                setResults(limited)
                if (users.length === 0) {
                    setStatusMessage('No users found')
                } else if (users.length > ADMIN_USER_SEARCH_MAX_ITEMS) {
                    setStatusMessage(`${ADMIN_USER_SEARCH_MAX_ITEMS} users shown`)
                } else {
                    setStatusMessage(`${users.length} users shown`)
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setResults([])
                    setStatusMessage('Could not search users')
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false)
                }
            })

        return () => {
            cancelled = true
        }
    }, [search])

    const canShowResults = search.trim().length >= ADMIN_USER_SEARCH_MIN_LENGTH
    const listVisible = canShowResults && resultsOpen && !loading && results.length > 0
    const adminStudentSearchId = 'admin-supervision-student-search'

    const showingSelectedUser = Boolean(value && selectedProfile && !resultsOpen)

    const belowInputContent = showingSelectedUser ? (
            <AdminUserNameEmailRow
                name={selectedProfile!.name}
                email={selectedProfile!.email}
                emphasized
            />
        ) : loading ? (
            <span className="inline-flex items-center gap-2">
                <Loader2Icon className="size-4 animate-spin" aria-hidden />
                Searching…
            </span>
        ) : search.trim().length >= ADMIN_USER_SEARCH_MIN_LENGTH ? (
            statusMessage
        ) : null

    return (
        <>
            <div className="grid gap-1 pt-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                <div className="hidden sm:block" />
                <p className="text-sm text-muted-foreground mb-2">{ADMIN_USER_SEARCH_MIN_HINT}</p>
            </div>
            <div className="grid gap-2 pb-3 sm:grid-cols-[10rem_1fr] sm:items-center sm:gap-4">
                <dt className="sm:text-right">
                    <Label htmlFor={adminStudentSearchId} className="sm:w-full sm:justify-end">
                        User
                    </Label>
                </dt>
                <dd className={cn('min-w-0', disabled && 'pointer-events-none opacity-50')}>
                    <div className="relative z-50 min-w-0">
                        <SearchIcon
                            className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden
                        />
                        <Input
                            id={adminStudentSearchId}
                            type="search"
                            value={search}
                            spellCheck={false}
                            autoComplete="off"
                            placeholder="Search by name or email…"
                            className="pl-9"
                            disabled={disabled}
                            onFocus={() => {
                                if (canShowResults && results.length > 0) {
                                    setResultsOpen(true)
                                }
                            }}
                            onChange={(event) => {
                                setSearch(event.target.value)
                                setResultsOpen(true)
                                if (value) {
                                    onValueChange('')
                                    setSelectedProfile(null)
                                }
                            }}
                        />
                        {listVisible ? (
                            <ul
                                className="absolute top-full right-0 left-0 mt-1 max-h-60 overflow-x-hidden overflow-y-auto rounded-lg border border-border bg-popover py-1 shadow-md"
                                role="listbox"
                                aria-label="Search results"
                            >
                                {results.map((profile) => {
                                    const selected = profile.email === value
                                    return (
                                        <li key={profile.email} role="presentation">
                                            <button
                                                type="button"
                                                role="option"
                                                aria-selected={selected}
                                                className={cn(
                                                    'flex w-full px-3 py-2 text-left text-sm transition-colors hover:bg-accent',
                                                    selected && 'bg-accent',
                                                )}
                                                onMouseDown={(event) => {
                                                    event.preventDefault()
                                                }}
                                                onClick={() => {
                                                    onValueChange(profile.email)
                                                    setSelectedProfile({ name: profile.name, email: profile.email })
                                                    setResultsOpen(false)
                                                }}
                                            >
                                                <AdminUserNameEmailRow name={profile.name} email={profile.email} />
                                            </button>
                                        </li>
                                    )
                                })}
                            </ul>
                        ) : null}
                    </div>
                </dd>
            </div>
            {belowInputContent ? (
                <div className="grid gap-2 pb-1 sm:grid-cols-[10rem_1fr] sm:gap-4">
                    <div className="hidden sm:block" />
                    <p
                        className={cn(
                            'min-w-0 text-sm',
                            showingSelectedUser ? 'text-foreground' : 'text-muted-foreground',
                        )}
                        aria-live="polite"
                    >
                        {belowInputContent}
                    </p>
                </div>
            ) : null}
        </>
    )
}

export function SupervisionForm({ userId, courses }: SupervisionFormProps) {
    const loadingCourses = courses === null
    const courseOptions = courses ?? []
    const [courseKey, setCourseKey] = useSupervisionCoursePreference(userId, courseOptions)
    const [students, setStudents] = useState<StudentOption[]>([])
    const [studentEmail, setStudentEmail] = useSupervisionStudentPreference(userId, courseKey, students)
    const [loadingStudents, setLoadingStudents] = useState(false)

    useEffect(() => {
        if (!courseKey) {
            setStudents([])
            return
        }

        let cancelled = false
        setStudents([])
        setLoadingStudents(true)

        void fetchSupervisionCourseStudents(courseKey)
            .then((nextStudents) => {
                if (!cancelled) {
                    setStudents(nextStudents)
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoadingStudents(false)
                }
            })

        return () => {
            cancelled = true
        }
    }, [courseKey])

    const coursePlaceholder = loadingCourses ? 'Loading courses…' : 'Select a course…'

    const studentPlaceholder = loadingCourses
        ? 'Loading courses…'
        : !courseKey
            ? 'Select a course first'
            : loadingStudents
                ? 'Loading students…'
                : students.length === 0
                    ? 'No students in this course'
                    : 'Select a student…'

    const superviseHref = courseKey && studentEmail ? supervisionHref(courseKey, studentEmail) : null
    const supervisionContext: SupervisionContext | null =
        courseKey && studentEmail ? { courseKey, email: studentEmail, scope: 'course' } : null

    return (
        <section className="flex justify-center rounded-xl border border-border bg-card shadow-xs">
            <form
                className="mb-3 w-full max-w-4xl px-6 py-4"
                onSubmit={(event) => {
                    event.preventDefault()
                }}
            >
                <ProfileFormRow label="Course">
                    <CourseCombobox
                        courses={courseOptions}
                        value={courseKey}
                        onValueChange={setCourseKey}
                        disabled={loadingCourses}
                        placeholder={coursePlaceholder}
                    />
                </ProfileFormRow>
                <ProfileFormRow label="Student">
                    <StudentCombobox
                        students={students}
                        value={studentEmail}
                        onValueChange={setStudentEmail}
                        disabled={loadingCourses || !courseKey || loadingStudents || students.length === 0}
                        placeholder={studentPlaceholder}
                    />
                </ProfileFormRow>
                <div className="grid gap-3 pt-2 sm:grid-cols-[10rem_1fr] sm:gap-4">
                    <div className="hidden sm:block" />
                    <div className="flex min-w-0 flex-col gap-2">
                        {superviseHref ? (
                            <SmoothButton asChild color="blue" variant="candy" className="w-full gap-2">
                                <Link href={superviseHref}>
                                    <EyeIcon className="size-4" aria-hidden />
                                    Supervise
                                </Link>
                            </SmoothButton>
                        ) : (
                            <SmoothButton
                                type="button"
                                color="blue"
                                variant="candy"
                                disabled
                                className="w-full gap-2"
                                prefix={<EyeIcon className="size-4" aria-hidden />}
                            >
                                Supervise
                            </SmoothButton>
                        )}
                        <SupervisionEntryAnalyzeButton context={supervisionContext} />
                    </div>
                </div>
            </form>
        </section>
    )
}

type ExamSupervisionFormProps = {
    userId: string
    students: SupervisionStudentOption[] | null
}

export function AdminSupervisionForm() {
    const router = useRouter()
    const [email, setEmail] = useState('')
    const [checking, setChecking] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const errorId = 'admin-supervision-email-error'

    async function handleSupervise() {
        if (!email || checking) {
            return
        }

        setChecking(true)
        setError(null)

        const profile = await fetchSupervisionStudentProfile('', email, 'admin')
        setChecking(false)

        if (!profile) {
            setError('No student found with this email.')
            return
        }

        router.push(adminSupervisionHref(email))
    }

    return (
        <section className="flex justify-center rounded-xl border border-border bg-card shadow-xs">
            <form
                className="mb-3 w-full max-w-4xl px-6 py-4"
                onSubmit={(event) => {
                    event.preventDefault()
                    void handleSupervise()
                }}
            >
                <AdminStudentSearchPicker
                    value={email}
                    disabled={checking}
                    onValueChange={(nextEmail) => {
                        setEmail(nextEmail)
                        if (error) {
                            setError(null)
                        }
                    }}
                />
                {error ? (
                    <div className="grid gap-2 py-1 sm:grid-cols-[10rem_1fr] sm:gap-4">
                        <div className="hidden sm:block" />
                        <p id={errorId} role="alert" className="text-sm text-destructive">
                            {error}
                        </p>
                    </div>
                ) : null}
                <div className="grid gap-3 pt-2 sm:grid-cols-[10rem_1fr] sm:gap-4">
                    <div className="hidden sm:block" />
                    <div className="min-w-0">
                        <SmoothButton
                            type="button"
                            color="blue"
                            variant="candy"
                            disabled={!email}
                            loading={checking}
                            className="w-full gap-2"
                            prefix={<CrownIcon className="size-4" aria-hidden />}
                            onClick={() => void handleSupervise()}
                        >
                            Supervise
                        </SmoothButton>
                    </div>
                </div>
            </form>
        </section>
    )
}

export function ExamSupervisionForm({ userId, students }: ExamSupervisionFormProps) {
    const loadingStudents = students === null
    const studentOptions = students ?? []
    const [studentEmail, setStudentEmail] = useSupervisionStudentPreference(
        userId,
        EXAM_SUPERVISION_ROSTER_KEY,
        studentOptions,
    )
    const studentPlaceholder = loadingStudents
        ? 'Loading participants…'
        : studentOptions.length === 0
            ? 'No participants in this exam'
            : 'Select a participant…'

    const superviseHref = studentEmail ? supervisionHref('', studentEmail, 'exam') : null
    const supervisionContext: SupervisionContext | null = studentEmail
        ? { courseKey: '', email: studentEmail, scope: 'exam' }
        : null

    return (
        <section className="flex justify-center rounded-xl border border-border bg-card shadow-xs">
            <form
                className="mb-3 w-full max-w-4xl px-6 py-4"
                onSubmit={(event) => {
                    event.preventDefault()
                }}
            >
                <ProfileFormRow label="Participant">
                    <StudentCombobox
                        students={studentOptions}
                        value={studentEmail}
                        onValueChange={setStudentEmail}
                        disabled={loadingStudents || studentOptions.length === 0}
                        placeholder={studentPlaceholder}
                    />
                </ProfileFormRow>
                <div className="grid gap-3 pt-2 sm:grid-cols-[10rem_1fr] sm:gap-4">
                    <div className="hidden sm:block" />
                    <div className="flex min-w-0 flex-col gap-2">
                        {superviseHref ? (
                            <SmoothButton asChild color="blue" variant="candy" className="w-full gap-2">
                                <Link href={superviseHref}>
                                    <EyeIcon className="size-4" aria-hidden />
                                    Supervise
                                </Link>
                            </SmoothButton>
                        ) : (
                            <SmoothButton
                                type="button"
                                color="blue"
                                variant="candy"
                                disabled
                                className="w-full gap-2"
                                prefix={<EyeIcon className="size-4" aria-hidden />}
                            >
                                Supervise
                            </SmoothButton>
                        )}
                        <SupervisionEntryAnalyzeButton context={supervisionContext} />
                    </div>
                </div>
            </form>
        </section>
    )
}
